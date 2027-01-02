#!/usr/bin/env bash
# Writes the step outputs `run`, for a ticked rebase box `rebase` (the pull
# request's number), for a push that left pull requests with merge conflicts
# `conflicts` and `min_version`, and `ref` (the branch the run starts from).
set -euo pipefail

# The first mise with `--pr-conflicts`.
CONFLICTS_MIN_VERSION=2026.12.21

# Without a key, the token comes from GitHub Actions OIDC. The runner sets this
# variable only in a job that has `id-token: write`.
if [ -n "${APP_CLIENT_ID:-}" ] && [ "${HAS_APP_PRIVATE_KEY:-}" != true ] &&
  [ -z "${ACTIONS_ID_TOKEN_REQUEST_URL:-}" ]; then
  echo "::error::app_client_id is set but app_private_key is empty, and the job cannot request an OIDC token: add \`id-token: write\` to the job's permissions, or pass app_private_key" >&2
  exit 1
fi
# Falling back to the workflow's token would open pull requests that start no
# other workflows, with nothing to say why.
if [ -z "${APP_CLIENT_ID:-}" ] && [ "${HAS_APP_PRIVATE_KEY:-}" = true ]; then
  echo "::error::app_private_key is set but app_client_id is empty" >&2
  exit 1
fi

api() {
  curl -fsSL --max-time 30 -H "Authorization: Bearer $TOKEN" "$GITHUB_API_URL/repos/$GITHUB_REPOSITORY/$1"
}

# Whether pull request $1 has merge conflicts, or may have. GitHub works that
# out in the background after a push, and says null until then.
may_have_conflicts() {
  local mergeable
  for wait in 1 2 4 8 16 0; do
    # A caller that tests this function turns `set -e` off in it.
    mergeable=$(api "pulls/$1" | jq -r .mergeable) || exit 1
    if [ "$mergeable" != null ]; then
      [ "$mergeable" = false ] || return 1
      echo "Pull request #$1 has merge conflicts."
      return 0
    fi
    sleep "$wait"
  done
  echo "::warning::GitHub has not worked out whether pull request #$1 has merge conflicts, so mise will ask again"
}

# A push to the default branch can leave upgrade pull requests with merge
# conflicts. Most don't, so this looks before anything is installed.
after_push() {
  local default pulls numbers page=1 number min_version=${MIN_VERSION:-}
  min_version=${min_version//[[:space:]]/}
  default=$(jq -r '.repository.default_branch // empty' "$GITHUB_EVENT_PATH")
  if [ -z "$default" ] || [ "$GITHUB_REF" != "refs/heads/$default" ]; then
    echo "This push is not to the default branch; nothing to do."
    echo "run=false" >>"$GITHUB_OUTPUT"
    return
  fi
  while :; do
    pulls=$(api "pulls?state=open&per_page=100&page=$page")
    numbers=$(DEFAULT=$default jq -r '.[]
      | select(.base.ref == env.DEFAULT
          and .head.repo.full_name == env.GITHUB_REPOSITORY
          and (.head.ref | startswith(env.BRANCH_PREFIX)))
      | .number' <<<"$pulls")
    for number in $numbers; do
      if may_have_conflicts "$number"; then
        {
          echo "run=true"
          echo "conflicts=true"
          # An installed mise that meets the input can be too old for the flag.
          echo "min_version=$(printf '%s\n' "$CONFLICTS_MIN_VERSION" "${min_version#v}" | sort -V | tail -n 1)"
          echo "ref=$GITHUB_REF"
        } >>"$GITHUB_OUTPUT"
        return
      fi
    done
    if [ "$(jq length <<<"$pulls")" -lt 100 ]; then
      break
    fi
    page=$((page + 1))
  done
  echo "No upgrade pull request has merge conflicts; nothing to do."
  echo "run=false" >>"$GITHUB_OUTPUT"
}

case "$GITHUB_EVENT_NAME" in
issue_comment) ;;
push)
  after_push
  exit 0
  ;;
schedule | workflow_dispatch)
  # A run can wait for another one first. Naming the branch checks out its
  # latest commit, not the one from when this run was queued.
  {
    echo "run=true"
    echo "ref=$GITHUB_REF"
  } >>"$GITHUB_OUTPUT"
  exit 0
  ;;
*)
  # Other events can run with code or text from outside the repository.
  echo "::error::jdx/mise-action/upgrade runs on schedule, workflow_dispatch, issue_comment and push, not $GITHUB_EVENT_NAME" >&2
  exit 1
  ;;
esac

# The box counts when a person ticks it in a comment by the pull request's own
# author, which is what mise writes. mise checks the box again, and by the same
# rule, so accepting another author's here would rebase nothing. Case is ignored,
# as it is by mise and by `contains` in the workflow's concurrency group.
number=$(jq -r '
  "- [x] <!-- mise rebase -->" as $ticked
  | select(.action == "edited"
      and .issue.pull_request != null
      and .comment.user.id == .issue.user.id
      and .sender.type != "Bot"
      and .changes.body.from != null
      and (.comment.body | ascii_downcase | contains($ticked))
      and (.changes.body.from | ascii_downcase | contains($ticked) | not))
  | .issue.number' "$GITHUB_EVENT_PATH")
if [ -z "$number" ]; then
  echo "This comment edit did not tick a rebase box; nothing to do."
  echo "run=false" >>"$GITHUB_OUTPUT"
  exit 0
fi

# The event does not name the base branch. A pull request from a fork, or from
# a branch mise does not use, is refused.
pull=$(api "pulls/$number")
base=$(jq -r 'select(.head.repo.full_name == env.GITHUB_REPOSITORY
  and (.head.ref | startswith(env.BRANCH_PREFIX))) | .base.ref' <<<"$pull")
if [ -z "$base" ]; then
  echo "::error::pull request #$number is not from a $BRANCH_PREFIX* branch of $GITHUB_REPOSITORY, so it was not rebased" >&2
  exit 1
fi
# The later steps run the base branch's mise.toml in a job that holds the
# publishing token and can write the default branch's cache. Whoever opens a
# pull request picks its base, so only the default branch is accepted.
default=$(jq -r '.repository.default_branch // empty' "$GITHUB_EVENT_PATH")
if [ -z "$default" ] || [ "$base" != "$default" ]; then
  echo "::error::pull request #$number targets $base, and a rebase box works only on pull requests to the default branch${default:+, $default}" >&2
  exit 1
fi
{
  echo "run=true"
  echo "rebase=$number"
  echo "ref=refs/heads/$base"
} >>"$GITHUB_OUTPUT"
