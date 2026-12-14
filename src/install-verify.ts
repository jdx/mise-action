import * as fs from 'fs'
import * as path from 'path'

/**
 * Makes text from a tool that read an unverified archive safe to put in an
 * error message: control characters are dropped, a line that would start a
 * workflow command (`::...`, even after leading whitespace) is prefixed, and
 * `##[`, which the runner recognizes anywhere in a line, is broken up.
 */
export function sanitizeToolOutput(text: string, maxLength = 2000): string {
  const cleaned = text
    .replace(/\r\n?/g, '\n')
    // Everything but newline, plus the Unicode line and paragraph separators.
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u2028\u2029]/g, '')
    .split('\n')
    .map(line => line.replaceAll('##[', '## ['))
    .map(line => (/^\s*::/.test(line) ? `| ${line}` : line))
    .join('\n')
    .trim()
  return cleaned.length > maxLength
    ? `${cleaned.slice(0, maxLength)}...`
    : cleaned
}

export interface QuietOutput {
  exitCode: number
  stdout: string
  stderr: string
}

export type QuietExec = (
  command: string,
  args: string[],
  options?: { env?: Record<string, string> }
) => Promise<QuietOutput>

/**
 * Runs a tool that reads an unverified archive without letting its output
 * reach the log: nothing is printed on success, and a failure throws an error
 * carrying the sanitized output.
 */
export async function runQuiet(
  run: QuietExec,
  command: string,
  args: string[],
  options?: { env?: Record<string, string> }
): Promise<void> {
  let result: QuietOutput
  try {
    result = await run(command, args, options)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    throw new Error(`${command} failed: ${sanitizeToolOutput(message)}`, {
      cause: err
    })
  }
  if (result.exitCode !== 0) {
    const output = sanitizeToolOutput(`${result.stderr}\n${result.stdout}`)
    throw new Error(
      `${command} failed with exit code ${result.exitCode}${output ? `: ${output}` : ''}`
    )
  }
}

export interface ExtractedFileOps {
  lstat: (p: string) => Promise<{ isFile: () => boolean }>
  realpath: (p: string) => Promise<string>
  sha256File: (p: string) => Promise<string>
}

const fileOps: Pick<ExtractedFileOps, 'lstat' | 'realpath'> = {
  lstat: p => fs.promises.lstat(p),
  realpath: p => fs.promises.realpath(p)
}

/**
 * Checks an extracted binary against the configured `sha256` before it is
 * moved anywhere. Only a regular file that really lives under `root` is
 * hashed, so an archive member that is a symlink, directory or FIFO can't make
 * the check read something else.
 */
export async function verifyExtractedBinary(
  filePath: string,
  root: string,
  want: string,
  sha256File: (p: string) => Promise<string>,
  ops: Pick<ExtractedFileOps, 'lstat' | 'realpath'> = fileOps
): Promise<void> {
  let stat: { isFile: () => boolean }
  try {
    stat = await ops.lstat(filePath)
  } catch {
    throw new Error(`mise binary not found in the archive at ${filePath}`)
  }
  if (!stat.isFile()) {
    throw new Error(`${filePath} in the archive is not a regular file`)
  }
  const realRoot = await ops.realpath(root)
  const realFile = await ops.realpath(filePath)
  if (!realFile.startsWith(realRoot + path.sep)) {
    throw new Error(`${filePath} in the archive resolves outside ${root}`)
  }
  const got = await sha256File(filePath)
  if (got !== want) {
    throw new Error(
      `SHA256 mismatch: expected ${want}, got ${got} for the mise binary in the downloaded archive`
    )
  }
}

/**
 * Compares an installed binary with the configured `sha256`. On a mismatch the
 * listed files are removed first, so nothing unverified stays where PATH may
 * already point.
 */
export async function verifyInstalledBinary(
  filePath: string,
  want: string,
  removeOnMismatch: string[],
  sha256File: (p: string) => Promise<string>,
  rm: (p: string) => Promise<void>
): Promise<void> {
  const got = await sha256File(filePath)
  if (got === want) return
  for (const p of removeOnMismatch) {
    try {
      await rm(p)
    } catch {
      // The mismatch error below is the one to report.
    }
  }
  throw new Error(
    `SHA256 mismatch: expected ${want}, got ${got} for ${filePath}`
  )
}

export interface ShimDecision {
  install: boolean
  /** The zip failed the check, so a shim already on disk is not trusted. */
  removeExisting?: boolean
  reason?: string
}

/**
 * With `sha256` set only `mise.exe` is checked against the configured digest,
 * so `mise-shim.exe` from the same zip is installed only when the zip itself
 * verifies as a release asset. Without it the download was already verified.
 */
export async function shimInstallDecision(opts: {
  platform: string
  sha256: string
  verifyArchive: () => Promise<void>
}): Promise<ShimDecision> {
  if (opts.platform !== 'win32') return { install: false }
  if (!opts.sha256) return { install: true }
  try {
    await opts.verifyArchive()
    return { install: true }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    return {
      install: false,
      removeExisting: true,
      reason: sanitizeToolOutput(message)
    }
  }
}

/** What this run has done about `mise-shim.exe`. */
export interface ShimRunState {
  /** A shim was verified and installed in this run. */
  installed: boolean
  /** The shim was refused in this run; do not try again. */
  skipped: boolean
  /** A refused shim is still to be removed; setup must not finish with it. */
  removePending: boolean
}

export function createShimRunState(): ShimRunState {
  return { installed: false, skipped: false, removePending: false }
}

/**
 * Records a decision and says what to do with the shim file. A refusal removes
 * a shim that is already there (for example restored from the cache), unless
 * this run verified and installed it.
 */
export function settleShimDecision(
  state: ShimRunState,
  decision: ShimDecision
): 'install' | 'remove' | 'leave' {
  if (decision.install) {
    state.installed = true
    return 'install'
  }
  if (!decision.removeExisting) return 'leave'
  state.skipped = true
  if (state.installed) return 'leave'
  state.removePending = true
  return 'remove'
}

/**
 * Removes a shim that `settleShimDecision` refused. The removal stays pending
 * until it succeeds, so a caller that recovers from the failure (the download
 * falls back to another source) reaches it again and fails there instead of
 * finishing with the unverified shim in place.
 */
export async function removeRefusedShim(
  state: ShimRunState,
  shimPath: string,
  rm: (file: string) => Promise<void>
): Promise<void> {
  if (!state.removePending) return
  try {
    await rm(shimPath)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    throw new Error(
      `Could not remove the unverified ${shimPath}: ${sanitizeToolOutput(message)}`,
      { cause: err }
    )
  }
  state.removePending = false
}
