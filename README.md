# GRAFT

An original vertical shoot-'em-up. Graze enemy seeds to graft them onto your ship as three rings of armour,
let them ripen, then release them as homing shards for big chains. Only the white core at the centre of the
ship can be hit.

## Run it

Current production is **High Orbit** in Godot 4.8 on the `godot/bio` branch: open `godot/` in Godot and run,
or `godot --path godot`. See `godot/README.md` for controls and checks. Desktop-first; web export is for
testing/demo only.

The older browser build is the frozen reference on the `claude/s1-newlook` branch, kept for settled rules and numbers.

## Layout

- `godot/` is the whole game: scripts, art, audio and data. Nothing outside it is needed to run or export.
- `art/` holds the source paintings and rigs that sprites were cut from; `tools/` the cutters, checks and build helpers.
- `docs/` holds the notes. `AGENTS.md` is the map for anyone working on the code.
- `dist/` is where exports land; its contents are not committed.

## Road to a Steam release

1. Effects and feel: GPU post pass (done), then GPU sprite batching so thousands of bullets stay smooth.
2. Content: more stages and bosses, difficulty levels, score attack, replays.
3. Options: button remapping, display and volume settings, saved locally.
4. Desktop build: Godot Windows export exists; add Steam features (achievements, cloud saves, leaderboards)
   when the vertical slice passes its gate (issue #17).
5. Store: Steam account, the Steam Direct fee and the store page are the owner's to set up.
