import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import test from 'node:test'
import {
  checkRestoredBin,
  checkRestoredDir,
  ensureExecutable,
  describeVerifiedFile,
  fileUnchanged,
  isStrayWindowsMise,
  managedLimit,
  restoreChecked,
  MAX_MINISIG_BYTES as BIN_MAX_MINISIG,
  MAX_SHASUMS_BYTES as BIN_MAX_SHASUMS,
  sha256RegularFile,
  snapshotDir
} from '../src/restored-bin.ts'
import {
  MAX_MINISIG_BYTES,
  MAX_SHASUMS_BYTES
} from '../src/shasums-cache.ts'

const tmp = () => fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'restored-bin-')))
const posix = process.platform !== 'win32'

function binWith(files = {}) {
  const root = tmp()
  const bin = path.join(root, 'mise', 'bin')
  fs.mkdirSync(bin, { recursive: true })
  for (const [name, body] of Object.entries(files)) {
    fs.writeFileSync(path.join(bin, name), body)
  }
  return { root, bin }
}

test('keeps regular files at the managed names', () => {
  const { bin } = binWith({
    mise: 'binary',
    'mise-version': '2026.1.0',
    'SHASUMS256-2026.1.0.txt': 'sums',
    'SHASUMS256-2026.1.0.txt.minisig': 'sig'
  })
  checkRestoredBin(bin, 'linux')
  assert.deepEqual(fs.readdirSync(bin).sort(), [
    'SHASUMS256-2026.1.0.txt',
    'SHASUMS256-2026.1.0.txt.minisig',
    'mise',
    'mise-version'
  ])
})

test('removes a bin directory that is a link, not what it points to', { skip: !posix }, () => {
  const { root } = binWith()
  const bin = path.join(root, 'mise', 'bin')
  fs.rmSync(bin, { recursive: true })
  const elsewhere = path.join(root, 'elsewhere')
  fs.mkdirSync(elsewhere)
  fs.writeFileSync(path.join(elsewhere, 'mise'), 'genuine')
  fs.symlinkSync(elsewhere, bin)
  const warnings = []
  checkRestoredBin(bin, 'linux', w => warnings.push(w))
  assert.equal(fs.existsSync(bin), false)
  assert.equal(fs.readFileSync(path.join(elsewhere, 'mise'), 'utf8'), 'genuine')
  assert.equal(warnings.length, 1)
})

test('removes a bin that is a file', () => {
  const root = tmp()
  const bin = path.join(root, 'bin')
  fs.writeFileSync(bin, 'x')
  checkRestoredBin(bin, 'linux')
  assert.equal(fs.existsSync(bin), false)
})

test('removes links at managed names, leaving their targets alone', { skip: !posix }, () => {
  const { root, bin } = binWith({ mise: 'genuine' })
  const target = path.join(root, 'target')
  fs.writeFileSync(target, 'other')
  fs.renameSync(path.join(bin, 'mise'), path.join(root, 'real-mise'))
  fs.symlinkSync(path.join(root, 'real-mise'), path.join(bin, 'mise'))
  // A dangling link would make a write of the version record create `mise`.
  fs.symlinkSync('mise', path.join(bin, 'mise-version'))
  fs.symlinkSync(target, path.join(bin, 'SHASUMS256-2026.1.0.txt'))
  checkRestoredBin(bin, 'linux')
  assert.deepEqual(fs.readdirSync(bin), [])
  assert.equal(fs.readFileSync(target, 'utf8'), 'other')
  assert.equal(fs.readFileSync(path.join(root, 'real-mise'), 'utf8'), 'genuine')
})

test('removes a FIFO at a managed name without opening it', { skip: !posix }, () => {
  const { bin } = binWith()
  execFileSync('mkfifo', [path.join(bin, 'mise-version')])
  execFileSync('mkfifo', [path.join(bin, 'mise')])
  checkRestoredBin(bin, 'linux')
  assert.deepEqual(fs.readdirSync(bin), [])
})

test('removes directories and oversized files at managed names', () => {
  const { bin } = binWith({
    'mise-version': 'x'.repeat(65),
    'SHASUMS256-2026.1.0.txt.minisig': 'x'.repeat(16 * 1024 + 1)
  })
  fs.mkdirSync(path.join(bin, 'SHASUMS256-2026.1.0.txt', 'nested'), {
    recursive: true
  })
  checkRestoredBin(bin, 'linux')
  assert.deepEqual(fs.readdirSync(bin), [])
})

test('leaves names the action does not manage alone', { skip: !posix }, () => {
  const { root, bin } = binWith({ 'my-tool': 'runner file' })
  fs.symlinkSync(root, path.join(bin, 'my-link'))
  fs.mkdirSync(path.join(bin, 'my-dir'))
  checkRestoredBin(bin, 'linux')
  assert.deepEqual(fs.readdirSync(bin).sort(), ['my-dir', 'my-link', 'my-tool'])
})

test('on Windows removes every other mise.* beside mise.exe', () => {
  const { bin } = binWith({
    'mise.exe': 'binary',
    'mise-shim.exe': 'shim',
    'mise.com': 'stray',
    'MISE.CMD': 'stray',
    'mise.ps1': 'stray',
    'mise-version': '2026.1.0',
    'other.exe': 'runner file'
  })
  // Windows' names are case-insensitive; this checks only the names.
  fs.writeFileSync(path.join(bin, 'mise'), 'stray')
  checkRestoredBin(bin, 'win32')
  assert.deepEqual(fs.readdirSync(bin).sort(), [
    'mise-shim.exe',
    'mise-version',
    'mise.exe',
    'other.exe'
  ])
})

test('names mise.exe case-insensitively on Windows only', () => {
  assert.equal(isStrayWindowsMise('MISE.EXE'), false)
  assert.equal(isStrayWindowsMise('Mise.Com'), true)
  assert.equal(isStrayWindowsMise('mise-shim.exe'), false)
  assert.equal(managedLimit('MISE.EXE', 'win32'), 1024 * 1024 * 1024)
  assert.equal(managedLimit('mise.exe', 'linux'), undefined)
  assert.equal(managedLimit('mise-shim.exe', 'linux'), undefined)
})

test('uses the same checksum limits as the reader', () => {
  assert.equal(BIN_MAX_SHASUMS, MAX_SHASUMS_BYTES)
  assert.equal(BIN_MAX_MINISIG, MAX_MINISIG_BYTES)
})

test('makes a read-only bin owner-writable', { skip: !posix }, () => {
  const { bin } = binWith({ mise: 'x' })
  fs.chmodSync(bin, 0o555)
  checkRestoredBin(bin, 'linux')
  assert.equal(fs.statSync(bin).mode & 0o700, 0o700)
})

test('does nothing when bin is missing', () => {
  checkRestoredBin(path.join(tmp(), 'missing'), 'linux')
})

test('hashes only a regular file', { skip: !posix }, async () => {
  const { root, bin } = binWith({ mise: 'genuine' })
  fs.symlinkSync(path.join(bin, 'mise'), path.join(root, 'link'))
  assert.equal((await sha256RegularFile(path.join(bin, 'mise'))).length, 64)
  await assert.rejects(sha256RegularFile(path.join(root, 'link')))
  await assert.rejects(sha256RegularFile(bin))
})

test('notices a binary overwritten after it was verified', async () => {
  const { bin } = binWith({ mise: 'genuine' })
  const mise = path.join(bin, 'mise')
  const verified = await describeVerifiedFile(mise)
  assert.equal(await fileUnchanged(mise, verified), true)
  fs.writeFileSync(mise, 'replaced')
  assert.equal(await fileUnchanged(mise, verified), false)
  fs.rmSync(mise)
  assert.equal(await fileUnchanged(mise, verified), false)
})

test('notices a link swapped in even to an identical copy', { skip: !posix }, async () => {
  const { root, bin } = binWith({ mise: 'genuine' })
  const mise = path.join(bin, 'mise')
  const verified = await describeVerifiedFile(mise)
  const copy = path.join(root, 'installs', 'tool', '1.0', 'bin')
  fs.mkdirSync(copy, { recursive: true })
  fs.copyFileSync(mise, path.join(copy, 'mise'))
  fs.rmSync(bin, { recursive: true })
  fs.symlinkSync(copy, bin)
  assert.equal(await fileUnchanged(mise, verified), false)
})

test('drops a mise directory the restore turned into a link', { skip: !posix }, () => {
  const root = tmp()
  const dir = path.join(root, 'mise')
  const before = snapshotDir(dir)
  fs.mkdirSync(path.join(root, 'evil'))
  fs.symlinkSync(path.join(root, 'evil'), dir)
  const warnings = []
  assert.equal(checkRestoredDir(dir, before, w => warnings.push(w)), false)
  assert.equal(fs.existsSync(dir), false)
  assert.equal(fs.existsSync(path.join(root, 'evil')), true)
  assert.equal(warnings.length, 1)
})

test('keeps a mise directory that was already a link', { skip: !posix }, () => {
  const root = tmp()
  const dir = path.join(root, 'mise')
  fs.mkdirSync(path.join(root, 'runner-mise'))
  fs.symlinkSync(path.join(root, 'runner-mise'), dir)
  const before = snapshotDir(dir)
  assert.equal(checkRestoredDir(dir, before), true)
  assert.equal(fs.realpathSync(dir), path.join(root, 'runner-mise'))
})

test('puts back the runner link when the restore repointed it', { skip: !posix }, () => {
  const root = tmp()
  const dir = path.join(root, 'mise')
  fs.mkdirSync(path.join(root, 'runner-mise'))
  fs.mkdirSync(path.join(root, 'evil'))
  fs.symlinkSync(path.join(root, 'runner-mise'), dir)
  const before = snapshotDir(dir)
  fs.rmSync(dir)
  fs.symlinkSync(path.join(root, 'evil'), dir)
  assert.equal(checkRestoredDir(dir, before), false)
  assert.equal(fs.realpathSync(dir), path.join(root, 'runner-mise'))
})

test('accepts a real mise directory', () => {
  const root = tmp()
  const dir = path.join(root, 'mise')
  const before = snapshotDir(dir)
  fs.mkdirSync(dir)
  assert.equal(checkRestoredDir(dir, before), true)
})

function plantLink(root, dir) {
  fs.mkdirSync(path.join(root, 'evil'))
  fs.symlinkSync(path.join(root, 'evil'), dir)
}

test('restoreChecked returns the key of a clean hit', () => {
  const dir = path.join(tmp(), 'mise')
  return restoreChecked(dir, async () => {
    fs.mkdirSync(dir)
    return 'key1'
  }).then((key) => assert.equal(key, 'key1'))
})

test('restoreChecked turns a hit that planted a link into a miss', { skip: !posix }, async () => {
  const root = tmp()
  const dir = path.join(root, 'mise')
  const key = await restoreChecked(dir, async () => {
    plantLink(root, dir)
    return 'key1'
  })
  assert.equal(key, undefined)
  assert.equal(fs.existsSync(dir), false)
})

test('restoreChecked removes a link planted by a miss', { skip: !posix }, async () => {
  const root = tmp()
  const dir = path.join(root, 'mise')
  const key = await restoreChecked(dir, async () => {
    plantLink(root, dir)
    return undefined
  })
  assert.equal(key, undefined)
  assert.equal(fs.existsSync(dir), false)
})

test('restoreChecked removes a link planted before a throw and rethrows', { skip: !posix }, async () => {
  const root = tmp()
  const dir = path.join(root, 'mise')
  const boom = new Error('extract failed')
  await assert.rejects(
    restoreChecked(dir, async () => {
      plantLink(root, dir)
      throw boom
    }),
    (err) => err === boom
  )
  assert.equal(fs.existsSync(dir), false)
})

test('ensureExecutable leaves an executable file alone', async () => {
  const calls = []
  await ensureExecutable('/x/mise', 'linux', async () => {}, async (...a) => calls.push(a))
  assert.deepEqual(calls, [])
})

test('ensureExecutable sets 0755 on a file that is not executable', async () => {
  const calls = []
  await ensureExecutable(
    '/x/mise',
    'linux',
    async () => {
      throw Object.assign(new Error('EACCES'), { code: 'EACCES' })
    },
    async (...a) => calls.push(a)
  )
  assert.deepEqual(calls, [['/x/mise', 0o755]])
})

test('ensureExecutable fails when the chmod fails', async () => {
  await assert.rejects(
    ensureExecutable(
      '/x/mise',
      'linux',
      async () => {
        throw new Error('EACCES')
      },
      async () => {
        throw new Error('EPERM')
      }
    ),
    /EPERM/
  )
})

test('ensureExecutable does nothing on Windows', async () => {
  const fail = async () => {
    throw new Error('should not be called')
  }
  await ensureExecutable('C:\\mise.exe', 'win32', fail, fail)
})
