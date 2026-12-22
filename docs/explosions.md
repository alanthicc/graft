# Explosions: how every enemy dies

One system for all of them, `godot/scripts/blasts.gd`. A new enemy gets a proper death with **one line of setup and no code**; a new boss needs two calls. Do not give one enemy a private effect: change the system, so everyone gets it.

## A new enemy
1. Add its picture to `tools/art/fx/blasts/enemies.json`, under the key it is given in `new_foe`:
   `"bio_new_k": ["bio_new_k3"]` (layers draw over each other; a cell of a sheet is `[file, column, row, cell width, cell height]`).
2. `python3 tools/art/fx/blasts/bake.py points`. It reads the picture and finds the core, the size and the points fire runs along. Commit `godot/data/blast_bodies.json`.
3. Look at it in the real game: `tools/agent/death_film.sh bio_new_k` (a strip of stills and a clip). `list` shows every enemy that dies in the level.
4. **Show Pat a comparison before it goes in.**

Leave `on_die` unset, and `damage()` does the rest. Forgetting step 1 is caught: `tools/agent/gcheck.sh` fails and names the enemy. Until then it still explodes, from its hit circles.
Broken parts (a turret, a shell half: anything with a `parent`) need nothing.

## What it gets, by size (worked out from its picture)
| Size | Death |
|---|---|
| small (up to 58) | white-hot flash, 3 to 10 blasts a little bigger than itself, over in a third of a second |
| big (58 to 140) | the same with more blasts, the big sound, and a short freeze (`f.big`) |
| huge (140 and up) | already dead and harmless, it sags and pops for half a second, faster and faster, then the freeze and the explosion |
| boss | staged, below |

Each death rolls its own pattern (body, ring, slash, cluster, double hit, curl), so no two match. It keeps the enemy's speed.

## A new boss
```gdscript
g.blasts.fall(e, 2.9)     # when it is beaten: blasts close in from its tips to its core, bigger and faster, then a breath
g.blasts.finale(e)        # when that time is up: white-hot hull, then fire along its whole body, and smoke that hangs
g.hold("boss")            # with the finale: the long freeze
g.death_ring(e.x, e.y)    # the shockwave: it bends the scenery, nothing is drawn
```
It needs its line in `enemies.json` too: the finale takes its size from the body. The fire is out in about 0.8 s, so whatever comes next can be read. Shake is allowed here. The Ossuary is the worked example: `_die` and `_dying` in `godot/scripts/family/startOssuaryMid.gd`.
The Warden and the Admiral are left out (`skips()`): both are being replaced. Their replacements should use this.

## The rules it keeps (from Garegga, DaiOuJou, Futari, ZeroRanger, Ikaruga, Akai Katana)
- A white hit first, then fire. Many small blasts drawing a shape, never one big ball.
- Over fast. Torn apart, not faded. Smoke is dark and stays behind the enemies.
- Bullets always draw on top. Many deaths at once share the light, so the screen never whites out.
- One sound at a time for each kind. No falling pieces.
- Shake only for mid and end bosses and hits on the player. Slow motion only for the last boss.
- Looks only: its dice are `g.fxr`, never `g.rng`, so nothing here can change a fight or a score.

## The fire itself
`python3 tools/art/fx/blasts/bake.py fire` cuts Pat's three Gemini paintings (`SHEETS`, in `art/gen/fx/`) into the parts sheet. A new painting: 4 by 4 cells on magenta, made with the first sheet attached as the style reference, added to `SHEETS`.

The player's ship has its own death, `godot/scripts/hunter_death.gd`, in the colours of the gun it carries. After a new fire bake, a new gun or a changed gun colour: `python3 tools/art/fx/blasts/hunter.py` (it reads the colours from `weapons.gd`). `--oldrip` = before.

Off switches for comparing: `--oldblast` `--still` (no speed) `--quick` (no build-up) `--nohold` (no freeze) `--oldboom` (old sounds).
