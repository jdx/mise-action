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
