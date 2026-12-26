/** Build the arguments shared by `mise install` invocations. */
export function buildInstallCommand(
  installArgs: string,
  useLocked: boolean,
  useMonorepo: boolean
): string {
  const args = installArgs.trim()
  const hasLocked = /(^|\s)--locked(?:\s|$)/.test(args)
  const hasMonorepo = /(^|\s)--monorepo(?:\s|$)/.test(args)
  return [
    'install',
    ...(useLocked && !hasLocked ? ['--locked'] : []),
    ...(useMonorepo && !hasMonorepo ? ['--monorepo'] : []),
    ...(args ? [args] : [])
  ].join(' ')
}

/** `mise install` flags that leave the installed tools the same. */
const NEUTRAL_FLAG =
  /^(?:-[fqvy]+|-j=?\d+|--(?:force|locked|quiet|raw|silent|verbose|yes)|--jobs=.*)$/
/** Flags whose value may follow as a separate argument. */
const VALUE_FLAGS = new Set([
  '-C',
  '--cd',
  '-E',
  '--env',
  '-j',
  '--jobs',
  '--before',
  '--minimum-release-age',
  '--shared'
])

/**
 * What `install_args` contributes to the cache key: the sorted tools and the
 * flags that affect which tools end up installed. An unknown flag counts, since
 * splitting a cache costs less than restoring the wrong tools. Args without
 * flags must keep returning the plain sorted list, or existing caches are lost.
 */
export function installArgsCacheInput(installArgs: string): string {
  const args = installArgs.split(' ')
  const kept: string[] = []
  for (let i = 0; i < args.length; i++) {
    let arg = args[i]
    if (VALUE_FLAGS.has(arg)) {
      while (i + 1 < args.length && !args[i + 1]) i++
      // Keep the value next to its flag, so sorting can't mix up two values.
      arg += `=${args[++i] ?? ''}`
    }
    if (NEUTRAL_FLAG.test(arg)) continue
    kept.push(arg)
  }
  return kept.sort().join(' ')
}
