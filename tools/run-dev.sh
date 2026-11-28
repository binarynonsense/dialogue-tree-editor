#!/bin/bash

SCRIPT_DIR=$(dirname "$0")
OS_NAME=$(uname -s)

LINUX_SCRIPT="$SCRIPT_DIR/run/run-dev-linux.sh"
WINDOWS_SCRIPT="$SCRIPT_DIR/run/run-dev-windows.sh"

if [ "$OS_NAME" = "Linux" ]; then
    echo "Linux detected. Running: $LINUX_SCRIPT"
    "$LINUX_SCRIPT" --dev --window-enable-inspector=true 
elif echo "$OS_NAME" | grep -qE "MINGW|MSYS|CYGWIN"; then
    echo "Windows bash detected. Running: $WINDOWS_SCRIPT"
    "$WINDOWS_SCRIPT" --dev --window-enable-inspector=true 
else
    echo "Error: Unsupported operating system ($OS_NAME)"
    exit 1
fi
