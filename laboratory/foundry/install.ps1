param([string]$Root='D:\GRAFT-tools\4.5.1')
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
New-Item -Force -ItemType Directory $Root | Out-Null
foreach ($line in Get-Content "$PSScriptRoot/SHA512SUMS") {
    $hash,$name=$line -split '  '
    $path=Join-Path $Root $name
    if (!(Test-Path $path)) {
        curl.exe -fsSL --retry 3 "https://github.com/godotengine/godot-builds/releases/download/4.5.1-stable/$name" -o $path
        if ($LASTEXITCODE) { throw "Download failed $name" }
    }
    if ((Get-FileHash $path -Algorithm SHA512).Hash -ne $hash) { throw "Invalid $name" }
    $dest=if ($name.EndsWith('.tpz')) {"$Root/editor_data/export_templates/4.5.1.stable"} else {$Root}
    $zip=[IO.Compression.ZipFile]::OpenRead($path)
    try {
        foreach ($entry in $zip.Entries) {
            if (!$entry.Name) {continue}
            $out=Join-Path $dest ($entry.FullName -replace '^templates/','')
            [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($out)) | Out-Null
            [IO.Compression.ZipFileExtensions]::ExtractToFile($entry,$out,$true)
        }
    } finally { $zip.Dispose() }
}
New-Item -ItemType File -Force "$Root/_sc_" | Out-Null
& "$Root/Godot_v4.5.1-stable_win64_console.exe" --headless --version
if ($LASTEXITCODE) { throw 'Godot failed' }
