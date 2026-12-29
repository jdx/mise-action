import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import test from 'node:test'
import * as cache from '@actions/cache'
import { withThrottleRetry } from '../src/cache-retry.ts'
import { withGuardedStdout } from '../src/stdout-guard.ts'

const source = fs.readFileSync(
  new URL('../src/index.ts', import.meta.url),
  'utf8'
)

test('every cache restore and save goes through the guarded retryCache', () => {
  assert.match(
    source,
    /function retryCache<T>\([^{]*\{\s*return withThrottleRetry\(\(\) => withGuardedStdout\(op\),/
  )
  const calls = source.match(/\bcache\.(?:restore|save)Cache\(/g) ?? []
  const wrapped =
    source.match(
      /retryCache\('(restore|save)', \(\) =>\s*cache\.\1Cache\(/g
    ) ?? []
  assert.ok(calls.length > 0)
  assert.equal(wrapped.length, calls.length)
})

test('mise ls, which prints restored directory names, is guarded', () => {
  assert.match(source, /withGuardedStdout\(\(\) => mise\(\[`ls`\]\)\)/)
  assert.equal(source.match(/mise\(\[`ls`\]\)/g)?.length, 1)
})

test(
  'a file name tar reports while saving cannot stop workflow commands',
  // Root reads any file, and Windows has no mode bits, so tar reports nothing.
  { skip: process.platform === 'win32' || process.getuid?.() === 0 },
  async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mise-save-guard-'))
    const env = { ...process.env }
    const original = process.stdout.write
    const out = []
    let id
    try {
      const dir = path.join(root, 'mise')
      fs.mkdirSync(dir)
      fs.writeFileSync(path.join(dir, '##[stop-commands]token'), 'x', {
        mode: 0
      })
      // tar fails before anything is sent to the service.
      Object.assign(process.env, {
        RUNNER_TEMP: root,
        GITHUB_WORKSPACE: root,
        ACTIONS_CACHE_SERVICE_V2: 'true',
        ACTIONS_RESULTS_URL: 'http://127.0.0.1:9/',
        ACTIONS_RUNTIME_TOKEN: 'x'
      })
      process.stdout.write = chunk => {
        out.push(Buffer.from(chunk).toString())
        return true
      }
      id = await withThrottleRetry(
        () => withGuardedStdout(() => cache.saveCache([dir], 'key')),
        { budgetMs: 1000 }
      )
    } finally {
      process.stdout.write = original
      for (const key of Object.keys(process.env)) {
        if (!(key in env)) delete process.env[key]
      }
      Object.assign(process.env, env)
      fs.rmSync(root, { recursive: true, force: true })
    }
    const text = out.join('')
    assert.equal(id, -1)
    assert.ok(text.includes('## [stop-commands]token'), text)
    assert.ok(!text.includes('##['), text)
    // The library's own warning still reaches the runner as a command.
    assert.match(text, /^::warning::Failed to save: /m)
  }
)
