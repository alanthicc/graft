# High Orbit (Godot 4.8)

The bio test stage rebuilt in Godot. The HTML build on `claude/s1-newlook` is the reference for settled rules;
numbers are in `docs/godot-port-spec.md`, the timeline in `data/timeline.json`.

Godot 4.8-stable (official). Game units are 360 x 640, drawn at 2 screen pixels per unit.

- Play: open the folder in Godot 4.8 and run, or `godot --path godot`. Arrows or WASD move, Shift is Focus,
  X or K releases (tap: outer ring, hold 0.4 s: every plate). Pad: stick or d-pad, shoulders or triggers for
  Focus, A or X to release.
  Menus (title, hangar, pause incl. BOUNTIES, options, top ten, name entry) are in `scripts/menus.gd`; up/down pick, release takes,
  Start/Esc or pad B goes back. Settings and the top ten live in `user://` (settings.cfg, top10.json).
  `--title --menu=options|scores|names --shot=f.png --at=1.5` renders a menu screen.
  F9 (or TAKE A NOTE on the pause menu) is Pat's play-note tool (`scripts/notes.gd`): draw and type on the frozen
  frame; it saves a PNG with the note, stage time, section, seed, look and build to Desktop/HighOrbit notes, plus a
  .json. Before a Windows export, write the commit to `data/build.txt` (`git rev-parse --short HEAD`; not tracked).
- Rule checks: `godot --headless --path godot -- --test` prints PASS or FAIL per rule.
- Bot run: `godot --headless --path godot -- --bot --seed=6 --secs=120` prints one summary line.
- One frame: `xvfb-run godot --path godot -- --shot=/tmp/f.png --at=14` (the bot flies until then).

Quick checks for agents: `tools/agent/gcheck.sh` (parse, fixtures, bots on seeds 6 and 9, about five lines) and
`node tools/agent/gmap.mjs` (file list, `outline <file>`, `find <name>`, `tl`, `art`), both run from the repo root.

## State (Dec 21)
High Orbit plays start to finish: authored timeline with gates and popcorn, Warden, Split Shell, Ossuary
mid-boss, lattice veils and the Pale Admiral (Admiral overhaul on Pat's hold until he authorizes it).
Six guns (SPREAD, TALON, SEEKER, SHEAR, PEARL, HOLLOW) with hangar select, per-weapon top ten, bounties,
story scenes, target marks, music/voice and a Windows export preset are in. The bot prints a second line,
`HIGH ORBIT STAGE t=... events=... section=... skipped={...}`; `skipped` should stay empty, and the first
line ends `peak_parts=N cap_drops=shots/parts` (both cap counts 0 in normal play).
Effects live in `scripts/vfx.gd`, pickups in `scripts/pickups.gd`, bounties in `scripts/bounties.gd`;
game.gd keeps one-line forwards with the old names, so callers are unchanged.
Test-only frame grabs: `--frames=from:to:every --framedir=DIR` fast-forwards the bot and saves a frame
at each game time (run under xvfb-run). Gate status and evidence live on issue #17, not here.
