import assert from 'node:assert/strict'
import * as fs from 'node:fs'
import * as os from 'node:os'
import * as path from 'node:path'
import test from 'node:test'
import { configMinVersion, dirsUpTo } from '../src/min-version.ts'

function workspace(t, files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'config-min-version-'))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))
  for (const [name, content] of Object.entries(files)) {
    const file = path.join(root, name)
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file, content)
  }
  return root
}

const min = version => `min_version = "${version}"\n`

test('reads min_version from mise.toml', t => {
  const root = workspace(t, { 'mise.toml': min('2026.12.22') })
  assert.deepEqual(configMinVersion(root, root), {
    version: '2026.12.22',
    file: path.join(root, 'mise.toml')
  })
})

test('takes a version without its last part, as mise does', t => {
  const root = workspace(t, { 'mise.toml': min('2026.11') })
  assert.equal(configMinVersion(root, root).version, '2026.11.0')
})

test('is unset without a config or a min_version', t => {
  const root = workspace(t, { 'sub/mise.toml': '[tools]\nnode = "24"\n' })
  assert.equal(configMinVersion(root, root), undefined)
  assert.equal(configMinVersion(path.join(root, 'sub'), root), undefined)
})

test('takes hard from a table, and not soft', t => {
  const root = workspace(t, {
    'a/mise.toml': 'min_version = { hard = "2026.11.0", soft = "2026.12.0" }\n',
    'b/mise.toml': '[min_version]\nhard = "2026.10.0"\n',
    'c/mise.toml': 'min_version = { soft = "2026.12.0" }\n'
  })
  assert.equal(configMinVersion(path.join(root, 'a'), root).version, '2026.11.0')
  assert.equal(configMinVersion(path.join(root, 'b'), root).version, '2026.10.0')
  assert.equal(configMinVersion(path.join(root, 'c'), root), undefined)
})

test('takes the newest of the directory and its parents, not beyond the workspace', t => {
  const root = workspace(t, {
    'mise.toml': min('2026.12.20'),
    'repo/.config/mise/config.toml': min('2026.12.9'),
    'repo/app/.mise.toml': min('2026.12.1')
  })
  const app = path.join(root, 'repo/app')
  assert.equal(configMinVersion(app, path.join(root, 'repo')).version, '2026.12.9')
  assert.equal(configMinVersion(app, root).version, '2026.12.20')
})

test('reads only the working directory when it is outside the workspace', t => {
  const root = workspace(t, {
    'mise.toml': min('2026.12.20'),
    'other/mise.toml': min('2026.12.1')
  })
  const other = path.join(root, 'other')
  assert.equal(configMinVersion(other, path.join(root, 'repo')).version, '2026.12.1')
})

test('reads environment configs only for the environments in use', t => {
  const root = workspace(t, {
    'mise.toml': min('2026.12.1'),
    'mise.ci.toml': min('2026.12.2'),
    'mise.prod.local.toml': min('2026.12.3')
  })
  assert.equal(configMinVersion(root, root).version, '2026.12.1')
  assert.equal(configMinVersion(root, root, 'ci').version, '2026.12.2')
  assert.equal(configMinVersion(root, root, 'ci, prod').version, '2026.12.3')
})

test('leaves what it cannot read to mise', t => {
  const root = workspace(t, {
    'a/mise.toml': 'min_version = [',
    'b/mise.toml': min('latest'),
    'c/mise.toml': 'min_version = 2026\n',
    'd/mise.toml': `min_version = """\n2026.12.0"""\n[tools]\n`,
    'e/mise.toml': `note = '''\nmin_version = "2026.12.0"\n'''\n`
  })
  for (const dir of ['a', 'b', 'c', 'e']) {
    assert.equal(configMinVersion(path.join(root, dir), root), undefined, dir)
  }
  assert.equal(configMinVersion(path.join(root, 'd'), root).version, '2026.12.0')
})

test('walks up to a workspace whose letter case differs on Windows', () => {
  assert.deepEqual(dirsUpTo('d:\\a\\Repo\\repo\\app', 'D:\\a\\repo\\repo', path.win32), ['d:\\a\\Repo\\repo\\app', 'd:\\a\\Repo\\repo'])
  assert.deepEqual(dirsUpTo('d:\\a', 'D:\\a', path.win32), ['d:\\a'])
  assert.deepEqual(dirsUpTo('C:\\other', 'D:\\a', path.win32), ['C:\\other'])
  assert.deepEqual(dirsUpTo('D:\\b', 'D:\\a', path.win32), ['D:\\b'])
})
