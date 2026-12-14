import assert from 'node:assert/strict'
import test from 'node:test'
import { cachedMiseUpdateReason, checkUnpinnedFloor, isOlderThan, parseMinVersion, UNPINNED_MISE_FLOOR } from '../src/min-version.ts'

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

test('the unpinned floor is the first mise with the global --locked flag', () => {
  assert.equal(UNPINNED_MISE_FLOOR, '2025.11.11')
})

test('an unpinned release older than the floor fails', () => {
  assert.throws(() => checkUnpinnedFloor('2024.1.0'), err => {
    assert.match(err.message, /selected mise 2024\.1\.0, which is older than 2025\.11\.11/)
    assert.match(err.message, /`version`/)
    return true
  })
  assert.throws(() => checkUnpinnedFloor('2025.11.10'), /older than 2025\.11\.11/)
  checkUnpinnedFloor('2025.11.11')
  checkUnpinnedFloor('2026.12.5')
})

test('a cached mise is updated when below min_version or the unpinned floor', () => {
  assert.equal(cachedMiseUpdateReason('2026.12.5', ''), undefined)
  assert.equal(cachedMiseUpdateReason('2025.11.11', ''), undefined)
  assert.match(cachedMiseUpdateReason('2025.8.16', ''), /older than 2025\.11\.11/)
  assert.match(cachedMiseUpdateReason('2026.1.0', '2026.12.0'), /older than min_version 2026\.12\.0/)
  assert.match(cachedMiseUpdateReason('2025.8.16', '2026.12.0'), /min_version/)
  assert.equal(cachedMiseUpdateReason('2026.12.0', '2026.12.0'), undefined)
})
