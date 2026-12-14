import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import test from 'node:test'
import {
  readCachedShasums,
  readRegularFile,
  writeCachedShasums,
  writeFileReplacing
} from '../src/shasums-cache.ts'

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'shasums-cache-'))
const sums = version =>
  `${'a'.repeat(64)}  ./mise-v${version}-linux-x64.tar.gz\n${'b'.repeat(64)}  ./mise-v${version}-linux-x64\n`
const posix = process.platform !== 'win32'
const accept = () => {}
const reject = () => {
  throw new Error('bad signature')
}

test('returns checksums written by an earlier run once they verify', () => {
  const dir = tmp()
  writeCachedShasums(dir, '2026.1.0', sums('2026.1.0'), 'sig')
  let seen
  const got = readCachedShasums(dir, '2026.1.0', (shasums, minisig) => {
    seen = [shasums, minisig]
  })
  assert.equal(got, sums('2026.1.0'))
  assert.deepEqual(seen, [sums('2026.1.0'), 'sig'])
})

test('ignores cached checksums whose signature no longer verifies', () => {
  const dir = tmp()
  writeCachedShasums(dir, '2026.1.0', 'tampered', 'sig')
  assert.equal(readCachedShasums(dir, '2026.1.0', reject), undefined)
})

test('has nothing for a version that was never saved', () => {
  const dir = tmp()
  writeCachedShasums(dir, '2026.1.0', 'abc', 'sig')
  assert.equal(readCachedShasums(dir, '2026.1.1', accept), undefined)
})

test('has nothing when the directory does not exist', () => {
  assert.equal(
    readCachedShasums(path.join(tmp(), 'missing'), '2026.1.0', accept),
    undefined
  )
})

test('ignores a correctly signed list for another release', () => {
  const dir = tmp()
  writeCachedShasums(dir, '2026.1.0', sums('2025.12.0'), 'sig')
  assert.equal(readCachedShasums(dir, '2026.1.0', accept), undefined)
})

test('does not read cached checksums through a link', { skip: !posix }, () => {
  const dir = tmp()
  const elsewhere = tmp()
  writeCachedShasums(elsewhere, '2026.1.0', sums('2026.1.0'), 'sig')
  for (const name of ['SHASUMS256-2026.1.0.txt', 'SHASUMS256-2026.1.0.txt.minisig']) {
    fs.symlinkSync(path.join(elsewhere, name), path.join(dir, name))
  }
  assert.equal(readCachedShasums(dir, '2026.1.0', accept), undefined)
})

test('does not read an oversized signature', () => {
  const dir = tmp()
  writeCachedShasums(dir, '2026.1.0', sums('2026.1.0'), 'x'.repeat(16 * 1024 + 1))
  let called = false
  const got = readCachedShasums(dir, '2026.1.0', () => {
    called = true
  })
  assert.equal(got, undefined)
  assert.equal(called, false)
})

test('replaces a link at the destination instead of writing through it', { skip: !posix }, () => {
  const dir = tmp()
  const mise = path.join(dir, 'mise')
  fs.writeFileSync(mise, 'verified binary')
  fs.symlinkSync('mise', path.join(dir, 'mise-version'))
  writeFileReplacing(path.join(dir, 'mise-version'), '2026.1.0')
  assert.equal(fs.readFileSync(mise, 'utf8'), 'verified binary')
  assert.equal(fs.lstatSync(path.join(dir, 'mise-version')).isFile(), true)
  assert.equal(fs.readFileSync(path.join(dir, 'mise-version'), 'utf8'), '2026.1.0')
  assert.deepEqual(fs.readdirSync(dir).sort(), ['mise', 'mise-version'])

  const target = path.join(dir, 'target')
  fs.writeFileSync(target, 'other')
  fs.symlinkSync(target, path.join(dir, 'SHASUMS256-2026.1.0.txt'))
  writeCachedShasums(dir, '2026.1.0', sums('2026.1.0'), 'sig')
  assert.equal(fs.readFileSync(target, 'utf8'), 'other')
})

test('reads nothing but a small regular file', { skip: !posix }, () => {
  const dir = tmp()
  const fifo = path.join(dir, 'fifo')
  execFileSync('mkfifo', [fifo])
  assert.equal(readRegularFile(fifo, 64), undefined)
  assert.equal(readRegularFile(dir, 64), undefined)
  fs.writeFileSync(path.join(dir, 'big'), 'x'.repeat(65))
  assert.equal(readRegularFile(path.join(dir, 'big'), 64), undefined)
  fs.writeFileSync(path.join(dir, 'small'), '2026.1.0')
  assert.equal(readRegularFile(path.join(dir, 'small'), 64), '2026.1.0')
  fs.symlinkSync(path.join(dir, 'small'), path.join(dir, 'link'))
  assert.equal(readRegularFile(path.join(dir, 'link'), 64), undefined)
})
