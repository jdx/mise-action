import * as fs from 'fs'
import * as path from 'path'

const ROOT_MISE_LOCK_FILE_PATTERNS = [/^\.?mise(?:\.[^.]+)?\.lock$/]
const CONFIG_DIR_MISE_LOCK_FILE_PATTERNS = [/^mise(?:\.[^.]+)?\.lock$/]
const CONFIG_MISE_LOCK_FILE_PATTERNS = [/^config(?:\.[^.]+)?\.lock$/]

/** Whether `startDir` or a parent holds a mise lock file. */
export function hasMiseLockFile(startDir: string): boolean {
  let dir = path.resolve(startDir)

  while (true) {
    if (directoryHasMiseLockFile(dir)) return true

    const parent = path.dirname(dir)
    if (parent === dir) return false
    dir = parent
  }
}

function directoryHasMiseLockFile(dir: string): boolean {
  return (
    hasMatchingLockFile(dir, ROOT_MISE_LOCK_FILE_PATTERNS) ||
    hasMatchingLockFile(
      path.join(dir, '.config'),
      CONFIG_DIR_MISE_LOCK_FILE_PATTERNS
    ) ||
    hasMatchingLockFile(path.join(dir, '.config', 'mise'), [
      ...ROOT_MISE_LOCK_FILE_PATTERNS,
      ...CONFIG_MISE_LOCK_FILE_PATTERNS
    ]) ||
    hasMatchingLockFile(path.join(dir, '.mise'), [
      ...ROOT_MISE_LOCK_FILE_PATTERNS,
      ...CONFIG_MISE_LOCK_FILE_PATTERNS
    ]) ||
    hasMatchingLockFile(path.join(dir, 'mise'), [
      ...ROOT_MISE_LOCK_FILE_PATTERNS,
      ...CONFIG_MISE_LOCK_FILE_PATTERNS
    ])
  )
}

function hasMatchingLockFile(dir: string, patterns: RegExp[]): boolean {
  try {
    const stat = fs.statSync(dir, { throwIfNoEntry: false })
    if (!stat?.isDirectory()) return false

    return fs
      .readdirSync(dir, { withFileTypes: true })
      .some(
        entry =>
          patterns.some(pattern => pattern.test(entry.name)) &&
          isRegularFile(dir, entry)
      )
  } catch {
    return false
  }
}

// mise reads a lock file through a symlink, so a link to a regular file counts.
// A dangling link does not.
function isRegularFile(dir: string, entry: fs.Dirent): boolean {
  if (entry.isFile()) return true
  if (!entry.isSymbolicLink()) return false
  try {
    return (
      fs
        .statSync(path.join(dir, entry.name), { throwIfNoEntry: false })
        ?.isFile() ?? false
    )
  } catch {
    // A link that loops or cannot be stat-ed is not a lock file; keep scanning.
    return false
  }
}

/**
 * Whether to install with `--locked`. A lock file the installed mise cannot
 * enforce is reported rather than skipped silently.
 */
export async function useLockedInstall(
  hasLockFile: boolean,
  miseSupportsLocked: () => Promise<boolean>,
  warn: (message: string) => void
): Promise<boolean> {
  if (!hasLockFile) return false
  if (await miseSupportsLocked()) return true
  warn(
    'Found a mise lock file, but the installed mise has no `--locked` flag (added in mise 2025.11.11), so the lock file is not enforced. Set `version` to 2025.11.11 or later to enforce it.'
  )
  return false
}
