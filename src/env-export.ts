import * as path from 'path'

/** The first mise release with `mise env --redacted`. */
const REDACTED_SINCE = [2025, 8, 18]

/** The output of a mise command run silently from the verified binary. */
export interface MiseOutput {
  exitCode: number
  stdout: string
}

export interface EnvExportOptions {
  /** Run the verified mise without logging anything it prints. */
  runMise: (args: string[], env: Record<string, string>) => Promise<MiseOutput>
  setSecret: (value: string) => void
  exportVariable: (name: string, value: string) => void
  addPath: (entry: string) => void
  info: (message: string) => void
  warning: (message: string) => void
  platform: NodeJS.Platform
  /** This process's environment; mise runs with a copy of it. */
  env: NodeJS.ProcessEnv
  /** The `export_path` input. */
  exportPath: boolean
  /** The `persist_github_token` input. */
  persistGitHubToken: string
}

/**
 * The environment for the `mise env` calls whose output is exported. Unless
 * the token is persisted, later steps do not have it, so mise must not be able
 * to expand it into a value they get.
 */
export function miseEnvForExport(
  env: NodeJS.ProcessEnv,
  persistGitHubToken: string
): Record<string, string> {
  const childEnv: Record<string, string> = {}
  for (const [key, value] of Object.entries(env)) {
    if (value !== undefined) childEnv[key] = value
  }
  if (!/^true$/i.test(persistGitHubToken)) {
    delete childEnv.MISE_GITHUB_TOKEN
    delete childEnv.MISE_GITHUB_ENTERPRISE_TOKEN
  }
  return childEnv
}

/**
 * Whether the mise that printed this `mise version` output has
 * `env --redacted`. Output that can't be parsed counts as a newer mise.
 */
export function supportsRedacted(versionOutput: string): boolean {
  const match = versionOutput.trim().match(/^v?(\d+)\.(\d+)\.(\d+)/)
  if (!match) return true
  const actual = match.slice(1).map(Number)
  for (let i = 0; i < REDACTED_SINCE.length; i++) {
    if (actual[i] !== REDACTED_SINCE[i]) return actual[i] > REDACTED_SINCE[i]
  }
  return true
}

/**
 * The PATH entries mise manages, from the output of `mise env --paths`.
 * mise versions without the flag exit non-zero; those return undefined so the
 * caller derives the entries from the computed PATH instead.
 */
export function parseManagedPaths(
  exitCode: number,
  stdout: string
): string[] | undefined {
  if (exitCode !== 0) return undefined
  return stdout.split(/\r?\n/).filter(Boolean)
}

/** Prefer the entries mise reported; derive them only when it did not. */
export function selectPathAdditions(
  managedPaths: string[] | undefined,
  derive: () => string[]
): string[] {
  return managedPaths ?? derive()
}

function normalizePathEntry(entry: string, platform: NodeJS.Platform): string {
  if (platform === 'win32') return path.win32.normalize(entry).toLowerCase()
  return path.posix.normalize(entry)
}

/**
 * The entries mise added in front of the current PATH, derived from the PATH
 * it computed. Used when the installed mise has no `env --paths`.
 */
export function derivePathAdditions(
  computedPath: string,
  currentPath: string,
  platform: NodeJS.Platform
): string[] {
  const delimiter = platform === 'win32' ? ';' : ':'
  const currentEntries = currentPath.split(delimiter).filter(Boolean)
  const computedEntries = computedPath.split(delimiter).filter(Boolean)
  const normalizedCurrent = currentEntries.map(e =>
    normalizePathEntry(e, platform)
  )
  const normalizedComputed = computedEntries.map(e =>
    normalizePathEntry(e, platform)
  )

  // mise prepends its tool and [env] _.path entries to the existing PATH.
  // Prefer the prefix before the unchanged current PATH so entries that mise
  // intentionally promotes retain their position.
  if (normalizedCurrent.length > 0) {
    for (
      let index = 0;
      index <= normalizedComputed.length - normalizedCurrent.length;
      index++
    ) {
      const currentPathStartsHere = normalizedCurrent.every(
        (entry, offset) => normalizedComputed[index + offset] === entry
      )
      if (currentPathStartsHere) return computedEntries.slice(0, index)
    }
  }

  // Fall back to a set difference if mise normalized the inherited PATH.
  const currentSet = new Set(normalizedCurrent)
  return computedEntries.filter(
    entry => !currentSet.has(normalizePathEntry(entry, platform))
  )
}

async function readEnvJson(
  options: EnvExportOptions,
  args: string[],
  env: Record<string, string>
): Promise<Record<string, unknown>> {
  const command = `mise ${args.join(' ')}`
  const { exitCode, stdout } = await options.runMise(args, env)
  // mise's output and errors can hold the values, so neither is shown.
  if (exitCode !== 0) {
    throw new Error(`${command} failed with exit code ${exitCode}`)
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(stdout)
  } catch {
    throw new Error(`${command} did not print valid JSON`)
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`${command} did not print a JSON object`)
  }
  return parsed as Record<string, unknown>
}

/**
 * Export mise's environment to later steps: variables through GITHUB_ENV and
 * mise's PATH entries through GITHUB_PATH. Every value mise marks as redacted
 * is masked before anything is written. The evaluations and the checks all
 * happen before the first write, so a failure in them exports nothing. A
 * failure while writing can leave the variables already appended.
 */
export async function exportMiseEnvironment(
  options: EnvExportOptions
): Promise<void> {
  const env = miseEnvForExport(options.env, options.persistGitHubToken)
  const currentPath = options.env.PATH ?? ''

  const version = await options.runMise(['version'], env)
  const redacted = version.exitCode !== 0 || supportsRedacted(version.stdout)

  const vars = await readEnvJson(options, ['env', '--json'], env)
  if (redacted) {
    const redactedVars = await readEnvJson(
      options,
      ['env', '--redacted', '--json'],
      env
    )
    // Each call evaluates the config again, and a value can differ between
    // them, so mask what was exported as well as what was reported redacted.
    const secrets = new Set<string>()
    for (const [key, value] of Object.entries(redactedVars)) {
      if (typeof value === 'string') secrets.add(value)
      const exported = Object.hasOwn(vars, key) ? vars[key] : undefined
      if (typeof exported === 'string') secrets.add(exported)
    }
    secrets.delete('')
    for (const secret of secrets) options.setSecret(secret)
    options.info(`Masked ${secrets.size} redacted values`)
  } else {
    options.info(
      'This mise cannot report redacted values (mise 2025.8.18 or later can), so none are masked'
    )
  }

  // Only PATH itself is the path; on Linux and macOS `path` is a different
  // variable.
  const isPath = (key: string): boolean =>
    options.platform === 'win32' ? key.toUpperCase() === 'PATH' : key === 'PATH'

  const variables: [string, string][] = []
  let computedPath: string | undefined
  for (const [key, value] of Object.entries(vars)) {
    if (typeof value !== 'string') continue
    if (isPath(key)) {
      computedPath ??= value
      continue
    }
    // GITHUB_ENV takes `name<<delimiter` or `name=value` on one line, so these
    // would let a name add lines or variables of its own.
    if (!key || /[\r\n\0=]/.test(key) || key.includes('<<')) {
      throw new Error(
        'mise env reported a variable name that cannot be exported (empty, or containing a line break, NUL, "=" or "<<"); nothing was exported'
      )
    }
    variables.push([key, value])
  }

  let additions: string[] = []
  if (options.exportPath && computedPath !== undefined) {
    // GITHUB_PATH takes one entry per line.
    if (/[\r\n\0]/.test(computedPath)) {
      throw new Error(
        'mise env computed a PATH containing a line break or NUL; nothing was exported'
      )
    }
    additions = await selectAdditions(options, env, computedPath, currentPath)
  }

  for (const [key, value] of variables) options.exportVariable(key, value)
  options.info(`Exported ${variables.length} variables`)

  for (const entry of additions.slice().reverse()) {
    // The runner reads `##[` as a command marker anywhere in a log line.
    options.info(`Adding ${entry.replaceAll('##[', '## [')} to PATH`)
    options.addPath(entry)
  }
}

/**
 * The PATH entries to add, in order. Prefer the entries `mise env --paths`
 * reports, but only those that are entries of the computed PATH, since its
 * output has one entry per line and cannot be checked on its own.
 */
async function selectAdditions(
  options: EnvExportOptions,
  env: Record<string, string>,
  computedPath: string,
  currentPath: string
): Promise<string[]> {
  const { platform } = options
  const output = await options.runMise(['env', '--paths'], env)
  const reported = parseManagedPaths(output.exitCode, output.stdout)
  return selectPathAdditions(
    reported && matchReportedPaths(options, reported, computedPath),
    () => derivePathAdditions(computedPath, currentPath, platform)
  )
}

/** The computed PATH's own entries for the lines `mise env --paths` printed. */
function matchReportedPaths(
  options: EnvExportOptions,
  reported: string[],
  computedPath: string
): string[] {
  const { platform } = options
  const delimiter = platform === 'win32' ? ';' : ':'
  const entries = computedPath.split(delimiter).filter(Boolean)
  const exact = new Set(entries)
  const computed = new Map<string, string>()
  for (const entry of entries) {
    const key = normalizePathEntry(entry, platform)
    if (!computed.has(key)) computed.set(key, entry)
  }
  const additions: string[] = []
  let skipped = 0
  for (const line of reported) {
    // Two spellings that normalize alike can be different directories, so a
    // line that is itself in the PATH is exported as written.
    const entry = exact.has(line)
      ? line
      : computed.get(normalizePathEntry(line, platform))
    if (entry === undefined) skipped++
    else additions.push(entry)
  }
  if (skipped > 0) {
    options.warning(
      `Skipped ${skipped} PATH entries from mise env --paths that are not in the PATH mise computed`
    )
  }
  return additions
}
