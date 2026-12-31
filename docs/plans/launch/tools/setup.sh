#!/bin/zsh
# Makes a fresh worktree ready to build and test, without a download: the packages are cloned from the main folder (on this disk a clone takes almost no room).
#   zsh docs/plans/launch/tools/setup.sh
set -e
HERE="$(cd "$(dirname "$0")/../../../.." && pwd)"
MAIN="$(dirname "$(git -C "$HERE" rev-parse --path-format=absolute --git-common-dir)")"
[ "$HERE" = "$MAIN" ] && { echo "This is the main folder, not a worktree. Nothing done."; exit 1; }
cd "$HERE"
for d in . client server shared; do
  if [ -d "$MAIN/$d/node_modules" ] && [ ! -e "$HERE/$d/node_modules" ]; then cp -cR "$MAIN/$d/node_modules" "$HERE/$d/node_modules"; echo "packages: $d"; fi
done
npm --workspace shared run build >/dev/null && echo "shared is built"
df -h "$HERE" | tail -1 | awk '{print "free on this disk: "$4}'
