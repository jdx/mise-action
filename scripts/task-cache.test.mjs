import assert from 'node:assert/strict'
import * as fs from 'node:fs'
import * as os from 'node:os'
import * as path from 'node:path'
import test from 'node:test'
import {
  directoriesNest,
  resolveExisting,
  maySaveTaskCache,
  taskCacheSkipReason,
  unsafeTaskCacheDirReason,
  taskCacheDir,
  taskCacheKeys
} from '../src/task-cache.ts'

test('defaults to task-artifacts under the mise cache directory', () => {
  assert.equal(
    taskCacheDir({}, path.join('/c', 'mise'), '/w'),
    path.join('/c', 'mise', 'task-artifacts')
  )
})

test('MISE_TASK_CACHE_DIR wins', () => {
  const abs = path.resolve('/t')
  assert.equal(taskCacheDir({ MISE_TASK_CACHE_DIR: abs }, '/c/mise', '/w'), abs)
})

test('a relative MISE_TASK_CACHE_DIR resolves from the working directory', () => {
  assert.equal(
    taskCacheDir({ MISE_TASK_CACHE_DIR: '.cache/tasks' }, '/c/mise', '/w/app'),
    path.resolve('/w/app', '.cache/tasks')
  )
})

test('saves under a per-run key and restores by prefix', () => {
  assert.deepEqual(taskCacheKeys('mise-tasks-linux', '12', '2', 'ab'), {
    saveKey: 'mise-tasks-linux-12-2-ab',
    restoreKeys: ['mise-tasks-linux-']
  })
})

test('pull requests do not save unless asked', () => {
  assert.equal(maySaveTaskCache('pull_request', false), false)
  assert.equal(maySaveTaskCache('pull_request_target', false), false)
  assert.equal(maySaveTaskCache('pull_request', true), true)
  assert.equal(maySaveTaskCache('push', false), true)
  assert.equal(maySaveTaskCache(undefined, false), true)
})

test('a task cache directory with a line break or glob character is unsafe', () => {
  for (const dir of [
    '/c/a\nb',
    '/c/a\rb',
    '/c/a*',
    '/c/a?',
    '/c/[x]',
    '/c/a\n/etc'
  ]) {
    assert.ok(unsafeTaskCacheDirReason(dir), JSON.stringify(dir))
  }
})

test('spaces and ordinary characters are safe', () => {
  assert.equal(unsafeTaskCacheDirReason('/c/my cache/task-artifacts'), undefined)
  assert.equal(unsafeTaskCacheDirReason('/c/a.b_c-d~e@f'), undefined)
  // Not patterns to the cache library, and common in Windows paths.
  assert.equal(
    unsafeTaskCacheDirReason('C:\\Program Files (x86)\\{a}!b', 'win32'),
    undefined
  )
})

test('directories nest when equal or inside one another', () => {
  assert.equal(directoriesNest('/d/mise', '/d/mise', 'linux'), true)
  assert.equal(directoriesNest('/d/mise/task', '/d/mise', 'linux'), true)
  assert.equal(directoriesNest('/d/mise', '/d/mise/task', 'linux'), true)
  assert.equal(directoriesNest('/d/mise2', '/d/mise', 'linux'), false)
  assert.equal(directoriesNest('/d/other', '/d/mise', 'linux'), false)
  assert.equal(directoriesNest('/d/Mise', '/d/mise/x', 'linux'), false)
  assert.equal(directoriesNest('/d/mise/..cache', '/d/mise', 'linux'), true)
  assert.equal(directoriesNest('/d/..mise', '/d/mise', 'linux'), false)
})

test('Windows paths nest without regard to case', () => {
  assert.equal(directoriesNest('C:\\Mise\\Tasks', 'c:\\mise', 'win32'), true)
  assert.equal(directoriesNest('C:\\mise2', 'C:\\mise', 'win32'), false)
  assert.equal(directoriesNest('D:\\mise', 'C:\\mise', 'win32'), false)
})

test('the task cache is skipped when unsafe or overlapping the data directory', () => {
  assert.equal(taskCacheSkipReason('/c/mise/task-artifacts', '/d/mise', 'linux'), undefined)
  assert.match(taskCacheSkipReason('/c/a\nb', '/d/mise', 'linux'), /line break/)
  const nested = taskCacheSkipReason('/d/mise/cache/task-artifacts', '/d/mise', 'linux')
  assert.match(nested, /\/d\/mise\/cache\/task-artifacts/)
  assert.match(nested, /\/d\/mise\b/)
  assert.ok(taskCacheSkipReason('/d', '/d/mise', 'linux'))
})

test('a path that changes under trim is unsafe, inner spaces are not', () => {
  for (const dir of ['/c/tasks ', ' /c/tasks', '/c/tasks\t']) {
    assert.match(unsafeTaskCacheDirReason(dir, 'linux'), /whitespace/, JSON.stringify(dir))
  }
  assert.equal(unsafeTaskCacheDirReason('/c/my tasks', 'linux'), undefined)
})

test('a backslash is unsafe on POSIX only', () => {
  assert.match(unsafeTaskCacheDirReason('/tmp/a\\b', 'linux'), /backslash/)
  assert.match(unsafeTaskCacheDirReason('/tmp/a\\b', 'darwin'), /backslash/)
  assert.equal(unsafeTaskCacheDirReason('C:\\a\\b', 'win32'), undefined)
})

test('links are resolved before the overlap check', () => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'tc-')))
  const data = path.join(root, 'data', 'mise')
  fs.mkdirSync(data, { recursive: true })
  fs.mkdirSync(path.join(root, 'other'))
  fs.symlinkSync(data, path.join(root, 'link'))
  fs.symlinkSync(path.join(root, 'other'), path.join(root, 'olink'))
  // A link into the data directory.
  assert.match(taskCacheSkipReason(path.join(root, 'link'), data, 'linux'), /overlap/)
  assert.match(taskCacheSkipReason(path.join(root, 'link', 'tasks'), data, 'linux'), /overlap/)
  // A missing leaf under a linked parent.
  assert.match(
    taskCacheSkipReason(path.join(root, 'link', 'a', 'b'), data, 'linux'),
    /overlap/
  )
  // Unrelated directories, one behind a link.
  assert.equal(taskCacheSkipReason(path.join(root, 'olink', 'tasks'), data, 'linux'), undefined)
  assert.equal(taskCacheSkipReason(path.join(root, 'nope', 'tasks'), data, 'linux'), undefined)
})

test('a link whose target does not exist yet is followed', () => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'tc-')))
  try {
    const data = path.join(root, 'data', 'mise')
    fs.mkdirSync(data, { recursive: true })
    fs.mkdirSync(path.join(root, 'cache'))
    // An absolute and a relative link into the data directory, target missing.
    fs.symlinkSync(path.join(data, 'tasks'), path.join(root, 'cache', 'link'))
    fs.symlinkSync('../data/mise/later', path.join(root, 'cache', 'rel'))
    assert.equal(resolveExisting(path.join(root, 'cache', 'link'), 'linux'), path.join(data, 'tasks'))
    assert.match(taskCacheSkipReason(path.join(root, 'cache', 'link'), data, 'linux'), /overlap/)
    assert.match(taskCacheSkipReason(path.join(root, 'cache', 'rel', 'x'), data, 'linux'), /overlap/)
    // A dangling link to somewhere else, and a missing directory, stay usable.
    fs.symlinkSync(path.join(root, 'elsewhere', 'tasks'), path.join(root, 'cache', 'away'))
    assert.equal(taskCacheSkipReason(path.join(root, 'cache', 'away'), data, 'linux'), undefined)
    assert.equal(taskCacheSkipReason(path.join(root, 'cache', 'none'), data, 'linux'), undefined)
    // Links that point at each other end, and the cache is skipped since where
    // the directory is cannot be told.
    fs.symlinkSync(path.join(root, 'cache', 'b'), path.join(root, 'cache', 'a'))
    fs.symlinkSync(path.join(root, 'cache', 'a'), path.join(root, 'cache', 'b'))
    assert.match(
      taskCacheSkipReason(path.join(root, 'cache', 'a'), data, 'linux'),
      /cannot be resolved: resolving it follows more than 40 links/
    )
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('the stored spelling decides overlap on a volume that ignores case', () => {
  // What the native real path returns there: the name as the volume stores it.
  const stored = p => {
    if (/^\/root\/mise(\/|$)/i.test(p) && !/tasks/.test(p)) return '/root/mise'
    throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' })
  }
  assert.match(
    taskCacheSkipReason('/root/MISE/tasks', '/root/mise', 'darwin', stored, () => undefined),
    /overlap/
  )
  // A volume that keeps case apart reports two directories, so no overlap.
  const exact = p => {
    if (p === '/root/mise' || p === '/root/MISE') return p
    throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' })
  }
  assert.equal(
    taskCacheSkipReason('/root/MISE/tasks', '/root/mise', 'linux', exact, () => undefined),
    undefined
  )
})

test('a link target is followed part by part, links before ..', () => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'tc-')))
  try {
    const data = path.join(root, 'data', 'mise')
    fs.mkdirSync(data, { recursive: true })
    fs.mkdirSync(path.join(root, 'elsewhere', 'sub'), { recursive: true })
    fs.mkdirSync(path.join(root, 'cache'))
    // jump leads out of the data directory, so jump/../tasks is elsewhere/tasks.
    fs.symlinkSync(path.join(root, 'elsewhere', 'sub'), path.join(data, 'jump'))
    fs.symlinkSync('../data/mise/jump/../tasks', path.join(root, 'cache', 'link'))
    assert.equal(
      resolveExisting(path.join(root, 'cache', 'link'), 'linux'),
      path.join(root, 'elsewhere', 'tasks')
    )
    assert.equal(taskCacheSkipReason(path.join(root, 'cache', 'link'), data, 'linux'), undefined)
    // The same shape that stays inside the data directory is still caught.
    fs.mkdirSync(path.join(data, 'real'))
    fs.symlinkSync('../data/mise/real/../tasks', path.join(root, 'cache', 'in'))
    assert.match(taskCacheSkipReason(path.join(root, 'cache', 'in'), data, 'linux'), /overlap/)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('a link that leads back through itself ends quickly', () => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'tc-')))
  try {
    const data = path.join(root, 'data', 'mise')
    fs.mkdirSync(data, { recursive: true })
    // Each \`a\` in the target expands \`a\` again; with a limit per level
    // instead of one in all, the work doubled at every level.
    fs.symlinkSync('a/../a/../a', path.join(root, 'a'))
    let reads = 0
    const readlink = p => {
      reads++
      try {
        return fs.readlinkSync(p)
      } catch {
        return undefined
      }
    }
    assert.match(
      taskCacheSkipReason(
        path.join(root, 'a', 'tasks'),
        data,
        'linux',
        p => fs.realpathSync.native(p),
        readlink
      ),
      /cannot be resolved/
    )
    assert.ok(reads <= 200, `read ${reads} links`)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})
