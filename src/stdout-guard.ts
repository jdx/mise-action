/**
 * `@actions/core` writes each workflow command as a write of its own that
 * starts with `::`, with newlines in its data escaped. So inside one string
 * chunk, a line after the first that starts with `::` can only come from text
 * we do not control, such as a cache key logged by `@actions/cache`.
 */
export function neutralizeWorkflowCommands(chunk: string): string {
  const nl = chunk.search(/[\r\n]/)
  if (nl === -1) return chunk
  const head = chunk.slice(0, nl)
  const tail = chunk
    .slice(nl)
    .replace(/([\r\n][ \t]*)::/g, '$1: :')
    .replace(/##\[/g, '## [')
  return head + tail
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
