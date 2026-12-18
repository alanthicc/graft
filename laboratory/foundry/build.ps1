param([string]$Root='D:\GRAFT-tools\4.5.1',[switch]$Setup,[switch]$Probe)
$ErrorActionPreference='Stop'
function Invoke-Checked {
    $exe=$args[0]; $rest=$args[1..($args.Count-1)]
    & $exe @rest
    if ($LASTEXITCODE) {throw "$exe failed with $LASTEXITCODE"}
}
Push-Location "$PSScriptRoot/../.."
try {
    if ((git branch --show-current) -ne 'lab/reproducible-toolkit') {throw 'Use lab branch'}
    $python='.graft-local/venv/Scripts/python.exe'

    if ($Setup) {
        & "$PSScriptRoot/install.ps1" -Root $Root
        Invoke-Checked py -3.14 -m venv .graft-local/venv
        Invoke-Checked $python -m pip install --only-binary=:all: -r laboratory/foundry/requirements.txt
    }
    Invoke-Checked $python -m pip check
    Invoke-Checked $python laboratory/foundry/import_enemy.py laboratory/kagura Kagura .graft-local/enemy.json
    Invoke-Checked node laboratory/foundry/build.mjs
    if ($Probe) {
        Invoke-Checked node laboratory/foundry/probe.mjs
        $path=(Resolve-Path .graft-local/slice/probe.html).Path
        Write-Output "Open $path and check the page title for PASS."
    }
    Write-Output 'Playable build in .graft-local/slice/index.html'
} finally {Pop-Location}
