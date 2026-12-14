import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

export const MAX_SHASUMS_BYTES = 1024 * 1024
export const MAX_MINISIG_BYTES = 16 * 1024

/**
 * A regular file's text, or undefined when there is none within `limit`
 * bytes. Files in the mise bin directory may come from the cache, so a link,
 * FIFO, directory or huge file there is never opened.
 */
export function readRegularFile(p: string, limit: number): string | undefined {
  try {
    const st = fs.lstatSync(p, { throwIfNoEntry: false })
    if (!st?.isFile() || st.size > limit) return undefined
    return fs.readFileSync(p, 'utf8')
  } catch {
    return undefined
  }
}

/**
 * Write `data` to a new file beside `dest` and rename it over `dest`, so a
 * link the cache left at `dest` is replaced rather than written through.
 */
export function writeFileReplacing(dest: string, data: string): void {
  const tmp = path.join(
    path.dirname(dest),
    `.${path.basename(dest)}.${crypto.randomBytes(6).toString('hex')}.tmp`
  )
  try {
    fs.writeFileSync(tmp, data, { flag: 'wx' })
    fs.renameSync(tmp, dest)
  } catch (err) {
    fs.rmSync(tmp, { force: true })
    throw err
  }
}

export function shasumsPaths(dir: string, version: string): [string, string] {
  const file = path.join(dir, `SHASUMS256-${version}.txt`)
  return [file, `${file}.minisig`]
}

/** Whether a checksum list has an entry for one of `version`'s assets. */
export function listsVersion(shasums: string, version: string): boolean {
  const prefix = `mise-v${version}-`
  return shasums.split(/\r?\n/).some(line => {
    const match = line.match(/^[a-fA-F0-9]{64}\s+\*?(.+)$/)
    return match !== null && path.posix.basename(match[1]).startsWith(prefix)
  })
}

/**
 * The signed checksums saved beside the mise binary by an earlier run, or
 * undefined when there are none or the signature no longer verifies. The
 * cache is untrusted, so the signature is checked again on every read, and a
 * correctly signed list for another release is not accepted for this one.
 */
export function readCachedShasums(
  dir: string,
  version: string,
  verify: (shasums: string, minisig: string) => void
): string | undefined {
  const [shasumsPath, minisigPath] = shasumsPaths(dir, version)
  try {
    const shasums = readRegularFile(shasumsPath, MAX_SHASUMS_BYTES)
    const minisig = readRegularFile(minisigPath, MAX_MINISIG_BYTES)
    if (shasums === undefined || minisig === undefined) return undefined
    verify(shasums, minisig)
    return listsVersion(shasums, version) ? shasums : undefined
  } catch {
    return undefined
  }
}

/** Save verified checksums so a warm cache can verify mise without the network. */
export function writeCachedShasums(
  dir: string,
  version: string,
  shasums: string,
  minisig: string
): void {
  const [shasumsPath, minisigPath] = shasumsPaths(dir, version)
  try {
    fs.mkdirSync(dir, { recursive: true })
    // Replace rather than write through whatever the cache left at these names.
    writeFileReplacing(shasumsPath, shasums)
    writeFileReplacing(minisigPath, minisig)
  } catch {
    // Best effort: without the files the next run downloads them again.
  }
}
