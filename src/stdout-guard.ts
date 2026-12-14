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
  return (
    text.slice(0, nl) + text.slice(nl).replace(/([\r\n][ \t]*)::/g, '$1: :')
  )
}

/**
 * A value from outside (a cache key the service returned) as one log line:
 * JSON quoting escapes line breaks, and the `##[` marker is broken up.
 */
export function quoteForLog(value: string): string {
  return JSON.stringify(value).replaceAll('##[', '## [')
}

type Write = typeof process.stdout.write

/** Run `fn` with stdout writes passed through `neutralizeWorkflowCommands`. */
export async function withGuardedStdout<T>(
  fn: () => Promise<T>,
  stream: { write: Write } = process.stdout
): Promise<T> {
  const original = stream.write
  const guarded = function (
    this: unknown,
    chunk: unknown,
    ...args: unknown[]
  ): boolean {
    const next =
      typeof chunk === 'string' ? neutralizeWorkflowCommands(chunk) : chunk
    return (original as (...a: unknown[]) => boolean).call(
      stream,
      next,
      ...args
    )
  }
  stream.write = guarded as Write
  try {
    return await fn()
  } finally {
    stream.write = original
  }
}
