#!/bin/bash

# Script to build stand-alone executables for Windows and Linux for a
# Neutralino app without needing npm/neu or even python.
# The neu is not included in the executable, as that made things more
# complicated and I'm fine with having to distribute it with it.

# NOTE: This script is still a work in progress, DO NOT USE!!!!!!!

# SETUP #######################################################################

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

SOURCE_DIR="$PROJECT_ROOT/resources"
CFG_FILE="$PROJECT_ROOT/neutralino.config.json"
BIN_DIR="$PROJECT_ROOT/bin"
DIST_DIR="$PROJECT_ROOT/dist"

if [ ! -f "$CFG_FILE" ]; then
    echo "Error: Missing 'neutralino.config.json' in project root!"
    exit 1
fi

if ! command -v jq &> /dev/null; then
    echo "Error: 'jq' is required for this script but is not installed."
    exit 1
fi

APP_NAME=$(jq -r '.cli.binaryName // "myapp"' "$CFG_FILE")

ASAR_FILE="$DIST_DIR/resources.neu"
LIN_BASE="$BIN_DIR/neutralino-linux_x64"
LIN_OUT="$DIST_DIR/${APP_NAME}_x64"

if [ -d "$DIST_DIR" ]; then
    rm -rf "$DIST_DIR"/*
else
    mkdir -p "$DIST_DIR"
fi

if [ ! -d "$SOURCE_DIR" ]; then echo "Error: Missing '$SOURCE_DIR' directory!"; exit 1; fi
if [ ! -f "$LIN_BASE" ]; then echo "Error: Cannot find base Linux binary at '$LIN_BASE'."; exit 1; fi

echo "Starting building $APP_NAME..."

# CREATE .NEU / ASAR ##########################################################

PAYLOAD_TMP=$(mktemp)
HEADER_JSON_FILE=$(mktemp)

echo '{"files":{}}' > "$HEADER_JSON_FILE"

CURRENT_OFFSET=0
declare -a FILES_TO_PACK

# Add configuration file directly to the archive boundary
if [ -f "$CFG_FILE" ]; then
    CFG_SIZE=$(stat -c%s "$CFG_FILE" 2>/dev/null || stat -f%z "$CFG_FILE")
    
    # Use jq to update the tree safely without breaking formatting
    jq --arg size "$CFG_SIZE" --arg offset "$CURRENT_OFFSET" \
       '.files["neutralino.config.json"] = {size: ($size|tonumber), offset: $offset}' \
       "$HEADER_JSON_FILE" > "${HEADER_JSON_FILE}.tmp" && mv "${HEADER_JSON_FILE}.tmp" "$HEADER_JSON_FILE"
       
    cat "$CFG_FILE" >> "$PAYLOAD_TMP"
    FILES_TO_PACK+=("$CFG_FILE")
    CURRENT_OFFSET=$((CURRENT_OFFSET + CFG_SIZE))
fi

# Walk through resources directory, sorted alphabetically
while IFS= read -r -d '' FILE_PATH; do
    if [ -f "$FILE_PATH" ]; then
        REL_PART="${FILE_PATH#$SOURCE_DIR/}"
        REL_PATH="resources/$REL_PART"
        
        FILE_SIZE=$(stat -c%s "$FILE_PATH" 2>/dev/null || stat -f%z "$FILE_PATH")
        
        # Convert path strings into an explicit ASAR-compliant JSON path coordinate array.
        # Example: "resources/js/main.js" becomes ["resources", "files", "js", "files", "main.js"]
        # The map(., "files") injects the required "files" object boundaries between layers.
        JQ_PATH=$(echo "$REL_PATH" | jq -R 'split("/") | map(., "files") | .[:-1] + [.[-1]]')
        
        # Use jq's native 'setpath' to navigate the JSON tree using the array coordinates.
        # Automatically creating nested directories if they are missing,
        # or adding files safely alongside existing items without key collisions or duplicates.
        jq --argjson path "$JQ_PATH" --arg size "$FILE_SIZE" --arg offset "$CURRENT_OFFSET" \
           'setpath(["files"] + $path; {size: ($size|tonumber), offset: $offset})' \
           "$HEADER_JSON_FILE" > "${HEADER_JSON_FILE}.tmp" && mv "${HEADER_JSON_FILE}.tmp" "$HEADER_JSON_FILE"


        cat "$FILE_PATH" >> "$PAYLOAD_TMP"
        CURRENT_OFFSET=$((CURRENT_OFFSET + FILE_SIZE))
    fi
done < <(find "$SOURCE_DIR" -type f -print0 | sort -z)

# Standard, compact JSON text format string without whitespace
HEADER_JSON_STR=$(jq -c . "$HEADER_JSON_FILE")

# Pad the JSON data block to strict 4-byte structural boundaries (using spaces)
JSON_LEN=${#HEADER_JSON_STR}
PADDING_SIZE=$(( (4 - (JSON_LEN % 4)) % 4 ))
if [ $PADDING_SIZE -gt 0 ]; then
    PADDING_STR=$(printf '%*s' "$PADDING_SIZE")
    HEADER_JSON_STR="$HEADER_JSON_STR$PADDING_STR"
    JSON_LEN=${#HEADER_JSON_STR}
fi

HEADER_SIZE=$((JSON_LEN + 4))
TOTAL_HEADER_SIZE=$((HEADER_SIZE + 4))

write_uint32_le() {
    # Turns an integer into a 4-byte Little-Endian hex escape string
    local val=$1
    printf '\\x%02x\\x%02x\\x%02x\\x%02x' \
        $((val & 0xFF)) \
        $(((val >> 8) & 0xFF)) \
        $(((val >> 16) & 0xFF)) \
        $(((val >> 24) & 0xFF))
}

printf "$(write_uint32_le 1)" > "$ASAR_FILE"
printf "$(write_uint32_le $TOTAL_HEADER_SIZE)" >> "$ASAR_FILE"
printf "$(write_uint32_le $HEADER_SIZE)" >> "$ASAR_FILE"
printf "$(write_uint32_le $JSON_LEN)" >> "$ASAR_FILE"

echo -n "$HEADER_JSON_STR" >> "$ASAR_FILE"
cat "$PAYLOAD_TMP" >> "$ASAR_FILE"

# Clean up
rm -f "$PAYLOAD_TMP" "$HEADER_JSON_FILE"

echo "Successfully created resources.neu."

# COPY BINARIES ###############################################################

echo "Copying binaries..."
cp "$LIN_BASE" "$LIN_OUT"
chmod +x "$LIN_OUT"

# FINISH ######################################################################

echo "Build completed successfully! Files available in /dist."
