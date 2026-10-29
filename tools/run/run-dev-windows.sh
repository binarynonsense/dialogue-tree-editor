#!/bin/bash

# sh equivalent of my .bat to use with git bash
SCRIPT_DIR="$(dirname "$0")"
"$SCRIPT_DIR/../../bin/neutralino-win_x64.exe" --path="$SCRIPT_DIR/../../src/" "$@"

