import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { chmodSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import process from 'node:process'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const script = name => fileURLToPath(new URL(`../upgrade/${name}`, import.meta.url))
const skip = process.platform === 'win32'
const TICKED = '- [x] <!-- mise rebase --> Rebase'
const TICKED_UPPER = TICKED.replace('[x]', '[X]')
const UNTICKED = '- [ ] <!-- mise rebase --> Rebase'

async function run(name, { event, ...vars }, stubs = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'mise-upgrade-'))
  try {
    for (const [bin, body] of Object.entries(stubs)) {
      writeFileSync(join(dir, bin), `#!/bin/sh\n${body}\n`)
      chmodSync(join(dir, bin), 0o755)
    }
    const output = join(dir, 'output')
    writeFileSync(output, '')
    if (event) writeFileSync(join(dir, 'event.json'), JSON.stringify(event))
    const child = spawn('bash', [script(name)], {
      env: {
        PATH: `${dir}${delimiter}${process.env.PATH}`,
        GITHUB_OUTPUT: output,
        GITHUB_EVENT_PATH: join(dir, 'event.json'),
        GITHUB_REPOSITORY: 'acme/app',
        ...vars
      }
    })
    let stdout = ''
    let stderr = ''
    child.stdout.on('data', data => (stdout += data))
    child.stderr.on('data', data => (stderr += data))
    const [code] = await once(child, 'close')
    return { code, stdout, stderr, output: readFileSync(output, 'utf8') }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

function edit(change = {}) {
  return {
    action: 'edited',
    issue: { number: 7, user: { id: 1 }, pull_request: {} },
    comment: { user: { id: 1 }, body: TICKED },
    changes: { body: { from: UNTICKED } },
    sender: { type: 'User' },
    repository: { default_branch: 'main' },
    ...change
  }
}

async function request(event, pull, env = {}) {
  const seen = []
  const server = createServer((req, res) => {
    seen.push(req.url)
    res.end(JSON.stringify(typeof pull === 'function' ? pull(req.url) : pull))
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  try {
    const result = await run('request.sh', {
      GITHUB_EVENT_NAME: 'issue_comment',
      GITHUB_API_URL: `http://127.0.0.1:${server.address().port}`,
      TOKEN: 't',
      BRANCH_PREFIX: 'mise/upgrade',
      event,
      ...env
    })
    return { ...result, seen }
  } finally {
    server.close()
  }
}

const pull = (repo, ref, base = 'main') => ({
  head: { ref, repo: { full_name: repo } },
  base: { ref: base }
})

test('a ticked rebase box runs from the base branch', { skip }, async () => {
  for (const body of [TICKED, TICKED_UPPER]) {
    const event = edit({ comment: { user: { id: 1 }, body } })
    const { output, seen } = await request(event, pull('acme/app', 'mise/upgrade-node'))
    assert.equal(output, 'run=true\nrebase=7\nref=refs/heads/main\n')
    assert.deepEqual(seen, ['/repos/acme/app/pulls/7'])
  }
})

test('any other comment edit does nothing', { skip }, async () => {
  const edits = {
    'an issue': edit({ issue: { number: 7, user: { id: 1 } } }),
    "someone else's comment": edit({ comment: { user: { id: 2 }, body: TICKED } }),
    'a bot': edit({ sender: { type: 'Bot' } }),
    'a box left unticked': edit({ comment: { user: { id: 1 }, body: UNTICKED } }),
    'a box that was already ticked': edit({ changes: { body: { from: TICKED } } }),
    'a tick that only changed case': edit({ changes: { body: { from: TICKED_UPPER } } }),
    'an edit that kept the body': edit({ changes: {} }),
    'a new comment': edit({ action: 'created' })
  }
  await Promise.all(
    Object.entries(edits).map(async ([name, event]) => {
      const { code, output, seen } = await request(event, {})
      assert.equal(code, 0, name)
      assert.equal(output, 'run=false\n', name)
      assert.deepEqual(seen, [], name)
    })
  )
})

test('a box on a fork or on another branch is refused', { skip }, async () => {
  for (const other of [pull('evil/app', 'mise/upgrade'), pull('acme/app', 'feature')]) {
    const { code, output, stderr } = await request(edit(), other)
    assert.equal(code, 1)
    assert.equal(output, '')
    assert.match(stderr, /#7 is not from a mise\/upgrade\* branch/)
  }
})

test('a box on a pull request to another base branch is refused', { skip }, async () => {
  const cases = [
    [edit(), 'someone/base'],
    [edit({ repository: { default_branch: 'trunk' } }), 'main'],
    [edit({ repository: undefined }), 'main']
  ]
  for (const [event, base] of cases) {
    const { code, output, stderr } = await request(
      event,
      pull('acme/app', 'mise/upgrade-node', base)
    )
    assert.equal(code, 1)
    assert.equal(output, '')
    assert.match(stderr, /works only on pull requests to the default branch/)
  }
})

test('schedules and manual runs go ahead, other events fail', { skip }, async () => {
  for (const name of ['schedule', 'workflow_dispatch']) {
    const env = { GITHUB_EVENT_NAME: name, GITHUB_REF: 'refs/heads/main' }
    assert.equal((await run('request.sh', env)).output, 'run=true\nref=refs/heads/main\n')
  }
  const other = await run('request.sh', { GITHUB_EVENT_NAME: 'pull_request_target' })
  assert.equal(other.code, 1)
  assert.match(other.stderr, /not pull_request_target/)
})

const push = (pulls, env = {}) => {
  const asked = {}
  const reply = url => {
    const { pathname, searchParams } = new URL(url, 'http://x')
    if (pathname.endsWith('/pulls')) {
      const page = Number(searchParams.get('page'))
      return pulls.slice((page - 1) * 100, page * 100)
    }
    const number = Number(pathname.split('/').pop())
    asked[number] = (asked[number] ?? 0) + 1
    // GitHub answers null until it has worked it out.
    const { mergeable } = pulls.find(pull => pull.number === number)
    return { mergeable: asked[number] === 1 ? null : mergeable }
  }
  const event = { repository: { default_branch: 'main' } }
  const vars = { GITHUB_EVENT_NAME: 'push', GITHUB_REF: 'refs/heads/main', ...env }
  return request(event, reply, vars)
}

const conflicting = (number, ...args) => ({ number, mergeable: false, ...pull(...args) })

test('a push that leaves conflicts redoes them', { skip }, async () => {
  const clean = { ...conflicting(1, 'acme/app', 'mise/upgrade-a'), mergeable: true }
  const { code, output } = await push([clean, conflicting(2, 'acme/app', 'mise/upgrade-b')])
  assert.equal(code, 0)
  assert.equal(output, 'run=true\nconflicts=true\nmin_version=2026.12.21\nref=refs/heads/main\n')
})

test('a push that leaves conflicts needs a mise with the flag', { skip }, async () => {
  const pulls = [conflicting(1, 'acme/app', 'mise/upgrade-a')]
  for (const [input, expected] of [
    ['', '2026.12.21'],
    ['2026.12.16', '2026.12.21'],
    ['2026.12.9', '2026.12.21'],
    ['v2026.12.30', '2026.12.30'],
    [' v2026.12.16 ', '2026.12.21'],
    ['2027.1.0', '2027.1.0']
  ]) {
    const { output } = await push(pulls, { MIN_VERSION: input })
    assert.match(output, new RegExp(`^min_version=${expected}$`, 'm'))
  }
})

test('finds a conflict after the first page', { skip }, async () => {
  const others = Array.from({ length: 100 }, (_, i) => conflicting(i + 10, 'acme/app', 'feature'))
  const { output } = await push([...others, conflicting(2, 'acme/app', 'mise/upgrade-b')])
  assert.match(output, /^conflicts=true$/m)
})

test('a push that leaves no upgrade pull request with conflicts does nothing', { skip }, async () => {
  const { code, output, seen } = await push([
    { ...conflicting(1, 'acme/app', 'mise/upgrade-a'), mergeable: true },
    conflicting(2, 'evil/app', 'mise/upgrade-b'),
    conflicting(3, 'acme/app', 'feature'),
    conflicting(4, 'acme/app', 'mise/upgrade-c', 'other'),
    { ...conflicting(5, 'acme/app', 'mise/upgrade-d'), head: { ref: 'mise/upgrade-d', repo: null } }
  ])
  assert.equal(code, 0)
  assert.equal(output, 'run=false\n')
  assert.ok(seen.slice(1).every(url => url.endsWith('/pulls/1')))
})

test('a push runs mise when GitHub cannot say in time', { skip }, async () => {
  const { code, stdout, output } = await run(
    'request.sh',
    {
      GITHUB_EVENT_NAME: 'push',
      GITHUB_REF: 'refs/heads/main',
      GITHUB_API_URL: 'http://x',
      TOKEN: 't',
      BRANCH_PREFIX: 'mise/upgrade',
      PULLS: JSON.stringify([conflicting(1, 'acme/app', 'mise/upgrade-a')]),
      event: { repository: { default_branch: 'main' } }
    },
    {
      curl: `case "$*" in */pulls/1) echo '{"mergeable":null}';; *) printf %s "$PULLS";; esac`,
      sleep: 'exit 0'
    }
  )
  assert.equal(code, 0)
  assert.match(stdout, /::warning::GitHub has not worked out/)
  assert.match(output, /^run=true\nconflicts=true$/m)
})

test('a push fails when GitHub does not answer', { skip }, async () => {
  const pulls = [conflicting(1, 'acme/app', 'mise/upgrade-a')]
  const curl = 'case "$*" in */pulls/1) exit 22;; esac; printf %s "$PULLS"'
  const { code, output } = await run(
    'request.sh',
    {
      GITHUB_EVENT_NAME: 'push',
      GITHUB_REF: 'refs/heads/main',
      GITHUB_API_URL: 'http://x',
      TOKEN: 't',
      BRANCH_PREFIX: 'mise/upgrade',
      PULLS: JSON.stringify(pulls),
      event: { repository: { default_branch: 'main' } }
    },
    { curl }
  )
  assert.equal(code, 1)
  assert.equal(output, '')
})

test('a push to another branch asks nothing', { skip }, async () => {
  const pulls = [conflicting(1, 'acme/app', 'mise/upgrade-a')]
  const { code, output, seen } = await push(pulls, { GITHUB_REF: 'refs/heads/dev' })
  assert.equal(code, 0)
  assert.equal(output, 'run=false\n')
  assert.deepEqual(seen, [])
})

test('an app without its key fails when the job has no OIDC', { skip }, async () => {
  const { code, output, stderr } = await run('request.sh', {
    GITHUB_EVENT_NAME: 'schedule',
    APP_CLIENT_ID: 'Iv1',
    HAS_APP_PRIVATE_KEY: 'false'
  })
  assert.equal(code, 1)
  assert.equal(output, '')
  assert.match(stderr, /app_private_key is empty/)
  assert.match(stderr, /add `id-token: write`.*, or pass app_private_key/)
})

test('an app without its key runs when the job has OIDC', { skip }, async () => {
  const { code, output, stderr } = await run('request.sh', {
    GITHUB_EVENT_NAME: 'schedule',
    GITHUB_REF: 'refs/heads/main',
    APP_CLIENT_ID: 'Iv1',
    HAS_APP_PRIVATE_KEY: 'false',
    ACTIONS_ID_TOKEN_REQUEST_URL: 'https://oidc.example'
  })
  assert.equal(code, 0, stderr)
  assert.equal(output, 'run=true\nref=refs/heads/main\n')
})

// Programs from a restored cache would run in the job that holds the publishing token.
test('installs mise and the tools without the cache', () => {
  const steps = readFileSync(script('action.yml'), 'utf8').split(/^ {4}- /m)
  const install = steps.filter(step => /^\s*uses: \$\/$/m.test(step))
  assert.equal(install.length, 1)
  assert.match(install[0], /^ {8}cache: false\s*$/m)
})

test('drops the OIDC variables for every command regardless of the publisher', { skip }, async () => {
  const show =
    'echo "saw ${ACTIONS_ID_TOKEN_REQUEST_URL-none} ${ACTIONS_ID_TOKEN_REQUEST_TOKEN-none}" >&2'
  const seen = 'saw none none'
  const { code, stderr } = await run(
    'upgrade.sh',
    {
      GITHUB_EVENT_NAME: 'schedule',
      WEEKLY_DAY: 'monday',
      DAILY_GROUPS: 'aube',
      GITHUB_SERVER_URL: 'https://github.com',
      GITHUB_TOKEN: 'publishes',
      READ_TOKEN: 'reads',
      ACTIONS_ID_TOKEN_REQUEST_URL: 'url',
      ACTIONS_ID_TOKEN_REQUEST_TOKEN: 'token'
    },
    { date: `${show}\necho Tuesday`, gh: show, mise: show }
  )
  assert.equal(code, 0, stderr)
  assert.deepEqual(stderr.match(/^saw .*/gm), [seen, seen, seen])
})

test('a key without its app fails', { skip }, async () => {
  const { code, output, stderr } = await run('request.sh', {
    GITHUB_EVENT_NAME: 'schedule',
    APP_CLIENT_ID: '',
    HAS_APP_PRIVATE_KEY: 'true'
  })
  assert.equal(code, 1)
  assert.equal(output, '')
  assert.match(stderr, /app_client_id is empty/)
})

async function upgrade(env, today = 'Tuesday') {
  const result = await run(
    'upgrade.sh',
    { GITHUB_EVENT_NAME: 'schedule', WEEKLY_DAY: 'monday', ...env },
    { mise: 'printf "%s|" "$@"', date: `echo ${today}` }
  )
  return { ...result, args: result.stdout.split('|').slice(0, -1) }
}

test('picks the groups to run', { skip }, async () => {
  const all = ['upgrade', '--pr']
  const daily = [...all, '--group', 'aube', '--group', 'cargo-*']
  const DAILY_GROUPS = 'aube, cargo-*'
  assert.deepEqual((await upgrade({})).args, all)
  assert.deepEqual((await upgrade({ DAILY_GROUPS })).args, daily)
  assert.deepEqual((await upgrade({ DAILY_GROUPS }, 'Monday')).args, all)
  assert.deepEqual((await upgrade({ DAILY_GROUPS, WEEKLY_DAY: 'Tuesday' })).args, all)
  assert.deepEqual((await upgrade({ DAILY_GROUPS, GITHUB_EVENT_NAME: 'workflow_dispatch' })).args, all)
  assert.deepEqual((await upgrade({ DAILY_GROUPS, GROUPS_INPUT: 'npm' }, 'Monday')).args, [...all, '--group', 'npm'])
  assert.deepEqual((await upgrade({ DAILY_GROUPS, REBASE: '7', ARGS: '--bump  --deps' })).args, [
    ...all, '--bump', '--deps', '--pr-rebase', '7'
  ])
})

test('a push with conflicts runs every group', { skip }, async () => {
  const env = { CONFLICTS: 'true', DAILY_GROUPS: 'a', GROUPS_INPUT: 'b' }
  assert.deepEqual((await upgrade(env)).args, ['upgrade', '--pr', '--pr-conflicts'])
})

test('refuses inputs that name nothing', { skip }, async () => {
  assert.match((await upgrade({ GROUPS_INPUT: ' , ' })).stderr, /groups names no group/)
  assert.match((await upgrade({ DAILY_GROUPS: 'a', WEEKLY_DAY: '2' })).stderr, /weekly_day must be/)
})

test('gives the tools the read-only token when another one publishes', { skip }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'mise-upgrade-gh-'))
  const stubs = {
    gh: 'echo "gh $* token=$(cat) vars=$GITHUB_TOKEN$GH_TOKEN" >"$GH_CONFIG_DIR/login"',
    mise: '[ -z "$GH_CONFIG_DIR" ] || cat "$GH_CONFIG_DIR/login"; echo "mise read=$READ_TOKEN publish=$GITHUB_TOKEN"'
  }
  const vars = {
    GITHUB_EVENT_NAME: 'schedule',
    GITHUB_SERVER_URL: 'https://github.com',
    RUNNER_TEMP: dir,
    READ_TOKEN: 'reads'
  }
  try {
    const own = await run('upgrade.sh', { ...vars, GITHUB_TOKEN: 'publishes' }, stubs)
    assert.equal(own.code, 0)
    assert.equal(
      own.stdout,
      'gh auth login --hostname github.com --with-token --insecure-storage token=reads vars=\n' +
        'mise read= publish=publishes\n'
    )
    assert.doesNotMatch(own.stderr, /reads|publishes/)
    assert.deepEqual(readdirSync(dir), [])

    // The login goes when mise fails too, and the step still fails.
    const failed = await run(
      'upgrade.sh',
      { ...vars, GITHUB_TOKEN: 'publishes' },
      { ...stubs, mise: 'exit 3' }
    )
    assert.equal(failed.code, 3)
    assert.deepEqual(readdirSync(dir), [])

    // Without a login of its own, the run keeps the one the runner has.
    const kept = { ...vars, GITHUB_TOKEN: 'publishes', GH_CONFIG_DIR: '/runner/gh' }
    const mise = 'echo "gh=$GH_CONFIG_DIR read=$READ_TOKEN"'
    for (const [env, gh] of [
      [kept, 'exit 1'],
      [{ ...kept, RUNNER_TEMP: join(dir, 'missing') }, stubs.gh]
    ]) {
      const fallback = await run('upgrade.sh', env, { gh, mise })
      assert.equal(fallback.code, 0)
      assert.match(fallback.stdout, /::warning::gh could not log in/)
      assert.match(fallback.stdout, /^gh=\/runner\/gh read=$/m)
      assert.deepEqual(readdirSync(dir), [])
    }

    // The workflow's own token publishes, so no tool may see it.
    const same = await run('upgrade.sh', { ...vars, GITHUB_TOKEN: 'reads' }, stubs)
    assert.equal(same.code, 0)
    assert.equal(same.stdout, 'mise read= publish=reads\n')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
