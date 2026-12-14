import assert from 'node:assert/strict'
import test from 'node:test'
import {
  exportMiseEnvironment,
  miseEnvForExport,
  supportsRedacted
} from '../src/env-export.ts'

/**
 * Run the export against a fake mise. `responses` maps the arguments to the
 * output, or to a function of the call number for values that change between
 * evaluations.
 */
async function run(responses, overrides = {}) {
  const events = []
  const calls = []
  const counts = new Map()
  const options = {
    runMise: async (args, env) => {
      const key = args.join(' ')
      calls.push({ args, env })
      const n = (counts.get(key) ?? 0) + 1
      counts.set(key, n)
      let response = responses[key]
      if (typeof response === 'function') response = response(n)
      if (response === undefined) return { exitCode: 2, stdout: '' }
      if (typeof response === 'string') return { exitCode: 0, stdout: response }
      return response
    },
    setSecret: value => events.push(['secret', value]),
    exportVariable: (name, value) => events.push(['export', name, value]),
    addPath: entry => events.push(['path', entry]),
    info: message => events.push(['info', message]),
    warning: message => events.push(['warning', message]),
    platform: 'linux',
    env: { PATH: '/usr/bin:/bin' },
    exportPath: true,
    persistGitHubToken: '',
    ...overrides
  }
  let error
  try {
    await exportMiseEnvironment(options)
  } catch (err) {
    error = err
  }
  const of = kind => events.filter(e => e[0] === kind).map(e => e.slice(1))
  return {
    error,
    calls,
    events,
    secrets: of('secret').map(e => e[0]),
    exported: of('export'),
    paths: of('path').map(e => e[0]),
    messages: events
      .filter(e => e[0] === 'info' || e[0] === 'warning')
      .map(e => e[1])
  }
}

const json = value => JSON.stringify(value)
const CURRENT = { version: '2026.12.5 linux-x64 (2026-12-10)' }

test('masks the exported value when it differs from the redacted one', async () => {
  let minted = 0
  const result = await run({
    ...CURRENT,
    'env --json': () => json({ TOKEN: `tok-${++minted}`, OTHER: 'plain' }),
    'env --redacted --json': () => json({ TOKEN: `tok-${++minted}` })
  })
  assert.equal(result.error, undefined)
  assert.deepEqual(result.secrets.sort(), ['tok-1', 'tok-2'])
  assert.deepEqual(result.exported, [
    ['TOKEN', 'tok-1'],
    ['OTHER', 'plain']
  ])
  // Every mask comes before the first variable is written.
  const firstExport = result.events.findIndex(e => e[0] === 'export')
  const lastSecret = result.events.findLastIndex(e => e[0] === 'secret')
  assert.ok(lastSecret < firstExport)
})

test('a failing redacted evaluation fails the export and writes nothing', async () => {
  const result = await run({
    ...CURRENT,
    'env --json': json({ DB_PASSWORD: 'hunter2', PATH: '/x/bin:/usr/bin:/bin' }),
    'env --redacted --json': { exitCode: 1, stdout: '' },
    'env --paths': '/x/bin\n'
  })
  assert.match(result.error.message, /mise env --redacted --json failed/)
  assert.deepEqual(result.exported, [])
  assert.deepEqual(result.paths, [])
  assert.ok(!result.calls.some(c => c.args.includes('--dotenv')))
})

test('a failing or unparseable evaluation fails the export', async () => {
  for (const response of [{ exitCode: 1, stdout: '' }, 'not json', '[]']) {
    const result = await run({
      ...CURRENT,
      'env --json': response,
      'env --redacted --json': json({})
    })
    assert.ok(result.error instanceof Error)
    assert.deepEqual(result.exported, [])
    assert.ok(!result.calls.some(c => c.args.includes('--dotenv')))
  }
  const result = await run({
    ...CURRENT,
    'env --json': json({ A: 'a' }),
    'env --redacted --json': '{"A": '
  })
  assert.match(result.error.message, /did not print valid JSON/)
  assert.deepEqual(result.exported, [])
})

test('logs counts, never a name or value from mise', async () => {
  const name = 'A\n::stop-commands::x'
  const result = await run({
    ...CURRENT,
    'env --json': json({ [name]: 'v', SECRET: 's3cret' }),
    'env --redacted --json': json({ SECRET: 's3cret' })
  })
  assert.ok(result.error instanceof Error)
  assert.ok(!result.error.message.includes('stop-commands'))
  for (const message of result.messages) {
    assert.ok(!message.includes('stop-commands'), message)
    assert.ok(!message.includes('SECRET'), message)
    assert.ok(!message.includes('s3cret'), message)
  }

  const ok = await run({
    ...CURRENT,
    'env --json': json({ SECRET: 's3cret', B: 'b' }),
    'env --redacted --json': json({ SECRET: 's3cret' })
  })
  assert.deepEqual(ok.messages, ['Masked 1 redacted values', 'Exported 2 variables'])
})

test('rejects variable names that would add lines to GITHUB_ENV', async () => {
  for (const name of ['', 'A\nB', 'A\rB', 'A\0B', 'A=B', 'A<<EOF']) {
    const result = await run({
      ...CURRENT,
      'env --json': json({ GOOD: 'g', [name]: 'v' }),
      'env --redacted --json': json({})
    })
    assert.ok(result.error instanceof Error, JSON.stringify(name))
    assert.deepEqual(result.exported, [], JSON.stringify(name))
  }
})

test('decides --redacted support from the installed mise', () => {
  assert.equal(supportsRedacted('2025.8.17 linux-x64 (2025-08-20)'), false)
  assert.equal(supportsRedacted('2025.7.3'), false)
  assert.equal(supportsRedacted('2024.12.24'), false)
  assert.equal(supportsRedacted('2025.8.18 linux-x64 (2025-08-21)'), true)
  assert.equal(supportsRedacted('v2025.9.0'), true)
  assert.equal(supportsRedacted('2026.1.0'), true)
  assert.equal(supportsRedacted('something else'), true)
})

test('an older mise exports without masks and never uses --dotenv', async () => {
  const result = await run({
    version: '2025.8.17 linux-x64 (2025-08-20)',
    'env --json': json({ SECRET: 's3cret' })
  })
  assert.equal(result.error, undefined)
  assert.ok(!result.calls.some(c => c.args.includes('--redacted')))
  assert.ok(!result.calls.some(c => c.args.includes('--dotenv')))
  assert.deepEqual(result.secrets, [])
  assert.deepEqual(result.exported, [['SECRET', 's3cret']])
  assert.match(result.messages[0], /cannot report redacted values/)
})

test('a version that cannot be read counts as supporting --redacted', async () => {
  const result = await run({
    version: { exitCode: 1, stdout: '' },
    'env --json': json({ SECRET: 's3cret' }),
    'env --redacted --json': json({ SECRET: 's3cret' })
  })
  assert.equal(result.error, undefined)
  assert.deepEqual(result.secrets, ['s3cret'])
})

test('a PATH with a line break fails the export', async () => {
  for (const PATH of ['/opt/a\nartifact/bin:/usr/bin:/bin', '/opt/a\rb:/usr/bin', '/a\0b:/bin']) {
    const result = await run({
      ...CURRENT,
      'env --json': json({ A: 'a', PATH }),
      'env --redacted --json': json({}),
      'env --paths': '/opt/a\nartifact/bin\n'
    })
    assert.ok(result.error instanceof Error)
    assert.deepEqual(result.exported, [])
    assert.deepEqual(result.paths, [])
  }
})

test('the PATH is not checked or exported with export_path off', async () => {
  const result = await run(
    {
      ...CURRENT,
      'env --json': json({ A: 'a', PATH: '/opt/a\nb:/usr/bin' }),
      'env --redacted --json': json({})
    },
    { exportPath: false }
  )
  assert.equal(result.error, undefined)
  assert.deepEqual(result.exported, [['A', 'a']])
  assert.deepEqual(result.paths, [])
  assert.ok(!result.calls.some(c => c.args.includes('--paths')))
})

test('adds only reported entries that are in the computed PATH, in order', async () => {
  const result = await run({
    ...CURRENT,
    'env --json': json({
      PATH: '/mise/installs/node/bin:/home/runner/.cargo/bin:/usr/bin:/bin'
    }),
    'env --redacted --json': json({}),
    'env --paths': '/mise/installs/node/bin\nartifact/bin\n/home/runner/.cargo/bin\n'
  })
  assert.equal(result.error, undefined)
  // Each addition is prepended, so they are added last to first.
  assert.deepEqual(result.paths, [
    '/home/runner/.cargo/bin',
    '/mise/installs/node/bin'
  ])
  assert.ok(result.messages.some(m => /Skipped 1 PATH entries/.test(m)))
  assert.ok(!result.messages.some(m => m.includes('artifact')))
})

test('adds the computed entry for a reported line that normalizes to it', async () => {
  const result = await run({
    ...CURRENT,
    'env --json': json({ PATH: '/mise/installs/node//bin:/usr/bin:/bin' }),
    'env --redacted --json': json({}),
    'env --paths': '/mise/installs/node/bin\n'
  })
  assert.deepEqual(result.paths, ['/mise/installs/node//bin'])
})

test('exports both spellings that normalize alike when both are computed', async () => {
  const result = await run({
    ...CURRENT,
    'env --json': json({ PATH: '/work/bin:/work/link/../bin:/usr/bin:/bin' }),
    'env --redacted --json': json({}),
    'env --paths': '/work/bin\n/work/link/../bin\n'
  })
  assert.equal(result.error, undefined)
  assert.deepEqual(result.paths, ['/work/link/../bin', '/work/bin'])
})

test('derives the entries when mise has no --paths', async () => {
  const result = await run({
    ...CURRENT,
    'env --json': json({ PATH: '/a/bin:/b/bin:/usr/bin:/bin' }),
    'env --redacted --json': json({})
  })
  assert.equal(result.error, undefined)
  assert.deepEqual(result.paths, ['/b/bin', '/a/bin'])
})

test('lowercase path is an ordinary variable outside Windows', async () => {
  const result = await run({
    ...CURRENT,
    'env --json': json({ PATH: '/usr/bin:/bin', path: 'artifact/tools' }),
    'env --redacted --json': json({})
  })
  assert.equal(result.error, undefined)
  assert.deepEqual(result.exported, [['path', 'artifact/tools']])
  assert.deepEqual(result.paths, [])
})

test('Path is the PATH on Windows', async () => {
  const result = await run(
    {
      ...CURRENT,
      'env --json': json({ Path: 'C:\\mise\\bin;C:\\Windows' }),
      'env --redacted --json': json({})
    },
    { platform: 'win32', env: { Path: 'C:\\Windows', PATH: 'C:\\Windows' } }
  )
  assert.equal(result.error, undefined)
  assert.deepEqual(result.exported, [])
  assert.deepEqual(result.paths, ['C:\\mise\\bin'])
})

test('mise env runs without the action token unless it is persisted', async () => {
  const env = {
    PATH: '/usr/bin:/bin',
    MISE_GITHUB_TOKEN: 'action-token',
    MISE_GITHUB_ENTERPRISE_TOKEN: 'server-token',
    OTHER: 'kept'
  }
  const result = await run(
    {
      ...CURRENT,
      'env --json': json({ A: 'a', PATH: '/usr/bin:/bin' }),
      'env --redacted --json': json({}),
      'env --paths': ''
    },
    { env }
  )
  assert.ok(result.calls.length > 0)
  for (const { env: childEnv } of result.calls) {
    assert.equal(childEnv.MISE_GITHUB_TOKEN, undefined)
    assert.equal(childEnv.MISE_GITHUB_ENTERPRISE_TOKEN, undefined)
    assert.equal(childEnv.OTHER, 'kept')
  }
  // This process keeps the token for anything else it runs.
  assert.equal(env.MISE_GITHUB_TOKEN, 'action-token')

  for (const persist of ['', 'false', 'read-only-token']) {
    assert.equal(miseEnvForExport(env, persist).MISE_GITHUB_TOKEN, undefined)
  }
  for (const persist of ['true', 'TRUE']) {
    const childEnv = miseEnvForExport(env, persist)
    assert.equal(childEnv.MISE_GITHUB_TOKEN, 'action-token')
    assert.equal(childEnv.MISE_GITHUB_ENTERPRISE_TOKEN, 'server-token')
  }
})
