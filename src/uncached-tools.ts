import * as fs from 'fs'
import * as path from 'path'

// Shared by every use of the action in a job, so that a later use that installs
// and caches more tools replaces what an earlier one recorded.
const RECORD_FILE = 'mise-action-cached-tools.json'
const MAX_LISTED = 10

/**
 * Every installed `tool@version` in a mise data directory. Read from disk
 * rather than `mise ls` so the post step can't trigger installs or hooks.
 */
export function installedTools(dataDir: string): string[] {
  const installs = path.join(dataDir, 'installs')
  const tools: string[] = []
  for (const dir of subdirectories(installs)) {
    const versions = subdirectories(path.join(installs, dir))
    if (!versions.length) continue
    const name = toolName(path.join(installs, dir)) ?? dir
    tools.push(...versions.map(version => `${name}@${version}`))
  }
  return tools.sort()
}

/** Real subdirectories: aliases such as `24` or `latest` are links or files. */
function subdirectories(dir: string): string[] {
  let entries: fs.Dirent[]
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true })
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return []
    throw err
  }
  return entries
    .filter(entry => entry.isDirectory() && !entry.name.startsWith('.'))
    .map(entry => entry.name)
}

/** The name used in mise.toml, such as `npm:cowsay` for `npm-cowsay`. */
function toolName(toolDir: string): string | undefined {
  try {
    const manifest = fs.readFileSync(
      path.join(toolDir, '.mise.backend.toml'),
      'utf8'
    )
    return /^short\s*=\s*"([^"\\]+)"/m.exec(manifest)?.[1]
  } catch {
    return undefined
  }
}

function readRecords(tempDir: string): Record<string, unknown> {
  try {
    const records: unknown = JSON.parse(
      fs.readFileSync(path.join(tempDir, RECORD_FILE), 'utf8')
    )
    if (records && typeof records === 'object' && !Array.isArray(records)) {
      return records as Record<string, unknown>
    }
  } catch {
    // No record yet, or not one this action wrote.
  }
  return {}
}

export function recordInstalledTools(
  tempDir: string,
  dataDir: string,
  tools: string[]
): void {
  const records = { ...readRecords(tempDir), [dataDir]: tools }
  fs.writeFileSync(path.join(tempDir, RECORD_FILE), JSON.stringify(records))
}

export function readInstalledTools(
  tempDir: string,
  dataDir: string
): string[] | undefined {
  const tools = readRecords(tempDir)[dataDir]
  return Array.isArray(tools) && tools.every(tool => typeof tool === 'string')
    ? tools
    : undefined
}

/**
 * The warning for tools installed since the action's own install, if any.
 * `installArgs` is undefined with `bootstrap`, which doesn't accept them.
 */
export function uncachedToolsWarning(
  before: string[],
  after: string[],
  installArgs: string | undefined
): string | undefined {
  const cached = new Set(before)
  const added = after.filter(tool => !cached.has(tool))
  if (!added.length) return undefined

  const more = added.length - MAX_LISTED
  const names =
    added.slice(0, MAX_LISTED).join(', ') +
    (more > 0 ? ` and ${more} more` : '')
  let advice = 'Set `cache_save_post: true` to cache tools that tasks install.'
  if (installArgs?.trim()) {
    advice =
      'Add them to `install_args` to cache them. If `mise run` installed them and does not need them, set MISE_TASK_RUN_AUTO_INSTALL=false.'
  } else if (installArgs !== undefined) {
    advice =
      'If they are lazy tools, set `install_args: --include-lazy` to cache them.'
  }
  return `Later steps installed tools that are not in the mise cache, so every run installs them again: ${names}. ${advice} See https://github.com/jdx/mise-action#tools-installed-after-the-cache-is-saved`
}
