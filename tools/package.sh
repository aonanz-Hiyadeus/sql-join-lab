#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cp LICENSE sql-join-lab/LICENSE
d=sql-join-lab/examples
node sql-join-lab/scripts/build.cjs "$d/football-schema.sql" "$work/lab.html" "$d/join-cases.json" "$d/store.sql" "$d/store.json"
COPYFILE_DISABLE=1 zip -Xqr "$work/sql-join-lab.zip" sql-join-lab/{LICENSE,SKILL.md,agents,assets,scripts,examples,THIRD_PARTY.md} -x '*/node_modules/*' '*/.*'
cp "$work/"{lab.html,sql-join-lab.zip} docs/
(cd docs && COPYFILE_DISABLE=1 zip -Xq "$work/offline.zip" lab.html)
cp "$work/offline.zip" docs/
mkdir -p docs/ref
cp LICENSE docs/ref/LICENSE.txt
cp sql-join-lab/{SKILL.md,THIRD_PARTY.md,examples/*.json} docs/ref/
