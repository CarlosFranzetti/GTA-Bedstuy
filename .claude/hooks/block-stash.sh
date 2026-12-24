#!/bin/bash
# PreToolUse (Bash): refuse `git stash`. Several lanes share one working tree; a stash hides other lanes' unsaved work.
cmd=$(python3 -c 'import json,sys; print(json.load(sys.stdin).get("tool_input",{}).get("command",""))' 2>/dev/null)
if printf '%s' "$cmd" | grep -qE '(^|[;&|(]|\s)git(\s+-C\s+\S+)?\s+stash\b'; then
  echo "Blocked by the project rule 'never git stash' (CLAUDE.md): lanes share one working tree. Commit as work in progress instead." >&2
  exit 2
fi
exit 0
