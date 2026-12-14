import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import test from 'node:test'
import {
  misePathDirs,
  pathOutside,
  withPathOutside
} from '../src/mise-path.ts'

test('adds the verified bin directory last so it comes first on PATH', () => {
  assert.deepEqual(misePathDirs('/mise/bin', '/mise/shims', true), [
    '/mise/shims',
    '/mise/bin'
  ])
})

test('adds only the bin directory when shims are disabled', () => {
  assert.deepEqual(misePathDirs('/mise/bin', '/mise/shims', false), [
    '/mise/bin'
  ])
})

test('the action never runs mise through a PATH lookup', () => {
  const source = fs.readFileSync(
    new URL('../src/index.ts', import.meta.url),
    'utf8'
  )
  const byName = [
    /exec\.(?:exec|getExecOutput)\(\s*'mise'/,
    /exec\.(?:exec|getExecOutput)\(\s*`mise[\s`]/,
    /exec\.(?:exec|getExecOutput)\(\s*"mise"/,
    // @actions/exec splits the command on whitespace, so the path is quoted.
    /exec\.(?:exec|getExecOutput)\(\s*miseBin\(\)/
  ]
  for (const pattern of byName) {
    assert.doesNotMatch(source, pattern)
  }
})

test('leaves the mise directory out of the PATH the action looks tools up in', () => {
  assert.equal(
    pathOutside(
      '/mise/bin:/mise/shims:/mise/installs/node/24/bin:/mise-other/bin:/usr/bin::/bin',
      ['/mise'],
      'linux'
    ),
    '/mise-other/bin:/usr/bin::/bin'
  )
  assert.equal(pathOutside('/mise:/usr/bin', ['/mise/'], 'linux'), '/usr/bin')
  assert.equal(pathOutside('/usr/bin', [], 'linux'), '/usr/bin')
})

test('compares Windows PATH entries case-insensitively', () => {
  assert.equal(
    pathOutside(
      'D:\\MISE\\bin;d:\\mise\\Shims;C:\\Windows\\System32',
      ['D:\\mise'],
      'win32'
    ),
    'C:\\Windows\\System32'
  )
})

test('restores PATH after the call, even when it throws', async () => {
  // Joined with this platform's separator, which is what the call splits on.
  const original = ['/mise/bin', '/usr/bin'].join(path.delimiter)
  const env = { PATH: original }
  let seen
  await withPathOutside(
    ['/mise'],
    async () => {
      seen = env.PATH
    },
    env
  )
  assert.equal(seen, '/usr/bin')
  assert.equal(env.PATH, original)
  await assert.rejects(
    withPathOutside(
      ['/mise'],
      async () => {
        throw new Error('boom')
      },
      env
    )
  )
  assert.equal(env.PATH, original)
})

const source = fs.readFileSync(new URL('../src/index.ts', import.meta.url), 'utf8')
const body = name => {
  const start = source.indexOf(`async function ${name}(`)
  assert.notEqual(start, -1, name)
  return source.slice(start, source.indexOf('\n}\n', start))
}

test('the action looks up tools outside the mise directory', () => {
  const run = body('run')
  for (const call of [
    'restoreMiseCache()',
    'setupMise(',
    'saveCache(cacheKey)'
  ]) {
    assert.match(run, new RegExp(`withActionPath\\(\\(\\) =>\\s*${call.replace(/[()]/g, '\\$&')}`), call)
  }
  // The task cache restore narrows PATH for the extraction only: mise is run
  // first, with the full PATH, to find the directory.
  const restoreTasks = body('restoreTaskCache')
  const lookup = restoreTasks.indexOf('resolveTaskCacheDir()')
  const narrowed = restoreTasks.indexOf('withActionPath(() =>')
  assert.ok(lookup !== -1 && narrowed > lookup)
  assert.match(restoreTasks, /withActionPath\(\(\) =>\s*restoreChecked\(/)
  assert.doesNotMatch(run, /withActionPath\(\(\) => restoreTaskCache\(\)\)/)
  // `ldd` is looked up for the cache key, which the task cache restore works
  // out with the full PATH, so the lookup narrows PATH itself.
  assert.match(
    body('isMusl'),
    /withActionPath\(\(\) =>\s*exec\.getExecOutput\('ldd'/
  )
  const post = body('post')
  assert.match(post, /withActionPath\(\(\) => saveCache\(cacheKey\)\)/)
  assert.match(post, /withActionPath\(\(\) => saveTaskCache\(\)\)/)
})

test('PATH is exported only after mise runs, and mise stays ahead of tool directories', () => {
  const run = body('run')
  assert.ok(run.indexOf('await testMise()') < run.indexOf('addMiseToPath()'))
  assert.ok(
    run.indexOf('await exportMiseEnv()') <
      run.indexOf('core.addPath(binDir)', run.indexOf('await exportMiseEnv()'))
  )
})

test('the binary is checked again after the task cache restore', () => {
  const run = body('run')
  const restore = run.indexOf('restoreTaskCache()')
  const check = run.indexOf('checkMiseUnchangedBy(')
  assert.ok(restore !== -1 && check > restore)
  assert.ok(run.indexOf('miseInstall()') > check)
  // A launcher the archive adds beside the binary is removed first.
  const unchanged = body('checkMiseUnchangedBy')
  const bin = unchanged.indexOf('checkRestoredBin(')
  assert.ok(bin !== -1 && bin < unchanged.indexOf('fileUnchanged('))
  assert.ok(bin < unchanged.indexOf('if (!verifiedMise) return'))
})

test('leaves out a PATH entry that reaches the directory through a link', () => {
  const real = p => ({ '/opt/alias/bin': '/data/mise/bin', '/mise': '/data/mise' })[p]
  assert.equal(
    pathOutside('/opt/alias/bin:/usr/bin:/opt/gone/bin:/mise/shims', ['/mise'], 'linux', real),
    '/usr/bin:/opt/gone/bin'
  )
  // A real path somewhere else keeps the entry.
  assert.equal(
    pathOutside('/opt/tools', ['/mise'], 'linux', p => (p === '/opt/tools' ? '/srv/tools' : undefined)),
    '/opt/tools'
  )
  // Without real paths only the spelling counts.
  assert.equal(pathOutside('/opt/alias/bin', ['/mise'], 'linux'), '/opt/alias/bin')
})

test(
  'a linked PATH entry is left out while the call runs',
  { skip: process.platform === 'win32' },
  async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mise-path-'))
    try {
      const data = path.join(tmp, 'data')
      fs.mkdirSync(path.join(data, 'bin'), { recursive: true })
      fs.symlinkSync(data, path.join(tmp, 'alias'))
      const env = { PATH: [path.join(tmp, 'alias', 'bin'), '/usr/bin'].join(path.delimiter) }
      let seen
      await withPathOutside([data], async () => void (seen = env.PATH), env)
      assert.equal(seen, '/usr/bin')
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true })
    }
  }
)
