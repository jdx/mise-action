import * as crypto from 'node:crypto'
import * as fs from 'node:fs'
import * as path from 'node:path'

/**
 * Checks for the mise data directory and its `bin/` directory after a cache
 * restore. The restored entry is untrusted: it can put links, FIFOs,
 * directories or huge files at the names the action reads and writes, so
 * nothing there is opened before `lstat` says it is a plain file of a sane size.
 */

// The checksum limits match those in shasums-cache.ts, which reads the files.
export const MAX_VERSION_RECORD_BYTES = 64
export const MAX_SHASUMS_BYTES = 1024 * 1024
export const MAX_MINISIG_BYTES = 16 * 1024
export const MAX_BINARY_BYTES = 1024 * 1024 * 1024

type Warn = (message: string) => void

function lstat(p: string): fs.Stats | undefined {
  return fs.lstatSync(p, { throwIfNoEntry: false })
}

/**
 * The size limit for a name the action manages in `bin/`, or undefined for a
 * name it leaves alone.
 */
export function managedLimit(
  name: string,
  platform: NodeJS.Platform = process.platform
): number | undefined {
  // Windows file names are case-insensitive, so `MISE.EXE` is `mise.exe`.
  const n = platform === 'win32' ? name.toLowerCase() : name
  const binaries =
    platform === 'win32' ? ['mise.exe', 'mise-shim.exe'] : ['mise']
  if (binaries.includes(n)) return MAX_BINARY_BYTES
  if (n === 'mise-version') return MAX_VERSION_RECORD_BYTES
  const shasums =
    platform === 'win32' ? /^shasums256-.+\.txt$/ : /^SHASUMS256-.+\.txt$/
  if (shasums.test(n)) return MAX_SHASUMS_BYTES
  const minisig =
    platform === 'win32'
      ? /^shasums256-.+\.txt\.minisig$/
      : /^SHASUMS256-.+\.txt\.minisig$/
  if (minisig.test(n)) return MAX_MINISIG_BYTES
  return undefined
}

/**
 * On Windows a bare `mise` resolves through PATHEXT, which tries `.COM` (and
 * others) before `.EXE`, so any other `mise.*` beside the verified `mise.exe`
 * would run in its place in later steps.
 */
export function isStrayWindowsMise(name: string): boolean {
  const lower = name.toLowerCase()
  return path.win32.parse(lower).name === 'mise' && lower !== 'mise.exe'
}

/**
 * Make the restored `bin/` safe to read and write: it must be a real
 * directory, and every name the action manages in it must be a regular file
 * (not a link) within its size limit. Anything else at those names is removed
 * and so treated as absent. Other names are left alone, since a self-hosted
 * runner may keep its own files there, except that on Windows other `mise.*`
 * entries are removed (see isStrayWindowsMise).
 */
export function checkRestoredBin(
  binDir: string,
  platform: NodeJS.Platform = process.platform,
  warn: Warn = () => {}
): void {
  const st = lstat(binDir)
  if (!st) return
  if (!st.isDirectory()) {
    warn(`Removing ${binDir}: it is not a directory`)
    fs.rmSync(binDir, { recursive: true, force: true })
    return
  }
  if (platform !== 'win32' && (st.mode & 0o700) !== 0o700) {
    try {
      fs.chmodSync(binDir, st.mode | 0o700)
    } catch {
      // Not ours to change; a later write reports the real problem.
    }
  }
  for (const name of fs.readdirSync(binDir)) {
    const p = path.join(binDir, name)
    if (platform === 'win32' && isStrayWindowsMise(name)) {
      warn(`Removing ${p}: only mise.exe may be named mise in ${binDir}`)
      fs.rmSync(p, { recursive: true, force: true })
      continue
    }
    const limit = managedLimit(name, platform)
    if (limit === undefined) continue
    const entry = lstat(p)
    if (!entry || (entry.isFile() && entry.size <= limit)) continue
    warn(`Removing ${p}: it is not a regular file within ${limit} bytes`)
    fs.rmSync(p, { recursive: true, force: true })
  }
}

/** SHA-256 of a regular file; throws for a link or anything else. */
export async function sha256RegularFile(p: string): Promise<string> {
  const st = await fs.promises.lstat(p)
  if (!st.isFile()) throw new Error(`${p} is not a regular file`)
  const hash = crypto.createHash('sha256')
  return hash.update(await fs.promises.readFile(p)).digest('hex')
}

export interface VerifiedFile {
  realpath: string
  digest: string
}

/** Where the verified file really is and its SHA-256, to notice later changes. */
export async function describeVerifiedFile(p: string): Promise<VerifiedFile> {
  return {
    realpath: await fs.promises.realpath(p),
    digest: await sha256RegularFile(p)
  }
}

/**
 * Whether `p` is still the regular file that was verified earlier: the same
 * contents, reached without a link that was not there before.
 */
export async function fileUnchanged(
  p: string,
  verified: VerifiedFile
): Promise<boolean> {
  try {
    return (
      (await fs.promises.realpath(p)) === verified.realpath &&
      (await sha256RegularFile(p)) === verified.digest
    )
  } catch {
    return false
  }
}

export interface DirSnapshot {
  existed: boolean
  /** Link text when the directory itself was a symlink. */
  link?: string
  realpath?: string
}

/** What the mise data directory was before a restore. */
export function snapshotDir(dir: string): DirSnapshot {
  const st = lstat(dir)
  if (!st) return { existed: false }
  let realpath: string | undefined
  try {
    realpath = fs.realpathSync(dir)
  } catch {
    realpath = undefined
  }
  return {
    existed: true,
    link: st.isSymbolicLink() ? fs.readlinkSync(dir) : undefined,
    realpath
  }
}

/**
 * Check the mise data directory after a restore. A restored archive can turn
 * it into a link to somewhere of its choosing; that link is removed (a link the
 * runner had there before is put back) and false is returned, so the caller
 * treats the restore as a miss. A link that was there before and still leads
 * to the same place is kept.
 */
export function checkRestoredDir(
  dir: string,
  before: DirSnapshot,
  warn: Warn = () => {}
): boolean {
  const st = lstat(dir)
  if (!st?.isSymbolicLink()) return true
  let realpath: string | undefined
  try {
    realpath = fs.realpathSync(dir)
  } catch {
    realpath = undefined
  }
  if (before.link !== undefined && realpath === before.realpath) return true
  warn(
    `Ignoring the restored mise cache: it made ${dir} a link to another place`
  )
  // rm never follows a link, so only the link itself goes.
  fs.rmSync(dir, { recursive: true, force: true })
  if (before.link !== undefined) {
    fs.symlinkSync(
      before.link,
      dir,
      process.platform === 'win32' ? 'junction' : undefined
    )
  }
  return false
}

/**
 * Run a cache restore and check the data directory afterwards, whatever the
 * restore did: a restore that fails or misses can still have extracted part of
 * the archive, a link included. The check runs when the restore throws too,
 * and the original error then propagates. When it removes a link the result is
 * a miss.
 */
export async function restoreChecked<T>(
  dir: string,
  restore: () => Promise<T | undefined>,
  warn: Warn = () => {}
): Promise<T | undefined> {
  const before = snapshotDir(dir)
  let result: T | undefined
  try {
    result = await restore()
  } finally {
    // A link removed here makes the restore a miss, even when it threw.
    if (!checkRestoredDir(dir, before, warn)) result = undefined
  }
  return result
}

/**
 * Give a verified binary its execute bit when it lacks one (a cache can
 * restore it without). A binary that is already executable is left alone, so a
 * read-only or foreign-owned install keeps working; a failed chmod throws.
 */
export async function ensureExecutable(
  filePath: string,
  platform: NodeJS.Platform = process.platform,
  access: (p: string, mode: number) => Promise<void> = fs.promises.access,
  chmod: (p: string, mode: number) => Promise<void> = fs.promises.chmod
): Promise<void> {
  if (platform === 'win32') return
  try {
    await access(filePath, fs.constants.X_OK)
    return
  } catch {
    // Not executable by us: set the mode below.
  }
  await chmod(filePath, 0o755)
}
