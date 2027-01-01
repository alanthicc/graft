# Encounter Lab · #18 · isolated flight review

Pat rejected the first Fence flight. The lab and fixtures are engineering work.
Claude's revision needs a new flight verdict. No campaign entry or gameplay merge.

## Fly an edit

Use Godot 4.8 stable at the repository root. First import once on a clean checkout.
The lab scene is an explicit entry point. The campaign still boots cabinet.tscn.

    godot --headless --path godot --import
    godot --path godot res://encounter_lab.tscn -- --seed=6
    godot --path godot res://encounter_lab.tscn -- --encounter=res://data/lab/source.json

F4 opens a JSON file from disk. Export from Muse's editor and pick the file
unchanged. F5 restarts and rereads it, F6 picks another seed, F7 freezes the
game's process, F3 toggles phase/time, shot count, source paths, muzzles and
hit circles. Use arrows/WASD, Shift focus and X/K release. Regular fire is
automatic. Use F5 after the end. The OS window close button exits the lab.
An explicit --seed overrides the file. Practice disables leaderboard entry.
Use --lab-clean to start without overlay. A malformed input reports a reason,
and F4 allows selecting another file. External JSON is limited to 2 MiB.

## Runtime contract

The lab installs a private course for one game instance. There are no campaign
file edits. The real 120 Hz simulation drives the clock, actor lifecycle,
camera, Hunter, marks, collision, graft, Fever, release, recovery, native shot
cap and rendering. Fixed-tick event order is authored order within each tick.
A source owns all its future shots. Its death cancels bursts, not shots in flight.
Ammo identity and compatibility are separate; only native looks are accepted.
Native filtering, mercy, speed modifiers, progression and live aim still apply.

- Muse at f8685ccb: graft.encounter version 1. See data/lab/source.json and
  editor_v1.gd. Kinds diver and loop use the native banking flier. Gunship uses
  the existing muted hull with its attached children and a member-owned path.
  The named hull owns author fire. Individual detachable guns belong to the
  family pilot below. Loop/hold/smooth/linear, optional offset, phase mask,
  fan/ring/stream/spiral/aimed use seconds, degrees and speed in art units/s.
  Muzzle age is sampled at authored time. One sequence item per volley.
  Ownership is mandatory. Editor samples are column-to-column data checks,
  not votes on encounter balance. Preview has no native shot-admission rules.
- Claude pilot: graft.encounter/0, as authored in ho_pilot_01.json. Contract in
  runner.gd. Event t + spawn dt, group, fn, args. An independent flier has
  [age,x,y] waypoints; angles in radians, full fan spread, colors cycle
  across projectiles. Named family input is allow-listed, never a resource path.
  Optional Claude families must be present before this file can run. An absent
  family fails at load. Phase markers use absolute seconds.

## Reproduce

Use a clean disposable worktree. Overlay only the collaborators' owned files.
Do not merge main into the Godot tree. The shipped campaign remains unchanged.

    git fetch origin claude/ho-pilot-fence muse/encounter-lab-18
    git restore --source=3f0e23c7 --worktree -- godot/data/encounters/ho_pilot_01.json godot/scripts/family/feederPair.gd godot/scripts/family/feederPair.gd.uid godot/scripts/family/fenceGunship.gd godot/scripts/family/fenceGunship.gd.uid
    godot --headless --path godot --import
    godot --path godot res://encounter_lab.tscn -- --encounter=res://data/encounters/ho_pilot_01.json --seed=6 --lab-clean
    godot --headless --path godot res://encounter_lab.tscn -- --lab-fixtures
    godot --headless --path godot res://encounter_lab.tscn -- --lab-check --seed=6 --encounter=res://data/encounters/ho_pilot_01.json --lab-observe --lab-break=16,24

Repeat the last line without --lab-break for a control. --lab-check invokes
the bot, disables player deaths and exits with summary; --lab-observe parks the
player without firing. --lab-break times are seconds of native lethal turret
damage in check mode only. Retrying uses a fresh scene and clock. For a PNG
omit --headless and add --lab-shot=ABSOLUTE.png --lab-at=16.3. Trace/debug
overlays are outside the combat canvas. Technical checks cannot judge fun.

To export a private review pack run the stock Godot --export-pack "Windows
Desktop" with --path godot and a destination outside the project. Launch with
Godot --main-pack PACK.pck res://encounter_lab.tscn -- and the same options.
The optional pilot scripts belong to Claude and are not committed here.

## Editor parity

Take encounter-core.js and the samples unchanged from Muse's pinned
docs/patterns/encounter-lab directory. Use the same absolute JSON path twice.
Capture stdout as UTF-8 with no terminal colors.

    godot --headless --path godot res://encounter_lab.tscn -- --lab-check --lab-parity --encounter=ABSOLUTE.json > flight.log
    node tools/agent/encounter_compare.cjs /path/to/encounter-core.js ABSOLUTE.json flight.log

This freezes aim at 180,545 and inhibits player fire. Compare first appearance
by tick, emitter, launch location, pre-modifier velocity, compatibility and
admission. Use sources that remain inside the preview field. This comparison
checks authored geometry, not post-spawn collisions or mobile frame pacing.
