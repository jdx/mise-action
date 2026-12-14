export const STALLED_MESSAGE =
  'mise-action stopped before it finished: a request never completed (for example a cache download that was cut off), so mise was not fully set up. Rerun the job.'

/**
 * `process.exit` that keeps the exit code `setFailed` set. Passing `undefined`
 * to `process.exit` counts as passing a code and resets `process.exitCode`,
 * which would turn a failed step into a passing one.
 */
export function exitProcess(code?: number): never {
  if (code === undefined) process.exit()
  process.exit(code)
}

export interface ExitDeps {
  setFailed: (message: string) => void
  exit: (code?: number) => void
  /** Defaults to the real process; tests pass an emitter. */
  proc?: Pick<NodeJS.Process, 'once' | 'removeListener'>
  flushTimeoutMs?: number
}

/**
 * End the process once `work` settles instead of waiting for the event loop to
 * drain. `@actions/cache` leaves a segment timer armed after a failed download
 * (actions/toolkit#2470), which would keep the step open for ten minutes.
 * `exit()` keeps the exit code `setFailed` set. Queued output is flushed first,
 * but only for a bounded time, so the leaked timer can't hold the step open
 * through a stream that never drains.
 *
 * If the event loop drains while `work` is still pending (a request whose
 * response never ends leaves its promise unsettled with nothing to wake it),
 * Node would exit 0 with the work half done, so the step fails instead.
 */
export async function exitWhenDone(
  work: Promise<void>,
  deps: ExitDeps
): Promise<void> {
  const proc = deps.proc ?? process
  const onDrain = (): void => {
    deps.setFailed(STALLED_MESSAGE)
    deps.exit(1)
  }
  proc.once('beforeExit', onDrain)
  try {
    await work
  } catch (err) {
    deps.setFailed(err instanceof Error ? err.message : String(err))
  }
  proc.removeListener('beforeExit', onDrain)
  const flush = (stream: NodeJS.WriteStream): Promise<void> =>
    new Promise(resolve => stream.write('', () => resolve()))
  await Promise.race([
    Promise.all([flush(process.stdout), flush(process.stderr)]),
    new Promise(resolve => setTimeout(resolve, deps.flushTimeoutMs ?? 5000))
  ])
  deps.exit()
}
