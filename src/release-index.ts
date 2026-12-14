const NUMBER = '(0|[1-9]\\d*)'
const VERSION = `${NUMBER}\\.${NUMBER}\\.${NUMBER}`
const VERSION_PATTERN = new RegExp(`^${VERSION}$`)
// Publication times are Unix seconds, ten digits from 2001 to 2286, so a row
// cut off inside its timestamp is rejected rather than read as an old date.
const ROW_PATTERN = new RegExp(`^v(${VERSION})\\t([1-9]\\d{9})$`)

/**
 * Parses a mise version taken from an unsigned index: exactly three decimal
 * numbers without leading zeros, and nothing else. Returns the numeric parts,
 * or undefined for anything else.
 */
export function parseExactMiseVersion(version: string): number[] | undefined {
  const match = VERSION_PATTERN.exec(version)
  if (!match) return undefined
  const parts = match.slice(1).map(Number)
  return parts.every(Number.isSafeInteger) ? parts : undefined
}

/**
 * Parses the body of mise.jdx.dev/VERSION. The body is not signed and goes
 * into log lines, file names and URLs, so anything but a plain version fails
 * without echoing it.
 */
export function parseVersionFile(body: string): string {
  const version = body.trim().replace(/^v/, '')
  if (!parseExactMiseVersion(version)) {
    throw new Error('https://mise.jdx.dev/VERSION is not a mise version')
  }
  return version
}

type MiseRelease = {
  version: string
  publishedAt: number
}

/** Select the highest eligible mise calendar version from the published index. */
export function selectMiseRelease(
  index: string,
  cutoff: Date
): MiseRelease | undefined {
  if (!Number.isFinite(cutoff.getTime())) {
    throw new Error('Invalid minimum release age cutoff')
  }
  let selected: MiseRelease | undefined
  let selectedKey: number[] | undefined
  for (const line of index.split(/\r?\n/)) {
    if (!line.trim()) continue
    const match = ROW_PATTERN.exec(line)
    if (!match) throw new Error('Invalid mise release index row')
    const version = match[1]
    const key = parseExactMiseVersion(version)
    const publishedAt = Number(match[5])
    if (!key) throw new Error('Invalid mise release index row')
    if (publishedAt * 1000 > cutoff.getTime()) continue
    // This comparator is only for mise's numeric calendar versions, not tools.
    const previousKey = selectedKey
    const difference = previousKey
      ? key.map((part, i) => part - previousKey[i]).find(part => part !== 0) ||
        0
      : 1
    if (difference > 0) {
      selected = { version, publishedAt }
      selectedKey = key
    }
  }
  return selected
}

// The first mise release with minisign-signed SHASUMS256.txt.
const MINISIGN_STARTED_AT = [2024, 12, 24]

/**
 * Whether `version` is a mise release from before signed checksums. The whole
 * string must be a version; anything else is not exempt.
 */
export function miseReleasePredatesMinisign(version: string): boolean {
  const parts = parseExactMiseVersion(version.replace(/^v/, ''))
  if (!parts) return false
  for (let i = 0; i < parts.length; i++) {
    if (parts[i] !== MINISIGN_STARTED_AT[i]) {
      return parts[i] < MINISIGN_STARTED_AT[i]
    }
  }
  return false
}

/**
 * Whether mise `version` may be installed without signed checksums. Only a
 * release the workflow pinned with the `version` input qualifies: an unpinned
 * version comes from an unsigned index, which must not be able to turn the
 * check off by naming an old release.
 */
export function mayInstallWithoutSignedChecksums(
  version: string,
  pinnedVersion: string
): boolean {
  const pinned = pinnedVersion.trim().replace(/^v/, '')
  return (
    Boolean(pinned) &&
    pinned === version.replace(/^v/, '') &&
    miseReleasePredatesMinisign(pinned)
  )
}
