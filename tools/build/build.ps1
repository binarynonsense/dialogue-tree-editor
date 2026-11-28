# Script to build stand-alone executables for Windows and Linux for a
# Neutralino app without needing npm/neu or even python.
# The neu is not included in the executable, as that made things more
# complicated and I'm fine with having to distribute it with it.

# SETUP #######################################################################

$ProjectRoot = (Get-Item $PSScriptRoot).Parent.Parent.FullName
$SourceDir = Join-Path $ProjectRoot "src\resources"
$CfgFile = Join-Path $ProjectRoot "src\neutralino.config.json"
$BinDir = Join-Path $ProjectRoot "bin"
$DistDir = Join-Path $ProjectRoot "dist"

if (-not (Test-Path $CfgFile)) { 
    Write-Error "Error: Missing 'neutralino.config.json' in project root ($ProjectRoot)!"; exit 
}

$ConfigJson = Get-Content $CfgFile -Raw | ConvertFrom-Json
$AppName = $ConfigJson.cli.binaryName

if (-not $AppName) { $AppName = "myapp" }

$WinOutExe = Join-Path $DistDir "$AppName.exe"
$LinOutBin = Join-Path $DistDir "${AppName}_x64"
$WinOutNeu = Join-Path $DistDir "resources.neu"

$WinBase = Join-Path $BinDir "neutralino-win_x64.exe"
$LinBase = Join-Path $BinDir "neutralino-linux_x64"

# Create /dist or delete contents.
if (Test-Path $DistDir) {
    Get-ChildItem -Path $DistDir -Recurse -Force | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
} else {
    New-Item -ItemType Directory -Path $DistDir | Out-Null
}

if (-not (Test-Path $SourceDir)) { Write-Error "Error: Missing '$SourceDir' directory!"; exit }
if (-not (Test-Path $CfgFile)) { Write-Error "Error: Missing 'neutralino.config.json'!"; exit }
if (-not (Test-Path $WinBase)) { Write-Error "Error: Cannot find base Windows binary at '$WinBase'."; exit }

Write-Host "Starting building $AppName..." -ForegroundColor Cyan

# CREATE .NEU / ASAR ##########################################################

# refs:
# https://github.com/electron/asar
# https://learn.microsoft.com/en-us/powershell/scripting/learn/deep-dives/everything-about-pscustomobject
# [ordered]@{} creates an ordered dictionary that preserves the exact sequence in which
# key-value pairs are added.

$Files = Get-ChildItem -Path $SourceDir -Recurse -File
$RawItems = @() # empty array container

# Add configuration file directly to the archive root boundary
$RawItems += [PSCustomObject]@{ SortKey = "neutralino.config.json"; RelPath = "neutralino.config.json"; FullPath = $CfgFile; Size = [int](Get-Item $CfgFile).Length }

foreach ($File in $Files) {
    $RelativePart = $File.FullName.Replace($SourceDir, "").TrimStart("\").TrimStart("/").Replace("\", "/")
    $RelPath = "resources/" + $RelativePart
    $RawItems += [PSCustomObject]@{ SortKey = $RelPath; RelPath = $RelPath; FullPath = $File.FullName; Size = [int]$File.Length }
}

# Organize the array of PS objects alphabetically 
# needed to follow the asar specification
#$SortedItems = $RawItems | Sort-Object SortKey
# I'm now using .NET's ordinal sorting, just in case, as Sort-Object uses locale sort rules that I read may not be compatible with the asar specification
[System.Array]::Sort($RawItems, [System.Comparison[object]]{
    param($a, $b)
    [string]::CompareOrdinal($a.SortKey, $b.SortKey)
})
$SortedItems = $RawItems

# Generate the asar header
$AsarFilesMap = [ordered]@{}
$CurrentOffset = 0
$FilesToPack = @()

foreach ($Item in $SortedItems) {
    $FilesToPack += $Item
    $PathParts = $Item.RelPath.Split('/')
    $CurrentNode = $AsarFilesMap
    
    for ($i = 0; $i -lt ($PathParts.Length - 1); $i++) {
        $Part = $PathParts[$i]
        if (-not $CurrentNode.Contains($Part)) {
            $CurrentNode[$Part] = [ordered]@{ "files" = [ordered]@{} }
        }
        $CurrentNode = $CurrentNode[$Part]["files"]
    }
    
    # Store standard integer sizes explicitly (to avoid numeric format overflows)
    # NOTE: From the asar spec:
    # offset is a UINT64 number represented in string
    # size is a JavaScript Number that is no larger than Number.MAX_SAFE_INTEGER,
    # which has a value of 9007199254740991 and is about 8PB in size. We didn't store
    # size in UINT64 because file size in Node.js is represented as Number and it is
    # not safe to convert Number to UINT64.
    $CurrentNode[$PathParts[-1]] = [ordered]@{
        "size"   = [int]$Item.Size
        "offset" = "$CurrentOffset"
    }
    $CurrentOffset += $Item.Size
}

$HeaderRoot = [ordered]@{ "files" = $AsarFilesMap }

# Convert to standard, compact JSON text format
# NOTE: Depth 100: By default, ConvertTo-Json only looks 2 levels deep into nested objects. 
$HeaderJsonStr = ConvertTo-Json $HeaderRoot -Depth 100 -Compress
$HeaderBytes = [System.Text.Encoding]::UTF8.GetBytes($HeaderJsonStr)

# Pad the JSON data block to strict 4-byte structural boundaries
$PaddingSize = (4 - ($HeaderBytes.Length % 4)) % 4
if ($PaddingSize -gt 0) { $HeaderBytes += [byte[]](,32 * $PaddingSize) }

$HeaderSize = $HeaderBytes.Length + 4
$TotalHeaderSize = $HeaderSize + 4

# Write the binaries out using the uncompressed asar header bytes
# NOTE: [BitConverter]::GetBytes automatically converts numbers into Little-Endian
# bytes, which is needed to comply with the specification.
$AsStream = [System.IO.File]::Create($WinOutNeu)
$AsStream.Write([BitConverter]::GetBytes([UInt32]1), 0, 4)
$AsStream.Write([BitConverter]::GetBytes([UInt32]$TotalHeaderSize), 0, 4)
$AsStream.Write([BitConverter]::GetBytes([UInt32]$HeaderSize), 0, 4)
$AsStream.Write([BitConverter]::GetBytes([UInt32]$HeaderBytes.Length), 0, 4)
$AsStream.Write($HeaderBytes, 0, $HeaderBytes.Length)

foreach ($FileObj in $FilesToPack) {
    $FileBytes = [System.IO.File]::ReadAllBytes($FileObj.FullPath)
    $AsStream.Write($FileBytes, 0, $FileBytes.Length)
}
$AsStream.Close()
Write-Host "Successfully created resources.neu." -ForegroundColor Green

# COPY BINARIES ###############################################################

Write-Host "Copying binaries..."
Copy-Item $WinBase -Destination $WinOutExe

if (Test-Path $LinBase) {
    Copy-Item $LinBase -Destination $LinOutBin
}

# FINISH ######################################################################

Write-Host "Build completed successfully. Files available in /dist." -ForegroundColor Cyan
