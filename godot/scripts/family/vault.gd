extends RefCounted
# The vault (HTML vault in 09c-caches.js). Armoured cache: main shots only scratch it and fly on over it (thru), so
# it never screens an enemy; release shards crack it. hp 16, score 5000, box r23, eases to ty, holds, then falls
# away at 90. Drawn under the enemies (cache), never touched, enemy bullets pass through. Death drops the graft
# core (game.gd drop_core: a magnet pickup, 12 plates or 10000 into a full shell). Gold means pickups only.
# Not here yet: the medal burst (buds 18 @ 190) waits for the medal system; the HTML's one-time RELEASE toast is
# left out on purpose (no text cards during fights).

func spawn(st, a: Array) -> void:
	var g = st.g
	var o: Dictionary = a[1] if a.size() > 1 else {}
	var x: float = st.spread_x(float(a[0]), 40.0)
	var ty: float = o.get("ty", 150.0)
	var hold: float = o.get("hold", 6.0)
	var f = g.new_foe("st_vault0", x, -40.0, 16.0, 5000)
	f.big = true
	f.cache = true
	f.thru = true
	f.touch = false
	f.boxes = [Vector3(0, 0, 23)]
	f.d = {"scratch": 0.0}
	f.hit_at = func(e, hx, hy, dmg):
		if dmg > 0.0 or e.d.scratch > 0.0: return
		e.d.scratch = 0.06   # a steel scratch where the shot crosses
		g.part(hx, hy, g.rng.randf_range(-50, 50), g.rng.randf_range(20, 70), 0.14, 1.0, "spark", Color8(200, 214, 230))
		g.sfx.play("sx_enemy_hit", 0.35, 0.1, 1.6, 140)
	f.upd = func(e, dt):
		if e.t < hold + 2.0:
			e.y += (ty - e.y) * minf(1.0, dt * 1.6)
		else:
			e.y += 90.0 * dt
		if e.d.scratch > 0.0:
			e.d.scratch -= dt
		if e.y > 690.0:
			e.gone = true
	f.after_die = func(e):
		g.spark(e.x, e.y, 14, Color8(255, 210, 122), 160.0)
		g.drop_core(e.x, e.y)
	var self_ref = self
	f.drw = func(e): self_ref._draw(g, e)

func _draw(g, e) -> void:
	var c := Vector2(e.x, e.y)
	var cracked: bool = e.hp < e.hp0
	var k := "st_vault1" if cracked else "st_vault0"
	g._spr(k, c)
	var pul: float = 0.8 + 0.2 * sin(e.t * 9.0) if cracked else 0.5 + 0.3 * sin(e.t * 3.0)
	g._spr(k + "_glow", c, 1.0, Color(1, 1, 1, pul))
