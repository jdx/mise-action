# Example Workflow

```yaml
name: test
on:
  pull_request:
    branches:
      - main
  push:
    branches:
      - main
jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: jdx/mise-action@v5
        with:
          version: 2026.3.10 # [default: newest release at least 24h old] mise version to install
          # minimum_release_age: 7d # default: 24h; use 0s to disable the delay
          install: true # [default: true] run `mise install`
          install_args: "bun" # [default: ""] additional arguments to `mise install`
          monorepo: true # [default: true] add `--monorepo` when monorepo.config_roots is configured
          bootstrap: false # [default: false] run `mise bootstrap` instead of `mise install`
          bootstrap_skip: "tools,task" # [default: ""] comma-separated parts to skip when bootstrapping
          bootstrap_args: "--yes" # [default: ""] additional arguments to `mise bootstrap`
          cache: true # [default: true] cache mise using GitHub's cache
          cache_tasks: false # [default: false] also cache mise's task artifacts (experimental), saved in the post step
          cache_restore_retry_budget: 60s # [default: 0s] keep retrying a cache restore throttled with HTTP 429 for up to this long
          cache_save_retry_budget: 60s # [default: 0s] same, for cache saves
          cache_save_post: false # [default: false] save the cache in the post step, after later steps install more tools
          experimental: true # [default: false] enable experimental features
          log_level: debug # [default: info] log level
          mise_env: ci # [default: ""] export MISE_ENV for the action and later steps
          # automatically write this .tool-versions file
          tool_versions: |
            shellcheck 0.11.0
          # or, if you prefer .mise.toml format:
          mise_toml: |
            [tools]
            shellcheck = "0.11.0"
          working_directory: app # [default: .] directory to run mise in
          reshim: false # [default: false] run `mise reshim -f`
          env: true # [default: true] export mise environment variables
          export_path: true # [default: true] add mise PATH entries to subsequent steps
          github_token: ${{ secrets.GITHUB_TOKEN }} # [default: ${{ github.token }} on github.com] GitHub token for API authentication
      - run: shellcheck scripts/*.sh
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: jdx/mise-action@v5
      # .tool-versions will be read from repo root
      - run: node ./my_app.js
```

## Cached mise and `auto_update`

With `version` unset, a mise binary restored from the cache is kept (after
verifying it against the signed checksums for its own version) until the cache
key changes, so mise may lag the latest release. To always reinstall when a
newer release is available, set `auto_update: true`. The updated binary is cached
separately by version, so mise is downloaded once per release rather than on every
run. Pinning `version` remains the way to upgrade deliberately.

To keep following the cache but rule out releases you know are broken for your
workflow, set `min_version`:

```yaml
- uses: jdx/mise-action@v5
  with:
    min_version: 2026.12.0
```

A cached mise older than `min_version` is replaced with the newest release that
`minimum_release_age` allows, or with `min_version` itself when that release is
older. A cached mise at or above `min_version` is kept as before. Setting
`version` to a release older than `min_version` fails the step.

You don't need the input for a
[`min_version` in `mise.toml`](https://mise.jdx.dev/configuration.html#minimum-mise-version).
When `version` is not set, the action reads it from the config files in the
working directory and its parents in the workspace, and uses the newest of those
and the input. It does not look in `conf.d` directories or included files.

This also lets one release through `minimum_release_age` early. If mise
2026.12.0 shipped an hour ago, `min_version: 2026.12.0` installs it now, and
releases after it still wait out the age as usual. A `min_version` in `mise.toml`
does the same.

### Oldest mise without a pinned `version`

With `version` unset, the action never installs or keeps a mise older than
2025.11.11, the first release with `--locked`. The release index that picks an
unpinned mise is not signed, and an older mise would quietly turn off the
locked install for a `mise.lock`. If the index selects an older release (after
any raise to `min_version`), the step fails; set `version` to install that
release on purpose. A cached mise older than 2025.11.11 is updated the same way
as one older than `min_version`. A pinned `version` is not held to this.

Releases from before 2024.12.24 have no signed checksums. The action installs
one without them only when `version` pins that exact release, and warns. A
release picked from the index always needs signed checksums or a signed
packslip.

## Minimum Release Age

By default, the action installs the newest stable mise release that is at least
24 hours old. To change the delay, set `minimum_release_age` and omit `version`:

```yaml
- uses: jdx/mise-action@v4
  with:
    minimum_release_age: 7d
```

Relative durations such as `24h`, `7d`, `6mo`, and `1y` are supported, as are
absolute ISO dates and timestamps. The action selects the newest stable,
non-draft mise release published before the cutoff. An explicit `version`
takes precedence over `minimum_release_age` and can install a release immediately.
Set `minimum_release_age: 0s` to select the latest stable release without a delay.
Release selection reads the public CDN release index and does not consume GitHub
API quota. If the index is unavailable
or invalid, the action fails rather than bypassing the age policy. The same
applies to the `VERSION` file read when `minimum_release_age` is empty: it must
hold exactly one mise version such as `2026.12.5`. Either way the selected
release must be at least 2025.11.11 (see
[Oldest mise without a pinned `version`](#oldest-mise-without-a-pinned-version)).
This input controls the mise binary; it does not set the release-age policy for
tools installed by mise.

## mise Environments (`MISE_ENV`)

Set `mise_env` to pick the [mise environment](https://mise.jdx.dev/configuration/environments.html)
the job uses:

```yaml
- uses: jdx/mise-action@v5
  with:
    mise_env: ci # loads mise.ci.toml on top of mise.toml
- run: mise run test # also runs with MISE_ENV=ci
```

The action exports the value as `MISE_ENV`, so the cache key, `mise install`,
and every later step in the job use the same configs. The input wins over a
`MISE_ENV` that is already set.

Setting `MISE_ENV` in `env:` on the action's step alone is not enough: the
action installs and caches tools for that environment, but later steps do not
see the variable and fall back to the base config. Job-level or workflow-level
`env:` works too; the input is for when that is not available, such as a
composite action that picks the environment from its own inputs:

```yaml
# .github/actions/setup/action.yml
inputs:
  haskell:
    default: "false"
runs:
  using: composite
  steps:
    - uses: jdx/mise-action@v5
      with:
        mise_env: ${{ inputs.haskell == 'true' && 'ci' || 'ci-no-haskell' }}
```

## Environment and PATH Export

The action exports environment variables and PATH entries configured by mise
to subsequent workflow steps. PATH entries are added individually through
`GITHUB_PATH`, so the runner's complete PATH is not copied into `GITHUB_ENV`.
Set `export_path: false` to export regular environment variables without
persisting mise's PATH changes.

The directory of the mise binary the action verified is added last, so `mise`
in later steps is that binary rather than a `mise` in a tool directory or in
the shims directory.

Values mise marks as redacted (`redact = true` or `redactions`) are masked in
the log before anything is exported. This needs mise 2025.8.18 or later; with
an older mise the action exports the variables without masking them and says
so in the log. The action does not print the output of `mise env`, only how
many variables it masked and exported and the PATH entries it adds.

The export fails the step, and exports nothing, when `mise env --json` or
`mise env --redacted --json` fails or
reports a variable name that cannot be written to `GITHUB_ENV` (empty, or
containing a line break, NUL, `=` or `<<`), or when `export_path` is on and
the computed `PATH` contains a line break or NUL. If `mise env --paths` fails
(an older mise may not have it), the action derives the PATH additions from the
computed `PATH` instead and still exports. A PATH entry that
`mise env --paths` reports but that is not in the computed `PATH` is skipped
with a warning. Outside Windows only `PATH` is treated as the path; `path` or
`Path` in `[env]` is exported as an ordinary variable.

The `mise env` calls for the export run without `MISE_GITHUB_TOKEN` and
`MISE_GITHUB_ENTERPRISE_TOKEN` unless `persist_github_token` is `true`, so a
value that refers to `$MISE_GITHUB_TOKEN` does not get the action's token. This
does not mean it gets what a later step has: a later step can still have a
token from the job's `env`, or the separate credential you set in
`persist_github_token`, which the export evaluation never sees.

## Outputs

- `cache-hit`: `true` if the mise cache was restored.
- `versions`: JSON of the active, installed tools. Each tool maps to a list of `{version, requested_version, install_path, source}`.
- One output per tool with its resolved version (for example `steps.mise.outputs.bun`), for tools whose name is a valid output name. Tools like `npm:@scope/pkg` are only in `versions`.

This avoids a separate `mise ls --json | jq` step, for example to key another cache on the resolved version:

```yaml
- uses: jdx/mise-action@v5
  id: mise
- uses: actions/cache@v5
  with:
    path: ~/.bun/install/cache
    key: bun-${{ runner.os }}-${{ steps.mise.outputs.bun }}-${{ hashFiles('**/bun.lock') }}
```

If a tool has several active versions, the per-tool output is the first one; use `fromJSON(steps.mise.outputs.versions).node[1].version` for the others.

## Plugins

Some tools and idiomatic version files (such as `.yvmrc`) need a plugin. List them in the `plugins` input, one per line as `name` or `name url`, and the action installs them before running `mise install`:

```yaml
- uses: jdx/mise-action@v5
  env:
    # Idiomatic version files are opt-in per tool; this is needed for `.yvmrc`
    MISE_IDIOMATIC_VERSION_FILE_ENABLE_TOOLS: yarn
  with:
    plugins: |
      yarn
      php https://github.com/verzly/mise-php#latest
```

Plugins already present (for example restored from the cache) are left alone. If your repo has a `mise.toml`, you can declare plugins there under `[plugins]` instead and `mise install` fetches them without this input.

## Cache Configuration

You can customize the cache key used by the action:

```yaml
- uses: jdx/mise-action@v4
  with:
    cache_key: "my-custom-cache-key"  # Override the entire cache key
    cache_key_prefix: "mise-cache-v1"       # Or just change the prefix (default: "mise-v1")
```

### Retrying throttled cache requests

When GitHub's cache service answers HTTP 429 (too many requests), the restore is treated as a cache miss and the save is skipped. To wait it out instead, give each a retry budget:

```yaml
- uses: jdx/mise-action@v4
  with:
    cache_restore_retry_budget: 60s
    cache_save_retry_budget: 120s
```

Each wait is at least the `Retry-After` GitHub advertises (1s if absent) plus random jitter of up to 2s, and the whole wait counts against the budget. When the next wait would exceed what is left, the action gives up and falls back as before: a restore miss installs the tools, a save is skipped. Both default to `0s` (no retries). Genuine cache misses and reservation conflicts (another job is saving the same key) are not throttling and are never retried. The budgets also apply to the mise binary cache.

`@actions/cache` hides the 429 from callers and only logs it, so the action detects throttling from the warnings and debug lines it writes. If a future `@actions/cache` changes their wording, throttling goes undetected and nothing is retried.

The default key also expires: it includes a period number, so the cache is rebuilt from scratch at least every `cache_max_age_days` days (default `30`, `0` disables) and picks up the latest mise. This only helps runners that start clean: a self-hosted runner that keeps the mise data directory between jobs keeps its installed mise across a rollover, so set `auto_update: true` there. A custom `cache_key` replaces the default key and doesn't expire unless it includes `{{cache_period}}`:

```yaml
- uses: jdx/mise-action@v4
  with:
    cache_max_age_days: 14
    cache_key: "my-key-{{cache_period}}-{{file_hash}}"
```

### Using Another Cache Action

The built-in cache uses GitHub's cache. To store the cache elsewhere (for example with [runs-on/cache](https://github.com/runs-on/cache) and S3), turn the built-in cache off and cache the mise data directory yourself with any action that has the `actions/cache` interface:

```yaml
- uses: runs-on/cache@v4
  with:
    path: ~/.local/share/mise
    key: mise-${{ runner.os }}-${{ runner.arch }}-${{ hashFiles('**/mise.toml', '**/.mise.toml', '**/mise.*.toml', '**/.mise.*.toml', '**/mise.lock', '**/.mise.lock', '**/mise.*.lock', '**/.tool-versions') }}
- uses: jdx/mise-action@v4
  with:
    cache: false
```

The path to cache is mise's data directory, `~/.local/share/mise` by default (`%LOCALAPPDATA%\mise` on Windows; `D:\mise` on GitHub-hosted Windows runners whose workspace is on `D:`, where it is faster to write than `C:`; set `mise_dir: C:\Users\runneradmin\AppData\Local\mise` to keep the old location). The action uses the first of these that is set: its `mise_dir` input, then `MISE_DATA_DIR`, then `$XDG_DATA_HOME/mise`, then the default above. When `mise_dir` is set, the action also exports it as `MISE_DATA_DIR` so mise installs tools into the cached directory; mise's state directory is unaffected (set `MISE_STATE_DIR` to move it). If several are set, `path` must be the directory that wins in that order. Build the key from your config files as above (list every config name your repo uses, including environment-specific `mise.<env>.toml` files, since the key must change whenever the tools do), and add anything else that should invalidate it (`install_args`, `MISE_ENV`, the runner image).

### Cache Validated Downloads

With a committed `mise.lock`, mise verifies cached downloads against lockfile checksums before use, so a poisoned or stale cache cannot change what gets installed. Only downloads with checksums are reused. Tools are unpacked and installed each run; source-built tools compile each time. See mise's [CI guidance](https://mise.jdx.dev/continuous-integration.html#cache-downloads-not-installs) for details.

```yaml
- uses: actions/cache@v6
  with:
    path: ~/.cache/mise/downloads-cas
    key: mise-downloads-${{ runner.os }}-${{ runner.arch }}-${{ hashFiles('mise.lock') }}
- uses: jdx/mise-action@v5
  with:
    cache: false
```

The path is mise's default cache directory on Linux. On macOS, cache `~/Library/Caches/mise/downloads-cas`; on Windows, mise uses `%TEMP%\mise\downloads-cas` by default. `actions/cache` does not expand `%TEMP%`, so on Windows set `MISE_CACHE_DIR` and use the matching resolved path:

```yaml
env:
  MISE_CACHE_DIR: ${{ runner.temp }}\mise
steps:
  - uses: actions/cache@v6
    with:
      path: ${{ runner.temp }}\mise\downloads-cas
      key: mise-downloads-${{ runner.os }}-${{ runner.arch }}-${{ hashFiles('mise.lock') }}
```

If you set `MISE_CACHE_DIR` to a different location, cache `downloads-cas` under it. See mise's [directories](https://mise.jdx.dev/directories.html).

This is a separate cache from the action's built-in installed-tools cache. The action's `cache-hit` output describes only its built-in cache and does not report hits from this external downloads cache.

### Tools installed after the cache is saved

The action saves its cache right after its own `mise install`. Tools that a later step installs are not in it, so every run installs them again. The action warns at the end of the job and names them. Two setups run into this:

- **`install_args` followed by `mise run`:** by default `mise run` first installs every other missing tool in the config, not only those the task needs.
- **[Lazy tools](https://mise.jdx.dev/dev-tools/shims.html#lazy-tools):** `mise install` skips them, and mise installs each one the first time it is used.

The two work well together. Mark the tools that only some jobs need as `lazy`, and name the ones a job uses in `install_args`:

```toml
[tools]
node = "24"
cargo-deny = { version = "latest", lazy = true }
```

```yaml
- uses: jdx/mise-action@v5
  with:
    install_args: node cargo-deny
- run: mise run deny
```

`cargo-deny` is cached here, and `mise run` leaves out lazy tools that no step uses. Other options:

- `install_args: --include-lazy` installs and caches every tool, lazy ones included.
- `MISE_TASK_RUN_AUTO_INSTALL: "false"` in the job's `env:` stops `mise run` from installing the other tools, for tasks that don't need them.
- `cache_save_post: true` saves the cache at the end of the job. It only covers tools used in the run that creates the cache: a run that restores an existing cache doesn't add to it.

### Release workflows

Don't restore a cache in a workflow that publishes artifacts. A release job can restore caches written on the default branch, so a lower-trust workflow that can write there, such as one triggered by `pull_request_target`, `workflow_run` or `issue_comment` that runs untrusted code, can put files of an attacker's choosing into the release. An ordinary `pull_request` build only writes to its own merge-ref scope, which a release job doesn't restore. This action's cache holds installed tools. Turn it off in release jobs:

```yaml
- uses: jdx/mise-action@v5
  with:
    cache: false
```

Setting GitHub's `cache-mode: none` on the workflow or job also works. The action honors it, so it skips both restore and save, as do other steps that use the cache.

### What the action checks in a restored cache

The action only runs the mise binary after checking it against `sha256` or the signed checksums for its version, and it checks the restored `bin` directory before it reads or writes anything there: `bin` must be a real directory, and the files the action keeps in it (`mise`, `mise-version`, the saved checksums and, on Windows, `mise-shim.exe`) must be regular files of a sensible size, not links. Anything else at those names is deleted and mise is reinstalled; a binary that fails its check is replaced. On Windows other `mise.*` files in `bin` are deleted, since Windows would run `mise.com` or `mise.cmd` before `mise.exe`. A restore that turns the mise data directory into a link is ignored. With `cache_tasks`, the step fails if the task cache restore changed the verified binary. Programs the action starts itself (`tar`, `zstd`, `curl`, ...) are never looked up in the mise data directory.

None of this covers the installed tools, plugins and shims a cache brings back: mise runs those as they are, which is why release jobs should not restore the cache. The task cache archive can also write files anywhere the runner user can, which is how `@actions/cache` extracts every archive.

### Template Variables in Cache Keys

When using `cache_key`, you can use template variables to reference internal values:

```yaml
- uses: jdx/mise-action@v4
  with:
    cache_key: "mise-{{platform}}-{{version}}-{{file_hash}}"
    version: "2026.3.10"
    install_args: "node python"
```

Available template variables:
- `{{version}}` - The mise version (from the `version` input)
- `{{cache_key_prefix}}` - The cache key prefix (from `cache_key_prefix` input or default)
- `{{platform}}` - The target platform, including the runner image (e.g., "linux-x64-ubuntu24", "macos-arm64-macos15", "linux-x64-self-hosted"). The trailing segment is `process.env.ImageOS` on github-hosted runners and falls back to `"self-hosted"` elsewhere — preventing cache collisions when the same repo runs on different runner providers (github-hosted, namespace.so, self-hosted).
- `{{file_hash}}` - Hash of all mise configuration files
- `{{mise_env}}` - The `MISE_ENV` value (from the `mise_env` input or the environment)
- `{{install_args_hash}}` - SHA256 hash of the sorted tools from install args, plus any flags that change which tools are installed, such as `--before` or `--include-lazy` (not `--jobs`, `--locked` or `--verbose`)
- `{{bootstrap_hash}}` - SHA256 hash of bootstrap mode, skip list, and args
- `{{plugins_hash}}` - SHA256 hash of the `plugins` input (empty when unset)
- `{{cache_period}}` - The current `cache_max_age_days` period number (empty when that is `0`)
- `{{default}}` - The processed default cache key (useful for extending)

Conditional logic is also supported using Handlebars syntax like `{{#if version}}...{{/if}}`.

Example using multiple variables:
```yaml
- uses: jdx/mise-action@v4
  with:
    cache_key: "mise-v1-{{platform}}-{{install_args_hash}}-{{file_hash}}"
    install_args: "node@24 python@3.14"
```

You can also extend the default cache key:
```yaml
- uses: jdx/mise-action@v4
  with:
    cache_key: "{{default}}-custom-suffix"
    install_args: "node@24 python@3.14"
```

This gives you full control over cache invalidation based on the specific aspects that matter to your workflow.

### Rust Cache

Rust has a known cache interaction because mise installs Rust through `rustup`.

mise records that Rust is installed in its own data directory, but `rustup` keeps the toolchain, components (`rustfmt`, `clippy`, ...), and targets in `~/.rustup` and `~/.cargo`. The action only caches the mise data directory, so a cache restore can bring back mise's "installed" marker without the toolchain or its components. GitHub-hosted runners also ship their own `rustup`, which mise may reuse instead of installing its own.

With mise 2026.9.2 or newer, `mise install` (the action's default) notices this and repairs it: it checks the rustup toolchain and its components and re-downloads whatever is missing instead of trusting the marker. Later steps no longer fail with errors like a missing `rustfmt`. The remaining cost is that the toolchain is downloaded again on every run, because rustup's state isn't cached. With older mise versions, or when the action doesn't run `mise install` (`install: false`), the restored marker is trusted and those errors can still happen.

Two ways to avoid the re-download:

1. Keep rustup's state inside the mise data directory so it is cached together with it. This is complete, but the cache can get large (around 2.5 GB with several components and targets):

   ```yaml
   env:
     MISE_RUSTUP_HOME: /home/runner/.local/share/mise/rustup # macOS: /Users/runner/...
     MISE_CARGO_HOME: /home/runner/.local/share/mise/cargo
   ```

   These are the Linux paths (macOS runners use `/Users/runner/...`). On GitHub-hosted Windows runners whose workspace is on `D:`, the action caches `D:\mise` by default, so use `D:\mise\rustup` and `D:\mise\cargo`. On other Windows runners it caches `%LOCALAPPDATA%\mise`, so use the same paths under that runner's `%LOCALAPPDATA%`. If you customize `mise_dir`, `MISE_DATA_DIR`, or `XDG_DATA_HOME`, keep these paths under the same directory.

2. Cache the Rust build outputs separately. A Rust cache such as [Swatinem/rust-cache](https://github.com/Swatinem/rust-cache) caches the cargo registry and `target/`, not the toolchain, so it works alongside mise managing Rust: mise reinstalls the toolchain on each run (see above) and the cache covers the expensive part. If you would rather not download the toolchain at all, install Rust with `rustup` (or a dedicated action) and remove `rust` from `mise.toml` / `.tool-versions` (or keep it only in a config the CI job doesn't use, for example behind `MISE_ENV`), because the action runs `mise install` by default and would otherwise install Rust through mise and cache its install record again.

See [jdx/mise-action#215](https://github.com/jdx/mise-action/issues/215) for the discussion.

## Matrix Builds

To run the same job against several versions of a tool, override that tool with a `MISE_<TOOL>_VERSION` environment variable. The override applies on top of your repo's `mise.toml`, so every other tool is kept and the action installs only what the job needs:

```yaml
strategy:
  matrix:
    ruby-version: ["3.3", "3.4"]
env:
  MISE_RUBY_VERSION: ${{ matrix.ruby-version }}
steps:
  - uses: actions/checkout@v7
  - uses: jdx/mise-action@v5
    with:
      cache_key: "{{default}}-ruby${{ matrix.ruby-version }}"
  - run: mise exec -- ruby --version
```

Set the variable at the job level, as above, so later steps that run `mise exec`, `mise run` or a shim also use the matrix version. Setting it only on the action step doesn't carry over: the action exports what `mise env` reports, not its own `env`. Add the matrix value to `cache_key` so each version gets its own cache (see [Template Variables in Cache Keys](#template-variables-in-cache-keys)).

You can also use `mise x ruby@${{ matrix.ruby-version }} -- <command>` for a single command, which keeps the other tools from `mise.toml`.

The `mise_toml` input is not a good fit for matrices: it writes a `mise.toml` in the job's current directory that replaces the tools from your repo's own config, and a `.mise.toml` in that directory takes precedence over it, so the matrix value is silently ignored. The action warns when it sees this.

## GitHub API Rate Limits

When installing tools hosted on GitHub (like `gh`, `node`, `bun`, etc.), mise needs to make API calls to GitHub's releases API. Without authentication, these calls are subject to GitHub's rate limit of 60 requests per hour, which can cause installation failures.

```yaml
- uses: jdx/mise-action@v4
  with:
    github_token: ${{ secrets.GITHUB_TOKEN }}
    # your other configuration
```

**Note:** On github.com the action uses `${{ github.token }}` by default, so in most cases you don't need to explicitly provide it. However, if you encounter rate limit errors, make sure the token is being passed correctly.

### GitHub Enterprise Server

The behavior in this section needs a release newer than v5.6.0.

On GitHub Enterprise Server and other hosts that run Actions, `${{ github.token }}` belongs to that server and github.com rejects it, so `github_token` defaults to empty there. Most tools are downloaded from github.com, so pass a github.com token, stored as a secret, to avoid rate limits:

```yaml
- uses: jdx/mise-action@v5
  with:
    github_token: ${{ secrets.GH_DOTCOM_TOKEN }}
```

Tools installed from your own server (for example a `github:` tool with `api_url` set) need no setup: the action passes that server's `${{ github.token }}` to mise as `MISE_GITHUB_ENTERPRISE_TOKEN`, which mise does not send to github.com. For your own server, mise prefers this variable over `MISE_GITHUB_TOKEN`, so to use a different token there, for example to read other private repositories, set it yourself or pass it as `github_server_token`:

```yaml
- uses: jdx/mise-action@v5
  with:
    github_server_token: ${{ secrets.GHES_TOKEN }}
```

With `persist_github_token: true`, `MISE_GITHUB_ENTERPRISE_TOKEN` is also exported to later steps.

mise also reads `GITHUB_TOKEN` and `GITHUB_API_TOKEN` for github.com. When you give no github.com token, the action removes either one from its own mise commands if it holds the server's token, including the automatic one when you override `github_server_token`. Later steps still see your variables, so do not put the server's token in them for steps that run mise.

### GitHub token persistence (unreleased)

`persist_github_token` is not available in the published `@v4`, `@v5`, or
`@v5.1.0` versions. Those versions still persist the action token automatically
and ignore this input. The examples below pin the unreleased implementation
commit that supports it. Use a release containing this change once available.

With this implementation, the token is available as `MISE_GITHUB_TOKEN` only
during this action by default (`persist_github_token: false`).
An existing `env.MISE_GITHUB_TOKEN` takes precedence over `github_token`.
To authenticate later shims, `mise exec`, or lazy installs, set
`persist_github_token: true` to export the action's token for subsequent steps:

```yaml
- uses: jdx/mise-action@2f1a5eb16aec0e6793d6a7e6ec2901969cf93f03 # unreleased persistence support
  with:
    persist_github_token: true
```

You can also persist a separate credential, such as a read-only token. The action
still authenticates its own tool installs with `github_token` (or an existing
`MISE_GITHUB_TOKEN`); later steps receive the separate token:

```yaml
- uses: jdx/mise-action@2f1a5eb16aec0e6793d6a7e6ec2901969cf93f03 # unreleased persistence support
  with:
    persist_github_token: ${{ secrets.READ_ONLY_TOKEN }}
```

Setting `persist_github_token: false` does not clear a token already set at the job
level or exported by an earlier step. This changes the previous behavior, which
persisted `github_token` automatically; workflows relying on it in later steps
should opt in explicitly.

## Lock Files

If a repo mise lock file such as `mise.lock` is present in the working
directory or one of its parents, this action automatically runs
`mise install --locked`. You can still pass `install_args`; `--locked`
will be added automatically unless you already included it yourself.

This auto-detection is intended for repo-managed config files. If you provide
`mise_toml` or `tool_versions` inputs, the action does not automatically force
locked mode.

A lock file can also be a symlink to a lock file elsewhere. `--locked` needs
mise 2025.11.11 or later; if `version` pins an older mise, the action warns that
the lock file is not enforced and runs a plain install.

## Monorepo installs

When the mise configuration defines `[monorepo].config_roots`, the action
automatically adds `--monorepo` to `mise install` so tools configured across
the monorepo are installed. This is enabled by default and does nothing for
repositories without that setting. Set `monorepo: false` to opt out. You can
also pass `--monorepo` explicitly through `install_args`.

## Bootstrap

Set `bootstrap: true` to run `mise bootstrap` instead of `mise install`:

```yaml
- uses: jdx/mise-action@v4
  with:
    bootstrap: true
```

When a repo mise lock file is present, the action automatically runs
`mise --locked bootstrap`. `install_args` cannot be combined with
`bootstrap: true`; use `bootstrap_skip` and `bootstrap_args` for bootstrap
customization.

## Upgrade pull requests (unreleased)

`jdx/mise-action/upgrade` runs [`mise upgrade --pr`](https://mise.jdx.dev/dev-tools/upgrade-prs.html),
which keeps your tools and dependencies current with pull requests. It checks
out the repository, installs mise, creates the publishing token, and redoes a
pull request when someone ticks its rebase box, including one with merge
conflicts. This is the whole workflow:

```yaml
name: mise-upgrade
on:
  schedule:
    - cron: "21 13 * * 1"
  # Merging one upgrade pull request can leave others with merge conflicts.
  push:
    branches: [main]
  # Someone ticked the rebase box of an upgrade pull request.
  issue_comment:
    types: [edited]
  workflow_dispatch:

permissions:
  contents: read
  pull-requests: read

# One run at a time, without replacing a rebase that is waiting. Comment edits
# that tick no rebase box get a group of their own, so they never queue here.
concurrency:
  group: >-
    mise-upgrade${{ github.event_name == 'issue_comment' &&
    (github.event.comment.user.id != github.event.issue.user.id ||
    !contains(github.event.comment.body, '- [x] <!-- mise rebase -->') ||
    contains(github.event.changes.body.from, '- [x] <!-- mise rebase -->')) &&
    format('-{0}', github.run_id) || '' }}
  queue: max

jobs:
  upgrade:
    runs-on: ubuntu-latest
    steps:
      - uses: jdx/mise-action/upgrade@v5
        with:
          app_client_id: ${{ vars.APP_CLIENT_ID }}
          app_private_key: ${{ secrets.APP_PRIVATE_KEY }}
```

What goes into each pull request, and whether it merges by itself, is set by
`[upgrade_prs]` in `mise.toml`. Without `[upgrade_prs]` groups, pass
`args: --bump` to also move the versions `mise.toml` asks for.

- **Token.** The [GitHub App](https://docs.github.com/en/apps/creating-github-apps)
  needs read and write access to contents and pull requests, and to workflows if
  you set `update_workflows: true` so mise can update the actions in
  `.github/workflows`. Without an app, the action publishes with the workflow's
  own token: give the workflow `contents: write` and `pull-requests: write`, and
  allow GitHub Actions to create pull requests in the repository settings. Pull
  requests opened that way do not start your other workflows. To publish with a
  personal access token instead, pass it as `token`.
- **App without a private key.** An app that an organization owns can log in with
  GitHub Actions OIDC, so there is no key to store. This is a
  [GitHub public preview](https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/workload-federation-in-github-apps)
  and may change. An app owned by a personal account still needs its key.
  1. Make the app installable only on the organization that owns it, and install
     it on the repository.
  2. [Add a workload federation policy](https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/creating-a-workload-federation-policy-for-a-github-app)
     to the app. Each policy names one workflow file in one repository, one
     branch, and the events. Pick this workflow, the default branch, and the
     events the workflow uses: `schedule`, `workflow_dispatch`, `push` and
     `issue_comment` for the one above.
  3. Add `id-token: write` to the workflow's `permissions`, next to the ones
     above, and leave out `app_private_key`.

  The upgrade action removes the job's OIDC request variables before installing
  tools and running `mise upgrade --pr`, including when another step supplied
  the publishing token. A malicious process running as the same user could
  still read them from a parent process. Use trusted tools, grant the app only
  the permissions it needs and keep unrelated steps out of the job.
- **Dependency dashboard.** With `dashboard = true` in `[upgrade_prs]`, mise
  keeps one issue that lists the open, waiting, closed and failed updates. This
  needs a mise release that includes
  [jdx/mise#17677](https://github.com/jdx/mise/pull/17677), so if you set
  `version`, pick one that does. To
  let it write that issue with a GitHub App, give the app read and write access
  to issues, accept the new permission where the app is installed, and then set
  `dashboard: true` on the action. In the other order, creating the token fails
  and no pull requests are updated. Without an app, give the workflow
  `issues: write` instead; the input changes nothing there. A personal access
  token needs read and write access to issues.
- **What the tools can read.** mise keeps the token that publishes away from the
  tools it runs. When you publish with an app or a token of your own, the action
  gives those tools the workflow's own token through `gh`, because arbitre and
  gh-actions-lock ask GitHub about releases. Keep the workflow's `permissions`
  at `read`, as above, so that token cannot change anything.
- **Some groups daily, the rest weekly.** Schedule the workflow every day
  (`cron: "21 13 * * *"`) and set `daily_groups: aube,cargo-mine`. The other
  groups run on `weekly_day`, which is `monday` by default. The day is read in
  UTC when the job starts, so keep the schedule away from midnight UTC.
- **Rebase box.** mise 2026.12.16 and newer post the box as a comment. The
  action does not read the box older releases put in the description, so an
  earlier `version` has no working box. Every other comment edit in the repository starts a run
  that ends after its first step. Set `branch_prefix` if you changed
  `upgrade_prs.branch_prefix`. The box works only on pull requests to the
  repository's default branch, because the run installs the tools of the base
  branch's `mise.toml` in the job that holds the app's token. Only a box
  commented by the account that opened the pull request counts, so after
  switching to a GitHub App, it does nothing on the pull requests opened before.
- **Merge conflicts.** On a push to the default branch, the action asks GitHub
  whether any upgrade pull request has merge conflicts, and redoes those with
  `mise upgrade --pr --pr-conflicts`, which needs mise 2026.12.21 or
  newer. These runs replace an older installed mise, and fail when `version` pins
  an older one. When none has any, the run ends after its first step. Use your
  default branch's name in the trigger if it is not `main`.
- **Installed tools.** The action installs the tools in `mise.toml` first,
  because dependency upgrades run package managers such as npm or cargo. It does
  not restore or save the mise cache, because the job holds the token that
  publishes: see [the warning about release jobs](#release-workflows).

The action runs on `schedule`, `workflow_dispatch`, `issue_comment` and `push`,
and fails on other events. It is not available on GitHub Enterprise Server.

## Alternative Installation

Alternatively, mise is easy to use in GitHub Actions even without this:

```yaml
jobs:
  build:
    steps:
    - run: |
        curl https://mise.run | sh
        echo "$HOME/.local/share/mise/bin" >> $GITHUB_PATH
        echo "$HOME/.local/share/mise/shims" >> $GITHUB_PATH
```

## Install a subset of configured tools

When a job needs only some of the tools in your `mise.toml`, set mise's
[`MISE_ENABLE_TOOLS`](https://mise.jdx.dev/configuration/settings.html#enable_tools)
setting at the job level:

```yaml
jobs:
  validate:
    runs-on: ubuntu-latest
    env:
      MISE_ENABLE_TOOLS: rust
    steps:
      - uses: actions/checkout@v7
      - uses: jdx/mise-action@v5
        with:
          cache_key_prefix: mise-v0-${{ env.MISE_ENABLE_TOOLS }}
      - run: mise run validate
```

This is a mise setting, not a mise-action input. Setting it at the job level
limits the tools mise enables both when the action installs tools and in later
commands such as `mise run`. By contrast, `install_args` only limits the tools
installed by the action's `mise install` invocation; a later `mise run` may
install other configured tools. Include the setting in a custom cache key when
different jobs use different allowlists, as the default key does not include
`MISE_ENABLE_TOOLS`.
