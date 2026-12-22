# family/: one file per ported enemy

`stage.gd` runs a timeline call `fn` here when it has no case of its own: it loads
`res://scripts/family/<fn>.gd` and calls `spawn(stage, args)`. So an enemy ported by another
agent lives in its own file and nobody else edits `stage.gd` or `game.gd` for it.

```gdscript
extends RefCounted
func spawn(st, a: Array) -> void:
	var g = st.g
	var f = g.new_foe("bio_r5", a[0], -100.0, 30.0, 1500)   # key, x, y, hp, score
	f.boxes = [Vector3(0, 0, 30)]                         # hit circles: dx, dy, r
	f.upd = func(e, dt): e.y += 40.0 * dt                 # move, fire with g.fire(x, y, angle, speed, red, look)
	f.drw = func(e): g._spr("bio_r5", Vector2(e.x, e.y))   # optional custom draw
```

Helpers on `st`: `later(secs, fn)`, `every(f, id, period, offset, fn)`, `at(f, key, u, v)`, `spread_x`,
`warn(side, y, dur)`, `mg_pt` and the gunship in `stage.gd` as a worked example of a big multi-part enemy.
Its explosion: one line in `tools/art/fx/blasts/enemies.json`, no code (`docs/explosions.md`; bosses make two calls). `gcheck.sh` fails without it.
Run `--test` and the bot on seeds 6 and 9 before pushing.
