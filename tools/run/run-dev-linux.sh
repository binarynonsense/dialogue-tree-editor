#!/bin/bash
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE}")" && pwd)"
chmod +x "$SCRIPT_DIR/../../bin/neutralino-linux_x64"
"$SCRIPT_DIR/../../bin/neutralino-linux_x64" --path="$SCRIPT_DIR/../../src/" "$@"
