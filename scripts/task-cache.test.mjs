import assert from 'node:assert/strict'
import * as path from 'node:path'
import test from 'node:test'
import {
  maySaveTaskCache,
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
