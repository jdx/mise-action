import * as fs from 'fs'
import * as path from 'path'

/**
 * The directory mise keeps task artifacts in: `MISE_TASK_CACHE_DIR` when set,
 * else `task-artifacts` under mise's cache directory. mise stores its entries
 * in a versioned subdirectory of it, so the whole directory is cached.
 */
export function taskCacheDir(
  env: NodeJS.ProcessEnv,
  miseCacheDir: string,
  cwd: string
): string {
  // mise resolves a relative value from its working directory, and the cache
  // calls would resolve it from the workspace root.
  if (env.MISE_TASK_CACHE_DIR) return path.resolve(cwd, env.MISE_TASK_CACHE_DIR)
  return path.join(miseCacheDir, 'task-artifacts')
}

/**
 * Keys for the task artifact cache. Entries are immutable, so each run saves
 * under a key of its own and later runs restore the newest one by prefix.
 */
export function taskCacheKeys(
  prefix: string,
  runId: string,
  runAttempt: string,
  unique: string
): { saveKey: string; restoreKeys: string[] } {
  // `unique` keeps matrix jobs, which share a run id and attempt, from
  // reserving the same key so that only one of them could save.
  return {
    saveKey: `${prefix}-${runId}-${runAttempt}-${unique}`,
    restoreKeys: [`${prefix}-`]
  }
}

/**
 * Whether this run may save the task cache. Task outputs can hold anything a
 * task wrote, so a pull request does not write a cache later runs restore.
 */
export function maySaveTaskCache(
  eventName: string | undefined,
  saveOnPullRequest: boolean
): boolean {
  if (saveOnPullRequest) return true
  return !(eventName ?? '').startsWith('pull_request')
}

/**
 * Why the task cache directory can't go through `@actions/cache`, or undefined
 * when it can. The cache library joins paths with newlines and expands each as
 * a glob pattern, so a directory name holding a line break or a glob character
 * would save other paths. The library also trims each pattern, and on Linux
 * and macOS reads a backslash as an escape. Spaces inside a name are fine.
 */
export function unsafeTaskCacheDirReason(
  dir: string,
  platform: NodeJS.Platform = process.platform
): string | undefined {
  if (/[\r\n]/.test(dir)) return 'its path contains a line break'
  if (dir !== dir.trim()) {
    return 'its path starts or ends with whitespace, which the cache library trims'
  }
  if (platform !== 'win32' && dir.includes('\\')) {
    return 'its path contains a backslash, which the cache library reads as an escape'
  }
  // The cache library's glob matching has braces, extended patterns and
  // negation turned off, so only these are patterns in an absolute path.
  const glob = /[*?[\]]/.exec(dir)
  if (glob) {
    return `its path contains the glob character ${JSON.stringify(glob[0])}`
  }
  return undefined
}

/**
 * Whether one directory is the other or inside it. Windows paths compare
 * without regard to case.
 */
export function directoriesNest(
  a: string,
  b: string,
  platform: NodeJS.Platform = process.platform
): boolean {
  const p = platform === 'win32' ? path.win32 : path.posix
  const fold = (s: string) => (platform === 'win32' ? s.toLowerCase() : s)
  const x = fold(p.resolve(a))
  const y = fold(p.resolve(b))
  const inside = (parent: string, child: string) => {
    const rel = p.relative(parent, child)
    return (
      rel === '' ||
      (rel !== '..' && !rel.startsWith(`..${p.sep}`) && !p.isAbsolute(rel))
    )
  }
  return inside(x, y) || inside(y, x)
}

/**
 * The real path of `p`, with the spelling the file system stores. The native
 * call is the one that returns the stored case on a volume that ignores case
 * (the default on macOS and Windows), so `MISE/tasks` and `mise` compare as
 * the same directory there and as different ones on a volume that does not.
 */
export function nativeRealpath(p: string): string {
  return fs.realpathSync.native(p)
}

/** The target of the link at `p`, or undefined when `p` is not a link. */
export function linkTarget(p: string): string | undefined {
  try {
    return fs.readlinkSync(p)
  } catch {
    return undefined
  }
}

/**
 * How many links with a missing target one resolution may follow in all. The
 * count is shared by every step of the resolution, so a link that leads back
 * to itself (`a -> a/../a`) uses it up and the resolution ends.
 */
const MAX_DANGLING_LINKS = 40

/** What is left of the links one resolution may follow. */
export interface LinkBudget {
  left: number
}

/** Thrown when resolving a path would follow more links than allowed. */
export class TooManyLinksError extends Error {}

function spendLink(budget: LinkBudget, at: string): void {
  if (budget.left <= 0) {
    throw new TooManyLinksError(
      `resolving it follows more than ${MAX_DANGLING_LINKS} links (at ${at})`
    )
  }
  budget.left--
}

/**
 * The path with links resolved: the real path of `p` when it exists, else the
 * real path of its deepest existing ancestor with the missing parts appended.
 * `realpath` throws when a path does not exist. A link whose target does not
 * exist yet is followed by hand, since that target is where the directory
 * will be created.
 */
export function resolveExisting(
  p: string,
  platform: NodeJS.Platform = process.platform,
  realpath: (p: string) => string = nativeRealpath,
  readlink: (p: string) => string | undefined = linkTarget,
  budget: LinkBudget = { left: MAX_DANGLING_LINKS }
): string {
  const pp = platform === 'win32' ? path.win32 : path.posix
  const rest: string[] = []
  let cur = pp.resolve(p)
  for (;;) {
    try {
      return pp.join(realpath(cur), ...rest.reverse())
    } catch {
      const parent = pp.dirname(cur)
      if (parent === cur) return pp.resolve(p)
      const target = readlink(cur)
      if (target !== undefined) {
        spendLink(budget, cur)
        const from = resolveExisting(
          parent,
          platform,
          realpath,
          readlink,
          budget
        )
        return pp.join(
          followTarget(from, target, platform, realpath, readlink, budget),
          ...rest.reverse()
        )
      }
      rest.push(pp.basename(cur))
      cur = parent
    }
  }
}

/**
 * Where the link target `target`, read from a link in the real directory
 * `from`, leads. Its parts are taken in order, the way the file system does:
 * a link is followed before a later `..` steps out of it, so `jump/../tasks`
 * goes to the parent of wherever `jump` points. From the first part that does
 * not exist and is not a link, the rest is where the directory would be
 * created and is joined as written.
 */
export function followTarget(
  from: string,
  target: string,
  platform: NodeJS.Platform,
  realpath: (p: string) => string,
  readlink: (p: string) => string | undefined,
  budget: LinkBudget
): string {
  const pp = platform === 'win32' ? path.win32 : path.posix
  const root = pp.parse(target).root
  // A backslash separates only on Windows; elsewhere it is part of a name.
  const parts = target
    .slice(root.length)
    .split(platform === 'win32' ? /[\\/]/ : '/')
  let cur = root ? pp.resolve(from, root) : from
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i]
    if (part === '' || part === '.') continue
    if (part === '..') {
      cur = pp.dirname(cur)
      continue
    }
    const next = pp.join(cur, part)
    try {
      cur = realpath(next)
      continue
    } catch {
      // Missing, or a link whose target is missing.
    }
    const link = readlink(next)
    if (link === undefined) return pp.resolve(next, ...parts.slice(i + 1))
    spendLink(budget, next)
    cur = followTarget(cur, link, platform, realpath, readlink, budget)
  }
  return cur
}

/**
 * Why the task cache must be skipped, or undefined when it may be used. A
 * directory inside the mise data directory is already saved by the main cache
 * under a key that ignores `cache_tasks_key`.
 */
export function taskCacheSkipReason(
  dir: string,
  miseDataDir: string,
  platform: NodeJS.Platform = process.platform,
  realpath: (p: string) => string = nativeRealpath,
  readlink: (p: string) => string | undefined = linkTarget
): string | undefined {
  const unsafe = unsafeTaskCacheDirReason(dir, platform)
  if (unsafe) return unsafe
  let resolved: [string, string]
  try {
    resolved = [
      resolveExisting(dir, platform, realpath, readlink),
      resolveExisting(miseDataDir, platform, realpath, readlink)
    ]
  } catch (err) {
    // Where the directory really is cannot be told, so it may overlap.
    if (err instanceof TooManyLinksError) {
      return `the task cache directory ${dir} cannot be resolved: ${err.message}`
    }
    throw err
  }
  if (directoriesNest(resolved[0], resolved[1], platform)) {
    return `the task cache directory ${dir} and the mise data directory ${miseDataDir} overlap, so the main cache already holds it`
  }
  return undefined
}
