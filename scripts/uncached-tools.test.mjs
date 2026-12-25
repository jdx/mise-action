import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import {
  installedTools,
  readInstalledTools,
  recordInstalledTools,
  uncachedToolsWarning
} from '../src/uncached-tools.ts'

function tmp(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'uncached-tools-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  return dir
}

function install(dataDir, dir, version, short) {
  const tool = path.join(dataDir, 'installs', dir)
  fs.mkdirSync(path.join(tool, version), { recursive: true })
  if (short) {
    fs.writeFileSync(
      path.join(tool, '.mise.backend.toml'),
      `short = "${short}"\nfull = "${short}"\nexplicit_backend = true`
    )
  }
}

test('lists installed versions by the name mise.toml uses', t => {
  const data = tmp(t)
  install(data, 'node', '24.1.0')
  install(data, 'npm-cowsay', '1.6.0', 'npm:cowsay')
  assert.deepEqual(installedTools(data), ['node@24.1.0', 'npm:cowsay@1.6.0'])
})

test('ignores version links, manifests and hidden directories', t => {
  const data = tmp(t)
  install(data, 'node', '24.1.0')
  const tool = path.join(data, 'installs', 'node')
  fs.symlinkSync(path.join(tool, '24.1.0'), path.join(tool, '24'), 'junction')
  // mise writes a file instead of a link on Windows.
  fs.writeFileSync(path.join(tool, 'latest'), './24.1.0')
  fs.mkdirSync(path.join(tool, '.tmp'))
  fs.writeFileSync(path.join(data, 'installs', '.mise-installs.toml'), '')
  assert.deepEqual(installedTools(data), ['node@24.1.0'])
})

test('a data directory without installs has no tools', t => {
  assert.deepEqual(installedTools(path.join(tmp(t), 'missing')), [])
})

test('records tools per data directory', t => {
  const temp = tmp(t)
  recordInstalledTools(temp, '/a', ['node@24.1.0'])
  recordInstalledTools(temp, '/b', ['bun@1.3.0'])
  // A later use of the action in the same job replaces what the first saw.
  recordInstalledTools(temp, '/a', ['node@24.1.0', 'jq@1.8.1'])
  assert.deepEqual(readInstalledTools(temp, '/a'), ['node@24.1.0', 'jq@1.8.1'])
  assert.deepEqual(readInstalledTools(temp, '/b'), ['bun@1.3.0'])
  assert.equal(readInstalledTools(temp, '/c'), undefined)
})

test('an unreadable record counts as no record', t => {
  const temp = tmp(t)
  recordInstalledTools(temp, '/a', ['node@24.1.0'])
  const [file] = fs.readdirSync(temp)
  for (const body of ['{', 'null', '{"/a":"node"}', '{"/a":[1]}']) {
    fs.writeFileSync(path.join(temp, file), body)
    assert.equal(readInstalledTools(temp, '/a'), undefined, body)
  }
})

test('warns about tools installed after the cache was saved', () => {
  const warning = uncachedToolsWarning(
    ['npm:semver@5.7.1'],
    ['npm:cowsay@1.6.0', 'npm:semver@5.7.1'],
    'npm:semver'
  )
  assert.match(warning, /npm:cowsay@1\.6\.0/)
  assert.doesNotMatch(warning, /npm:semver/)
  assert.match(warning, /MISE_TASK_RUN_AUTO_INSTALL=false/)
})

test('does not suggest narrowing a full install to the missing tool', () => {
  const warning = uncachedToolsWarning([], ['npm:mkdirp@1.0.4'], '')
  assert.match(warning, /npm:mkdirp@1\.0\.4/)
  assert.doesNotMatch(warning, /Add them to `install_args`/)
})

test('does not suggest install_args with bootstrap', () => {
  const warning = uncachedToolsWarning([], ['npm:mkdirp@1.0.4'], undefined)
  assert.doesNotMatch(warning, /install_args/)
  assert.match(warning, /cache_save_post/)
})

test('shortens a long list', () => {
  const tools = Array.from({ length: 12 }, (_, i) => `tool${i}@1`)
  assert.match(uncachedToolsWarning([], tools, ''), /tool9@1 and 2 more\./)
})

test('does not warn when nothing was installed later', () => {
  assert.equal(uncachedToolsWarning(['a@1'], ['a@1'], 'a'), undefined)
  assert.equal(uncachedToolsWarning(['a@1', 'b@1'], ['a@1'], 'a'), undefined)
})
