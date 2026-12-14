import * as cache from '@actions/cache'
import * as io from '@actions/io'
import * as core from '@actions/core'
import * as exec from '@actions/exec'
import * as glob from '@actions/glob'
import * as crypto from 'crypto'
import * as fs from 'fs'
import * as os from 'os'
import * as path from 'path'
import * as Handlebars from 'handlebars'
import { cacheKeyToSave } from './cache-save.js'
import { cachePeriod } from './cache-period.js'
import { configFileGlobs, templateUsesFileHash } from './config-hash.js'
import { quoteForLog, withGuardedStdout } from './stdout-guard.js'
import { parseDuration, withThrottleRetry } from './cache-retry.js'
import {
  CURL_WRITE_OUT,
  downloadError,
  failedStatus,
  hostOf,
  isNotFoundError,
  parseCurlTrailer,
  redirectedHost,
  refusalError,
  type Refusal,
  retryDownload
} from './download-retry.js'
import {
  curlArgs,
  type DownloadLimits,
  type DownloadTool,
  FILE_LIMITS,
  leftHttps,
  nativeToolNames,
  pickNativeTool,
  redirectLocations,
  runDownloadTool,
  TEXT_LIMITS,
  wgetArgs,
  wgetFlavor,
  type WgetFlavor
} from './download-tool.js'
import {
  readCachedShasums,
  readRegularFile,
  shasumsPaths,
  writeCachedShasums,
  writeFileReplacing
} from './shasums-cache.js'
import { setupGitHubToken, takeJobToken } from './github-token.js'
import * as packslip from 'packslip'
import { tufCacheDirIn, verifyAgainstPackslip } from './packslip.js'
import { moveFile, tempRoot } from './file-move.js'
import {
  runQuiet,
  createShimRunState,
  removeRefusedShim,
  settleShimDecision,
  shimInstallDecision,
  verifyExtractedBinary,
  verifyInstalledBinary,
  type QuietExec
} from './install-verify.js'
import { parsePlugins } from './plugins.js'
import {
  mayInstallWithoutSignedChecksums,
  miseReleasePredatesMinisign,
  parseVersionFile,
  selectMiseRelease
} from './release-index.js'
import { toolVersionOutputs } from './tool-versions.js'
import { buildInstallCommand } from './install-args.js'
import { parseManagedPaths, selectPathAdditions } from './managed-paths.js'
import { misePathDirs, withPathOutside } from './mise-path.js'
import {
  checkRestoredBin,
  ensureExecutable,
  describeVerifiedFile,
  fileUnchanged,
  MAX_VERSION_RECORD_BYTES,
  sha256RegularFile,
  restoreChecked,
  type VerifiedFile
} from './restored-bin.js'
import { exitProcess, exitWhenDone } from './exit-when-done.js'
import {
  maySaveTaskCache,
  taskCacheDir,
  taskCacheKeys,
  taskCacheSkipReason
} from './task-cache.js'
import { workspaceDataDir } from './data-dir.js'
import {
  cachedMiseUpdateReason,
  checkUnpinnedFloor,
  isOlderThan,
  parseMinVersion
} from './min-version.js'
import { hasMiseLockFile, useLockedInstall } from './lock-file.js'

// Default cache key template
const DEFAULT_CACHE_KEY_TEMPLATE =
  '{{cache_key_prefix}}-{{platform}}{{#if version}}-{{version}}{{/if}}{{#if mise_env}}-{{mise_env}}{{/if}}{{#if install_args_hash}}-{{install_args_hash}}{{/if}}{{#if bootstrap_hash}}-{{bootstrap_hash}}{{/if}}{{#if plugins_hash}}-{{plugins_hash}}{{/if}}{{#if cache_period}}-p{{cache_period}}{{/if}}-{{#if file_hash}}{{file_hash}}{{else}}no-config{{/if}}'

const MISE_MINISIGN_PUBLIC_KEY =
  'RWTC3g8W3z4RZK3V3qv7fa1QY4JEWyBtqIHW+85QlJpZc5yG+uNYNBSZ'
const ED25519_SPKI_PREFIX = Buffer.from('302a300506032b6570032100', 'hex')
const verifiedShasums = new Map<string, string>()

const shimRunState = createShimRunState()
let cachedDownloadTool:
  | { tool: DownloadTool; command: string; wget?: WgetFlavor }
  | undefined
class MiseIntegrityMismatchError extends Error {}

async function run(): Promise<void> {
  try {
    // Fail on a bad budget before any cache call, not partway through the run.
    cacheRetryBudgetMs('restore')
    cacheRetryBudgetMs('save')
    setMiseEnv()
    setWorkspaceDataDir()
    await setToolVersions()
    await setMiseToml()

    let cacheKey: string | undefined
    if (core.getBooleanInput('cache')) {
      cacheKey = await withActionPath(() => restoreMiseCache())
    } else {
      core.setOutput('cache-hit', false)
    }

    // Wings opt-in hook (experimental). When
    // `wings_enabled: true` is set, this exports
    // `MISE_WINGS_ENABLED=1` so subsequent `mise install`
    // commands in this workflow route through the wings
    // cache. Default `false` so workflows with
    // `id-token: write` (used for SLSA / AWS-OIDC / Sigstore /
    // etc.) don't silently send the runner's OIDC token to
    // a third-party cache without explicit consent.
    //
    // Note: `setupMise` fetches the mise binary itself with
    // `curl` or `wget`, which doesn't go through mise's HTTP layer —
    // the wings rewriter only kicks in once the resulting
    // mise binary runs `mise install` and friends. Ordering
    // here is irrelevant for binary acceleration; we just
    // want the env var set before any `mise` subcommand
    // runs. Greptile + Gemini both flagged the previous
    // comment as overstating what the early call accelerates.
    setupWings()

    const version = core.getInput('version')
    const minimumReleaseAge = core.getInput('minimum_release_age')
    const autoUpdate = core.getBooleanInput('auto_update')
    const minVersion = parseMinVersion(core.getInput('min_version'))
    const fetchFromGitHub = core.getBooleanInput('fetch_from_github')
    await withActionPath(() =>
      setupMise(
        version,
        fetchFromGitHub,
        minimumReleaseAge,
        autoUpdate,
        minVersion
      )
    )
    await setEnvVars()
    // Export PATH only for a mise that runs.
    await testMise()
    addMiseToPath()
    if (core.getBooleanInput('reshim')) {
      await miseReshim()
    }
    await miseInstallPlugins()
    // Before install, since bootstrap can run tasks that read the cache.
    if (core.getBooleanInput('cache') && core.getBooleanInput('cache_tasks')) {
      await restoreTaskCache()
      await checkMiseUnchangedBy('the task cache restore')
    }
    if (core.getBooleanInput('install')) {
      if (core.getBooleanInput('bootstrap')) {
        await miseBootstrap()
      } else {
        await miseInstall()
      }
      if (cacheKey && core.getBooleanInput('cache_save')) {
        if (core.getBooleanInput('cache_save_post')) {
          // Defer to the post step so tools installed by later steps (e.g.
          // monorepo sub-project or task-level tools) are included.
          core.saveState('SAVE_CACHE_KEY', cacheKey)
        } else {
          await withActionPath(() => saveCache(cacheKey))
        }
      }
    }
    await miseLs()
    await setToolVersionOutputs()
    const loadEnv = core.getBooleanInput('env')
    if (loadEnv) {
      await exportMiseEnv()
      if (core.getBooleanInput('export_path')) {
        // Each exported entry is prepended, so put the verified mise back in
        // front of the tool directories mise added.
        const binDir = path.dirname(miseBin())
        core.info(`Adding ${binDir} to PATH`)
        core.addPath(binDir)
      }
    }
  } catch (err) {
    if (err instanceof Error) core.setFailed(err.message)
    else throw err
  }
}

/**
 * Opt in to mise-wings caching for this workflow run. When
 * `wings_enabled: true`, exports `MISE_WINGS_ENABLED=1` so
 * subsequent `mise install` commands route through the
 * cache.
 *
 * Mise itself owns the OIDC → wings session exchange — when
 * it sees `MISE_WINGS_ENABLED=1` and the GHA OIDC env vars
 * (`ACTIONS_ID_TOKEN_REQUEST_URL` +
 * `ACTIONS_ID_TOKEN_REQUEST_TOKEN`), it fetches the runner's
 * OIDC token, exchanges it at the proxy's `POST /auth`
 * route, and caches the resulting session JWT for the rest
 * of the process.
 *
 * Pre-flight check: `id-token: write` permission must be
 * declared at the workflow or job level for the OIDC env
 * vars to be present. We log a warning when wings is
 * enabled but the env vars are absent — without this hint,
 * the user sees a transparent "wings configured but doing
 * nothing" which is hard to debug.
 */
function setupWings(): void {
  if (!core.getBooleanInput('wings_enabled')) {
    return
  }
  core.exportVariable('MISE_WINGS_ENABLED', '1')
  core.info(
    "mise-wings: enabled. mise will exchange the runner's OIDC token for a wings session on first use."
  )

  const oidcUrl = process.env.ACTIONS_ID_TOKEN_REQUEST_URL
  const oidcToken = process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN
  if (!oidcUrl || !oidcToken) {
    core.warning(
      'mise-wings: GHA OIDC env vars are missing. Add ' +
        '`permissions: id-token: write` at the workflow or job ' +
        'level so the runner can mint OIDC tokens. Without this, ' +
        'mise falls through to direct-origin fetches and the cache ' +
        'is bypassed.'
    )
  }
}

async function exportMiseEnv(): Promise<void> {
  core.startGroup('Exporting mise environment variables')

  const cwd = getCwd()

  // Check if mise supports --redacted flags based on version input
  const supportsRedacted = checkMiseSupportsRedacted()

  if (supportsRedacted) {
    try {
      // First, get the redacted values to identify what needs masking
      const redactedOutput = await exec.getExecOutput(
        quotedMiseBin(),
        ['env', '--redacted', '--json'],
        { silent: true, cwd }
      )
      const redactedVars = JSON.parse(redactedOutput.stdout)

      // Mask sensitive values in GitHub Actions
      for (const [key, actualValue] of Object.entries(redactedVars)) {
        core.setSecret(actualValue as string)
        core.info(`Masked sensitive value for: ${key}`)
      }

      // Then get the actual values
      const actualOutput = await exec.getExecOutput(
        quotedMiseBin(),
        ['env', '--json'],
        { cwd }
      )
      const actualVars = JSON.parse(actualOutput.stdout)
      const managedPaths = await getMiseManagedPaths(cwd)

      // Export environment variables and add only mise's PATH changes through
      // GITHUB_PATH. Exporting the complete computed PATH through GITHUB_ENV
      // would snapshot the runner environment and interfere with other actions.
      for (const [key, value] of Object.entries(actualVars)) {
        if (typeof value !== 'string') continue

        if (key.toUpperCase() === 'PATH') {
          exportMisePath(value, managedPaths)
        } else {
          core.exportVariable(key, value)
        }
      }
    } catch {
      // Fall back to dotenv format if the redacted command fails
      core.info('Falling back to dotenv format')
      const output = await exec.getExecOutput(
        quotedMiseBin(),
        ['env', '--dotenv'],
        { cwd }
      )
      exportMiseDotenv(output.stdout)
      await exportMisePathFromJson(cwd)
    }
  } else {
    // Fall back to the old --dotenv format for older versions
    const output = await exec.getExecOutput(
      quotedMiseBin(),
      ['env', '--dotenv'],
      { cwd }
    )
    exportMiseDotenv(output.stdout)
    await exportMisePathFromJson(cwd)
  }

  core.endGroup()
}

function exportMiseDotenv(dotenv: string): void {
  // PATH must flow through GITHUB_PATH so it composes with PATH changes from
  // other actions and honors export_path. Keep using the dotenv output for
  // older mise versions, but never persist its complete PATH snapshot.
  const withoutPath = dotenv.replace(/^PATH=.*(?:\r?\n|$)/gim, '')
  fs.appendFileSync(process.env.GITHUB_ENV!, withoutPath)
}

function normalizePathEntry(entry: string): string {
  const normalized = path.normalize(entry)
  return process.platform === 'win32' ? normalized.toLowerCase() : normalized
}

function getMisePathAdditions(computedPath: string): string[] {
  const currentEntries = (process.env.PATH || '')
    .split(path.delimiter)
    .filter(Boolean)
  const computedEntries = computedPath.split(path.delimiter).filter(Boolean)
  const normalizedCurrent = currentEntries.map(normalizePathEntry)
  const normalizedComputed = computedEntries.map(normalizePathEntry)

  // mise prepends its tool and [env] _.path entries to the existing PATH.
  // Prefer the prefix before the unchanged current PATH so entries that mise
  // intentionally promotes retain their position.
  if (normalizedCurrent.length > 0) {
    for (
      let index = 0;
      index <= normalizedComputed.length - normalizedCurrent.length;
      index++
    ) {
      const currentPathStartsHere = normalizedCurrent.every(
        (entry, offset) => normalizedComputed[index + offset] === entry
      )
      if (currentPathStartsHere) return computedEntries.slice(0, index)
    }
  }

  // Fall back to a set difference if mise normalized the inherited PATH.
  const currentSet = new Set(normalizedCurrent)
  return computedEntries.filter(
    entry => !currentSet.has(normalizePathEntry(entry))
  )
}

/**
 * The PATH entries mise manages, as `mise env --paths` reports them. Older
 * mise versions reject the flag, so this returns undefined for them and the
 * caller derives the entries from the computed PATH instead.
 */
async function getMiseManagedPaths(cwd: string): Promise<string[] | undefined> {
  if (!core.getBooleanInput('export_path')) return undefined

  const output = await exec.getExecOutput(quotedMiseBin(), ['env', '--paths'], {
    cwd,
    silent: true,
    ignoreReturnCode: true
  })
  return parseManagedPaths(output.exitCode, output.stdout)
}

function exportMisePath(computedPath: string, managedPaths?: string[]): void {
  if (!core.getBooleanInput('export_path')) return

  const additions = selectPathAdditions(managedPaths, () =>
    getMisePathAdditions(computedPath)
  )
  for (const entry of additions.slice().reverse()) {
    core.info(`Adding ${entry} to PATH`)
    core.addPath(entry)
  }
}

async function exportMisePathFromJson(cwd: string): Promise<void> {
  if (!core.getBooleanInput('export_path')) return

  try {
    const output = await exec.getExecOutput(
      quotedMiseBin(),
      ['env', '--json'],
      { cwd, silent: true }
    )
    const vars = JSON.parse(output.stdout)
    const pathEntry = Object.entries(vars).find(
      ([key, value]) =>
        key.toUpperCase() === 'PATH' && typeof value === 'string'
    )
    if (pathEntry) {
      exportMisePath(pathEntry[1] as string, await getMiseManagedPaths(cwd))
    }
  } catch {
    core.warning('Unable to export mise PATH entries from JSON output')
  }
}

function cleanVersion(version: string) {
  // remove 'v' prefix if present
  return version.replace(/^v/, '')
}

function checkMiseSupportsRedacted(): boolean {
  const version = core.getInput('version')

  // If no version is specified, assume latest which supports redacted
  if (!version) {
    return true
  }

  const versionMatch = cleanVersion(version).match(/^(\d+)\.(\d+)\.(\d+)/)

  if (!versionMatch) {
    // If we can't parse the version, assume it supports redacted
    return true
  }

  const [, year, month, patch] = versionMatch
  const yearNum = parseInt(year, 10)
  const monthNum = parseInt(month, 10)
  const patchNum = parseInt(patch, 10)

  // Check if version is >= 2025.8.17
  if (yearNum > 2025) return true
  if (yearNum === 2025) {
    if (monthNum > 8) return true
    if (monthNum === 8 && patchNum >= 17) return true
  }

  return false
}

/**
 * Export the `mise_env` input as MISE_ENV. This runs before the cache key is
 * computed, so the key, the install, and later steps all use the same
 * environment. The input wins over an existing MISE_ENV, like `mise_dir` does
 * over MISE_DATA_DIR.
 */
function setMiseEnv(): void {
  const miseEnv = core.getInput('mise_env')
  if (!miseEnv) return
  core.info(`Setting MISE_ENV=${miseEnv}`)
  core.exportVariable('MISE_ENV', miseEnv)
}

/**
 * Export MISE_DATA_DIR on the workspace drive of a hosted Windows runner (see
 * workspaceDataDir). This runs before the cache restore and the mise install,
 * so miseDir() and mise use the same directory.
 */
function setWorkspaceDataDir(): void {
  if (core.getInput('mise_dir')) return
  const dataDir = workspaceDataDir(process.env, process.platform)
  if (!dataDir) return
  core.info(`Setting MISE_DATA_DIR=${dataDir}`)
  core.exportVariable('MISE_DATA_DIR', dataDir)
}

/** Set mise defaults, action authentication, and the optional shims path. */
async function setEnvVars(): Promise<void> {
  core.startGroup('Setting env vars')
  /** Export a default only when the caller has not already set it. */
  const set = (k: string, v: string): void => {
    if (!process.env[k]) {
      core.info(`Setting ${k}=${v}`)
      core.exportVariable(k, v)
    }
  }
  if (
    core.getBooleanInput('experimental') ||
    core.getBooleanInput('bootstrap')
  ) {
    set('MISE_EXPERIMENTAL', '1')
  }

  const logLevel = core.getInput('log_level')
  if (logLevel) set('MISE_LOG_LEVEL', logLevel)

  // The input outranks MISE_DATA_DIR in miseDir(), so mise must use it too or
  // tools would install outside the directory that is cached. Export even when
  // a step-level MISE_DATA_DIR already matches, since that value does not
  // reach later steps.
  const dataDir = core.getInput('mise_dir')
  if (dataDir) {
    core.info(`Setting MISE_DATA_DIR=${dataDir}`)
    core.exportVariable('MISE_DATA_DIR', dataDir)
  }

  setupGitHubToken(jobToken)

  set('MISE_TRUSTED_CONFIG_PATHS', process.cwd())
  set('MISE_YES', '1')
}

/**
 * Add the shims directory (when enabled) and then the verified mise binary's
 * directory to PATH. Each addition is prepended, so `mise` in later steps
 * resolves to the verified binary rather than to anything in the shims
 * directory, which may be restored from the cache.
 */
function addMiseToPath(): void {
  const binDir = path.dirname(miseBin())
  const shimsDir = path.join(miseDir(), 'shims')
  const addShims = core.getBooleanInput('add_shims_to_path')
  for (const dir of misePathDirs(binDir, shimsDir, addShims)) {
    core.info(`Adding ${dir} to PATH`)
    core.addPath(dir)
  }
}

/**
 * Run `fn` with the mise data directory left out of PATH. Its `bin` and
 * `shims` may come from the cache, and `addMiseToPath` puts them on this
 * process's PATH too, so the programs the action and `@actions/cache` start by
 * name (tar, zstd, curl, wget, ldd, ...) must not be looked up there. mise
 * itself still gets the full PATH when the action runs it.
 */
function withActionPath<T>(fn: () => Promise<T>): Promise<T> {
  return withPathOutside([miseDir()], fn)
}

/**
 * Fail when something restored after `setupMise` verified mise replaced or
 * changed the binary. The task cache is extracted with absolute paths, so its
 * archive can write over `bin/mise`.
 */
async function checkMiseUnchangedBy(what: string): Promise<void> {
  // The same archive can add a launcher beside the binary without touching
  // it: on Windows a bare `mise` would run `bin/mise.com` before `mise.exe`.
  checkRestoredBin(path.dirname(miseBin()), process.platform, core.warning)
  if (!verifiedMise) return
  if (await fileUnchanged(miseBin(), verifiedMise)) return
  throw new Error(
    `${what} changed the verified mise binary at ${miseBin()}. Delete the mise task cache entries for this repository and rerun.`
  )
}

/** Run a cache call, retrying while GitHub throttles it (see cache-retry.ts). */
function cacheRetryBudgetMs(kind: 'restore' | 'save'): number {
  const input = `cache_${kind}_retry_budget`
  return parseDuration(core.getInput(input), input)
}

function retryCache<T>(
  kind: 'restore' | 'save',
  op: () => Promise<T>
): Promise<T> {
  return withThrottleRetry(op, {
    budgetMs: cacheRetryBudgetMs(kind),
    onRetry: (delayMs, remainingMs) =>
      core.info(
        `GitHub throttled the cache ${kind}; retrying in ${(delayMs / 1000).toFixed(1)}s (${(remainingMs / 1000).toFixed(1)}s of retry budget left)`
      )
  })
}

async function restoreMiseCache(): Promise<string | undefined> {
  core.startGroup('Restoring mise cache')
  const cachePath = miseDir()

  // Use custom cache key if provided, otherwise use default template
  const cacheKeyTemplate =
    core.getInput('cache_key') || DEFAULT_CACHE_KEY_TEMPLATE
  const primaryKey = await processCacheKeyTemplate(cacheKeyTemplate)

  core.saveState('PRIMARY_KEY', primaryKey)
  core.saveState('MISE_DIR', cachePath)

  const cacheKey = await restoreChecked(
    cachePath,
    () =>
      retryCache('restore', () =>
        withGuardedStdout(() => cache.restoreCache([cachePath], primaryKey))
      ),
    core.warning
  )
  core.setOutput('cache-hit', Boolean(cacheKey))

  if (!cacheKey) {
    core.info(`mise cache not found for ${primaryKey}`)
  } else {
    core.info(`mise cache restored from key: ${quoteForLog(cacheKey)}`)
  }

  return cacheKeyToSave(primaryKey, cacheKey)
}

async function setupMise(
  version: string,
  fetchFromGitHub = false,
  minimumReleaseAge = '',
  autoUpdate = false,
  minVersion = ''
): Promise<void> {
  const miseBinDir = path.join(miseDir(), 'bin')
  const miseBinPath = path.join(
    miseBinDir,
    process.platform === 'win32' ? 'mise.exe' : 'mise'
  )
  const miseShimPath = path.join(miseBinDir, 'mise-shim.exe')
  const useMinimumReleaseAge = !version && Boolean(minimumReleaseAge.trim())
  if (version && minimumReleaseAge.trim()) {
    core.info(
      '`minimum_release_age` is ignored because an explicit mise version was provided'
    )
  }
  if (useMinimumReleaseAge) {
    // Validate even when a cached binary means no release is resolved.
    minimumReleaseAgeCutoff(minimumReleaseAge)
  }
  if (version && minVersion && isOlderThan(cleanVersion(version), minVersion)) {
    throw new Error(
      `version ${version} is older than min_version ${minVersion}`
    )
  }
  // The newest release allowed by `minimum_release_age`, raised to
  // `min_version` when that release is older. `min_version` wins over the age
  // policy because it names a release the workflow knows it needs. Only
  // unpinned runs resolve a release, and the unsigned index that picks it must
  // not be able to pick one older than the action supports.
  const resolveLatest = async (): Promise<string> => {
    const latest = await latestMiseVersion(
      useMinimumReleaseAge ? minimumReleaseAge : undefined
    )
    let selected = latest
    if (minVersion && isOlderThan(latest, minVersion)) {
      core.info(
        `Using mise@${minVersion} because the selected mise@${latest} is older than min_version`
      )
      selected = minVersion
    }
    checkUnpinnedFloor(selected)
    return selected
  }
  const versionFile = path.join(miseBinDir, 'mise-version')
  checkRestoredBin(miseBinDir, process.platform, core.warning)
  // Read before a binary-cache restore can overwrite the record.
  const originalRecordedVersion = readRecordedMiseVersion(versionFile)
  let resolvedVersion = cleanVersion(version)
  const target = await getTarget()
  const assetNameFor = (v: string): string =>
    `mise-v${v}-${target}${process.platform === 'win32' ? '.exe' : ''}`
  // `auto_update` opts back in to comparing against the latest release. The
  // main cache is only saved on a miss, so the updated binary is cached on its
  // own, keyed by version, to avoid downloading it again on every run.
  // GitHub includes the path list in the cache version, so restore and save
  // must use the identical list.
  const binCachePaths = [
    miseBinPath,
    ...(process.platform === 'win32' ? [miseShimPath] : []),
    versionFile
  ]
  let binCacheKey: string | undefined
  let binCacheFiles = binCachePaths
  const useBinCache = async (v: string): Promise<void> => {
    if (!core.getBooleanInput('cache')) return
    binCacheKey = `mise-bin-v1-${target}-${getRunnerImageId()}-${v}`
    // The signed checksums go with the binary they verify.
    binCacheFiles = [...binCachePaths, ...shasumsPaths(miseBinDir, v)]
    await restoreMiseBinCache(binCacheKey, binCacheFiles)
  }
  if (!resolvedVersion && autoUpdate) {
    resolvedVersion = await resolveLatest()
    await useBinCache(resolvedVersion)
  }
  // A cached mise older than `min_version`, or than the oldest mise an
  // unpinned run keeps, is updated like `auto_update` does. Caches without a
  // record are resolved below, which applies both.
  const recordedBeforeMin = readRecordedMiseVersion(versionFile)
  const updateReason =
    !resolvedVersion && fs.existsSync(miseBinPath) && recordedBeforeMin
      ? cachedMiseUpdateReason(recordedBeforeMin, minVersion)
      : undefined
  if (updateReason) {
    core.info(`Cached mise@${recordedBeforeMin} is ${updateReason}; updating`)
    resolvedVersion = await resolveLatest()
    await useBinCache(resolvedVersion)
    // Without a binary cache hit the old binary is still in place. Remove it
    // so it is replaced rather than reported as failing verification. If
    // Windows holds it open, the in-use handling below takes over.
    if (readRecordedMiseVersion(versionFile) !== resolvedVersion) {
      try {
        await fs.promises.rm(miseBinPath, { force: true })
      } catch (err) {
        if (!isFileInUseError(err)) throw err
      }
    }
  }
  let needsInstall = !fs.existsSync(miseBinPath)
  if (!needsInstall) {
    // With `version` unset, a cached mise is kept until the cache is busted
    // rather than chasing every release, so verify it against its own
    // version's signed checksums instead of the latest release's.
    // The cached binary is never executed before it is verified. Its version
    // comes from a record written at install time; a tampered record can only
    // make the check fail, since the checksum must match that version's signed
    // release. Caches without a record (saved by older releases) are verified
    // against the latest release. The main cache can't be re-saved after an
    // exact hit, so the binary goes through the version-keyed binary cache;
    // otherwise such a cache would reinstall mise on every run once a newer
    // release exists.
    let existingVersion =
      resolvedVersion || readRecordedMiseVersion(versionFile)
    if (!existingVersion) {
      existingVersion = resolvedVersion = await resolveLatest()
      await useBinCache(existingVersion)
    }
    let existingInUse = false
    if (!needsInstall) {
      try {
        await verifyExistingMiseAsset(
          miseBinPath,
          existingVersion,
          assetNameFor(existingVersion)
        )
        core.info(`Verified existing mise@${existingVersion}`)
        resolvedVersion = existingVersion
      } catch (err) {
        if (!(err instanceof MiseIntegrityMismatchError)) throw err
        core.warning(
          `Existing mise failed integrity verification (${errorMessage(err)}); reinstalling`
        )
        try {
          await fs.promises.rm(miseBinPath, { force: true })
        } catch (rmErr) {
          // Windows cannot delete a running executable, e.g. when a
          // long-running process still uses the action-managed mise.
          if (!isFileInUseError(rmErr)) throw rmErr
          const recorded = version ? '' : originalRecordedVersion
          // A binary below min_version, or below the floor of an unpinned
          // run, is not an acceptable fallback; fail with the in-use error
          // below instead.
          const tooOld = recorded
            ? cachedMiseUpdateReason(recorded, minVersion)
            : undefined
          if (recorded && recorded !== existingVersion && !tooOld) {
            try {
              await verifyExistingMiseAsset(
                miseBinPath,
                recorded,
                assetNameFor(recorded)
              )
              core.warning(
                `Could not update mise because ${miseBinPath} is in use (${errorMessage(rmErr)}); continuing with the verified existing mise@${recorded}`
              )
              resolvedVersion = recorded
              writeFileReplacing(versionFile, recorded)
              existingInUse = true
            } catch (verifyErr) {
              if (!(verifyErr instanceof MiseIntegrityMismatchError)) {
                throw verifyErr
              }
            }
          }
          if (!existingInUse) {
            // Pinning the installed version only helps when it is acceptable.
            const pinAdvice =
              tooOld || (minVersion && !recorded)
                ? ''
                : ', or set `version` to the installed mise version'
            const tooOldNote = tooOld
              ? ` The existing mise@${recorded} is ${tooOld} and could not be replaced, so it is not used.`
              : ''
            throw new Error(
              `Could not replace ${miseBinPath} because it is in use (${errorMessage(rmErr)}).${tooOldNote} Stop the process using it and rerun${pinAdvice}.`,
              { cause: rmErr }
            )
          }
        }
        needsInstall = !existingInUse
      }
    }
  }
  if (needsInstall && !resolvedVersion) {
    resolvedVersion = await resolveLatest()
  }
  const rawAssetName = assetNameFor(resolvedVersion)
  const installedVersion = resolvedVersion
  if (needsInstall) {
    core.startGroup(version ? `Download mise@${version}` : 'Setup mise')
    await fs.promises.mkdir(miseBinDir, { recursive: true })
    const ext =
      process.platform === 'win32'
        ? '.zip'
        : resolvedVersion.startsWith('2024')
          ? ''
          : (await tarSupportsZstd())
            ? '.tar.zst'
            : '.tar.gz'
    const assetName = `mise-v${resolvedVersion}-${target}${ext}`
    // The CDN only exposes the newest binary. An age-filtered release must be
    // downloaded by its exact version from GitHub.
    const fetchFromCdn = !fetchFromGitHub && !version && !useMinimumReleaseAge
    const githubUrl = `https://github.com/jdx/mise/releases/download/v${resolvedVersion}/${assetName}`
    const cdnUrl = `https://mise.jdx.dev/mise-latest-${target}${
      process.platform === 'win32' ? '.exe' : ''
    }`
    const installFromUrl = async (
      downloadUrl: string,
      downloadAssetName: string,
      checksumAssetName: string,
      extractArchive: boolean
    ): Promise<void> => {
      await withDownloadedMiseAsset(
        downloadUrl,
        resolvedVersion,
        downloadAssetName,
        checksumAssetName,
        async (downloadPath, tempDir) => {
          // With `sha256` set the download is not checked against the release
          // checksums, so the binary is checked against the digest before it
          // is moved anywhere.
          const wantSha256 = core.getInput('sha256')
          if (!extractArchive) {
            if (wantSha256) {
              await verifyExtractedBinary(
                downloadPath,
                tempDir,
                wantSha256,
                sha256File
              )
            }
            await moveIntoPlace(downloadPath, miseBinPath)
            await exec.exec('chmod', ['+x', miseBinPath])
            return
          }
          switch (ext) {
            case '.zip':
              await withExtractedZip(
                downloadPath,
                tempDir,
                async extractDir => {
                  const extractedMiseBinDir = path.join(
                    extractDir,
                    'mise',
                    'bin'
                  )
                  const extractedMisePath = path.join(
                    extractedMiseBinDir,
                    'mise.exe'
                  )
                  if (wantSha256) {
                    await verifyExtractedBinary(
                      extractedMisePath,
                      extractDir,
                      wantSha256,
                      sha256File
                    )
                  }
                  await moveIntoPlace(extractedMisePath, miseBinPath)
                  await installShimFromZip(
                    extractedMiseBinDir,
                    miseShimPath,
                    downloadPath,
                    resolvedVersion,
                    checksumAssetName
                  )
                }
              )
              break
            case '.tar.zst':
              await installFromTarFile(
                downloadPath,
                ['--zstd', '-xf'],
                tempDir,
                miseBinPath,
                wantSha256
              )
              break
            case '.tar.gz':
              await installFromTarFile(
                downloadPath,
                ['-xzf'],
                tempDir,
                miseBinPath,
                wantSha256
              )
              break
            default:
              if (wantSha256) {
                await verifyExtractedBinary(
                  downloadPath,
                  tempDir,
                  wantSha256,
                  sha256File
                )
              }
              await moveIntoPlace(downloadPath, miseBinPath)
              await exec.exec('chmod', ['+x', miseBinPath])
              break
          }
        }
      )
    }
    // The CDN only serves the newest binary, so it is a fallback only when
    // that is what was asked for. It is verified against the signed checksums
    // for `resolvedVersion` either way, so a newer CDN build fails the check
    // rather than being trusted.
    const cdnEligible = !version && !useMinimumReleaseAge
    try {
      if (fetchFromCdn) {
        await installFromUrl(cdnUrl, rawAssetName, rawAssetName, false)
      } else {
        await installFromUrl(githubUrl, assetName, assetName, true)
      }
    } catch (err) {
      if (fetchFromCdn) {
        core.warning(
          `Could not verify mise from the CDN: ${errorMessage(err)}. Falling back to the verified GitHub release asset.`
        )
        await installFromUrl(githubUrl, assetName, assetName, true)
      } else if (cdnEligible) {
        core.warning(
          `Could not install mise from GitHub: ${errorMessage(err)}. Falling back to the verified CDN binary.`
        )
        await installFromUrl(cdnUrl, rawAssetName, rawAssetName, false)
      } else {
        throw err
      }
    }
  }
  // compare with provided hash
  // The download was already checked before it was installed. A mismatch here
  // removes what was installed, so it never stays where PATH may point, and
  // happens before the version record is written.
  const want = core.getInput('sha256')
  if (want) {
    await verifyInstalledBinary(
      miseBinPath,
      want,
      needsInstall
        ? [miseBinPath, ...(process.platform === 'win32' ? [miseShimPath] : [])]
        : [],
      sha256File,
      p => fs.promises.rm(p, { force: true })
    )
  }
  await ensureWindowsMiseShim(miseBinPath, miseShimPath, installedVersion)
  if (needsInstall) {
    writeFileReplacing(versionFile, installedVersion)
    // Releases checked against a packslip never fetch the signed checksums, so
    // save them now: the cache saved after this run is what later runs verify
    // the binary from.
    // A configured `sha256` is verified instead, so the checksums are never
    // fetched and there is nothing to save.
    if (
      !core.getInput('sha256') &&
      !miseReleasePredatesMinisign(installedVersion)
    ) {
      try {
        await verifiedMiseShasums(installedVersion)
      } catch (err) {
        core.info(
          `Could not save signed checksums for mise@${installedVersion}: ${errorMessage(err)}`
        )
      }
    }
  }
  if (needsInstall && binCacheKey && core.getBooleanInput('cache_save')) {
    await saveMiseBinCache(binCacheKey, binCacheFiles)
  }

  verifiedMiseBinPath = path.resolve(miseBinPath)
  verifiedMise = await describeVerifiedFile(verifiedMiseBinPath)
}

/** The binary `setupMise` verified, to notice a later change. */
let verifiedMise: VerifiedFile | undefined

/**
 * The mise binary `setupMise` installed or verified. Every call the action
 * makes runs it by absolute path, never by a PATH lookup, so a `mise` found
 * elsewhere on PATH (such as in the shims directory) never runs in its place.
 */
let verifiedMiseBinPath: string | undefined
function miseBin(): string {
  if (!verifiedMiseBinPath) throw new Error('mise has not been set up yet')
  return verifiedMiseBinPath
}

/**
 * `miseBin()` quoted for `@actions/exec`, which splits its command line
 * argument on whitespace even when the arguments are passed separately.
 */
function quotedMiseBin(): string {
  return `"${miseBin()}"`
}

function isFileInUseError(err: unknown): boolean {
  // Only Windows refuses to delete a running executable; on Unix these codes
  // mean a real permission problem that should propagate.
  if (process.platform !== 'win32') return false
  const code = (err as NodeJS.ErrnoException | undefined)?.code
  return code === 'EPERM' || code === 'EBUSY' || code === 'EACCES'
}

function readRecordedMiseVersion(versionFile: string): string | undefined {
  // Never follows a link or opens anything but a small regular file.
  const text = readRegularFile(versionFile, MAX_VERSION_RECORD_BYTES)
  if (text === undefined) return undefined
  const recorded = cleanVersion(text.trim())
  return /^[0-9A-Za-z][0-9A-Za-z._+-]*$/.test(recorded) ? recorded : undefined
}

async function restoreMiseBinCache(
  key: string,
  paths: string[]
): Promise<void> {
  const dir = miseDir()
  try {
    // The restored files are untrusted like the main cache's.
    const restored = await restoreChecked(
      dir,
      () =>
        retryCache('restore', () =>
          withGuardedStdout(() => cache.restoreCache(paths, key))
        ),
      core.warning
    )
    if (restored) core.info(`mise binary restored from key: ${key}`)
  } catch (err) {
    core.warning(`Failed to restore mise binary cache: ${errorMessage(err)}`)
  }
  checkRestoredBin(path.join(dir, 'bin'), process.platform, core.warning)
}

async function saveMiseBinCache(key: string, paths: string[]): Promise<void> {
  try {
    await retryCache('save', () => cache.saveCache(paths, key))
    core.info(`mise binary cached with key: ${key}`)
  } catch (err) {
    core.warning(`Failed to save mise binary cache: ${errorMessage(err)}`)
  }
}

async function withExtractedZip(
  archivePath: string,
  tempDir: string,
  fn: (extractDir: string) => Promise<void>
): Promise<void> {
  const extractDir = path.join(tempDir, 'extract')
  // Windows PowerShell ships with every Windows runner, unlike `unzip`, which
  // is missing on many self-hosted ones. Paths go through the environment to
  // avoid quoting issues.
  await runQuiet(
    quietExec,
    'powershell',
    [
      '-NoProfile',
      '-NonInteractive',
      // Process-scoped; a Restricted default policy (fresh Windows client
      // installs) can otherwise block loading the Archive module.
      '-ExecutionPolicy',
      'Bypass',
      '-Command',
      'Expand-Archive -LiteralPath $env:MISE_ZIP_ARCHIVE -DestinationPath $env:MISE_ZIP_DEST -Force'
    ],
    {
      env: {
        ...(process.env as Record<string, string>),
        MISE_ZIP_ARCHIVE: archivePath,
        MISE_ZIP_DEST: extractDir
      }
    }
  )
  await fn(extractDir)
}

async function installWindowsMiseShim(
  extractedMiseBinDir: string,
  miseShimPath: string
): Promise<void> {
  if (process.platform !== 'win32') return

  const extractedMiseShimPath = path.join(extractedMiseBinDir, 'mise-shim.exe')
  if (!fs.existsSync(extractedMiseShimPath)) {
    core.info('mise-shim.exe not found in the mise archive; skipping')
    return
  }

  await moveIntoPlace(extractedMiseShimPath, miseShimPath)
}

const removeShimFile = (file: string): Promise<void> =>
  fs.promises.rm(file, { force: true })

/**
 * Installs `mise-shim.exe` from a zip only when the zip is known to be a
 * release asset. With `sha256` set the zip was not checked when it was
 * downloaded, so it is checked now; if that can't be done the shim is left out
 * and mise falls back to file shims.
 */
async function installShimFromZip(
  extractedMiseBinDir: string,
  miseShimPath: string,
  zipPath: string,
  version: string,
  assetName: string
): Promise<void> {
  if (shimRunState.skipped) return
  const decision = await shimInstallDecision({
    platform: process.platform,
    sha256: core.getInput('sha256'),
    verifyArchive: async () => {
      if (miseReleasePredatesMinisign(version)) {
        throw new Error(`mise ${version} has no signed release checksums`)
      }
      await verifyDownloadedMiseAsset(zipPath, version, assetName, true)
    }
  })
  settleShimDecision(shimRunState, decision)
  // A shim restored from the cache was not verified in this run.
  await removeRefusedShim(shimRunState, miseShimPath, removeShimFile)
  if (!decision.install) {
    if (decision.reason) {
      core.warning(
        `Not installing mise-shim.exe because the mise archive could not be verified as a release asset (${decision.reason}). mise can fall back to file shim mode on Windows.`
      )
    }
    return
  }
  await installWindowsMiseShim(extractedMiseBinDir, miseShimPath)
}

async function ensureWindowsMiseShim(
  miseBinPath: string,
  miseShimPath: string,
  version?: string
): Promise<void> {
  if (process.platform !== 'win32') return
  // The download may have recovered from a failed removal by installing from
  // another source. Setup does not finish while the refused shim is there.
  await removeRefusedShim(shimRunState, miseShimPath, removeShimFile)
  // The install step already refused the shim; downloading the same zip again
  // would repeat the same failing check.
  if (shimRunState.skipped) return
  if (fs.existsSync(miseShimPath)) return

  core.info(
    'mise-shim.exe not found next to mise.exe; installing it from the matching release archive'
  )

  try {
    const installedVersion =
      version || (await getInstalledMiseVersion(miseBinPath))
    const archiveName = `mise-v${installedVersion}-${await getTarget()}.zip`
    const url = `https://github.com/jdx/mise/releases/download/v${installedVersion}/${archiveName}`

    await withDownloadedMiseAsset(
      url,
      installedVersion,
      archiveName,
      archiveName,
      async (downloadPath, tempDir) => {
        await withExtractedZip(downloadPath, tempDir, async extractDir => {
          await installShimFromZip(
            path.join(extractDir, 'mise', 'bin'),
            miseShimPath,
            downloadPath,
            installedVersion,
            archiveName
          )
        })
      }
    )
  } catch (err) {
    core.warning(
      `Failed to install mise-shim.exe: ${errorMessage(err)}. Continuing because mise can fall back to file shim mode on Windows.`
    )
  }
}

async function getDownloadTool(): Promise<
  NonNullable<typeof cachedDownloadTool>
> {
  if (cachedDownloadTool) return cachedDownloadTool
  // Run the tools by the full path of a native executable: spawning without
  // a shell cannot start the .cmd or .bat wrappers Windows may find first.
  const find = async (name: string): Promise<string | undefined> => {
    for (const file of nativeToolNames(name, process.platform)) {
      const found = pickNativeTool(await io.findInPath(file), process.platform)
      if (found) return found
    }
    return undefined
  }
  const curl = await find('curl')
  const wget = curl ? undefined : await find('wget')
  if (curl) {
    cachedDownloadTool = { tool: 'curl', command: curl }
  } else if (wget) {
    // GNU and BusyBox wget take different options, and BusyBox rejects the
    // ones it doesn't know, so ask which one this is.
    const probe = await runDownloadTool(
      wget,
      ['--version'],
      undefined,
      TEXT_LIMITS
    ).catch(() => undefined)
    cachedDownloadTool = {
      tool: 'wget',
      command: wget,
      wget: wgetFlavor(probe ? probe.stdout + probe.stderr : '')
    }
  } else {
    const wrappers =
      process.platform === 'win32'
        ? (await io.findInPath('curl')).length +
            (await io.findInPath('wget')).length >
          0
        : false
    throw new Error(
      wrappers
        ? 'Neither curl nor wget is available as a native executable (only .cmd or .bat wrappers were found) to download mise'
        : 'Neither curl nor wget is available to download mise'
    )
  }
  core.info(`Using ${cachedDownloadTool.tool} to download mise`)
  return cachedDownloadTool
}

interface DownloadResponse {
  exitCode: number
  /** Final HTTP status after redirects; absent when none could be read. */
  status?: number
  /** Host that sent the final response (differs from the request after a redirect). */
  host?: string
  body: string
  tool: 'curl' | 'wget'
  /** The tool could not write the file (disk full, bad path): retrying won't help. */
  localError: boolean
  /** The response broke a limit or left https; its file has been removed. */
  refused?: Refusal
}

/**
 * One attempt with curl or wget. curl reports the final status through
 * `--write-out`; wget through `--server-response`, which prints each
 * response's status line to stderr. wget gets one try because the retry loop
 * owns the policy. With `filePath` the body goes to that file (replacing any
 * partial one), otherwise it is returned.
 */
async function requestOnce(
  url: string,
  limits: DownloadLimits,
  filePath?: string
): Promise<DownloadResponse> {
  const { tool, command, wget } = await getDownloadTool()
  // The body always goes to a file, where its size can be checked before it
  // is read. For curl this also keeps stdout to the `--write-out` trailer,
  // which carries no newline: MSYS curl.exe (Rtools, Git for Windows) splits
  // a literal newline in the argument, which broke reading the status from a
  // stdout that also held the body.
  const tempDir = filePath
    ? undefined
    : await fs.promises.mkdtemp(
        path.join(tempRoot(process.env, os.tmpdir()), 'mise-action-')
      )
  const outPath = filePath ?? path.join(tempDir as string, 'body')
  // A failed transfer may leave no file; after a successful one a read error
  // is real and must surface rather than look like an empty body. The runner
  // has already checked the file against the size limit.
  const readBody = async (exitCode: number, refused?: Refusal) =>
    tempDir && exitCode === 0 && !refused
      ? fs.promises.readFile(outPath, 'utf8')
      : ''
  try {
    if (tool === 'curl') {
      const rsp = await runDownloadTool(
        command,
        curlArgs(url, outPath, CURL_WRITE_OUT, limits),
        outPath,
        limits
      )
      const { status, effectiveUrl } = parseCurlTrailer(rsp.stdout)
      // curl exit 63: larger than --max-filesize; exit 1 with a non-https
      // URL: `--proto-redir` refused a redirect away from https.
      const refused =
        rsp.limit ??
        (rsp.exitCode === 63
          ? 'size'
          : rsp.exitCode === 1 && effectiveUrl && leftHttps(effectiveUrl, [])
            ? 'redirect'
            : undefined)
      return {
        exitCode: rsp.exitCode,
        status,
        host: hostOf(effectiveUrl),
        body: await readBody(rsp.exitCode, refused),
        tool,
        // curl exit 23: write error
        localError: rsp.exitCode === 23,
        refused
      }
    }
    const rsp = await runDownloadTool(
      command,
      wgetArgs(url, outPath, wget ?? 'unknown'),
      outPath,
      limits
    )
    const statuses = [...rsp.stderr.matchAll(/HTTP\/\S+\s+(\d{3})/g)]
    const last = statuses[statuses.length - 1]
    // Each followed redirect prints a `Location:` header, possibly relative
    // to the previous hop; following them all gives the host that answered last.
    const locations = redirectLocations(rsp.stderr)
    const refused =
      rsp.limit ?? (leftHttps(url, locations) ? 'redirect' : undefined)
    return {
      exitCode: rsp.exitCode,
      status: last ? Number(last[1]) : undefined,
      host: redirectedHost(url, locations),
      body: await readBody(rsp.exitCode, refused),
      tool,
      // wget exit 3: file I/O error
      localError: rsp.exitCode === 3,
      refused
    }
  } finally {
    if (tempDir) await io.rmRF(tempDir)
  }
}

/**
 * Download `url` with retries (see download-retry.ts) and return the body, or
 * write it to `filePath` and return an empty string. With `notFoundOk`, an
 * HTTP 404 returns undefined instead of failing. Text bodies and files have
 * separate size and time limits (see download-tool.ts).
 */
async function download(
  url: string,
  opts: { filePath?: string; notFoundOk?: boolean } = {}
): Promise<string | undefined> {
  const limits = opts.filePath ? FILE_LIMITS : TEXT_LIMITS
  return retryDownload(
    async () => {
      const rsp = await requestOnce(url, limits, opts.filePath)
      if (rsp.refused) {
        if (opts.filePath) await io.rmRF(opts.filePath)
        throw refusalError(url, rsp.refused, limits)
      }
      if (opts.notFoundOk && rsp.status === 404) return undefined
      const ok =
        rsp.exitCode === 0 &&
        (rsp.status === undefined || (rsp.status >= 200 && rsp.status < 300))
      if (ok) return rsp.body
      if (opts.filePath) await io.rmRF(opts.filePath)
      throw downloadError({
        url,
        status: failedStatus(rsp.status, rsp.exitCode),
        host: rsp.host,
        tool: rsp.tool,
        exitCode: rsp.exitCode,
        localError: rsp.localError
      })
    },
    { onRetry: core.warning }
  )
}

async function downloadToFile(url: string, filePath: string): Promise<void> {
  await download(url, { filePath })
}

async function downloadText(url: string): Promise<string> {
  return (await downloadRawText(url)).trim()
}

async function downloadRawText(url: string): Promise<string> {
  return (await download(url)) as string
}

function moveIntoPlace(src: string, dest: string): Promise<void> {
  return moveFile(src, dest, {
    mv: (s, d) => io.mv(s, d),
    copyFile: (s, d, mode) => fs.promises.copyFile(s, d, mode),
    unlink: p => fs.promises.unlink(p)
  })
}

async function withDownloadedMiseAsset(
  url: string,
  version: string,
  assetName: string,
  verifyAssetName: string | undefined,
  fn: (downloadPath: string, tempDir: string) => Promise<void>
): Promise<void> {
  const tempDir = await fs.promises.mkdtemp(
    path.join(tempRoot(process.env, os.tmpdir()), 'mise-action-')
  )
  try {
    const downloadPath = path.join(tempDir, assetName)
    await downloadToFile(url, downloadPath)
    if (verifyAssetName) {
      await verifyDownloadedMiseAsset(downloadPath, version, verifyAssetName)
    }
    await fn(downloadPath, tempDir)
  } finally {
    await io.rmRF(tempDir)
  }
}

/**
 * Downloads the packslip bundle with the same proxy-aware curl/wget as every
 * other download; undefined when the release has none (HTTP 404). Any other
 * failure throws, so a missing packslip is the only thing that falls back.
 */
async function fetchPackslipBundle(url: string): Promise<string | undefined> {
  return download(url, { notFoundOk: true })
}

async function verifyDownloadedMiseAsset(
  filePath: string,
  version: string,
  assetName: string,
  ignoreSha256 = false
): Promise<void> {
  if (!ignoreSha256 && core.getInput('sha256')) {
    return
  }

  // The signed packslip is the primary assertion. Releases before 2026.9.3 fall
  // through to the minisign checksums; a packslip that fails verification
  // throws and never falls back to the weaker check.
  if (
    await verifyAgainstPackslip(
      filePath,
      version,
      assetName,
      fetchPackslipBundle,
      packslip,
      tufCacheDirIn(tempRoot(process.env, os.tmpdir())),
      core.warning
    )
  ) {
    core.info(`Verified ${assetName} against the signed packslip`)
    return
  }

  const shasums = await verifiedMiseShasums(version)
  // Only a pinned release from before signed checksums gets here without them.
  if (!shasums) {
    return
  }
  const want = checksumForAsset(shasums, assetName)
  const got = await sha256File(filePath)
  if (got !== want) {
    throw new Error(
      `SHA256 mismatch: expected ${want}, got ${got} for ${assetName}`
    )
  }
  core.info(`Verified ${assetName} against signed checksums`)
}

async function verifyExistingMiseAsset(
  filePath: string,
  version: string,
  assetName: string
): Promise<void> {
  let got: string
  try {
    got = await sha256File(filePath)
  } catch (err) {
    // Unreadable (no read permission, not a regular file): replace it.
    throw new MiseIntegrityMismatchError(
      `Could not read existing mise: ${errorMessage(err)}`
    )
  }
  const explicitChecksum = core.getInput('sha256')
  if (explicitChecksum) {
    if (got !== explicitChecksum) {
      throw new MiseIntegrityMismatchError(
        `SHA256 mismatch: expected ${explicitChecksum}, got ${got} for ${filePath}`
      )
    }
    await makeExecutable(filePath)
    await verifyExistingMiseVersion(filePath, version)
    core.info(`Verified existing mise against configured SHA256`)
    return
  }

  let shasums: string | undefined
  try {
    shasums = await verifiedMiseShasums(version)
  } catch (err) {
    // A release that was never published cannot vouch for the cached binary;
    // replace it rather than fail every run that restores this cache.
    if (!isNotFoundError(err)) throw err
    throw new MiseIntegrityMismatchError(
      `No signed checksums for mise ${version}: ${errorMessage(err)}`
    )
  }
  if (!shasums) {
    throw new MiseIntegrityMismatchError(
      `Cannot verify existing mise ${version} without signed checksums`
    )
  }
  let want: string
  try {
    want = checksumForAsset(shasums, assetName)
  } catch (err) {
    throw new MiseIntegrityMismatchError(
      `Cannot verify existing mise ${version}: ${errorMessage(err)}`
    )
  }
  if (got !== want) {
    throw new MiseIntegrityMismatchError(
      `SHA256 mismatch: expected ${want}, got ${got} for ${assetName}`
    )
  }
  await makeExecutable(filePath)
  core.info(`Verified existing ${assetName} against signed checksums`)
}

/** A cache can restore the verified binary without its execute bit. */
const makeExecutable = (filePath: string): Promise<void> =>
  ensureExecutable(filePath)

async function verifyExistingMiseVersion(
  filePath: string,
  expectedVersion: string
): Promise<void> {
  let actualVersion: string
  try {
    actualVersion = await getInstalledMiseVersion(filePath)
  } catch (err) {
    throw new MiseIntegrityMismatchError(
      `Could not determine the version of existing mise: ${errorMessage(err)}`
    )
  }
  if (actualVersion !== expectedVersion) {
    throw new MiseIntegrityMismatchError(
      `Existing mise version ${actualVersion} does not match requested version ${expectedVersion}`
    )
  }
}

async function verifiedMiseShasums(
  version: string
): Promise<string | undefined> {
  const cached = verifiedShasums.get(version)
  if (cached) {
    return cached
  }

  const binDir = path.join(miseDir(), 'bin')
  const saved = readCachedShasums(binDir, version, verifyMinisign)
  if (saved) {
    verifiedShasums.set(version, saved)
    return saved
  }

  try {
    const shasumsUrl = `https://github.com/jdx/mise/releases/download/v${version}/SHASUMS256.txt`
    const minisigUrl = `${shasumsUrl}.minisig`
    const shasums = await downloadRawText(shasumsUrl)
    const minisig = await downloadRawText(minisigUrl)
    verifyMinisign(shasums, minisig)
    writeCachedShasums(binDir, version, shasums, minisig)
    verifiedShasums.set(version, shasums)
    return shasums
  } catch (err) {
    // Only a release the workflow pinned may skip the check. An unpinned
    // version comes from the unsigned release index.
    if (mayInstallWithoutSignedChecksums(version, core.getInput('version'))) {
      core.warning(
        `Could not verify signed checksums for mise ${version}: ${errorMessage(err)}. Continuing because the pinned version ${version} predates mise minisign checksums.`
      )
      return undefined
    }
    throw err
  }
}

function checksumForAsset(shasums: string, assetName: string): string {
  for (const line of shasums.split(/\r?\n/)) {
    const match = line.match(/^([a-fA-F0-9]{64})\s+\*?(.+)$/)
    if (match && path.basename(match[2]) === assetName) {
      return match[1].toLowerCase()
    }
  }
  throw new Error(`No checksum found for ${assetName}`)
}

function verifyMinisign(data: string, minisig: string): void {
  // Only the first four lines matter; don't split a huge file into all of them.
  const lines = minisig.trimEnd().split(/\r?\n/, 4)
  if (lines.length < 4) {
    throw new Error('Invalid minisign signature')
  }

  const publicKeyBytes = Buffer.from(MISE_MINISIGN_PUBLIC_KEY, 'base64')
  const signatureBytes = Buffer.from(lines[1], 'base64')
  const trustedSignatureBytes = Buffer.from(lines[3], 'base64')
  if (
    publicKeyBytes.length !== 42 ||
    signatureBytes.length !== 74 ||
    trustedSignatureBytes.length !== 64
  ) {
    throw new Error('Invalid minisign signature format')
  }
  if (!publicKeyBytes.subarray(2, 10).equals(signatureBytes.subarray(2, 10))) {
    throw new Error('Minisign key id mismatch')
  }

  const publicKey = crypto.createPublicKey({
    key: Buffer.concat([ED25519_SPKI_PREFIX, publicKeyBytes.subarray(10)]),
    format: 'der',
    type: 'spki'
  })
  const dataDigest = crypto.createHash('blake2b512').update(data).digest()
  const dataSignature = signatureBytes.subarray(10)
  if (!crypto.verify(null, dataDigest, publicKey, dataSignature)) {
    throw new Error('Invalid SHASUMS256.txt minisign signature')
  }

  const trustedComment = lines[2].replace(/^trusted comment: /, '')
  const trustedCommentData = Buffer.concat([
    dataSignature,
    Buffer.from(trustedComment)
  ])
  if (
    !crypto.verify(null, trustedCommentData, publicKey, trustedSignatureBytes)
  ) {
    throw new Error('Invalid minisign trusted comment signature')
  }
}

/** Hash of a regular file; a link or anything else is an error. */
async function sha256File(filePath: string): Promise<string> {
  return sha256RegularFile(filePath)
}

async function installFromTarFile(
  archivePath: string,
  tarArgs: string[],
  tempDir: string,
  miseBinPath: string,
  wantSha256?: string
): Promise<void> {
  // Neither tool prints anything: tar reads an archive that may not have been
  // verified, and its output would reach the runner's command parser.
  await runQuiet(quietExec, 'tar', [...tarArgs, archivePath, '-C', tempDir])
  const extractedMisePath = path.join(tempDir, 'mise', 'bin', 'mise')
  if (wantSha256) {
    await verifyExtractedBinary(
      extractedMisePath,
      tempDir,
      wantSha256,
      sha256File
    )
  }
  await runQuiet(quietExec, 'mv', [extractedMisePath, miseBinPath])
}

const quietExec: QuietExec = (command, args, options) =>
  exec.getExecOutput(command, args, {
    silent: true,
    ignoreReturnCode: true,
    env: options?.env
  })

async function getInstalledMiseVersion(miseBinPath: string): Promise<string> {
  // @actions/exec splits the command on whitespace, so a path with a space
  // has to be quoted.
  const versionOutput = await exec.getExecOutput(
    `"${miseBinPath}"`,
    ['version'],
    {
      silent: true
    }
  )
  const version = versionOutput.stdout.trim().split(/\s+/)[0]
  if (!version) throw new Error('mise did not report a version')
  return cleanVersion(version)
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err)
}

async function tarSupportsZstd(): Promise<boolean> {
  try {
    await exec.exec('zstd', ['--version'])
    await exec.exec('tar', ['--zstd', '--version'])
    return true
  } catch {
    return false
  }
}

function subtractUtcMonths(date: Date, months: number): void {
  const day = date.getUTCDate()
  date.setUTCDate(1)
  date.setUTCMonth(date.getUTCMonth() - months)
  const lastDay = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)
  ).getUTCDate()
  date.setUTCDate(Math.min(day, lastDay))
}

function hasValidIsoCalendarDate(input: string): boolean {
  const match = input.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!match) return false
  const [, yearText, monthText, dayText] = match
  const year = Number(yearText)
  const month = Number(monthText)
  const day = Number(dayText)
  const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
  const daysInMonth = [
    31,
    leapYear ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31
  ]
  return month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth[month - 1]
}

function minimumReleaseAgeCutoff(value: string, now = new Date()): Date {
  const input = value.trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(input) && hasValidIsoCalendarDate(input)) {
    const cutoff = new Date(`${input}T23:59:59Z`)
    if (!Number.isNaN(cutoff.getTime())) return cutoff
  }
  if (/^\d{4}-\d{2}-\d{2}T/.test(input) && hasValidIsoCalendarDate(input)) {
    const cutoff = new Date(input)
    if (!Number.isNaN(cutoff.getTime())) return cutoff
  }
  if (/^\d+$/.test(input)) {
    return new Date(now.getTime() - Number(input) * 1000)
  }

  const duration = /(\d+)(mo|ms|us|ns|y|w|d|h|m|s)/gy
  let offset = 0
  let months = 0
  let milliseconds = 0
  for (let match = duration.exec(input); match; match = duration.exec(input)) {
    if (match.index !== offset) break
    offset = duration.lastIndex
    const amount = Number(match[1])
    switch (match[2]) {
      case 'y':
        months += amount * 12
        break
      case 'mo':
        months += amount
        break
      case 'w':
        milliseconds += amount * 7 * 24 * 60 * 60 * 1000
        break
      case 'd':
        milliseconds += amount * 24 * 60 * 60 * 1000
        break
      case 'h':
        milliseconds += amount * 60 * 60 * 1000
        break
      case 'm':
        milliseconds += amount * 60 * 1000
        break
      case 's':
        milliseconds += amount * 1000
        break
      case 'ms':
        milliseconds += amount
        break
      case 'us':
        milliseconds += amount / 1000
        break
      case 'ns':
        milliseconds += amount / 1_000_000
        break
    }
  }
  if (!input || offset !== input.length) {
    throw new Error(
      `Invalid minimum_release_age: ${value}. Expected a duration such as 24h, 7d, 6mo, or 1y, or an ISO date or timestamp.`
    )
  }

  const cutoff = new Date(now)
  if (months) subtractUtcMonths(cutoff, months)
  cutoff.setTime(cutoff.getTime() - milliseconds)
  return cutoff
}

async function latestMiseVersion(minimumReleaseAge?: string): Promise<string> {
  if (!minimumReleaseAge) {
    return parseVersionFile(await downloadText('https://mise.jdx.dev/VERSION'))
  }

  const cutoff = minimumReleaseAgeCutoff(minimumReleaseAge)
  const index = await downloadText('https://mise.jdx.dev/releases.tsv')
  const release = selectMiseRelease(index, cutoff)
  if (!release) {
    throw new Error(
      `No stable mise release satisfies minimum_release_age=${minimumReleaseAge}`
    )
  }
  core.info(
    `Selected mise ${release.version}, released ${new Date(release.publishedAt * 1000).toISOString()}, with minimum_release_age=${minimumReleaseAge}`
  )
  return release.version
}

async function setToolVersions(): Promise<void> {
  const toolVersions = core.getInput('tool_versions')
  if (toolVersions) {
    await writeFile('.tool-versions', toolVersions)
  }
}

async function setMiseToml(): Promise<void> {
  const toml = core.getInput('mise_toml')
  if (toml) {
    // mise loads `.mise.toml` ahead of `mise.toml` in the same directory, so
    // a repo `.mise.toml` would silently win over this input.
    if (fs.existsSync('.mise.toml')) {
      core.warning(
        '`.mise.toml` exists in the current directory and takes precedence over the `mise_toml` input, which is written to `mise.toml`. Rename it to `mise.toml` or remove it for `mise_toml` to take effect.'
      )
    }
    await writeFile('mise.toml', toml)
  }
}

const testMise = async (): Promise<number> => mise(['--version'])
let supportsLockedInstall: boolean | undefined

const miseInstall = async (): Promise<number> => {
  const installArgs = core.getInput('install_args').trim()
  const useLocked = await shouldUseLockedInstall()
  const useMonorepo =
    core.getBooleanInput('monorepo') &&
    (/(^|\s)--monorepo(?:\s|$)/.test(installArgs) ||
      (await hasMonorepoConfigRoots()))
  const command = buildInstallCommand(installArgs, useLocked, useMonorepo)

  if (useLocked) {
    core.info('Detected a mise lock file, running `mise install --locked`')
  }

  return mise([command])
}

/**
 * Ask mise itself to read the effective TOML config rather than trying to
 * parse TOML (including its supported config locations and syntax) here.
 */
async function hasMonorepoConfigRoots(): Promise<boolean> {
  const { stdout, exitCode } = await exec.getExecOutput(
    quotedMiseBin(),
    ['config', 'get', 'monorepo.config_roots'],
    {
      cwd: getCwd(),
      env: { ...process.env, NO_COLOR: '1' },
      ignoreReturnCode: true,
      silent: true
    }
  )
  return exitCode === 0 && stdout.trim().length > 0
}
const miseBootstrap = async (): Promise<number> => {
  const installArgs = core.getInput('install_args').trim()
  if (installArgs) {
    throw new Error(
      '`install_args` cannot be used when `bootstrap` is true because `mise bootstrap` does not support partial tool install args.'
    )
  }

  const bootstrapSkip = core.getInput('bootstrap_skip').trim()
  const bootstrapArgs = core.getInput('bootstrap_args').trim()
  const useLocked =
    (await shouldUseLockedInstall()) &&
    !/(^|\s)--locked(?:\s|$)/.test(bootstrapArgs)
  const command = [
    ...(useLocked ? ['--locked'] : []),
    'bootstrap',
    ...(bootstrapSkip ? ['--skip', bootstrapSkip] : []),
    ...(bootstrapArgs ? [bootstrapArgs] : [])
  ].join(' ')

  if (useLocked) {
    core.info('Detected a mise lock file, running `mise --locked bootstrap`')
  }

  return mise([command])
}
const miseLs = async (): Promise<number> => mise([`ls`])

/**
 * Install the plugins from the `plugins` input before tools are installed, so
 * tools and idiomatic version files that need them resolve. Installing a
 * plugin that is already present (e.g. from the cache) only warns.
 */
async function miseInstallPlugins(): Promise<void> {
  for (const { name, url } of parsePlugins(core.getInput('plugins'))) {
    await mise(['plugins', 'install', '-y', name, ...(url ? [url] : [])])
  }
}

/**
 * Expose the active tool versions as outputs: `versions` (JSON) and one output
 * per tool. A failure here only warns; it must not fail the job.
 */
async function setToolVersionOutputs(): Promise<void> {
  try {
    const { stdout } = await exec.getExecOutput(
      quotedMiseBin(),
      ['ls', '--json', '--current'],
      { cwd: getCwd(), silent: true }
    )
    const { versions, outputs } = toolVersionOutputs(JSON.parse(stdout))
    core.setOutput('versions', JSON.stringify(versions))
    for (const [tool, version] of Object.entries(outputs)) {
      core.setOutput(tool, version)
    }
  } catch (err) {
    core.warning(`Unable to set tool version outputs: ${errorMessage(err)}`)
  }
}
const miseReshim = async (): Promise<number> => mise([`reshim`, `-f`])
const mise = async (args: string[]): Promise<number> =>
  await core.group(`Running mise ${args.join(' ')}`, async () => {
    const cwd = getCwd()
    const baseEnv = Object.fromEntries(
      Object.entries(process.env).filter(
        (entry): entry is [string, string] => entry[1] !== undefined
      )
    )
    const env = core.isDebug()
      ? { ...baseEnv, MISE_LOG_LEVEL: 'debug' }
      : baseEnv

    if (args.length === 1) {
      // A single argument is a command line (e.g. install args) to split.
      return exec.exec(`${quotedMiseBin()} ${args}`, [], {
        cwd,
        env
      })
    } else {
      return exec.exec(quotedMiseBin(), args, { cwd, env })
    }
  })

const writeFile = async (p: fs.PathLike, body: string): Promise<void> =>
  await core.group(`Writing ${p}`, async () => {
    core.info(`Body:\n${body}`)
    await fs.promises.writeFile(p, body, { encoding: 'utf8' })
  })

/** Post step: save the cache deferred by `cache_save_post`. */
async function post(): Promise<void> {
  const cacheKey = core.getState('SAVE_CACHE_KEY')
  if (cacheKey) {
    try {
      await withActionPath(() => saveCache(cacheKey))
    } catch (err) {
      // The job's work is done; a failed cache save should not fail it.
      core.warning(`Failed to save mise cache: ${errorMessage(err)}`)
    }
  }
  try {
    await withActionPath(() => saveTaskCache())
  } catch (err) {
    core.warning(`Failed to save mise task cache: ${errorMessage(err)}`)
  }
}

async function resolveTaskCacheDir(): Promise<string> {
  const cwd = getCwd()
  // Config `[env]` can set MISE_TASK_CACHE_DIR or MISE_CACHE_DIR; later steps
  // get those values, so use them here too.
  const env: NodeJS.ProcessEnv = { ...process.env }
  const loaded = await exec.getExecOutput(quotedMiseBin(), ['env', '--json'], {
    cwd,
    silent: true,
    ignoreReturnCode: true
  })
  if (loaded.exitCode === 0) {
    try {
      const vars = JSON.parse(loaded.stdout) as Record<string, unknown>
      for (const key of ['MISE_TASK_CACHE_DIR', 'MISE_CACHE_DIR']) {
        if (typeof vars[key] === 'string') env[key] = vars[key]
      }
    } catch {
      // Fall back to the process environment.
    }
  }
  const output = await exec.getExecOutput(quotedMiseBin(), ['cache', 'path'], {
    cwd,
    env: env as Record<string, string>,
    silent: true
  })
  return taskCacheDir(env, output.stdout.trim(), cwd)
}

async function restoreTaskCache(): Promise<void> {
  await core.group('Restoring mise task cache', async () => {
    const dir = await resolveTaskCacheDir()
    const skip = taskCacheSkipReason(dir, miseDir())
    if (skip) {
      core.warning(`Skipping the mise task cache: ${skip}`)
      return
    }
    // A fixed-length hash of the whole value (empty included), so one group's
    // restore prefix can't match another's keys.
    const group = crypto
      .createHash('sha256')
      .update(core.getInput('cache_tasks_key'))
      .digest('hex')
      .slice(0, 12)
    const prefix = `${await processCacheKeyTemplate(
      '{{cache_key_prefix}}-tasks-{{platform}}'
    )}-g${group}`
    const { saveKey, restoreKeys } = taskCacheKeys(
      prefix,
      process.env.GITHUB_RUN_ID ?? '0',
      process.env.GITHUB_RUN_ATTEMPT ?? '1',
      crypto.randomBytes(4).toString('hex')
    )
    core.saveState('TASK_CACHE_DIR', dir)
    core.saveState('TASK_CACHE_KEY', saveKey)
    // Only the restore runs without the mise directory on PATH: mise itself,
    // run above to find the directory, keeps the full PATH.
    const restored = await withActionPath(() =>
      restoreChecked(
        dir,
        () =>
          retryCache('restore', () =>
            withGuardedStdout(() =>
              cache.restoreCache([dir], saveKey, restoreKeys)
            )
          ),
        core.warning
      )
    )
    core.info(
      restored
        ? `mise task cache restored from key: ${quoteForLog(restored)}`
        : `mise task cache not found for ${restoreKeys[0]}`
    )
  })
}

async function saveTaskCache(): Promise<void> {
  const dir = core.getState('TASK_CACHE_DIR')
  const key = core.getState('TASK_CACHE_KEY')
  if (!dir || !key || !core.getBooleanInput('cache_save')) return
  if (
    !maySaveTaskCache(
      process.env.GITHUB_EVENT_NAME,
      core.getBooleanInput('cache_tasks_save_on_pull_request')
    )
  ) {
    core.info('Not saving the mise task cache on a pull request')
    return
  }
  if (!fs.existsSync(dir)) {
    core.info(`No mise task cache to save at ${dir}`)
    return
  }
  // Checked again: a link on the way to the directory may have been pointed
  // into the mise data directory since the restore.
  const skip = taskCacheSkipReason(dir, miseDir())
  if (skip) {
    core.warning(`Not saving the mise task cache: ${skip}`)
    return
  }
  await core.group('Saving mise task cache', async () => {
    const id = await retryCache('save', () => cache.saveCache([dir], key))
    if (id !== -1) core.info(`Task cache saved from ${dir} with key: ${key}`)
  })
}

const exitDeps = { setFailed: core.setFailed, exit: exitProcess }

// Before anything can start a child process.
const jobToken = takeJobToken()

if (core.getState('IS_POST')) {
  void exitWhenDone(post(), exitDeps)
} else {
  core.saveState('IS_POST', 'true')
  void exitWhenDone(run(), exitDeps)
}

function getCwd(): string {
  return (
    core.getInput('working_directory') ||
    core.getInput('install_dir') ||
    process.cwd()
  )
}

async function shouldUseLockedInstall(): Promise<boolean> {
  if (core.getInput('tool_versions') || core.getInput('mise_toml')) return false
  return useLockedInstall(
    hasMiseLockFile(getCwd()),
    miseSupportsLockedInstall,
    core.warning
  )
}

async function miseSupportsLockedInstall(): Promise<boolean> {
  if (supportsLockedInstall !== undefined) return supportsLockedInstall

  const { stdout, stderr } = await exec.getExecOutput(
    quotedMiseBin(),
    ['install', '--help'],
    {
      cwd: getCwd(),
      env: { ...process.env, NO_COLOR: '1' },
      ignoreReturnCode: true,
      silent: true
    }
  )

  supportsLockedInstall = /(^|\s)--locked(?:[\s,]|$)/m.test(
    `${stdout}\n${stderr}`
  )
  return supportsLockedInstall
}

function miseDir(): string {
  const dir = core.getState('MISE_DIR')
  if (dir) return dir

  const miseDir = core.getInput('mise_dir')
  if (miseDir) return miseDir

  const { MISE_DATA_DIR, XDG_DATA_HOME, LOCALAPPDATA } = process.env
  if (MISE_DATA_DIR) return MISE_DATA_DIR
  if (XDG_DATA_HOME) return path.join(XDG_DATA_HOME, 'mise')
  if (process.platform === 'win32' && LOCALAPPDATA)
    return path.join(LOCALAPPDATA, 'mise')

  return path.join(os.homedir(), '.local', 'share', 'mise')
}

async function saveCache(cacheKey: string): Promise<void> {
  await core.group(`Saving mise cache`, async () => {
    const cachePath = miseDir()

    if (!fs.existsSync(cachePath)) {
      throw new Error(`Cache folder path does not exist on disk: ${cachePath}`)
    }

    const cacheId = await retryCache('save', () =>
      cache.saveCache([cachePath], cacheKey)
    )
    if (cacheId === -1) return

    core.info(`Cache saved from ${cachePath} with key: ${cacheKey}`)
  })
}

async function getTarget(): Promise<string> {
  const arch = process.arch === 'arm' ? 'armv7' : process.arch
  switch (process.platform) {
    case 'darwin':
      return `macos-${arch}`
    case 'win32':
      return `windows-${arch}`
    case 'linux':
      return `linux-${arch}${(await isMusl()) ? '-musl' : ''}`
    default:
      throw new Error(`Unsupported platform ${process.platform}`)
  }
}

/**
 * Identifies the runner image so cached binaries from one provider
 * (github-hosted, namespace.so, BuildJet, self-hosted) aren't restored
 * onto another provider's image where their compiled-in paths and libc
 * versions don't match. GitHub-hosted images export `ImageOS`
 * (e.g. "macos15", "ubuntu24"); other runners leave it unset and pool
 * under "self-hosted".
 */
function getRunnerImageId(): string {
  return process.env.ImageOS || 'self-hosted'
}

async function processCacheKeyTemplate(template: string): Promise<string> {
  // Get all available variables
  const version = core.getInput('version')
  const installArgs = core.getInput('install_args')
  const bootstrap = core.getBooleanInput('bootstrap')
  const bootstrapSkip = core.getInput('bootstrap_skip')
  const bootstrapArgs = core.getInput('bootstrap_args')
  const cacheKeyPrefix = core.getInput('cache_key_prefix') || 'mise-v1'
  const miseEnv = process.env.MISE_ENV?.replace(/,/g, '-')
  const platform = `${await getTarget()}-${getRunnerImageId()}`

  // Calculate file hash, unless the template can't reach it
  let fileHash = ''
  if (templateUsesFileHash(template)) {
    const start = Date.now()
    fileHash = await glob.hashFiles(configFileGlobs(getCwd()).join('\n'))
    core.info(
      `Hashed mise config files in ${((Date.now() - start) / 1000).toFixed(1)}s`
    )
  }

  // Calculate install args hash
  let installArgsHash = ''
  if (installArgs) {
    const tools = installArgs
      .split(' ')
      .filter(arg => !arg.startsWith('-'))
      .sort()
      .join(' ')
    if (tools) {
      installArgsHash = crypto.createHash('sha256').update(tools).digest('hex')
    }
  }

  // Plugins are cached with the rest of mise's data and an installed plugin is
  // left alone, so a changed plugin URL or ref has to change the key.
  let pluginsHash = ''
  const plugins = parsePlugins(core.getInput('plugins'))
  if (plugins.length > 0) {
    const normalized = plugins
      .map(({ name, url }) => `${name} ${url ?? ''}`)
      .sort()
      .join('\n')
    pluginsHash = crypto.createHash('sha256').update(normalized).digest('hex')
  }

  let bootstrapHash = ''
  if (bootstrap) {
    bootstrapHash = crypto
      .createHash('sha256')
      .update([String(bootstrap), bootstrapSkip, bootstrapArgs].join('\0'))
      .digest('hex')
  }

  // Prepare base template data
  const baseTemplateData = {
    version,
    cache_key_prefix: cacheKeyPrefix,
    platform,
    file_hash: fileHash,
    mise_env: miseEnv,
    install_args_hash: installArgsHash,
    bootstrap_hash: bootstrapHash,
    plugins_hash: pluginsHash,
    cache_period: cachePeriod(
      Number(core.getInput('cache_max_age_days').trim() || '30')
    )
  }

  // Calculate the default cache key by processing the default template
  const defaultTemplate = Handlebars.compile(DEFAULT_CACHE_KEY_TEMPLATE)
  const defaultCacheKey = defaultTemplate(baseTemplateData)

  // Prepare final template data including the default cache key and env variables
  const templateData = {
    ...baseTemplateData,
    default: defaultCacheKey,
    env: process.env
  }

  // Compile and execute the user's template
  const compiledTemplate = Handlebars.compile(template)
  return compiledTemplate(templateData)
}

async function isMusl() {
  // `ldd --version` always returns 1 and print to stderr
  // Narrowed here as well as around the callers: the cache key is also worked
  // out after the mise directory is on PATH, and a cache can hold a `bin/ldd`.
  const { stderr } = await withActionPath(() =>
    exec.getExecOutput('ldd', ['--version'], {
      failOnStdErr: false,
      ignoreReturnCode: true
    })
  )
  return stderr.indexOf('musl') > -1
}
