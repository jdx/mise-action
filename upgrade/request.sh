#!/usr/bin/env bash
# Writes the step outputs `run`, and for a ticked rebase box `rebase` (the pull
# request's number) and `ref` (the base branch its rebase starts from).
set -euo pipefail

if [ -n "${APP_CLIENT_ID:-}" ] && [ "${HAS_APP_PRIVATE_KEY:-}" != true ]; then
  echo "::error::app_client_id is set but app_private_key is empty" >&2
  exit 1
fi
# Falling back to the workflow's token would open pull requests that start no
# other workflows, with nothing to say why.
if [ -z "${APP_CLIENT_ID:-}" ] && [ "${HAS_APP_PRIVATE_KEY:-}" = true ]; then
  echo "::error::app_private_key is set but app_client_id is empty" >&2
  exit 1
fi

case "$GITHUB_EVENT_NAME" in
issue_comment) ;;
schedule | workflow_dispatch)
  echo "run=true" >>"$GITHUB_OUTPUT"
  exit 0
  ;;
*)
  # Other events can run with code or text from outside the repository.
  echo "::error::jdx/mise-action/upgrade runs on schedule, workflow_dispatch and issue_comment, not $GITHUB_EVENT_NAME" >&2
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
pull=$(curl -fsSL -H "Authorization: Bearer $TOKEN" "$GITHUB_API_URL/repos/$GITHUB_REPOSITORY/pulls/$number")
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
