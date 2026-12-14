import assert from 'node:assert/strict'
import test from 'node:test'
import { mayInstallWithoutSignedChecksums, miseReleasePredatesMinisign } from '../src/release-index.ts'

test('only releases before 2024.12.24 predate minisign', () => {
  for (const v of ['2024.1.0', 'v2024.12.23', '2024.11.40', '2023.8.0']) {
    assert.equal(miseReleasePredatesMinisign(v), true, v)
  }
  for (const v of ['2024.12.24', '2024.12.25', '2025.1.0', '2026.12.5']) {
    assert.equal(miseReleasePredatesMinisign(v), false, v)
  }
})

test('a version that is not exactly three numbers is not exempt', () => {
  // A patch of 230 is newer than 24, not patch 23 followed by junk.
  for (const v of ['2024.12.230', '2024.12.2x', '2024.1.0-rc1', '2024.1', '2024.01.0', '', 'latest', '2024.1.0\n::x::']) {
    assert.equal(miseReleasePredatesMinisign(v), false, JSON.stringify(v))
  }
})

test('unsigned checksums are allowed only for a pinned pre-minisign version', () => {
  assert.equal(mayInstallWithoutSignedChecksums('2024.1.0', '2024.1.0'), true)
  assert.equal(mayInstallWithoutSignedChecksums('2024.1.0', 'v2024.1.0'), true)
  // Unpinned: the version came from the release index.
  assert.equal(mayInstallWithoutSignedChecksums('2024.1.0', ''), false)
  // Pinned to something else than what is being verified.
  assert.equal(mayInstallWithoutSignedChecksums('2024.1.0', '2026.12.5'), false)
  assert.equal(mayInstallWithoutSignedChecksums('2026.12.5', '2026.12.5'), false)
  assert.equal(mayInstallWithoutSignedChecksums('2024.12.230', '2024.12.230'), false)
})
