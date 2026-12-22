#!/usr/bin/env bash
# One issue at a time: ready -> in-progress -> closed by the merge, or blocked.
set -euo pipefail

MAX_RETRIES=3
WAIT_MINUTES=60
START='<!-- next-issue:start -->'
RETRY='<!-- next-issue:retry -->'
OUTAGE='<!-- next-issue:outage -->'

: "${BOT_PAT:?The BOT_PAT secret is missing}"

say_as_owner() { GH_TOKEN="$BOT_PAT" gh issue comment "$1" --body "$2" >/dev/null; }

block() {
  gh issue comment "$1" --body "$2" >/dev/null
  gh issue edit "$1" --remove-label in-progress --add-label blocked >/dev/null
  echo "#$1 blocked: $2"
}

trusted_comments() {
  gh api --paginate "repos/$GH_REPO/issues/$1/comments?per_page=100" \
    --jq '.[] | select(.author_association | IN("OWNER","MEMBER","COLLABORATOR")) | {body, at: .created_at}' | jq -s .
}

# Sets BUSY=1 while the issue still occupies the queue.
follow_up() {
  BUSY=0
  local n=$1 prs pr comments start last retries run pending recent minutes marker
  prs=$(gh pr list --state all --limit 100 --json number,headRefName,isDraft,state,createdAt \
    | jq --arg p "claude/issue-$n-" '[.[] | select(.headRefName | startswith($p))]')
  comments=$(trusted_comments "$n")
  start=$(jq -r --arg m "$START" '[.[] | select(.body | contains($m)) | .at] | max // ""' <<<"$comments")

  # Merged, but the PR body forgot "Closes #n".
  if [ -n "$start" ] && jq -e --arg s "$start" 'any(.[]; .state == "MERGED" and .createdAt > $s)' <<<"$prs" >/dev/null \
    && ! jq -e 'any(.[]; .state == "OPEN")' <<<"$prs" >/dev/null; then
    gh issue close "$n" --comment "The pull request for this issue was merged." >/dev/null
    echo "#$n closed: already merged."
    return 0
  fi

  BUSY=1
  pr=$(jq -r '[.[] | select(.state == "OPEN")] | max_by(.number) | .number // ""' <<<"$prs")
  if [ -n "$pr" ]; then
    if jq -e --argjson pr "$pr" 'any(.[]; .number == $pr and .isDraft)' <<<"$prs" >/dev/null; then
      block "$n" "PR #$pr is a draft: Clément's input is needed."
      BUSY=0
      return 0
    fi
    comments=$(jq -s 'add' <(echo "$comments") <(trusted_comments "$pr"))
  fi

  last=$(jq -r '[.[] | select(.body | contains("<!-- next-issue:")) | .at] | max // ""' <<<"$comments")
  if [ -n "$last" ]; then
    run=$(gh run list --workflow claude.yml --limit 50 --json status,conclusion,createdAt \
      | jq -r --arg l "$last" '[.[] | select(.createdAt >= $l and .conclusion != "skipped")] | max_by(.createdAt)
          | if . == null then "none" elif .status != "completed" then "running" else .conclusion end')
    minutes=$(( ($(date -u +%s) - $(date -u -d "$last" +%s)) / 60 ))
  else
    run=none; minutes=$WAIT_MINUTES
  fi
  if [ "$run" = running ]; then echo "#$n: Claude is working."; return 0; fi

  if [ -n "$pr" ]; then
    pending=$(gh pr view "$pr" --json statusCheckRollup --jq '[.statusCheckRollup[]
      | select((.name // "") != "auto-merge")
      | select((.status != null and .status != "COMPLETED") or .state == "PENDING")] | length')
    if [ "$pending" != 0 ]; then echo "#$n: checks are running on PR #$pr."; return 0; fi
    if [ "$run" = none ] && [ "$minutes" -lt 5 ]; then return 0; fi
    # The auto-merge workflow calls us once it has given up; otherwise leave it time to merge.
    if [ "${GITHUB_EVENT_NAME:-}" != workflow_dispatch ]; then
      recent=$(gh pr view "$pr" --json statusCheckRollup --jq '[.statusCheckRollup[] | (.completedAt // .startedAt // empty)
        | select(startswith("0001") | not) | select((now - fromdateiso8601) < 300)] | length')
      if [ "$recent" != 0 ]; then echo "#$n: PR #$pr was just checked, waiting."; return 0; fi
    fi
  elif [ "$minutes" -lt "$WAIT_MINUTES" ]; then
    echo "#$n: started $minutes min ago, waiting."; return 0
  fi

  marker=$RETRY
  if [ "$run" = failure ]; then
    # Usually a usage limit: retry later, without using up an attempt.
    if [ "$minutes" -lt "$WAIT_MINUTES" ]; then echo "#$n: last run failed, waiting."; return 0; fi
    marker=$OUTAGE
  else
    retries=$(jq --arg m "$RETRY" --arg s "$start" '[.[] | select((.body | contains($m)) and .at > $s)] | length' <<<"$comments")
    if [ "$retries" -ge "$MAX_RETRIES" ]; then
      block "$n" "Still not merged after $MAX_RETRIES retries.${pr:+ See PR #$pr.}"
      BUSY=0
      return 0
    fi
  fi

  if [ -n "$pr" ]; then
    say_as_owner "$pr" "@claude this PR is not merging. Fix whatever applies: failing checks, conflicts with \`debug\`, open review comments. Push to this branch. $marker"
  else
    say_as_owner "$n" "@claude pick this issue back up and finish it, following CLAUDE.md. $marker"
  fi
  echo "#$n: Claude relaunched."
}

for n in $(gh issue list --label in-progress --limit 100 --json number --jq '.[].number'); do
  follow_up "$n"
  if [ "$BUSY" = 1 ]; then exit 0; fi
done

next=$(gh issue list --label ready --limit 200 --json number --jq '[.[].number] | min // ""')
[ -n "$next" ] || { echo "No ready issue."; exit 0; }

gh issue edit "$next" --remove-label ready --remove-label blocked --add-label in-progress >/dev/null
if ! say_as_owner "$next" "@claude implement this issue, following CLAUDE.md. $START"; then
  gh issue edit "$next" --remove-label in-progress --add-label ready >/dev/null
  echo "::error::Could not comment: check that BOT_PAT is valid."; exit 1
fi
echo "#$next handed to Claude."

