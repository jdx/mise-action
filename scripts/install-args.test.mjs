import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildInstallCommand,
  installArgsCacheInput
} from '../src/install-args.ts'

test('adds monorepo and locked flags without disturbing install args', () => {
  assert.equal(
    buildInstallCommand('bun', true, true),
    'install --locked --monorepo bun'
  )
})

test('does not duplicate flags already passed explicitly', () => {
  assert.equal(
    buildInstallCommand(' --locked --monorepo bun ', true, true),
    'install --locked --monorepo bun'
  )
})

test('leaves monorepo disabled when opted out', () => {
  assert.equal(buildInstallCommand('bun', false, false), 'install bun')
})

test('keeps the cache input of install args without flags', () => {
  // These are the strings hashed before flags counted, so a changed value here
  // throws away existing caches.
  assert.equal(installArgsCacheInput(''), '')
  assert.equal(installArgsCacheInput('bun'), 'bun')
  assert.equal(
    installArgsCacheInput('ripgrep node@24 bun'),
    'bun node@24 ripgrep'
  )
  assert.equal(installArgsCacheInput('node  bun'), ' bun node')
})

test('flags that change what is installed change the cache input', () => {
  const plain = installArgsCacheInput('node')
  const inputs = [
    'node --before=2026-01-01',
    'node --before=2026-02-01',
    'node --minimum-release-age 7d',
    'node --minimum-release-age 30d',
    'node --include-lazy',
    'node --some-future-flag'
  ].map(installArgsCacheInput)
  assert.equal(new Set([plain, ...inputs]).size, inputs.length + 1)
})

test('a flag without tools does not share the cache of a plain install', () => {
  assert.notEqual(installArgsCacheInput('--include-lazy'), '')
  assert.notEqual(
    installArgsCacheInput('--include-lazy'),
    installArgsCacheInput('--include-task-tools')
  )
})

test('a flag value stays with its flag', () => {
  for (const flag of ['-E', '--env', '-C', '--cd', '--shared', '--before']) {
    assert.notEqual(
      installArgsCacheInput(`${flag} bun node`),
      installArgsCacheInput(`${flag} node bun`),
      flag
    )
  }
})

test('flag order does not change the cache input', () => {
  assert.equal(
    installArgsCacheInput('--include-lazy --monorepo bun'),
    installArgsCacheInput('bun --monorepo --include-lazy')
  )
})

test('flags that install the same tools share the cache', () => {
  for (const flags of [
    '--locked',
    '--verbose',
    '-v',
    '-vv',
    '--raw',
    '--force',
    '-f',
    '--jobs=4',
    '--jobs 4',
    '-j4',
    '-j 4'
  ]) {
    assert.equal(installArgsCacheInput(flags), '', flags)
    assert.equal(installArgsCacheInput(`${flags} bun`), 'bun', flags)
    assert.equal(installArgsCacheInput(`bun ${flags}`), 'bun', flags)
  }
})
