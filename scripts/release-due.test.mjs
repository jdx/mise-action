import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('./release-due.sh', import.meta.url))
const env = {
  PATH: process.env.PATH,
  HOME: tmpdir(),
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_CONFIG_SYSTEM: '/dev/null',
  GIT_AUTHOR_NAME: 'test',
  GIT_AUTHOR_EMAIL: 'test@example.com',
  GIT_COMMITTER_NAME: 'test',
  GIT_COMMITTER_EMAIL: 'test@example.com'
}

// A repository with a release, its major tag, and then the given commits.
function due(...messages) {
  const cwd = mkdtempSync(join(tmpdir(), 'release-due-'))
  const git = (...args) =>
    execFileSync('git', args, { cwd, env, stdio: ['ignore', 'pipe', 'pipe'] })
  try {
    git('init', '-q')
    git('commit', '-q', '--allow-empty', '-m', 'feat: released already')
    git('tag', 'v5.9.0')
    git('tag', 'v5')
    for (const message of messages)
      git('commit', '-q', '--allow-empty', '-m', message)
    return execFileSync(script, {
      cwd,
      env,
      stdio: ['ignore', 'pipe', 'pipe']
    })
      .toString()
      .trim()
  } finally {
    rmSync(cwd, { recursive: true, force: true })
  }
}

const skip = process.platform !== 'linux' && 'needs grep -P'

for (const message of [
  'feat: x',
  'feat(deps): x',
  'fix: x',
  'fix(cache): x',
  'fix(cicd): x',
  'fix(ci-cache): x',
  'fix(ci2): x',
  'perf: x',
  'perf(cache): x',
  'revert: x',
  'security: x',
  'fix(deps)!: x',
  'chore!: x',
  'refactor(cache)!: x',
  'chore: x\n\nBREAKING CHANGE: y',
  'chore: x\n\nBREAKING-CHANGE: y'
])
  test(`releases for ${JSON.stringify(message)}`, { skip }, () => {
    assert.equal(due('docs: before', message, 'chore: after'), 'true')
  })

for (const message of [
  'fix(deps): x',
  'fix(deps-dev): x',
  'fix(ci): x',
  'chore: x',
  'ci(release): x',
  'docs: x\n\nfeat: not a subject',
  'feature: x'
])
  test(`waits for ${JSON.stringify(message)}`, { skip }, () => {
    assert.equal(due(message), 'false')
  })

test('waits when nothing was merged', { skip }, () => {
  assert.equal(due(), 'false')
})
