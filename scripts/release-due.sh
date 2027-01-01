#!/usr/bin/env bash
# Prints `true` if something since the last release is worth a scheduled release,
# otherwise `false`. start-release.yml asks this only for its daily run.
#
# Any feat, perf, revert and security and any breaking change count, and a fix unless
# its scope starts with `deps` or is `ci`: dependency updates and CI changes alone
# wait for the next release. Types are only looked up in subjects, so a line in a
# body that starts with "feat:" can't cause a release. The BREAKING CHANGE footer is
# searched in the bodies.
set -euo pipefail

# The major tag `v5` also matches v[0-9]*, so ask for all three numbers.
tag=$(git describe --tags --match 'v[0-9]*.[0-9]*.[0-9]*' --abbrev=0)

# Variables instead of pipes, so that no SIGPIPE can fail a grep under pipefail.
subjects=$(git log --format=%s "$tag..HEAD")
bodies=$(git log --format=%b "$tag..HEAD")

if grep -Pq '^(feat|perf|revert|security)(\([^)]+\))?!?: |^fix(\((?!deps|ci\))[^)]+\))?!?: |^[a-z]+(\([^)]+\))?!: ' <<<"$subjects" ||
  grep -Eq '^BREAKING[ -]CHANGE: ' <<<"$bodies"; then
  echo true
else
  echo "nothing since $tag is worth a release of its own" >&2
  echo false
fi
