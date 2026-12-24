#!/bin/bash
# PreToolUse (Bash): a push of master whose head commit would DEPLOY (message without "work in progress",
# "[skip deploy]" or a leading "WIP") is allowed only when scripts/dev/release-check.sh passed on that commit,
# or on an earlier commit that differs from it only in documents (*.md, docs/). Pushes of other branches
# (previews) and work-in-progress pushes are never blocked.
cmd=$(python3 -c 'import json,sys; print(json.load(sys.stdin).get("tool_input",{}).get("command",""))' 2>/dev/null)
printf '%s' "$cmd" | grep -qE '(^|[;&|(]|\s)git(\s+-C\s+\S+)?\s+push\b' || exit 0
cd "$(git rev-parse --show-toplevel 2>/dev/null)" 2>/dev/null || exit 0
branch=$(git rev-parse --abbrev-ref HEAD 2>/dev/null)
# an explicit refspec to another branch is a preview push
if ! printf '%s' "$cmd" | grep -qE '\bmaster\b' && [ "$branch" != "master" ]; then exit 0; fi
msg=$(git log -1 --pretty=%B 2>/dev/null)
if printf '%s' "$msg" | grep -qiE 'work in progress|\[skip deploy\]|^wip'; then exit 0; fi
head=$(git rev-parse HEAD)
ok=$(cat "$(git rev-parse --git-common-dir)/release-ok" 2>/dev/null)
if [ -n "$ok" ] && git cat-file -e "$ok" 2>/dev/null; then
  if [ "$ok" = "$head" ]; then exit 0; fi
  if git merge-base --is-ancestor "$ok" "$head" 2>/dev/null; then
    other=$(git diff --name-only "$ok" "$head" | grep -vE '(^docs/|\.md$)')
    [ -z "$other" ] && exit 0
  fi
fi
echo "Blocked: this push would DEPLOY master (the head commit's message has no 'work in progress'), but no clean release check covers it. Run scripts/dev/release-check.sh on this commit first, or commit with a 'Lanes' work in progress' message." >&2
exit 2
