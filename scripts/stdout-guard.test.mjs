import { Buffer } from 'node:buffer'
import assert from 'node:assert/strict'
import test from 'node:test'
import {
  heldTail,
  neutralizeChildOutput,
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

test('the wrapper guards strings and bytes, keeps arguments and result', async () => {
  const calls = []
  const stream = {
    write(...args) {
      calls.push(args)
      return true
    }
  }
  const original = stream.write
  const cb = () => {}
  const result = await withGuardedStdout(async () => {
    assert.equal(stream.write('k\n::add-path::/x\n', 'utf8', cb), true)
    assert.equal(stream.write(Buffer.from('a\n::x::\n'), cb), true)
    return 7
  }, stream)
  assert.equal(result, 7)
  assert.deepEqual(calls[0], ['k\n: :add-path::/x\n', 'utf8', cb])
  assert.deepEqual(calls[1], ['a\n: :x::\n', cb])
  assert.equal(stream.write, original)
})

const written = async fn => {
  const out = []
  const stream = {
    write(chunk, ...args) {
      out.push(chunk)
      const done = args.find(a => typeof a === 'function')
      if (done) done()
      return true
    }
  }
  await withGuardedStdout(async () => fn(stream), stream)
  return out
}

test('a command at the start of any line of child output is broken', () => {
  assert.equal(neutralizeChildOutput('::error::x\n'), ': :error::x\n')
  assert.equal(neutralizeChildOutput('a\n \t::warning::x\n'), 'a\n \t: :warning::x\n')
  assert.equal(neutralizeChildOutput('x ##[error]y\n'), 'x ## [error]y\n')
  assert.equal(neutralizeChildOutput('a::b\n'), 'a::b\n')
})

test('whitespace the runner trims does not hide a command', () => {
  for (const ws of ['\u000b', '\u000c', '\u00a0', '\u0085', '\u001c', '\u2003', '\u3000', ' \u00a0\t']) {
    assert.equal(
      neutralizeWorkflowCommands(`k\n${ws}::error::x`),
      `k\n${ws}: :error::x`,
      JSON.stringify(ws)
    )
    assert.equal(neutralizeChildOutput(`${ws}::error::x`), `${ws}: :error::x`, JSON.stringify(ws))
  }
})

test('a marker split across two reads of child output is still broken', async () => {
  const out = await written(async s => {
    s.write(Buffer.from('entry\n#'))
    s.write(Buffer.from('#[error]split\n:'))
    s.write(Buffer.from(':warning::split\n'))
  })
  assert.equal(out.join(''), 'entry\n## [error]split\n: :warning::split\n')
})

test('held child output is written before the next string and when the call ends', async () => {
  let called = 0
  const out = await written(async s => {
    assert.equal(s.write(Buffer.from('::error::no newline'), () => called++), true)
    await Promise.resolve()
    assert.equal(called, 1)
    s.write('::debug::ours\n')
    s.write(Buffer.from('tail ##[x]'))
  })
  assert.deepEqual(out, [': :error::no newline', '::debug::ours\n', 'tail ## [x]'])
})

test('a multi-byte character split across reads is put back together', async () => {
  const bytes = Buffer.from('caf\u00e9\n')
  const out = await written(async s => {
    s.write(bytes.subarray(0, 4))
    s.write(bytes.subarray(4))
  })
  assert.equal(out.join(''), 'caf\u00e9\n')
})

test('a very long line of child output is not held forever', async () => {
  const out = []
  const stream = { write: chunk => (out.push(chunk), true) }
  await withGuardedStdout(async () => {
    stream.write(Buffer.alloc(70 * 1024, 0x61))
    // Written already, before the call ends.
    assert.equal(out.length, 1)
  }, stream)
  assert.equal(out.join('').length, 70 * 1024)
})

test('a marker split across a forced flush of a very long line is still broken', async () => {
  for (const [a, b] of [['##', '[error]x\n'], ['#', '#[error]x\n']]) {
    const out = await written(async s => {
      s.write(Buffer.concat([Buffer.alloc(70 * 1024, 0x61), Buffer.from(a)]))
      s.write(Buffer.from(b))
    })
    const all = out.join('')
    assert.equal(all.includes('##['), false, a)
    // Every byte arrives once, plus the space that breaks the marker.
    assert.equal(all.length, 70 * 1024 + a.length + b.length + 1, a)
    assert.ok(all.endsWith('## [error]x\n'), a)
  }
})

test('heldTail keeps marker starts and unfinished characters only', () => {
  assert.equal(heldTail(Buffer.from('abc')), 0)
  assert.equal(heldTail(Buffer.from('abc#')), 1)
  assert.equal(heldTail(Buffer.from('abc##')), 2)
  assert.equal(heldTail(Buffer.from('abc###')), 2)
  assert.equal(heldTail(Buffer.from('abc:')), 1)
  const euro = Buffer.from('\u20ac') // three bytes
  assert.equal(heldTail(Buffer.concat([Buffer.from('a'), euro.subarray(0, 2)])), 2)
  assert.equal(heldTail(Buffer.concat([Buffer.from('a'), euro])), 0)
  assert.equal(heldTail(Buffer.alloc(0)), 0)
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
