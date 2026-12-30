#!/bin/bash
set -eu
cd "$(dirname "$0")"
E=node_modules/.bin/esbuild
"$E" generator.cjs --bundle --minify --platform=node --outfile=build.cjs
"$E" engine.js --bundle --minify --external:fs --external:path --external:crypto --outfile=../assets/engine.js
"$E" ui.jsx --bundle --minify --define:process.env.NODE_ENV='"production"' --outfile=../assets/ui.js
cat node_modules/@xyflow/react/dist/style.css ui.css > ../assets/ui.css
