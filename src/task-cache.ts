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
