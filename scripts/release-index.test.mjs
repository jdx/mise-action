import assert from 'node:assert/strict'
import test from 'node:test'
import { parseVersionFile, selectMiseRelease } from '../src/release-index.ts'

const cutoff = new Date('2026-09-28T00:00:00Z')
const at = Math.floor(cutoff.getTime() / 1000)

test('filters publication age inclusively, then orders mise versions numerically', () => {
  const index = `v2026.9.9\t${at}\nv2026.9.11\t${at + 1}\nv2026.9.10\t${at - 100}\nv2026.8.99\t${at}\n`
  assert.deepEqual(selectMiseRelease(index, cutoff), { version: '2026.9.10', publishedAt: at - 100 })
  assert.equal(selectMiseRelease(`v2026.9.11\t${at}\r\n`, cutoff).version, '2026.9.11')
})

test('returns no release for an empty index or an unsatisfied cutoff', () => {
  assert.equal(selectMiseRelease('\n', cutoff), undefined)
  assert.equal(selectMiseRelease(`v2026.9.11\t${at + 1}`, cutoff), undefined)
})

test('rejects malformed metadata even after a valid eligible release', () => {
  for (const invalid of ['<html>error</html>', 'v2026.9.16\tnope', 'v2026.9.16\t-1', 'v2026.9.16\t1700000000\textra', 'v2026.9.16-rc1\t1700000000', 'v2026.9.16\t9999999999999999999', 'v9999999999999999999.1.0\t1700000000']) {
    assert.throws(() => selectMiseRelease(`v2026.1.0\t1700000000\n${invalid}`, cutoff), /Invalid mise release index row/)
  }
  assert.throws(() => selectMiseRelease('', new Date(NaN)), /Invalid minimum release age cutoff/)
})

test('rejects a row whose timestamp is not exactly ten digits', () => {
  // A row cut off inside its timestamp reads as a date decades ago.
  for (const invalid of ['v2026.12.5\t179679435', 'v2026.12.5\t1', 'v2026.12.5\t0796794350', 'v2026.12.5\t17967943500']) {
    assert.throws(() => selectMiseRelease(`v2026.1.0\t1700000000\n${invalid}`, cutoff), /Invalid mise release index row/)
  }
})

test('rejects a row whose version has leading zeros', () => {
  for (const invalid of ['v2026.09.1\t1700000000', 'v02026.9.1\t1700000000', 'v2026.9.01\t1700000000']) {
    assert.throws(() => selectMiseRelease(invalid, cutoff), /Invalid mise release index row/)
  }
  assert.equal(selectMiseRelease('v2026.10.0\t1700000000', cutoff).version, '2026.10.0')
})

test('parses the VERSION file strictly', () => {
  assert.equal(parseVersionFile('2026.12.5'), '2026.12.5')
  assert.equal(parseVersionFile('v2026.12.5\n'), '2026.12.5')
  assert.equal(parseVersionFile('2026.12.0'), '2026.12.0')
  for (const invalid of ['', '1\n::stop-commands::x\n1', '2026.12.5\nextra', '../../x/2026.12.5', '2026.12', '2026.12.5.1', '2026.012.5', 'vv2026.12.5', '2026.12.5-rc1', ' 2026.12.5 x', '99999999999999999999.1.0']) {
    assert.throws(() => parseVersionFile(invalid), err => {
      assert.match(err.message, /VERSION is not a mise version/)
      // The body is not echoed, so it cannot inject workflow commands.
      assert.ok(!err.message.includes('::'))
      assert.ok(!err.message.includes('..'))
      return true
    })
  }
})
