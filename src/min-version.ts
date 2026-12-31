import * as fs from 'fs'
import * as path from 'path'
import { parse } from 'smol-toml'

/**
 * Parses a mise version such as `2026.12.0` or `v2026.12.0` into its numeric
 * parts. Returns undefined for anything else, including prereleases.
 */
function parseMiseVersion(version: string): number[] | undefined {
  const match = version.trim().match(/^v?(\d+)\.(\d+)\.(\d+)$/)
  if (!match) return undefined
  return match.slice(1).map(Number)
}

/**
 * Validates the `min_version` input and returns it without a leading `v`, or
 * an empty string when it is unset.
 */
export function parseMinVersion(input: string): string {
  const trimmed = input.trim()
  if (!trimmed) return ''
  if (!parseMiseVersion(trimmed)) {
    throw new Error(
      `min_version must be a mise version such as 2026.12.0, got: ${input}`
    )
  }
  return trimmed.replace(/^v/, '')
}

/**
 * Whether `version` is older than `minVersion`. A version that can't be parsed
 * counts as older, so an unknown cached binary is replaced.
 */
export function isOlderThan(version: string, minVersion: string): boolean {
  const min = parseMiseVersion(minVersion)
  if (!min) return false
  const actual = parseMiseVersion(version)
  if (!actual) return true
  for (let i = 0; i < min.length; i++) {
    if (actual[i] !== min[i]) return actual[i] < min[i]
  }
  return false
}

/**
 * The oldest mise the action installs or keeps when `version` is not set.
 * The release index that picks an unpinned mise is not signed, so it could
 * otherwise pick a genuine old release without `--locked` (added in
 * 2025.11.11) or `env --redacted` (added in 2025.8.18). A pinned `version` is
 * never held to it.
 */
export const UNPINNED_MISE_FLOOR = '2025.11.11'

/**
 * Fails when the release selected for an unpinned run, after any raise to
 * `min_version`, is older than {@link UNPINNED_MISE_FLOOR}.
 */
export function checkUnpinnedFloor(selected: string): void {
  if (isOlderThan(selected, UNPINNED_MISE_FLOOR)) {
    throw new Error(
      `The mise release index selected mise ${selected}, which is older than ${UNPINNED_MISE_FLOOR}, the oldest release this action installs when \`version\` is not set. Set \`version\` to pin the mise release to install, or raise \`min_version\`.`
    )
  }
}

/**
 * Why a cached mise recorded as `recorded` must be updated in a run that does
 * not pin `version`, or undefined when it can be kept.
 */
export function cachedMiseUpdateReason(
  recorded: string,
  minVersion: string
): string | undefined {
  if (minVersion && isOlderThan(recorded, minVersion)) {
    return `older than min_version ${minVersion}`
  }
  if (isOlderThan(recorded, UNPINNED_MISE_FLOOR)) {
    return `older than ${UNPINNED_MISE_FLOOR}, the oldest mise this action keeps when \`version\` is not set`
  }
  return undefined
}

// The config files mise reads from a directory, without `.toml`. `conf.d` is
// left out: a project's oldest mise belongs in its main config.
const CONFIG_NAMES = [
  '.config/mise/config',
  '.config/mise/mise',
  '.config/mise',
  '.mise/config',
  'mise/config',
  '.mise',
  'mise'
]

export type ConfigMinVersion = { version: string; file: string }

/**
 * The newest `min_version` among the config files mise would load from `cwd`,
 * in it and its parents up to `workspace`. mise refuses to run with an older
 * release than any of them asks for.
 *
 * mise is not installed yet, so it can't be asked. A file that can't be read
 * here is skipped: mise reports what is wrong with it once it runs.
 */
export function configMinVersion(
  cwd: string,
  workspace: string,
  miseEnv = ''
): ConfigMinVersion | undefined {
  const suffixes = ['', '.local']
  for (const env of miseEnv.split(',').map(name => name.trim())) {
    if (env) suffixes.push(`.${env}`, `.${env}.local`)
  }

  let newest: ConfigMinVersion | undefined
  for (const dir of dirsUpTo(cwd, workspace)) {
    for (const name of CONFIG_NAMES) {
      for (const suffix of suffixes) {
        const file = path.join(dir, `${name}${suffix}.toml`)
        const version = readMinVersion(file)
        if (version && (!newest || isOlderThan(newest.version, version))) {
          newest = { version, file }
        }
      }
    }
  }
  return newest
}

/**
 * `cwd` and its parents up to `workspace`, or only `cwd` outside of it. Counts
 * the steps up instead of comparing paths, whose letter case can differ on
 * Windows.
 */
export function dirsUpTo(
  cwd: string,
  workspace: string,
  { resolve, relative, isAbsolute, dirname, sep }: typeof path.posix = path
): string[] {
  const dirs = [resolve(cwd)]
  const rel = relative(resolve(workspace), dirs[0])
  const parts = rel ? rel.split(sep) : []
  if (parts[0] === '..' || isAbsolute(rel)) return dirs
  while (dirs.length <= parts.length) dirs.push(dirname(dirs[dirs.length - 1]))
  return dirs
}

function readMinVersion(file: string): string | undefined {
  try {
    const value = parse(fs.readFileSync(file, 'utf8')).min_version
    // Either a version, or a table where only `hard` stops mise.
    const hard =
      value && typeof value === 'object' && 'hard' in value ? value.hard : value
    if (typeof hard !== 'string') return undefined
    // mise takes `2026.11` too, which allows the same releases as `2026.11.0`.
    const full = hard.trim().replace(/^v?\d+\.\d+$/, '$&.0')
    return parseMinVersion(full) || undefined
  } catch {
    return undefined
  }
}
