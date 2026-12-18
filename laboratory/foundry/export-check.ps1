param([string]$Root='D:\GRAFT-tools\4.5.1')
$ErrorActionPreference='Stop'
$godot="$Root/Godot_v4.5.1-stable_win64_console.exe"
$dir=[IO.Path]::GetFullPath("$PSScriptRoot/../../.graft-local/export-check")
[IO.Directory]::CreateDirectory($dir) | Out-Null
@"
config_version=5
[application]
config/name="FoundryCheck"
run/main_scene="res://main.tscn"
[rendering]
renderer/rendering_method="gl_compatibility"
"@ | Set-Content "$dir/project.godot" -Encoding ascii
@"
[gd_scene load_steps=2 format=3]
[ext_resource type="Script" path="res://main.gd" id="1"]
[node name="Check" type="Node"]
script = ExtResource("1")
"@ | Set-Content "$dir/main.tscn" -Encoding ascii
@"
extends Node
func _ready():
    print("Foundry export check")
    get_tree().quit()
"@ | Set-Content "$dir/main.gd" -Encoding ascii
@"
[preset.0]
name="Windows Desktop"
platform="Windows Desktop"
runnable=true
export_filter="all_resources"
include_filter=""
exclude_filter=""
[preset.0.options]
binary_format/architecture="x86_64"
application/modify_resources=false
"@ | Set-Content "$dir/export_presets.cfg" -Encoding ascii
& $godot --headless --path $dir --import
if ($LASTEXITCODE) {throw 'Import failed'}
& $godot --headless --path $dir --export-release 'Windows Desktop' "$dir/../check.exe"
if ($LASTEXITCODE -or !(Test-Path "$dir/../check.pck")) {throw 'Export failed'}
