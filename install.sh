#!/bin/sh
set -eu

REPO="pavelzag/herdr-ricochet-mod"
REF="${RICOCHET_REF:-main}"
HERDR_HOME="${HERDR_APP_HOME:-$HOME/.config/herdr-app}"
MOD_DEST="$HERDR_HOME/mods/ricochet"
KEYS_FILE="$HERDR_HOME/keys.json"

TMP_DIR=""
cleanup() {
  if [ -n "$TMP_DIR" ] && [ -d "$TMP_DIR" ]; then
    rm -rf "$TMP_DIR"
  fi
}
trap cleanup EXIT INT TERM

# Use local checkout if run directly from the repo; otherwise fetch tarball from GitHub.
SCRIPT_DIR=""
if [ -n "${0:-}" ] && [ -f "$0" ]; then
  SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
fi

if [ -n "$SCRIPT_DIR" ] && [ -f "$SCRIPT_DIR/mods/ricochet/mod.json" ]; then
  SRC_ROOT="$SCRIPT_DIR"
else
  if ! command -v curl >/dev/null 2>&1; then
    echo "Error: curl is required to download $REPO." >&2
    exit 1
  fi
  if ! command -v tar >/dev/null 2>&1; then
    echo "Error: tar is required to extract $REPO." >&2
    exit 1
  fi

  TMP_DIR="$(mktemp -d)"
  TARBALL="$TMP_DIR/repo.tar.gz"
  URL="https://github.com/$REPO/archive/refs/heads/$REF.tar.gz"

  echo "Downloading $REPO ($REF)..."
  curl -fsSL "$URL" -o "$TARBALL"
  tar -xzf "$TARBALL" -C "$TMP_DIR"

  SRC_ROOT="$(find "$TMP_DIR" -mindepth 1 -maxdepth 1 -type d | head -n 1)"
  if [ -z "$SRC_ROOT" ] || [ ! -f "$SRC_ROOT/mods/ricochet/mod.json" ]; then
    echo "Error: could not locate mods/ricochet in downloaded archive." >&2
    exit 1
  fi
fi

mkdir -p "$HERDR_HOME/mods"
rm -rf "$MOD_DEST"
cp -R "$SRC_ROOT/mods/ricochet" "$MOD_DEST"
echo "Installed mod files to $MOD_DEST"

# Merge mod:ricochet keybindings into keys.json without overwriting existing user bindings.
SRC_KEYS="$SRC_ROOT/keys.json"
if [ -f "$SRC_KEYS" ]; then
  if [ ! -f "$KEYS_FILE" ]; then
    echo "Note: $KEYS_FILE does not exist yet (open Herdr App once first, or merge keys.json later for Cmd+1..9 background shortcuts)."
  elif command -v python3 >/dev/null 2>&1; then
    cp "$KEYS_FILE" "$KEYS_FILE.bak"
    python3 - "$KEYS_FILE" "$SRC_KEYS" <<'PY'
import json, sys

dst_path, src_path = sys.argv[1], sys.argv[2]
with open(dst_path, "r", encoding="utf-8") as f:
    dst = json.load(f)
with open(src_path, "r", encoding="utf-8") as f:
    src = json.load(f)

added = 0
for section, bindings in src.items():
    if section not in dst or not isinstance(dst[section], dict):
        dst[section] = dict(bindings)
        added += len(bindings)
    else:
        for key, val in bindings.items():
            if key not in dst[section]:
                dst[section][key] = val
                added += 1

with open(dst_path, "w", encoding="utf-8") as f:
    json.dump(dst, f, indent=2)
    f.write("\n")

print(f"Merged keybindings into {dst_path} ({added} added; backup at {dst_path}.bak)")
PY
  elif command -v node >/dev/null 2>&1; then
    cp "$KEYS_FILE" "$KEYS_FILE.bak"
    node - "$KEYS_FILE" "$SRC_KEYS" <<'JS'
const fs = require("fs");
const [dstPath, srcPath] = process.argv.slice(2);
const dst = JSON.parse(fs.readFileSync(dstPath, "utf8"));
const src = JSON.parse(fs.readFileSync(srcPath, "utf8"));
let added = 0;
for (const [section, bindings] of Object.entries(src)) {
  if (!dst[section] || typeof dst[section] !== "object") {
    dst[section] = { ...bindings };
    added += Object.keys(bindings).length;
  } else {
    for (const [k, v] of Object.entries(bindings)) {
      if (!(k in dst[section])) {
        dst[section][k] = v;
        added++;
      }
    }
  }
}
fs.writeFileSync(dstPath, JSON.stringify(dst, null, 2) + "\n", "utf8");
console.log(`Merged keybindings into ${dstPath} (${added} added; backup at ${dstPath}.bak)`);
JS
  else
    echo "Note: python3/node not found; skipped merging Cmd+1..9 background shortcuts into $KEYS_FILE."
    echo "      You can still click BG1-BG9 in the header or merge keys.json manually."
  fi
fi

# Verify mod with herdr-app check if available.
HERDR_APP_BIN=""
if command -v herdr-app >/dev/null 2>&1; then
  HERDR_APP_BIN="$(command -v herdr-app)"
elif [ -x "$HOME/.local/bin/herdr-app" ]; then
  HERDR_APP_BIN="$HOME/.local/bin/herdr-app"
fi

if [ -n "$HERDR_APP_BIN" ]; then
  "$HERDR_APP_BIN" check "$MOD_DEST"
fi

echo ""
echo "Ricochet is ready! Open Herdr App and press Cmd+Shift+P (or Ctrl+Shift+P) -> Ricochet."
