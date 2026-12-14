import * as fs from 'fs'
import * as path from 'path'

/** The real path of `p`, or undefined when it cannot be read. */
export type RealPath = (p: string) => string | undefined

export function realPathOrUndefined(p: string): string | undefined {
  try {
    return fs.realpathSync(p)
  } catch {
    return undefined
  }
}

/**
 * The directories to add to PATH, in the order to add them. Each addition is
 * prepended, so the last one wins: the verified mise binary's directory goes
 * last, so `mise` resolves to it rather than to a `mise` in the shims
 * directory, which may be restored from the cache.
 */
export function misePathDirs(
  binDir: string,
  shimsDir: string,
  addShims: boolean
): string[] {
  return addShims ? [shimsDir, binDir] : [binDir]
}

/**
 * `pathValue` without the entries inside any of `dirs`. The mise data
 * directory may come from the cache, so programs the action starts by name
 * (tar, zstd, curl, ldd, ...) must not be looked up there. An entry is also
 * left out when `realpath` places it inside one of `dirs`, so a PATH entry
 * that reaches the directory through a link does not stay searchable. An entry
 * whose real path cannot be read is judged by its spelling alone.
 */
export function pathOutside(
  pathValue: string,
  dirs: string[],
  platform: NodeJS.Platform = process.platform,
  realpath: RealPath = () => undefined
): string {
  const p = platform === 'win32' ? path.win32 : path.posix
  const fold = (s: string): string =>
    platform === 'win32' ? s.toLowerCase() : s
  const real = (s: string): string[] => {
    const r = realpath(s)
    return r === undefined ? [] : [r]
  }
  const excluded = dirs.flatMap(dir => [dir, ...real(dir)])
  const inside = (entry: string): boolean =>
    excluded.some(dir => {
      const rel = p.relative(fold(p.resolve(dir)), fold(p.resolve(entry)))
      return (
        rel === '' ||
        (rel !== '..' && !rel.startsWith(`..${p.sep}`) && !p.isAbsolute(rel))
      )
    })
  return pathValue
    .split(p.delimiter)
    .filter(entry => !entry || !(inside(entry) || real(entry).some(inside)))
    .join(p.delimiter)
}

/**
 * Run `fn` with `env.PATH` set to `pathOutside(env.PATH, dirs)`, and put it
 * back afterwards.
 */
export async function withPathOutside<T>(
  dirs: string[],
  fn: () => Promise<T>,
  env: NodeJS.ProcessEnv = process.env,
  realpath: RealPath = realPathOrUndefined
): Promise<T> {
  const saved = env.PATH
  if (saved !== undefined) {
    env.PATH = pathOutside(saved, dirs, process.platform, realpath)
  }
  try {
    return await fn()
  } finally {
    if (saved !== undefined) env.PATH = saved
  }
}
