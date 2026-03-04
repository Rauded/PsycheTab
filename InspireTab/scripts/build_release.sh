#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
DIST_DIR="$ROOT_DIR/dist"
STAGE_DIR="$DIST_DIR/PsycheTab"
VERSION="$(/usr/bin/python3 - <<'PY'
import json
from pathlib import Path
m=json.loads(Path('/Users/macbook/college_extension_chrome/InspireTab/manifest.json').read_text())
print(m['version'])
PY
)"
ZIP_PATH="$DIST_DIR/PsycheTab-v${VERSION}.zip"

mkdir -p "$DIST_DIR"
rm -rf "$STAGE_DIR"
mkdir -p "$STAGE_DIR/icons"

# Runtime files only
cp "$ROOT_DIR/manifest.json" "$STAGE_DIR/"
cp "$ROOT_DIR/newtab.html" "$STAGE_DIR/"
cp "$ROOT_DIR/newtab.css" "$STAGE_DIR/"
cp "$ROOT_DIR/newtab.js" "$STAGE_DIR/"
cp "$ROOT_DIR/options.html" "$STAGE_DIR/"
cp "$ROOT_DIR/options.js" "$STAGE_DIR/"
cp "$ROOT_DIR/popup.html" "$STAGE_DIR/"
cp "$ROOT_DIR/popup.js" "$STAGE_DIR/"
cp "$ROOT_DIR/localforage.js" "$STAGE_DIR/"

# Required icon/runtime assets
cp "$ROOT_DIR/icons/icon16.png" "$STAGE_DIR/icons/"
cp "$ROOT_DIR/icons/icon32.png" "$STAGE_DIR/icons/"
cp "$ROOT_DIR/icons/icon48.png" "$STAGE_DIR/icons/"
cp "$ROOT_DIR/icons/icon128.png" "$STAGE_DIR/icons/"
cp "$ROOT_DIR/icons/favicon.ico" "$STAGE_DIR/icons/"

# Build zip
rm -f "$ZIP_PATH"
(
  cd "$STAGE_DIR"
  /usr/bin/zip -qr "$ZIP_PATH" .
)

echo "Built: $ZIP_PATH"
