# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a GitHub Action that installs and configures mise, a polyglot runtime manager. The action is written in TypeScript and published to the GitHub Actions marketplace.

## Development Commands

This project uses [aube](https://aube.en.dev) as its package
manager (en.dev's pnpm-compat PM, native Rust), with
`aube-lock.yaml` as the canonical dependency lockfile.
`mise install` will install the pinned aube version
automatically. The `.npmrc` pins aube's linker to a flat,
npm-style layout.

```bash
# Install dependencies
aube install --frozen-lockfile

# Build, format, lint, and package
aubr all

# Individual commands
aubr format:write  # Format code with oxfmt
aubr lint         # Run ESLint and format check
aubr package      # Bundle with rollup for distribution

# Testing
aubr all          # Run full build pipeline
./scripts/test.sh     # Integration test script
```

## Architecture

The action follows GitHub's standard TypeScript action structure:

1. **Entry Point**: `src/index.ts` - Main action logic that:
   - Downloads and installs mise binary
   - Manages caching through GitHub Actions cache
   - Configures environment variables (MISE_*, GITHUB_TOKEN)
   - Runs mise commands (install, reshim, etc.)
   - Exports mise environment variables to GITHUB_ENV

2. **Distribution**: `dist/index.js` - Compiled and bundled output (must be committed)

3. **Action Definition**: `action.yml` - Defines inputs, outputs, and metadata

## Key Implementation Details

- **Cache Management**: Uses content-addressable caching based on mise config files (.mise.toml, .tool-versions, etc.)
- **Binary Download**: Supports downloading from GitHub releases or mise.jdx.dev
- **Platform Support**: Handles Linux (glibc/musl), macOS, and Windows
- **Environment Setup**: Automatically adds mise bin and shims directories to PATH
- **GitHub API**: Uses GITHUB_TOKEN to avoid rate limits when installing GitHub-hosted tools

## Important Notes

- Always run `aubr all` before committing to ensure dist/ is updated
- The dist/ folder must be committed as GitHub Actions runs the compiled code
- Test changes using the action itself (uses: ./) in test workflows

## Releases

Never tag, publish or change the version in `package.json` by hand. `start-release.yml` cuts `release/<version>` from the newest commit on `main` that passed its checks, daily if a release is due (`communique.toml`) or by hand, and starts `release.yml` on `main`. That tests exactly this commit, writes the notes, has the changes reviewed, waits for the maintainer in the environment `release`, publishes, moves the major tag, and merges the release back with a merge commit.

- The version comes from the commits since the last tag. `feat`, `fix`, `perf`, `revert`, `security` and every breaking change (`!` in the title or a `BREAKING CHANGE:` footer) call for a release, other types don't. The daily run also skips releases that would only have `fix(deps…)` and `fix(ci)`: `scripts/release-due.sh` decides that.
- Other pull requests can merge meanwhile. They go into the next release.
- Never squash or rebase a release pull request, never force-push its branch, and never merge it by hand: the tag has to stay in `main`'s history.
- If a check of the release fails, fix it on `main` and start the release again once the checks have passed there, with `replace` if the checks of its pull request had passed. If the version changes by that, close the old release pull request first. If publishing stops halfway, repeat the failed jobs of that run.
- In `test.yml`, use the action as `./`, not as `$/`, which would test `main` instead of the release commit.

## Replies about fixes

When you reply to someone about a fix for a problem they reported, end the reply with this text, above any AI disclosure: "If this works for you, a 👍 is all we need. No need to write up what you tested or how the fix works. If something's still broken or you need something else, say so in the first line, and put any supporting detail in a `<details>` block." Don't list what you haven't tested unless the maintainer needs that person to check it.
