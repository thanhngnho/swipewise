#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
if [ ! -d frontend/node_modules ]; then
  npm --prefix frontend ci
fi
if [ ! -f frontend/dist/index.html ]; then
  npm --prefix frontend run build
fi
if [ ! -x .venv/bin/python ]; then
  python3 -m venv .venv
fi
if ! cmp -s requirements.txt .venv/installed.txt; then
  .venv/bin/python -m pip install -r requirements.txt
  cp requirements.txt .venv/installed.txt
fi
echo "Open http://localhost:${PORT:-8000} in your browser. Press Control+C to stop."
exec .venv/bin/python -m uvicorn backend.main:app --port "${PORT:-8000}" --host 127.0.0.1
