#!/usr/bin/env bash
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"

find_node() {
  if [[ -n "${BRANCHFOLD_NODE:-}" && -x "$BRANCHFOLD_NODE" ]]; then
    printf '%s\n' "$BRANCHFOLD_NODE"
    return 0
  fi
  if command -v node >/dev/null 2>&1; then
    command -v node
    return 0
  fi
  for candidate in \
    /opt/homebrew/bin/node \
    /usr/local/bin/node \
    "$HOME/.volta/bin/node" \
    "$HOME/.asdf/shims/node"
  do
    if [[ -x "$candidate" ]]; then
      printf '%s\n' "$candidate"
      return 0
    fi
  done
  for glob_dir in "$HOME/.nvm/versions/node"/*/bin "$HOME/.fnm/node-versions"/*/installation/bin; do
    if [[ -x "$glob_dir/node" ]]; then
      printf '%s\n' "$glob_dir/node"
      return 0
    fi
  done
  return 1
}

NODE_BIN="$(find_node || true)"
if [[ -z "$NODE_BIN" ]]; then
  echo "Branchfold requires Node.js 20 or later. Install Node.js or set BRANCHFOLD_NODE." >&2
  exit 1
fi

exec "$NODE_BIN" "$DIR/plugins/branchfold/server.mjs" --local --open --codex --antigravity
