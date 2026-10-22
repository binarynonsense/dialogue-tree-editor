#!/bin/bash

SCRIPT_DIR=$(dirname "$0")
OS_NAME=$(uname -s)

LINUX_SCRIPT="$SCRIPT_DIR/build/build-all-on-linux.sh"
WINDOWS_SCRIPT="$SCRIPT_DIR/build/build-all-on-windows.bat"

if [ "$OS_NAME" = "Linux" ]; then
    echo "--> Linux detected. Running: $LINUX_SCRIPT"
    echo "the linux script isn't finished / tested"
    #$LINUX_SCRIPT
elif echo "$OS_NAME" | grep -qE "MINGW|MSYS|CYGWIN"; then
    echo "--> Git Bash (Windows) detected. Running: $WINDOWS_SCRIPT"
    $WINDOWS_SCRIPT
else
    echo "Error: Unsupported operating system ($OS_NAME)"
    exit 1
fi
