#!/bin/sh
# Copy the lesson files from the private guitar-path repo into lessons/ so the app can show them.
# Only theory/ and technique/ are copied: they are general teaching material.
# Never copy profile.md, practice/ or anything personal: this repo is public.
set -eu
cd "$(dirname "$0")"
SRC=${1:-../guitar-path}
[ -d "$SRC/theory" ] || { echo "No $SRC/theory: pass the guitar-path folder as the first argument" >&2; exit 1; }
rm -rf lessons
mkdir -p lessons
cp -r "$SRC/theory" "$SRC/technique" lessons/
echo "Copied: $(find lessons -name '*.md' | wc -l) lesson files"
