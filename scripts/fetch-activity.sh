#!/usr/bin/env bash
# Regenerates data/activity.json: the GitHub contribution calendar of the
# account, one count per day over the last year.
#
# It is the account's own calendar, the one on its profile page, so it
# counts everything GitHub credits to the account and not only the
# repositories under kallioli: commits, pull requests, issues and reviews in
# any repository, open-img-cloud included. Private contributions are counted
# too when the profile shows them, as bare numbers with no repository name.
#
# The GraphQL API needs a token, of any scope: in CI the workflow's
# GITHUB_TOKEN. Requires curl and jq.
set -euo pipefail

login="${GITHUB_LOGIN:-kallioli}"
out="${1:-data/activity.json}"
token="${GITHUB_TOKEN:-${GH_TOKEN:-}}"

for tool in curl jq; do
  command -v "$tool" >/dev/null || {
    echo "fetch-activity: $tool is required" >&2
    exit 1
  }
done
[[ -n "$token" ]] || {
  echo "fetch-activity: GITHUB_TOKEN is required" >&2
  exit 1
}

query='query($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount } }
      }
    }
  }
}'

response="$(
  jq -n --arg q "$query" --arg login "$login" '{query: $q, variables: {login: $login}}' |
    curl -fsS https://api.github.com/graphql \
      -H "Authorization: Bearer ${token}" \
      -H "Content-Type: application/json" \
      --data-binary @-
)"

# Fail on a GraphQL error or a missing user rather than writing an empty
# calendar: an empty file would render as a year of nothing.
tmp="$(mktemp)"
trap 'rm -f "$tmp"' EXIT
jq -e --arg login "$login" '
  if (.errors // []) | length > 0 then error("graphql: \(.errors[0].message)")
  elif .data.user == null then error("no such user: \($login)")
  else .data.user.contributionsCollection.contributionCalendar
    | {
        source: "github.com/\($login)",
        total: .totalContributions,
        days: ([.weeks[].contributionDays[] | select(.contributionCount > 0) | {key: .date, value: .contributionCount}] | from_entries)
      }
  end
' <<<"$response" >"$tmp"

mv "$tmp" "$out"
trap - EXIT
echo "fetch-activity: $(jq -r '.total' "$out") contributions, $(jq -r '.days | length' "$out") active days -> $out"
