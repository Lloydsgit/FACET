#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")"

if [ -z "${PORT:-}" ]; then
  PORT=12000
  export PORT
fi

if command -v node >/dev/null 2>&1; then
  exec node scripts/server.js "$@"
fi

if command -v python3 >/dev/null 2>&1; then
  echo "Node.js was not found. Serving the static app with Python on port $PORT."
  echo "The camera works on localhost, but Python's server does not add the app's custom headers."
  exec python3 -m http.server "$PORT" --bind 0.0.0.0
fi

echo "Facet needs Node.js 18+ or Python 3 to start." >&2
echo "Install Node.js from https://nodejs.org/ and run ./start.sh again." >&2
exit 1
