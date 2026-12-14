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
