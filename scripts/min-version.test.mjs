import assert from 'node:assert/strict'
import test from 'node:test'
import { isOlderThan, parseMinVersion } from '../src/min-version.ts'

test('parses an empty input as unset', () => {
  assert.equal(parseMinVersion(''), '')
  assert.equal(parseMinVersion('  '), '')
})

test('accepts a version with or without a leading v', () => {
  assert.equal(parseMinVersion('2026.12.0'), '2026.12.0')
  assert.equal(parseMinVersion(' v2026.12.0 '), '2026.12.0')
})

test('rejects values that are not a mise version', () => {
  assert.throws(() => parseMinVersion('latest'), /min_version must be/)
  assert.throws(() => parseMinVersion('2026.12'), /min_version must be/)
  assert.throws(() => parseMinVersion('>=2026.12.0'), /min_version must be/)
})

test('compares each part numerically', () => {
  assert.equal(isOlderThan('2026.11.15', '2026.12.0'), true)
  assert.equal(isOlderThan('2026.9.7', '2026.10.0'), true)
  assert.equal(isOlderThan('2025.12.9', '2026.1.0'), true)
  assert.equal(isOlderThan('2026.12.0', '2026.12.0'), false)
  assert.equal(isOlderThan('2026.12.1', '2026.12.0'), false)
  assert.equal(isOlderThan('2026.10.0', '2026.9.7'), false)
})

test('treats an unparseable version as older', () => {
  assert.equal(isOlderThan('', '2026.12.0'), true)
  assert.equal(isOlderThan('garbage', '2026.12.0'), true)
})
