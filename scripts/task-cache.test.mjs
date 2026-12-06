import assert from 'node:assert/strict'
import test from 'node:test'
import {
  maySaveTaskCache,
  taskCacheDir,
  taskCacheKeys
} from '../src/task-cache.ts'

test('defaults to task-artifacts under the mise cache directory', () => {
  assert.equal(taskCacheDir({}, '/c/mise'), '/c/mise/task-artifacts')
})

test('MISE_TASK_CACHE_DIR wins', () => {
  assert.equal(taskCacheDir({ MISE_TASK_CACHE_DIR: '/t' }, '/c/mise'), '/t')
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
