#!/usr/bin/env bash
# Runs `mise upgrade --pr` for the pull request in $REBASE, or for the groups
# this run takes.
set -euo pipefail

args=()
GROUPS_INPUT=${GROUPS_INPUT:-}
DAILY_GROUPS=${DAILY_GROUPS:-}
ARGS=${ARGS:-}

# One --group per name, so a name that matches no group fails the run.
add_groups() {
  local input=$1 list=${2//[[:space:]]/} names name found=
  IFS=, read -ra names <<<"$list"
  for name in ${names[@]+"${names[@]}"}; do
    if [ -n "$name" ]; then
      args+=(--group "$name")
      found=1
    fi
  done
  if [ -z "$found" ]; then
    echo "::error::$input names no group: $list" >&2
    exit 1
  fi
}

if [ -n "${REBASE:-}" ]; then
  args+=(--pr-rebase "$REBASE")
elif [ -n "${GROUPS_INPUT//[[:space:]]/}" ]; then
  add_groups groups "$GROUPS_INPUT"
elif [ -n "${DAILY_GROUPS//[[:space:]]/}" ]; then
  day=$(tr '[:upper:]' '[:lower:]' <<<"$WEEKLY_DAY")
  case "$day" in
  monday | tuesday | wednesday | thursday | friday | saturday | sunday) ;;
  *)
    echo "::error::weekly_day must be a day such as monday, not $WEEKLY_DAY" >&2
    exit 1
    ;;
  esac
  today=$(LC_ALL=C date -u +%A | tr '[:upper:]' '[:lower:]')
  if [ "$GITHUB_EVENT_NAME" = schedule ] && [ "$today" != "$day" ]; then
    add_groups daily_groups "$DAILY_GROUPS"
  fi
fi

# mise keeps the token that publishes away from the tools it runs. arbitre and
# gh-actions-lock ask GitHub about releases and look for gh's login, so when
# another token publishes, they get the workflow's own. It goes in a directory
# of its own, so that a login the runner already has stays as it is.
if [ -n "${READ_TOKEN:-}" ] && [ "$READ_TOKEN" != "${GITHUB_TOKEN:-}" ] && command -v gh >/dev/null; then
  GH_CONFIG_DIR=$(mktemp -d "${RUNNER_TEMP:-/tmp}/mise-upgrade-gh.XXXXXX")
  export GH_CONFIG_DIR
  # gh refuses to log in while a token variable is set.
  env -u GITHUB_TOKEN -u GH_TOKEN gh auth login --hostname "${GITHUB_SERVER_URL#https://}" \
    --with-token --insecure-storage <<<"$READ_TOKEN" ||
    echo "::warning::gh could not log in, so tools that ask GitHub about releases may be rate limited"
fi
unset READ_TOKEN

read -ra extra <<<"${ARGS//$'\n'/ }"
set -x
exec mise upgrade --pr ${extra[@]+"${extra[@]}"} ${args[@]+"${args[@]}"}
