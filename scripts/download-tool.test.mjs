import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import test from 'node:test'
import {
  curlArgs,
  FILE_LIMITS,
  leftHttps,
  nativeToolNames,
  pickNativeTool,
  redirectLocations,
  runDownloadTool,
  TEXT_LIMITS,
  wgetArgs,
  wgetFlavor
} from '../src/download-tool.ts'
import { NonRetryableError, refusalError } from '../src/download-retry.ts'

const limits = { maxBytes: 1000, timeoutMs: 120_000 }

test('curl is limited to https, with a deadline, stall detection and a size cap', () => {
  const args = curlArgs('https://h/x', '/tmp/out', 'W', limits)
  const pair = flag => args[args.indexOf(flag) + 1]
  assert.equal(pair('--proto'), '=https')
  assert.equal(pair('--proto-redir'), '=https')
  assert.equal(pair('--connect-timeout'), '30')
  assert.equal(pair('--speed-limit'), '1024')
  assert.equal(pair('--speed-time'), '60')
  assert.equal(pair('--max-time'), '120')
  assert.equal(pair('--max-filesize'), '1000')
  assert.equal(pair('-w'), 'W')
  assert.equal(pair('--output'), '/tmp/out')
  assert.equal(args[args.length - 1], 'https://h/x')
  // ~/.curlrc may hold a self-hosted runner's proxy or CA bundle.
  assert.ok(!args.includes('-q'))
})

test('GNU wget never reads ~/.netrc; BusyBox gets only options it knows', () => {
  const gnu = wgetArgs('https://h/x', '/tmp/out', 'gnu')
  assert.ok(gnu.includes('--no-netrc'))
  assert.ok(gnu.includes('--timeout=60'))
  assert.ok(gnu.includes('--max-redirect=10'))
  const busybox = wgetArgs('https://h/x', '/tmp/out', 'busybox')
  assert.deepEqual(busybox, [
    '-q',
    '--tries=1',
    '--server-response',
    '-T',
    '60',
    '-O',
    '/tmp/out',
    'https://h/x'
  ])
  const unknown = wgetArgs('https://h/x', '/tmp/out', 'unknown')
  assert.deepEqual(unknown, [
    '-q',
    '--tries=1',
    '--server-response',
    '-O',
    '/tmp/out',
    'https://h/x'
  ])
})

test('tells GNU wget from BusyBox wget', () => {
  assert.equal(wgetFlavor('GNU Wget 1.25.0 built on linux-gnu.'), 'gnu')
  assert.equal(wgetFlavor('GNU Wget2 2.1.0 - multithreaded'), 'gnu')
  assert.equal(
    wgetFlavor(
      "wget: unrecognized option '--version'\nBusyBox v1.37.0 multi-call binary."
    ),
    'busybox'
  )
  assert.equal(wgetFlavor(''), 'unknown')
})

test('a redirect hop that is not https is refused', () => {
  assert.equal(leftHttps('https://a/x', []), false)
  assert.equal(leftHttps('https://a/x', ['https://b/y', '/z']), false)
  assert.equal(leftHttps('https://a/x', ['http://github.com/y']), true)
  assert.equal(
    leftHttps('https://a/x', ['http://b/y', 'https://c/z']),
    true,
    'a later https hop does not undo an http one'
  )
  assert.equal(leftHttps('https://a/x', ['//b:80/y']), false)
  assert.equal(leftHttps('http://a/x', []), true)
})

test('limits fit the files the action downloads', () => {
  assert.equal(TEXT_LIMITS.maxBytes, 8 * 1024 * 1024)
  assert.equal(TEXT_LIMITS.timeoutMs, 2 * 60_000)
  assert.ok(FILE_LIMITS.maxBytes >= 10 * 290_000_000)
  assert.equal(FILE_LIMITS.timeoutMs, 20 * 60_000)
})

test('a size refusal is final, a timeout is retried', () => {
  const size = refusalError('https://h/a/b.tsv', 'size', TEXT_LIMITS)
  assert.ok(size instanceof NonRetryableError)
  assert.match(size.message, /h\/…\/b\.tsv.*larger than the 8 MiB limit/)
  assert.match(
    refusalError('https://h/x', 'size', FILE_LIMITS).message,
    /3 GiB limit/
  )
  const time = refusalError('https://h/x', 'time', TEXT_LIMITS)
  assert.ok(!(time instanceof NonRetryableError))
  assert.match(time.message, /did not finish within 120 seconds/)
  assert.ok(
    refusalError('https://h/x', 'redirect', TEXT_LIMITS) instanceof
      NonRetryableError
  )
})

/** A fake download tool: a node script run with the output path as its argument. */
const fakeDirs = []
test.after(() => {
  for (const dir of fakeDirs) fs.rmSync(dir, { recursive: true, force: true })
})

function fakeTool(body) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mise-action-tool-'))
  fakeDirs.push(dir)
  const script = path.join(dir, 'tool.mjs')
  fs.writeFileSync(script, `import fs from 'node:fs'\nconst out = process.argv[2]\n${body}\n`)
  return { script, out: path.join(dir, 'body') }
}

test('stops a tool that writes forever and removes its file', async () => {
  const { script, out } = fakeTool(`
    const fd = fs.openSync(out, 'w')
    const chunk = Buffer.alloc(64 * 1024, 'a')
    setInterval(() => fs.writeSync(fd, chunk), 1)
  `)
  const started = Date.now()
  const rsp = await runDownloadTool(
    process.execPath,
    [script, out],
    out,
    { maxBytes: 256 * 1024, timeoutMs: 10_000 },
    { pollMs: 10 }
  )
  assert.equal(rsp.limit, 'size')
  assert.ok(Date.now() - started < 5000)
  assert.equal(fs.existsSync(out), false)
})

test('stops a tool that stalls and removes its partial file', async () => {
  const { script, out } = fakeTool(`
    fs.writeFileSync(out, 'partial')
    setInterval(() => {}, 1000)
  `)
  const started = Date.now()
  const rsp = await runDownloadTool(
    process.execPath,
    [script, out],
    out,
    { maxBytes: 1000, timeoutMs: 300 },
    { pollMs: 10 }
  )
  assert.equal(rsp.limit, 'time')
  assert.ok(Date.now() - started < 5000)
  assert.equal(fs.existsSync(out), false)
})

test('catches a body that went over the limit between two checks', async () => {
  const { script, out } = fakeTool(`fs.writeFileSync(out, 'a'.repeat(2000))`)
  const rsp = await runDownloadTool(
    process.execPath,
    [script, out],
    out,
    { maxBytes: 1000, timeoutMs: 10_000 },
    { pollMs: 60_000 }
  )
  assert.equal(rsp.limit, 'size')
  assert.equal(fs.existsSync(out), false)
})

test('stops a tool whose stdout or stderr has no end', async () => {
  const { script } = fakeTool(`
    const chunk = 'x'.repeat(64 * 1024)
    const write = () => process.stderr.write(chunk, write)
    write()
  `)
  const rsp = await runDownloadTool(
    process.execPath,
    [script],
    undefined,
    { maxBytes: 1000, timeoutMs: 10_000 },
    { pollMs: 10 }
  )
  assert.equal(rsp.limit, 'size')
  assert.ok(rsp.stderr.length <= 1024 * 1024)
})

test('returns exit code and output of a tool within its limits', async () => {
  const { script, out } = fakeTool(`
    fs.writeFileSync(out, 'body')
    process.stdout.write('200 https://h/x')
    process.stderr.write('  HTTP/1.1 200 OK')
    process.exitCode = 7
  `)
  const rsp = await runDownloadTool(process.execPath, [script, out], out, {
    maxBytes: 1000,
    timeoutMs: 10_000
  })
  assert.equal(rsp.limit, undefined)
  assert.equal(rsp.exitCode, 7)
  assert.equal(rsp.stdout, '200 https://h/x')
  assert.equal(rsp.stderr, '  HTTP/1.1 200 OK')
  assert.equal(fs.readFileSync(out, 'utf8'), 'body')
})

test('a tool that cannot start is an error', async () => {
  await assert.rejects(
    runDownloadTool(path.join(os.tmpdir(), 'no-such-tool-xyz'), [], undefined, limits)
  )
})

test('on Windows only a native executable is picked, not a batch wrapper', () => {
  const win = c => pickNativeTool(c, 'win32')
  assert.equal(win(['C:\\b\\curl.cmd', 'C:\\s\\curl.exe']), 'C:\\s\\curl.exe')
  assert.equal(win(['C:\\b\\wget.BAT', 'C:\\s\\WGET.EXE']), 'C:\\s\\WGET.EXE')
  assert.equal(win(['C:\\b\\curl.ps1', 'C:\\s\\curl.com']), 'C:\\s\\curl.com')
  assert.equal(win(['C:\\b\\curl.cmd', 'C:\\b\\curl.bat']), undefined)
  assert.equal(win([]), undefined)
})

test('elsewhere the first candidate is picked', () => {
  assert.equal(pickNativeTool(['/usr/bin/curl', '/bin/curl'], 'linux'), '/usr/bin/curl')
  assert.equal(pickNativeTool([], 'darwin'), undefined)
})

test('only Location headers of followed redirects are collected', () => {
  const ok200 = '  HTTP/1.1 200 OK\r\n  Location: http://evil/x\r\n'
  assert.deepEqual(redirectLocations(ok200), [])
  assert.equal(leftHttps('https://a/x', redirectLocations(ok200)), false)
  const to302 = '  HTTP/1.1 302 Found\r\n  Location: http://evil/x\r\n'
  assert.deepEqual(redirectLocations(to302), ['http://evil/x'])
  assert.equal(leftHttps('https://a/x', redirectLocations(to302)), true)
  const chain =
    '  HTTP/1.1 302 Found\r\n  Location: https://b/y\r\n' +
    '  HTTP/1.1 200 OK\r\n  Location: http://evil/x\r\n'
  assert.deepEqual(redirectLocations(chain), ['https://b/y'])
  assert.equal(leftHttps('https://a/x', redirectLocations(chain)), false)
  // GNU wget follows a 300 that names a Location, so its plaintext target is refused.
  const to300 =
    '  HTTP/1.1 300 Multiple Choices\r\n  Location: http://other.example/body\r\n' +
    '  HTTP/1.1 200 OK\r\n'
  assert.deepEqual(redirectLocations(to300), ['http://other.example/body'])
  assert.equal(leftHttps('https://a/x', redirectLocations(to300)), true)
  for (const code of [300, 301, 303, 305, 307, 308]) {
    assert.deepEqual(
      redirectLocations(`HTTP/1.1 ${code} X\nLocation: /z\n`),
      ['/z']
    )
  }
  assert.deepEqual(redirectLocations('HTTP/1.1 304 Not Modified\nLocation: /z\n'), [])
})

test('Windows looks up the native executable by name', () => {
  assert.deepEqual(nativeToolNames('curl', 'win32'), ['curl.exe', 'curl.com'])
  assert.deepEqual(nativeToolNames('wget', 'linux'), ['wget'])
  assert.deepEqual(nativeToolNames('curl', 'darwin'), ['curl'])
  // A lookup of `curl.exe` can still return `curl.exe.cmd`; that is skipped.
  assert.equal(pickNativeTool(['C:\\x\\curl.exe.cmd'], 'win32'), undefined)
})
