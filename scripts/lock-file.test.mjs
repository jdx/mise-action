import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { hasMiseLockFile, useLockedInstall } from '../src/lock-file.ts'

function tempDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lock-file-test-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  return dir
}

test('finds a lock file in the directory, a config dir, or a parent', t => {
  const root = tempDir(t)
  const project = path.join(root, 'a', 'b')
  fs.mkdirSync(project, { recursive: true })
  assert.equal(hasMiseLockFile(project), false)
  fs.mkdirSync(path.join(root, 'a', '.mise'))
  fs.writeFileSync(path.join(root, 'a', '.mise', 'config.lock'), '')
  assert.equal(hasMiseLockFile(project), true)
})

test('ignores a directory named like a lock file', t => {
  const root = tempDir(t)
  fs.mkdirSync(path.join(root, 'mise.lock'))
  assert.equal(hasMiseLockFile(root), false)
})

test('counts a symlink to a lock file, but not a dangling one', t => {
  const root = tempDir(t)
  const shared = path.join(root, 'shared')
  const project = path.join(root, 'project')
  fs.mkdirSync(shared)
  fs.mkdirSync(project)
  fs.symlinkSync(path.join(shared, 'mise.lock'), path.join(project, 'mise.lock'))
  // `root` is a parent of `project`, so keep the target out of its own name.
  assert.equal(hasMiseLockFile(project), false)
  fs.writeFileSync(path.join(shared, 'mise.lock'), '')
  assert.equal(hasMiseLockFile(project), true)
})

test('a lock file mise cannot enforce is reported', async () => {
  const warnings = []
  const warn = message => warnings.push(message)
  assert.equal(await useLockedInstall(true, async () => true, warn), true)
  assert.deepEqual(warnings, [])
  assert.equal(await useLockedInstall(true, async () => false, warn), false)
  assert.equal(warnings.length, 1)
  assert.match(warnings[0], /not enforced/)
})

test('without a lock file mise is not asked and nothing is reported', async () => {
  const warnings = []
  let asked = false
  const supported = async () => {
    asked = true
    return false
  }
  assert.equal(await useLockedInstall(false, supported, m => warnings.push(m)), false)
  assert.equal(asked, false)
  assert.deepEqual(warnings, [])
})

test('a looping or dangling link does not hide a regular lock file beside it', t => {
  const root = tempDir(t)
  fs.symlinkSync('.mise.lock', path.join(root, '.mise.lock'))
  fs.symlinkSync('missing-target', path.join(root, '.mise.test.lock'))
  assert.equal(hasMiseLockFile(root), false)
  fs.writeFileSync(path.join(root, 'mise.lock'), '')
  assert.equal(hasMiseLockFile(root), true)
})
