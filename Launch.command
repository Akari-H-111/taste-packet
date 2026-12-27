#!/bin/zsh
set -eu
cd "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
export PORT=${PORT:-8911}
if ! command -v node >/dev/null; then echo 'Install Node.js 22 or newer to run this app.'; exit 1; fi
if curl -qfsS --max-time 1 "http://127.0.0.1:$PORT/Taste%20Gate/" | grep -q 'data-delivery="api"'; then
  open "http://127.0.0.1:$PORT/Taste%20Gate/"
  exit 0
fi
node server.mjs &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
for i in {1..30}; do
  if curl -qfsS --max-time 1 "http://127.0.0.1:$PORT/Taste%20Gate/" 2>/dev/null | grep -q 'data-delivery="api"'; then
    open "http://127.0.0.1:$PORT/Taste%20Gate/"
    break
  fi
  sleep .2
done
wait "$pid"
