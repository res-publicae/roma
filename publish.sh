#!/bin/bash
# Puts the site together in a folder (default: public/). Run by .github/workflows/pages.yml.
#
# Browsers may keep each file for ten minutes, so just after an update a visitor could get some old files
# and some new ones, which do not fit together. Each version of the code therefore goes into a folder named
# after its contents (src-1a2b3c4d5e/), and index.html points into that folder. The folders of the last versions
# are published too: a page kept from before the update still finds the files that belong to it.
set -euo pipefail
out=${1:-public}
name() { echo "src-$(git rev-parse "$1:src" | cut -c1-10)"; }

[ ! -e "$out" ] || { echo "$out is already there" >&2; exit 1; }
mkdir -p "$out"
now=$(name HEAD)
# BEFORE is the version that is online now: a push can bring any number of commits
for c in HEAD ${BEFORE:-} $(git log -20 --format=%H); do
  git cat-file -e "$c:src" 2>/dev/null || continue # not in this copy of the history
  d=$out/$(name "$c")
  [ -e "$d" ] || { mkdir "$d"; git archive "$c:src" | tar -x -C "$d"; }
done
# pages from before there were such folders ask for src/ (can go once this has been online for a day)
old=${BEFORE:-HEAD}
git cat-file -e "$old:src" 2>/dev/null || old=HEAD
mkdir "$out/src"; git archive "$old:src" | tar -x -C "$out/src"

git archive HEAD textures models | tar -x -C "$out"
git show HEAD:index.html | sed "s#\"src/#\"$now/#g" > "$out/index.html"
! grep -q '"src/' "$out/index.html" && grep -q "\"$now/main.js\"" "$out/index.html"
echo "$now, with $(ls -d "$out"/src-* | wc -l | tr -d ' ') versions of the code"
