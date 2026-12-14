import { Buffer } from 'node:buffer'
import assert from 'node:assert/strict'
import test from 'node:test'
import {
  neutralizeWorkflowCommands,
  quoteForLog,
  withGuardedStdout
} from '../src/stdout-guard.ts'

test('a command after a line break is broken', () => {
  assert.equal(
    neutralizeWorkflowCommands('Cache hit for: k\n::add-path::/x\n'),
    'Cache hit for: k\n: :add-path::/x\n'
  )
})

test('CRLF and leading whitespace do not hide a command', () => {
  assert.equal(
    neutralizeWorkflowCommands('a\r\n  ::set-env name=A::b\n'),
    'a\r\n  : :set-env name=A::b\n'
  )
})

test('##[ in a later line is rewritten', () => {
  assert.equal(
    neutralizeWorkflowCommands('a\n##[error]x\n'),
    'a\n## [error]x\n'
  )
})

test('a single-line command chunk is left alone', () => {
  assert.equal(neutralizeWorkflowCommands('::debug::x\n'), '::debug::x\n')
  assert.equal(neutralizeWorkflowCommands('::debug::x'), '::debug::x')
  assert.equal(neutralizeWorkflowCommands('a ::b\n'), 'a ::b\n')
})

test('the wrapper guards strings, passes buffers, keeps arguments and result', async () => {
  const calls = []
  const stream = {
    write(...args) {
      calls.push(args)
      return true
    }
  }
  const original = stream.write
  const buf = Buffer.from('a\n::x::\n')
  const cb = () => {}
  const result = await withGuardedStdout(async () => {
    assert.equal(stream.write('k\n::add-path::/x\n', 'utf8', cb), true)
    stream.write(buf)
    return 7
  }, stream)
  assert.equal(result, 7)
  assert.deepEqual(calls[0], ['k\n: :add-path::/x\n', 'utf8', cb])
  assert.equal(calls[1][0], buf)
  assert.equal(stream.write, original)
})

test('the wrapper restores write when fn throws', async () => {
  const stream = { write: () => true }
  const original = stream.write
  await assert.rejects(
    withGuardedStdout(async () => {
      throw new Error('boom')
    }, stream),
    /boom/
  )
  assert.equal(stream.write, original)
})

test('##[ is rewritten on the first line too', () => {
  assert.equal(
    neutralizeWorkflowCommands('Cache hit for: k##[add-path]/x\n'),
    'Cache hit for: k## [add-path]/x\n'
  )
  assert.equal(neutralizeWorkflowCommands('##[error]x'), '## [error]x')
})

test('quoteForLog keeps a key on one line with no command marker', () => {
  assert.equal(quoteForLog('k\n::add-path::/x'), '"k\\n::add-path::/x"')
  assert.equal(quoteForLog('k##[add-path]/x'), '"k## [add-path]/x"')
  assert.equal(quoteForLog('mise-v1-linux'), '"mise-v1-linux"')
})
