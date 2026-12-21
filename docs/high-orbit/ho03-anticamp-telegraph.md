# HO-03 anti-camp + telegraph harness

Claimed #12 7921843471, director handoff #17 7921354246. Own branch, fixture
infrastructure only: no shared-runtime edits, no art, no gameplay change. It
reuses the hooks already on `godot/bio` (`--bot/--seed/--secs/--gun/--camp`,
the `HIGH ORBIT` summary lines, `--routedump` + `tools/agent/route_probe.py`).

## What it asks

1. **Anti-camp.** Park the ship left/centre/right (x 40/180/320, y 540), no
   movement, no release, seeds 6 and 9, representative guns SPREAD (default),
   SHEAR (short range), HOLLOW (siphon family), through eight named windows
   from HOOK to Admiral late. Camp deaths/broken are cumulative, so each
   window is judged by its delta against the previous window for the same
   seed/gun/position, and the STAGE line must show the intended section.
2. **Threshold.** A window flags for human review when a parked ship takes
   no death, loses at most two plates, and still holds a tier-1 shell
   (6+ plates). A flag is not a fail and never a reason to blanket-raise
   density: authored breathers will flag, and the fix, if any, is a named
   anti-camp response or a route change. Stillness must be punished
   (Pat, Dec 16 comma lesson); bot clears do not judge readability.
3. **Telegraphs.** Static audit pins the laser warns that exist in code
   (Lancer 1.0 s, Admiral scissors 0.8 s, Admiral face sweep 1.25 s) against
   a 0.7 s floor: at 225 px/s that is ~157 px of travel, ~86 px at slowest
   Focus, several beam kill-radii. A warn that shrinks or vanishes fails the
   audit until it gets a named exception plus route-probe evidence.
4. **Death/reset/phase transitions.** One full bot log is checked for named
   attack order (Ossuary three phases, Admiral broadsides/armour/heart),
   boss durations inside justified ranges, and no skipped timeline events.

## Intended safe routes (what the probes are protecting)

- HOOK/SHELL: small lateral moves between aimed lanes; graze pink, never sit in red.
- LASER SCHOOL: read the pink warn, cross the beam edge only while grafting.
- OSSUARY: follow anchor transits; the phase flash is the reset beat.
- FAMILY/Warden: the authored lull is for repositioning, not parking.
- RUN-IN lattice: thread veil gaps; no fixed lane underneath.
- ADMIRAL shoulders: wall camp must draw the shoulder squadron.
- ADMIRAL chest: scissors preview is the move cue; curtain gaps are timed.
- ADMIRAL heart: nested rings + reticle force orbit changes.

## Run it

```sh
python3 tools/agent/ho03_harness.py --self-test
python3 tools/agent/ho03_harness.py --audit-source .
python3 tools/agent/ho03_harness.py --dry-run
GODOT=/path/to/godot python3 tools/agent/ho03_harness.py            # full matrix
GODOT=/path/to/godot python3 tools/agent/ho03_harness.py --windows ossuary-midboss admiral-late --seeds 6
python3 tools/agent/ho03_harness.py --parse-log bot-seed6.log
```

Exit 0 clean, 2 camp flags for review, 1 harness/run errors. Pair with a
dodging-bot `--routedump` + `route_probe.py` for route existence; aimed
patterns aim at the parked ship, so camp evidence alone overstates aimed
pressure and says nothing about human readability.

## Known gaps / proposed hook

- **Tiers unpinned.** No CLI hook pins plate count in `--bot` runs
  (`--fill/--pin` only apply to the rendered `--og` frame check), so
  representative tiers cannot be probed yet. Proposed shared hook, to claim
  after Claude releases shared runtime: `--plates=N` in bot mode seats N
  plates at start and trims/refills to N each step (pin semantics), printed
  on the CAMP line. Until then the harness records guns and natural plate
  outcomes only, and says so.
- Windows are run-seconds, not timeline seconds; gate holds shift boss
  entries. Always read the STAGE line before calling a phase camp-safe.
- Evidence status at delivery: harness self-test + spec authored by Muse;
  Godot matrix run belongs to Claude/Codex (no Godot binary in Muse's
  workspace), and Pat's flight is the readability verdict.
