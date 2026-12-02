#!/bin/bash
input=$(cat)
# Don't loop if Claude is already responding to this hook
echo "$input" | grep -q '"stop_hook_active": *true' && exit 0
cd "$CLAUDE_PROJECT_DIR" || exit 0
[ -d node_modules ] || exit 0
if ! out=$(npm run --silent typecheck 2>&1); then
  echo "Typecheck failed:" >&2
  echo "$out" | head -40 >&2
  exit 2
fi
