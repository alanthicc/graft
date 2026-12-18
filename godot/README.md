# High Orbit (Godot 4.8)

The bio test stage rebuilt in Godot. The HTML build on `claude/s1-newlook` is the reference for settled rules;
numbers are in `docs/godot-port-spec.md`, the timeline in `docs/high-orbit/timeline.json`.

Godot 4.8-stable (official). Game units are 360 x 640, drawn at 2 screen pixels per unit.

- Play: open the folder in Godot 4.8 and run, or `godot --path godot`. Arrows or WASD move, Shift is Focus,
  X or K releases (tap: outer ring, hold 0.4 s: every plate). Pad: stick or d-pad, shoulders or triggers for
  Focus, A or X to release.
- Rule checks: `godot --headless --path godot -- --test` prints PASS or FAIL per rule.
- Bot run: `godot --headless --path godot -- --bot --seed=6 --secs=120` prints one summary line.
- One frame: `xvfb-run godot --path godot -- --shot=/tmp/f.png --at=14` (the bot flies until then).

Step 2 of the port plan (issue #14): ship, Focus, shot, heart hit (always lethal), graze, plates, rings, release,
chain, streak, INFECTION, bullets and a looping placeholder wave set. Enemies use old sprites as placeholders
until their Kagura-standard packages exist.

## Stage (Dec 18)
The stage now runs the authored High Orbit timeline (`data/timeline.json`, exported from TL2B) with its gates and
the popcorn squads between waves. `scripts/stage.gd` holds the runner and the ported enemies: divers, loop chains,
seed pods, sweep lines, cross pairs, braids, the suture zipper, fighter snakes, spearheads, the split shell
(placeholder layers until the Kagura rig), supply pods and the lancer with its pink graftable beams. Not ported yet, so skipped on time: the gunship,
Warden, vault, Ossuary mid-boss, Admiral and lattice. The bot prints a second line,
`HIGH ORBIT STAGE t=... events=... section=... skipped={...}`, listing what it skipped.
