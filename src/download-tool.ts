/**
 * Runs curl or wget for one download with limits enforced in node as well as
 * by the tool: a wall-clock deadline and a cap on the size of the body, so a
 * stalled or endless response can neither hang the job nor fill the disk.
 */
import { spawn as nodeSpawn } from 'node:child_process'
import fs from 'node:fs'

export type DownloadTool = 'curl' | 'wget'

/** Which wget is installed: BusyBox rejects GNU's long options. */
export type WgetFlavor = 'gnu' | 'busybox' | 'unknown'

export interface DownloadLimits {
  /** Largest body accepted, in bytes. */
  maxBytes: number
  /** Wall-clock limit for one attempt, in milliseconds. */
  timeoutMs: number
}

const MiB = 1024 * 1024

/** VERSION, releases.tsv, checksums, signatures and the packslip bundle (all under 50 KiB today). */
export const TEXT_LIMITS: DownloadLimits = {
  maxBytes: 8 * MiB,
  timeoutMs: 2 * 60_000
}

/** Release archives and the CDN binary (the Windows binary is about 290 MB today). */
export const FILE_LIMITS: DownloadLimits = {
  maxBytes: 3 * 1024 * MiB,
  timeoutMs: 20 * 60_000
}

/** stdout and stderr carry only curl's status line or wget's response headers. */
const OUTPUT_CAP = MiB

/**
 * curl arguments for one attempt. Only https is allowed, also after a
 * redirect; a transfer that stays below 1 KiB/s for a minute counts as
 * stalled. `-q` is not passed, so a runner's ~/.curlrc proxy or CA settings
 * still apply.
 */
export function curlArgs(
  url: string,
  outPath: string,
  writeOut: string,
  limits: DownloadLimits
): string[] {
  return [
    '-sSL',
    '--proto',
    '=https',
    '--proto-redir',
    '=https',
    '--connect-timeout',
    '30',
    '--speed-limit',
    '1024',
    '--speed-time',
    '60',
    '--max-time',
    String(Math.ceil(limits.timeoutMs / 1000)),
    '--max-filesize',
    String(limits.maxBytes),
    '-w',
    writeOut,
    '--output',
    outPath,
    url
  ]
}

/**
 * wget arguments for one attempt. GNU wget reads ~/.netrc and would send its
 * logins to whatever host a redirect names, so it gets `--no-netrc`; BusyBox
 * wget has no netrc support and rejects unknown long options, so it only gets
 * its read timeout.
 */
export function wgetArgs(
  url: string,
  outPath: string,
  flavor: WgetFlavor
): string[] {
  const extra =
    flavor === 'gnu'
      ? ['--no-netrc', '--timeout=60', '--max-redirect=10']
      : flavor === 'busybox'
        ? ['-T', '60']
        : []
  return ['-q', '--tries=1', '--server-response', ...extra, '-O', outPath, url]
}

/** The installed wget, from the output of `wget --version`. */
export function wgetFlavor(versionOutput: string): WgetFlavor {
  if (/BusyBox/.test(versionOutput)) return 'busybox'
  if (/GNU Wget/i.test(versionOutput)) return 'gnu'
  return 'unknown'
}

/**
 * Whether following `locations` (the `Location:` headers of a redirect chain,
 * possibly relative) from `url` reached anything but https. wget follows such
 * a redirect, so the response is rejected afterwards.
 */
export function leftHttps(url: string, locations: string[]): boolean {
  try {
    let current = new URL(url)
    if (current.protocol !== 'https:') return true
    for (const location of locations) {
      current = new URL(location, current)
      if (current.protocol !== 'https:') return true
    }
    return false
  } catch {
    return true
  }
}

/**
 * The `Location:` headers of the redirects wget followed, from its
 * `--server-response` output. Every 3xx but 304 counts: GNU wget also follows
 * a 300 that names a `Location:`, and counting a status wget does not follow
 * can only refuse a download, never accept one. A `Location:` on any other
 * response (a 200, say) is not followed and is ignored.
 */
export function redirectLocations(serverResponse: string): string[] {
  const followed = (code: number): boolean =>
    code >= 300 && code < 400 && code !== 304
  const locations: string[] = []
  let following = false
  for (const line of serverResponse.split(/\r?\n/)) {
    const status = /^\s*HTTP\/\S+\s+(\d{3})/.exec(line)
    if (status) {
      following = followed(Number(status[1]))
      continue
    }
    const location = /^\s*Location:\s*(\S+)/i.exec(line)
    if (location && following) locations.push(location[1])
  }
  return locations
}

/**
 * The file names to look up for a downloader. On Windows the lookup names the
 * native executable outright: a PATH search for the bare name returns one
 * match per directory in PATHEXT order, so a `curl.cmd` beside `curl.exe`
 * could hide the executable when PATHEXT lists `.CMD` first.
 */
export function nativeToolNames(
  name: string,
  platform: NodeJS.Platform
): string[] {
  return platform === 'win32' ? [`${name}.exe`, `${name}.com`] : [name]
}

/**
 * The first candidate that `spawn` can start without a shell. On Windows that
 * is a `.exe` or `.com` file: `.cmd`, `.bat` and `.ps1` wrappers need a shell,
 * and running them through one reopens argument escaping.
 */
export function pickNativeTool(
  candidates: string[],
  platform: NodeJS.Platform
): string | undefined {
  if (platform !== 'win32') return candidates[0]
  return candidates.find(c => /\.(exe|com)$/i.test(c))
}

export interface ToolRun {
  exitCode: number
  stdout: string
  stderr: string
  /** Set when node stopped the tool: it ran too long or the body got too large. */
  limit?: 'time' | 'size'
}

export interface RunDeps {
  spawn?: typeof nodeSpawn
  /** Size of the output file, or undefined while it doesn't exist. */
  fileSize?: (path: string) => Promise<number | undefined>
  removeFile?: (path: string) => Promise<void>
  pollMs?: number
}

async function statSize(p: string): Promise<number | undefined> {
  try {
    return (await fs.promises.stat(p)).size
  } catch {
    return undefined
  }
}

/**
 * Run `command` with `args`, which write the body to `outPath`, and stop it
 * when it exceeds `limits`. On a limit the partial file is removed. The tools'
 * own limits do most of the work; these catch what they can't, such as wget
 * receiving a slow trickle or curl not knowing the size in advance.
 */
export async function runDownloadTool(
  command: string,
  args: string[],
  outPath: string | undefined,
  limits: DownloadLimits,
  deps: RunDeps = {}
): Promise<ToolRun> {
  const spawn = deps.spawn ?? nodeSpawn
  const fileSize = deps.fileSize ?? statSize
  const removeFile =
    deps.removeFile ?? ((p: string) => fs.promises.rm(p, { force: true }))
  const pollMs = deps.pollMs ?? 100

  const child = spawn(command, args, {
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true
  })
  let limit: ToolRun['limit']
  const stop = (why: 'time' | 'size'): void => {
    if (limit) return
    limit = why
    child.kill('SIGKILL')
  }
  const collect = (stream: NodeJS.ReadableStream | null): (() => string) => {
    const chunks: Buffer[] = []
    let size = 0
    stream?.on('data', (chunk: Buffer) => {
      size += chunk.length
      if (size > OUTPUT_CAP) return stop('size')
      chunks.push(chunk)
    })
    return () => Buffer.concat(chunks).toString('utf8')
  }
  const stdout = collect(child.stdout)
  const stderr = collect(child.stderr)

  const timer = setTimeout(() => stop('time'), limits.timeoutMs)
  let polling = false
  const poll = setInterval(() => {
    if (!outPath || polling || limit) return
    polling = true
    void fileSize(outPath).then(size => {
      polling = false
      if (size !== undefined && size > limits.maxBytes) stop('size')
    })
  }, pollMs)

  let exitCode: number
  try {
    exitCode = await new Promise<number>((resolve, reject) => {
      child.once('error', reject)
      child.once('close', code => resolve(code ?? -1))
    })
  } finally {
    clearTimeout(timer)
    clearInterval(poll)
  }
  // The tool may have written the last chunk between two polls.
  if (!limit && outPath) {
    const size = await fileSize(outPath)
    if (size !== undefined && size > limits.maxBytes) limit = 'size'
  }
  if (limit && outPath) await removeFile(outPath)
  return { exitCode, stdout: stdout(), stderr: stderr(), limit }
}
