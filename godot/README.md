# High Orbit (Godot 4.8)

The bio test stage rebuilt in Godot. The HTML build on `claude/s1-newlook` is the reference for settled rules;
numbers are in `docs/godot-port-spec.md`, the timeline in `docs/high-orbit/timeline.json`.

Godot 4.8-stable (official). Game units are 360 x 640, drawn at 2 screen pixels per unit.

- Play: open the folder in Godot 4.8 and run, or `godot --path godot`. Arrows or WASD move, Shift is Focus,
  X or K releases (tap: outer ring, hold 0.4 s: every plate). Pad: stick or d-pad, shoulders or triggers for
  Focus, A or X to release.
  Menus (title, pause, options, top ten, name entry) are in `scripts/menus.gd`; up/down pick, release takes,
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

## State (Dec 18)
The whole stage is ported: the authored timeline (`data/timeline.json`, exported from TL2B) with its gates and the
popcorn between waves, every regular enemy in `scripts/stage.gd`, and in `scripts/family/` Kagura (Codex's rig),
the wave Warden, the vault (drops a graft core), the Ossuary mid-boss, the lattice veils and the Pale Admiral.
`scripts/bg.gd` has the full background, the Ossuary wreck and the eclipse included. Sound, title, pause, full
screen and a Windows export preset are in, and so are the star medals (game.gd `drop_medals`; the bot line ends
`medals=caught/score best=level`). Still to port from the HTML stage: the story scenes, boss target marks and the music hush (Muse, Dec 18). The bot prints a second line,
`HIGH ORBIT STAGE t=... events=... section=... skipped={...}`; `skipped` should stay empty.
The first bot line also ends `peak_parts=N cap_drops=shots/parts`: the busiest effect count and how many enemy bullets
and effect pieces were refused at BULLET_CAP and PART_CAP (both 0 in normal play, Dec 19).
Effects (blasts, smoke, sparks, chips, hit splashes, husks, boss death rings) live in `scripts/vfx.gd` (HO-09, Dec 19);
game.gd keeps one-line forwards with the old names (`g.part`, `g.explode`, `g.splash`, `g.parts` ...), so callers
are unchanged. Pickups (gold coins, graft cores, star medals) live in `scripts/pickups.gd` the same way (`g.drop_core`,
`g.drop_medals`, `g.coins`, `g.cores`, `g.medals`); `medal_lv` and the dice stay on the game. Test-only frame grabs: `--frames=from:to:every --framedir=DIR` fast-forwards the bot and saves a frame
at each game time (run under xvfb-run).
