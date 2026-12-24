#!/bin/bash
set -e
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v npm >/dev/null || ! node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 22 ? 0 : 1)'; then
  echo "Install Node.js 22 or 24 LTS from https://nodejs.org/ and reopen this file."
  exit 1
fi
if [ ! -x node_modules/.bin/next ]; then
  npm ci --no-audit --no-fund
fi
export NEXT_TELEMETRY_DISABLED=1
if [ ! -f .next/BUILD_ID ]; then npm run build; fi
node tools/launch-flight.mjs
