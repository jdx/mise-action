import assert from 'node:assert/strict'
import fs from 'node:fs'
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
  const env = { PATH: '/mise/bin:/usr/bin' }
  let seen
  await withPathOutside(
    ['/mise'],
    async () => {
      seen = env.PATH
    },
    env
  )
  assert.equal(seen, '/usr/bin')
  assert.equal(env.PATH, '/mise/bin:/usr/bin')
  await assert.rejects(
    withPathOutside(
      ['/mise'],
      async () => {
        throw new Error('boom')
      },
      env
    )
  )
  assert.equal(env.PATH, '/mise/bin:/usr/bin')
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
    'restoreTaskCache()',
    'saveCache(cacheKey)'
  ]) {
    assert.match(run, new RegExp(`withActionPath\\(\\(\\) =>\\s*${call.replace(/[()]/g, '\\$&')}`), call)
  }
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
})
