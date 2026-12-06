import * as path from 'path'

/**
 * The directory mise keeps task artifacts in: `MISE_TASK_CACHE_DIR` when set,
 * else `task-artifacts` under mise's cache directory. mise stores its entries
 * in a versioned subdirectory of it, so the whole directory is cached.
 */
export function taskCacheDir(
  env: NodeJS.ProcessEnv,
  miseCacheDir: string
): string {
  return env.MISE_TASK_CACHE_DIR || path.join(miseCacheDir, 'task-artifacts')
}

/**
 * Keys for the task artifact cache. Entries are immutable, so each run saves
 * under a key of its own and later runs restore the newest one by prefix.
 */
export function taskCacheKeys(
  prefix: string,
  runId: string,
  runAttempt: string
): { saveKey: string; restoreKeys: string[] } {
  return {
    saveKey: `${prefix}-${runId}-${runAttempt}`,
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
