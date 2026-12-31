#!/bin/zsh
# Types, lint and styles, side by side where they don't need each other. Says at the end which of them failed.
#   node docs/plans/launch/tools/turn.mjs <chat> -- zsh docs/plans/launch/tools/check.sh
cd "$(dirname "$0")/../../../.."
npm --workspace shared run build >/dev/null || exit 1
OUT="$(mktemp -d)"
# only what this branch changed: seven older files were never formatted, and aren't this branch's to tidy
BASE="$(git merge-base HEAD claude/recastable-redesign-fca6ef 2>/dev/null || echo HEAD)"
CHANGED=(docs/plans/launch/tools/turn.mjs ${(f)"$( (git diff --name-only --diff-filter=d "$BASE"; git ls-files --others --exclude-standard) | grep -E '\.(ts|tsx|css)$')"})
run() { local name=$1; shift; "$@" >"$OUT/$name" 2>&1; echo $? >"$OUT/$name.code"; }
run "types-page" npm --workspace client exec -- tsc -b --pretty false &
run "types-server" npm --workspace server run typecheck &
run "types-shared" npm --workspace shared exec -- tsc -p tsconfig.test.json &
wait
run "lint" npm run lint &
run "styles" npm run check:css &
run "format" npx prettier --check --ignore-unknown $CHANGED &
wait
bad=0
for name in types-page types-server types-shared lint styles format; do
  if [ "$(cat "$OUT/$name.code")" = 0 ]; then echo "ok      $name"; else echo "FAILED  $name"; tail -25 "$OUT/$name"; bad=1; fi
done
exit $bad
