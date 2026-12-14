import { Buffer } from 'buffer'

/**
 * What the runner skips before it looks for `::` at the start of a line: it
 * trims with .NET's `TrimStart`, which also drops vertical tab, form feed, the
 * separators U+001C to U+001F, U+0085, the no-break space and the other
 * Unicode spaces.
 */
const LEADING = '[\\s\\u0085\\u001c-\\u001f]*'
const AFTER_BREAK = new RegExp(`([\\r\\n]${LEADING})::`, 'g')
const AT_LINE_START = new RegExp(`(^|[\\r\\n])(${LEADING})::`, 'g')

/**
 * `@actions/core` writes each workflow command as a write of its own that
 * starts with `::`, with newlines in its data escaped. So inside one string
 * chunk, a line after the first that starts with `::` can only come from text
 * we do not control, such as a cache key logged by `@actions/cache`.
 *
 * The runner also reads the older `##[command]` form, and finds that marker
 * anywhere in a line. `@actions/core` never writes it, so it is broken up
 * wherever it appears, the first line included.
 */
export function neutralizeWorkflowCommands(chunk: string): string {
  const text = chunk.replaceAll('##[', '## [')
  const nl = text.search(/[\r\n]/)
  if (nl === -1) return text
  return text.slice(0, nl) + text.slice(nl).replace(AFTER_BREAK, '$1: :')
}

/**
 * Whole lines of a child process's output. None of it is ours, so a command
 * at the start of any line is broken up, the first line included. With debug
 * logging on, `@actions/cache` has tar list the archive, and an entry can be
 * named `::error::...`.
 */
export function neutralizeChildOutput(lines: string): string {
  return lines.replaceAll('##[', '## [').replace(AT_LINE_START, '$1$2: :')
}

/**
 * A value from outside (a cache key the service returned) as one log line:
 * JSON quoting escapes line breaks, and the `##[` marker is broken up.
 */
export function quoteForLog(value: string): string {
  return JSON.stringify(value).replaceAll('##[', '## [')
}

type Write = typeof process.stdout.write

/** A partial line of child output is written out once it grows past this. */
const MAX_HELD_BYTES = 64 * 1024

/**
 * How many bytes at the end of a forced flush to keep for the next read: up to
 * two `#` or `:`, which `[` or `:` could turn into a marker, and an unfinished
 * UTF-8 character, which would otherwise be written as a replacement
 * character. The next read then starts with the whole of either.
 */
export function heldTail(bytes: Uint8Array): number {
  let n = 0
  while (
    n < 2 &&
    n < bytes.length &&
    (bytes[bytes.length - 1 - n] === 0x23 ||
      bytes[bytes.length - 1 - n] === 0x3a)
  ) {
    n++
  }
  if (n > 0) return n
  // Back over continuation bytes to the lead byte of the last character.
  let i = bytes.length - 1
  while (i >= 0 && bytes.length - i <= 4 && (bytes[i] & 0xc0) === 0x80) i--
  if (i < 0) return 0
  const lead = bytes[i]
  const size = lead >= 0xf0 ? 4 : lead >= 0xe0 ? 3 : lead >= 0xc0 ? 2 : 1
  const have = bytes.length - i
  return have < size ? have : 0
}

/**
 * Run `fn` with stdout writes guarded. A string is one write from
 * `@actions/core` or `@actions/exec` and goes through
 * `neutralizeWorkflowCommands`. Bytes are a child process's output, which
 * `@actions/exec` copies as it arrives: they are held until a line is
 * complete, so a marker split across two reads is still seen whole, and go
 * through `neutralizeChildOutput`.
 */
export async function withGuardedStdout<T>(
  fn: () => Promise<T>,
  stream: { write: Write } = process.stdout
): Promise<T> {
  const original = stream.write
  const write = (...args: unknown[]): boolean =>
    (original as (...a: unknown[]) => boolean).call(stream, ...args)
  let held: Buffer[] = []
  let heldBytes = 0
  const flush = (): void => {
    if (heldBytes === 0) return
    const text = Buffer.concat(held).toString('utf8')
    held = []
    heldBytes = 0
    write(neutralizeChildOutput(text))
  }
  const guarded = function (
    this: unknown,
    chunk: unknown,
    ...args: unknown[]
  ): boolean {
    if (typeof chunk === 'string') {
      flush()
      return write(neutralizeWorkflowCommands(chunk), ...args)
    }
    if (!(chunk instanceof Uint8Array)) return write(chunk, ...args)
    const bytes = Buffer.from(chunk.buffer, chunk.byteOffset, chunk.byteLength)
    const done = args.find(a => typeof a === 'function') as
      | (() => void)
      | undefined
    // Copied, since the caller may reuse the chunk before it is written.
    held.push(Buffer.from(bytes))
    heldBytes += bytes.length
    const end = bytes.lastIndexOf(0x0a)
    if (end === -1 && heldBytes <= MAX_HELD_BYTES) {
      if (done) queueMicrotask(done)
      return true
    }
    const all = Buffer.concat(held)
    // Everything up to the last line break; with none, the line is too long
    // to keep holding and goes out, less a tail that could start a marker the
    // next read completes.
    const cut =
      end === -1
        ? all.length - heldTail(all)
        : all.length - (bytes.length - end - 1)
    const rest = all.subarray(cut)
    held = rest.length > 0 ? [rest] : []
    heldBytes = rest.length
    const text = neutralizeChildOutput(all.subarray(0, cut).toString('utf8'))
    return done ? write(text, done) : write(text)
  }
  stream.write = guarded as Write
  try {
    return await fn()
  } finally {
    flush()
    stream.write = original
  }
}
