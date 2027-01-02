import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import test from 'node:test'
import { setupGitHubToken, takeActionTokens } from '../src/github-token.ts'

const cases = [
  { name: 'default keeps the input token local', input: 'action-token' },
  {
    name: 'false keeps the input token local',
    input: 'action-token',
    persist: 'false'
  },
  {
    name: 'FALSE keeps the input token local',
    input: 'action-token',
    persist: 'FALSE'
  },
  {
    name: 'true persists the input token',
    input: 'action-token',
    persist: 'true',
    exported: 'action-token'
  },
  {
    name: 'TRUE persists the input token',
    input: 'action-token',
    persist: 'TRUE',
    exported: 'action-token'
  },
  {
    name: 'a separate token is persisted without replacing the action token',
    input: 'action-token',
    persist: 'read-only-token',
    exported: 'read-only-token'
  },
  {
    name: 'an existing environment token wins and stays local by default',
    input: 'action-token',
    existing: 'env-token'
  },
  {
    name: 'true persists the existing environment token',
    input: 'action-token',
    existing: 'env-token',
    persist: 'true',
    exported: 'env-token'
  },
  {
    name: 'a separate token is persisted without replacing an environment token',
    input: 'action-token',
    existing: 'env-token',
    persist: 'read-only-token',
    exported: 'read-only-token'
  },
  {
    name: 'an empty environment token falls back to the input',
    input: 'action-token',
    existing: ''
  },
  { name: 'missing credentials remain unset' },
  { name: 'true with no credential exports nothing', persist: 'true' },
  {
    name: 'a persistence-only token is not used by this action',
    persist: 'read-only-token',
    exported: 'read-only-token'
  }
]

const serverCases = [
  { name: 'no server token leaves the enterprise token unset' },
  {
    name: 'the server token stays local by default',
    server: 'server-token',
    used: 'server-token'
  },
  {
    name: 'true persists the server token',
    server: 'server-token',
    persist: 'true',
    used: 'server-token',
    exported: true
  },
  {
    name: 'a separate persisted token does not persist the server token',
    server: 'server-token',
    persist: 'read-only-token',
    used: 'server-token'
  },
  {
    name: 'an existing enterprise token wins over the server token',
    server: 'server-token',
    existing: 'env-token',
    used: 'env-token'
  }
]

for (const entry of serverCases) {
  test(entry.name, t => {
    const keys = [
      'GITHUB_ENV',
      'INPUT_GITHUB_TOKEN',
      'INPUT_GITHUB_SERVER_TOKEN',
      'INPUT_PERSIST_GITHUB_TOKEN',
      'MISE_GITHUB_TOKEN',
      'MISE_GITHUB_ENTERPRISE_TOKEN'
    ]
    const previous = Object.fromEntries(
      keys.map(key => [key, process.env[key]])
    )
    const dir = mkdtempSync(join(tmpdir(), 'mise-action-server-token-'))
    t.after(() => {
      for (const key of keys) {
        if (previous[key] === undefined) delete process.env[key]
        else process.env[key] = previous[key]
      }
      rmSync(dir, { recursive: true, force: true })
    })

    const envFile = join(dir, 'env')
    writeFileSync(envFile, '')
    for (const key of keys) delete process.env[key]
    process.env.GITHUB_ENV = envFile
    process.env.INPUT_GITHUB_SERVER_TOKEN = entry.server || ''
    process.env.INPUT_PERSIST_GITHUB_TOKEN = entry.persist || ''
    if (entry.existing) {
      process.env.MISE_GITHUB_ENTERPRISE_TOKEN = entry.existing
    }

    setupGitHubToken()

    assert.equal(process.env.MISE_GITHUB_ENTERPRISE_TOKEN, entry.used)
    // The server token must never become the github.com token.
    assert.equal(process.env.MISE_GITHUB_TOKEN, undefined)
    const exported = readFileSync(envFile, 'utf8')
    assert.equal(
      exported.includes('MISE_GITHUB_ENTERPRISE_TOKEN<<'),
      !!entry.exported
    )
  })
}

const fallbackCases = [
  {
    name: 'a GHES token in the fallback variables is not left for github.com',
    token: 'server-token',
    kept: undefined
  },
  {
    name: 'the job token is dropped when the server token is overridden',
    token: 'job-token',
    kept: undefined
  },
  {
    name: 'an unrelated fallback token is kept',
    token: 'dotcom-token',
    kept: 'dotcom-token'
  },
  {
    name: 'github.com keeps the fallback variables',
    url: 'https://github.com',
    token: 'server-token',
    kept: 'server-token'
  }
]

for (const entry of fallbackCases) {
  test(entry.name, t => {
    const keys = [
      'GITHUB_SERVER_URL',
      'GITHUB_TOKEN',
      'GITHUB_API_TOKEN',
      'INPUT_GITHUB_TOKEN',
      'INPUT_GITHUB_SERVER_TOKEN',
      'INPUT_GITHUB_JOB_TOKEN',
      'INPUT_PERSIST_GITHUB_TOKEN',
      'MISE_GITHUB_TOKEN',
      'MISE_GITHUB_ENTERPRISE_TOKEN'
    ]
    const previous = Object.fromEntries(
      keys.map(key => [key, process.env[key]])
    )
    t.after(() => {
      for (const key of keys) {
        if (previous[key] === undefined) delete process.env[key]
        else process.env[key] = previous[key]
      }
    })

    for (const key of keys) delete process.env[key]
    process.env.GITHUB_SERVER_URL = entry.url || 'https://ghes.example.com'
    process.env.INPUT_GITHUB_SERVER_TOKEN = 'server-token'
    process.env.INPUT_GITHUB_JOB_TOKEN = 'job-token'
    process.env.GITHUB_TOKEN = entry.token
    process.env.GITHUB_API_TOKEN = entry.token

    setupGitHubToken()

    assert.equal(process.env.GITHUB_TOKEN, entry.kept)
    assert.equal(process.env.GITHUB_API_TOKEN, entry.kept)
    // Child processes must not inherit the job token from the input.
    assert.equal(process.env.INPUT_GITHUB_JOB_TOKEN, undefined)
  })
}

for (const entry of cases) {
  test(entry.name, t => {
    const keys = [
      'GITHUB_ENV',
      'INPUT_GITHUB_SERVER_TOKEN',
      'MISE_GITHUB_ENTERPRISE_TOKEN',
      'INPUT_GITHUB_TOKEN',
      'INPUT_PERSIST_GITHUB_TOKEN',
      'MISE_GITHUB_TOKEN',
      'GITHUB_TOKEN'
    ]
    const previous = Object.fromEntries(
      keys.map(key => [key, process.env[key]])
    )
    const dir = mkdtempSync(join(tmpdir(), 'mise-action-github-token-'))
    t.after(() => {
      for (const key of keys) {
        if (previous[key] === undefined) delete process.env[key]
        else process.env[key] = previous[key]
      }
      rmSync(dir, { recursive: true, force: true })
    })

    const envFile = join(dir, 'env')
    writeFileSync(envFile, '')
    delete process.env.INPUT_GITHUB_SERVER_TOKEN
    delete process.env.MISE_GITHUB_ENTERPRISE_TOKEN
    process.env.GITHUB_ENV = envFile
    process.env.INPUT_GITHUB_TOKEN = entry.input || ''
    process.env.INPUT_PERSIST_GITHUB_TOKEN = entry.persist || ''
    process.env.GITHUB_TOKEN = 'unrelated-token'
    if (entry.existing === undefined) delete process.env.MISE_GITHUB_TOKEN
    else process.env.MISE_GITHUB_TOKEN = entry.existing

    setupGitHubToken()

    const actionToken = entry.existing || entry.input
    assert.equal(process.env.MISE_GITHUB_TOKEN, actionToken)
    assert.equal(process.env.GITHUB_TOKEN, 'unrelated-token')
    // Verify that child processes used to install tools inherit the action
    // credential, including when a different token is persisted for later.
    const childToken = execFileSync(
      process.execPath,
      ['-e', 'process.stdout.write(process.env.MISE_GITHUB_TOKEN || "")'],
      { encoding: 'utf8' }
    )
    assert.equal(childToken, actionToken || '')

    const exported = readFileSync(envFile, 'utf8')
    if (entry.exported) {
      assert.match(exported, /^MISE_GITHUB_TOKEN<</)
      assert.equal(exported.trimEnd().split('\n')[1], entry.exported)
      if (actionToken !== entry.exported && actionToken) {
        assert.ok(!exported.includes(actionToken))
      }
    } else {
      assert.equal(exported, '')
    }
  })
}

test('the token inputs are read once and kept from child processes', t => {
  const keys = [
    'GITHUB_ENV',
    'GITHUB_SERVER_URL',
    'INPUT_GITHUB_TOKEN',
    'INPUT_GITHUB_SERVER_TOKEN',
    'INPUT_GITHUB_JOB_TOKEN',
    'INPUT_PERSIST_GITHUB_TOKEN',
    'MISE_GITHUB_TOKEN',
    'MISE_GITHUB_ENTERPRISE_TOKEN'
  ]
  const previous = Object.fromEntries(keys.map(key => [key, process.env[key]]))
  t.after(() => {
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key]
      else process.env[key] = previous[key]
    }
  })

  for (const key of keys) delete process.env[key]
  process.env.GITHUB_SERVER_URL = 'https://ghes.example.com'
  process.env.INPUT_GITHUB_TOKEN = 'action-token'
  process.env.INPUT_GITHUB_SERVER_TOKEN = 'server-token'
  process.env.INPUT_GITHUB_JOB_TOKEN = 'job-token'

  const tokens = takeActionTokens()
  assert.deepEqual(tokens, {
    jobToken: 'job-token',
    githubToken: 'action-token',
    serverToken: 'server-token'
  })
  const childEnv = JSON.parse(
    execFileSync(
      process.execPath,
      ['-e', 'process.stdout.write(JSON.stringify(process.env))'],
      { encoding: 'utf8' }
    )
  )
  for (const key of [
    'INPUT_GITHUB_TOKEN',
    'INPUT_GITHUB_SERVER_TOKEN',
    'INPUT_GITHUB_JOB_TOKEN'
  ]) {
    assert.equal(childEnv[key], undefined, key)
  }

  // The values taken earlier still authenticate the action.
  setupGitHubToken(tokens)
  assert.equal(process.env.MISE_GITHUB_TOKEN, 'action-token')
  assert.equal(process.env.MISE_GITHUB_ENTERPRISE_TOKEN, 'server-token')
})

test('only upgrade setup drops the job OIDC credentials before install', t => {
  const previous = process.env
  t.after(() => { process.env = previous })
  process.env = {
    ACTIONS_ID_TOKEN_REQUEST_URL: 'url',
    ACTIONS_ID_TOKEN_REQUEST_TOKEN: 'token'
  }
  takeActionTokens()
  assert.equal(process.env.ACTIONS_ID_TOKEN_REQUEST_URL, 'url')
  assert.equal(process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN, 'token')
  process.env.MISE_ACTION_UPGRADE = '1'
  takeActionTokens()
  assert.equal(process.env.ACTIONS_ID_TOKEN_REQUEST_URL, undefined)
  assert.equal(process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN, undefined)
})
