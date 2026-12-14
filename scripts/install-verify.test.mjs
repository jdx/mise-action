import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as fs from 'node:fs'
import * as os from 'node:os'
import * as path from 'node:path'
import {
  runQuiet,
  createShimRunState,
  removeRefusedShim,
  sanitizeToolOutput,
  settleShimDecision,
  shimInstallDecision,
  verifyExtractedBinary,
  verifyInstalledBinary
} from '../src/install-verify.ts'

test('sanitizeToolOutput neutralises lines that start workflow commands', () => {
  const out = sanitizeToolOutput(
    'ok\n::stop-commands::abc\n  ::add-mask::x\r\n##[error]boom\nname ##[stop-commands]t\n\u001b[2J::debug::y'
  )
  for (const line of out.split('\n')) {
    assert.ok(!/^\s*::/.test(line), line)
  }
  // The runner finds this marker anywhere in a line, not only at its start.
  assert.ok(!out.includes('##['))
  assert.ok(out.includes('stop-commands'))
  assert.ok(!out.includes('\u001b'))
  assert.ok(!out.includes('\r'))
})

test('sanitizeToolOutput truncates long output', () => {
  assert.ok(sanitizeToolOutput('a'.repeat(5000)).length < 2100)
})

test('runQuiet prints nothing and passes on success', async () => {
  let seen
  await runQuiet(
    async (c, a) => {
      seen = [c, a]
      return { exitCode: 0, stdout: '::stop-commands::x', stderr: '' }
    },
    'tar',
    ['-xf', 'a']
  )
  assert.deepEqual(seen, ['tar', ['-xf', 'a']])
})

test('runQuiet failure carries sanitized output', async () => {
  await assert.rejects(
    runQuiet(
      async () => ({
        exitCode: 2,
        stdout: '::stop-commands::x',
        stderr: 'bad\u0007 archive'
      }),
      'tar',
      []
    ),
    err => {
      assert.match(err.message, /tar failed with exit code 2/)
      assert.match(err.message, /bad archive/)
      assert.ok(!/^\s*::/m.test(err.message))
      assert.ok(!err.message.includes('\u0007'))
      return true
    }
  )
})

test('runQuiet wraps a thrown spawn error', async () => {
  await assert.rejects(
    runQuiet(
      async () => {
        throw new Error('spawn tar ENOENT\n::error::x')
      },
      'tar',
      []
    ),
    /tar failed: spawn tar ENOENT/
  )
})

function tmp() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'iv-'))
}

test('verifyExtractedBinary accepts a matching regular file', async () => {
  const root = tmp()
  const f = path.join(root, 'mise')
  fs.writeFileSync(f, 'x')
  await verifyExtractedBinary(f, root, 'h', async () => 'h')
})

test('verifyExtractedBinary rejects a mismatch', async () => {
  const root = tmp()
  const f = path.join(root, 'mise')
  fs.writeFileSync(f, 'x')
  await assert.rejects(
    verifyExtractedBinary(f, root, 'want', async () => 'got'),
    /SHA256 mismatch: expected want, got got/
  )
})

test('verifyExtractedBinary rejects symlinks, directories and missing files', async () => {
  const root = tmp()
  const target = path.join(tmp(), 'real')
  fs.writeFileSync(target, 'x')
  const link = path.join(root, 'mise')
  fs.symlinkSync(target, link)
  let hashed = false
  const hash = async () => ((hashed = true), 'h')
  await assert.rejects(
    verifyExtractedBinary(link, root, 'h', hash),
    /not a regular file/
  )
  const dir = path.join(root, 'd')
  fs.mkdirSync(dir)
  await assert.rejects(
    verifyExtractedBinary(dir, root, 'h', hash),
    /not a regular file/
  )
  await assert.rejects(
    verifyExtractedBinary(path.join(root, 'none'), root, 'h', hash),
    /not found/
  )
  assert.equal(hashed, false)
})

test('verifyExtractedBinary rejects a file reached through a symlinked directory', async () => {
  const root = tmp()
  const outside = tmp()
  fs.writeFileSync(path.join(outside, 'mise'), 'x')
  fs.symlinkSync(outside, path.join(root, 'bin'))
  await assert.rejects(
    verifyExtractedBinary(path.join(root, 'bin', 'mise'), root, 'h', async () => 'h'),
    /outside/
  )
})

test('verifyExtractedBinary rejects a FIFO-like non-file', async () => {
  await assert.rejects(
    verifyExtractedBinary('/x/mise', '/x', 'h', async () => 'h', {
      lstat: async () => ({ isFile: () => false }),
      realpath: async p => p
    }),
    /not a regular file/
  )
})

test('verifyInstalledBinary removes the files on a mismatch', async () => {
  const removed = []
  await assert.rejects(
    verifyInstalledBinary(
      '/b/mise',
      'want',
      ['/b/mise', '/b/mise-shim.exe'],
      async () => 'got',
      async p => void removed.push(p)
    ),
    /SHA256 mismatch/
  )
  assert.deepEqual(removed, ['/b/mise', '/b/mise-shim.exe'])
})

test('verifyInstalledBinary keeps the files on a match', async () => {
  const removed = []
  await verifyInstalledBinary(
    '/b/mise',
    'h',
    ['/b/mise'],
    async () => 'h',
    async p => void removed.push(p)
  )
  assert.deepEqual(removed, [])
})

test('shim is verified as a release asset when sha256 is set on Windows', async () => {
  let verified = 0
  const ok = await shimInstallDecision({
    platform: 'win32',
    sha256: 'abc',
    verifyArchive: async () => void verified++
  })
  assert.deepEqual(ok, { install: true })
  assert.equal(verified, 1)
})

test('shim is skipped when the zip does not verify', async () => {
  const d = await shimInstallDecision({
    platform: 'win32',
    sha256: 'abc',
    verifyArchive: async () => {
      throw new Error('SHA256 mismatch: expected a, got b')
    }
  })
  assert.equal(d.install, false)
  assert.equal(d.removeExisting, true)
  assert.match(d.reason, /SHA256 mismatch/)
})

test('shim needs no extra check without sha256, and is never used off Windows', async () => {
  const never = async () => assert.fail('should not verify')
  assert.deepEqual(
    await shimInstallDecision({ platform: 'win32', sha256: '', verifyArchive: never }),
    { install: true }
  )
  assert.equal(
    (await shimInstallDecision({ platform: 'linux', sha256: 'a', verifyArchive: never })).install,
    false
  )
})

const denied = { install: false, removeExisting: true, reason: 'bad zip' }

test('a denied check removes a shim left by the cache and is not retried', () => {
  const state = createShimRunState()
  assert.equal(state.skipped, false)
  assert.equal(settleShimDecision(state, denied), 'remove')
  assert.equal(state.skipped, true)
})

test('a denied check does not remove a shim verified earlier in the same run', () => {
  const state = createShimRunState()
  assert.equal(settleShimDecision(state, { install: true }), 'install')
  assert.equal(state.installed, true)
  assert.equal(settleShimDecision(state, denied), 'leave')
  assert.equal(state.skipped, true)
})

test('a decision that is not a denial leaves the shim alone', () => {
  const state = createShimRunState()
  assert.equal(settleShimDecision(state, { install: false }), 'leave')
  assert.equal(state.skipped, false)
})

test('a refused shim that cannot be removed fails again after a recovery', async () => {
  const state = createShimRunState()
  assert.equal(settleShimDecision(state, denied), 'remove')
  assert.equal(state.removePending, true)
  const locked = async () => {
    throw new Error('EBUSY: resource busy or locked')
  }
  await assert.rejects(
    removeRefusedShim(state, 'C:\\mise\\bin\\mise-shim.exe', locked),
    /Could not remove the unverified .*mise-shim\.exe: EBUSY/
  )
  // The caller fell back to another download; the next call must fail too.
  assert.equal(state.removePending, true)
  await assert.rejects(removeRefusedShim(state, 'shim', locked), /Could not remove/)

  const removed = []
  await removeRefusedShim(state, 'shim', async f => void removed.push(f))
  assert.deepEqual(removed, ['shim'])
  assert.equal(state.removePending, false)
  // Once removed there is nothing left to do, and the refusal still stands.
  await removeRefusedShim(state, 'shim', locked)
  assert.equal(state.skipped, true)
})

test('nothing is removed when no shim was refused or it was verified in this run', async () => {
  const never = async () => {
    throw new Error('must not be called')
  }
  await removeRefusedShim(createShimRunState(), 'shim', never)

  const verified = createShimRunState()
  settleShimDecision(verified, { install: true })
  settleShimDecision(verified, denied)
  assert.equal(verified.removePending, false)
  await removeRefusedShim(verified, 'shim', never)
})
