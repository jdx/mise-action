import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { EventEmitter } from 'node:events'
import process from 'node:process'
import test from 'node:test'
import { exitWhenDone, STALLED_MESSAGE } from '../src/exit-when-done.ts'

const moduleUrl = new URL('../src/exit-when-done.ts', import.meta.url).href

function runScript(work) {
  const script = `
    import { exitWhenDone } from ${JSON.stringify(moduleUrl)}
    exitWhenDone(${work}, {
      setFailed: m => { console.log('FAILED: ' + m); process.exitCode = 1 },
      exit: code => process.exit(code)
    })
  `
  return spawnSync(process.execPath, ['--input-type=module', '-e', script], {
    encoding: 'utf8',
    timeout: 20_000
  })
}

test('fails when the event loop drains with the work still pending', () => {
  const r = runScript('new Promise(() => {})')
  assert.equal(r.status, 1)
  assert.match(r.stdout, /FAILED: mise-action stopped before it finished/)
})

test('exits 0 once the work settles', () => {
  const r = runScript('Promise.resolve()')
  assert.equal(r.status, 0)
  assert.doesNotMatch(r.stdout, /FAILED/)
})

test('keeps exiting early while a leaked timer is still armed', () => {
  const start = Date.now()
  const r = runScript('(setTimeout(() => {}, 60_000), Promise.resolve())')
  assert.equal(r.status, 0)
  assert.ok(Date.now() - start < 15_000)
})

test('reports a rejected work promise', async () => {
  const failures = []
  const exits = []
  await exitWhenDone(Promise.reject(new Error('boom')), {
    setFailed: m => failures.push(m),
    exit: c => exits.push(c),
    proc: new EventEmitter(),
    flushTimeoutMs: 10
  })
  assert.deepEqual(failures, ['boom'])
  assert.deepEqual(exits, [undefined])
})

test('ignores beforeExit once the work has settled', async () => {
  const proc = new EventEmitter()
  const failures = []
  await exitWhenDone(Promise.resolve(), {
    setFailed: m => failures.push(m),
    exit: () => {},
    proc,
    flushTimeoutMs: 10
  })
  proc.emit('beforeExit')
  assert.deepEqual(failures, [])
})

test('fails on beforeExit while the work is pending', () => {
  const proc = new EventEmitter()
  const failures = []
  const exits = []
  void exitWhenDone(new Promise(() => {}), {
    setFailed: m => failures.push(m),
    exit: c => exits.push(c),
    proc
  })
  proc.emit('beforeExit')
  assert.deepEqual(failures, [STALLED_MESSAGE])
  assert.deepEqual(exits, [1])
})
