extends RefCounted
# The vault (HTML vault in 09c-caches.js). Armoured cache: main shots only
# scratch it and fly on in the HTML; a release cracks it. Godot has no
# needRelease/thru flags yet, so this approximates by damage size: a bolt does
# 1 and is ignored (scratch), a release shard does >= 4.67 and counts. hp 16,
# score 5000, box r23, eases to ty, holds, then falls away. Death drops the
# graft core: 12 plates (CORE_GIFT) or score if the shell is full. Gold means
# pickups only. st_vault art is not in godot/art yet: bronze placeholder.
# Hooks still needed from Claude: thru shots (bolts pass over, never screen an
# enemy), buds/medals on death, cache draw order (underAll), and the core as a
# magnet pickup instead of instant plates.

func spawn(st, a: Array) -> void:
	var g = st.g
	var o: Dictionary = a[1] if a.size() > 1 else {}
	var x: float = st.spread_x(float(a[0]), 40.0)
	var ty: float = o.get("ty", 150.0)
	var hold: float = o.get("hold", 6.0)
	var f = g.new_foe("st_vault0", x, -40.0, 16.0, 5000)
	f.big = true
	f.touch = false
	f.boxes = [Vector3(0, 0, 23)]
	f.d = {"last_hp": 16.0, "scratch": 0.0}
	var self_ref = self
	f.upd = func(e, dt):
		if e.t < hold + 2.0:
			e.y += (ty - e.y) * minf(1.0, dt * 1.6)
		else:
			e.y += 90.0 * dt
		if e.d.scratch > 0.0:
			e.d.scratch -= dt
		if e.hp < e.d.last_hp:
			if e.d.last_hp - e.hp < 4.0:
				e.hp = e.d.last_hp
				e.d.scratch = 0.06
			else:
				e.d.last_hp = e.hp
		if e.y > 690.0:
			e.gone = true
	f.drw = func(e): self_ref._draw(g, e)
	_watch_death(st, f)

func _watch_death(st, f) -> void:
	st.later(0.05, func():
		if f.gone:
			return
		if not f.dead:
			_watch_death(st, f)
			return
		var g = st.g
		var n := 0
		for i in 12:
			if g.add_plate(f.x, f.y):
				n += 1
			else:
				break
		if n == 0:
			g.add_score(5000.0)
		g.flash = maxf(g.flash, 0.1))

func _draw(g, e) -> void:
	var c := Vector2(round(e.x), round(e.y))
	var cracked: bool = e.hp < e.hp0
	var bronze := Color8(150, 104, 58)
	var dark := Color8(44, 36, 30)
	g.draw_rect(Rect2(c - Vector2(30, 30), Vector2(60, 60)), dark)
	g.draw_rect(Rect2(c - Vector2(26, 26), Vector2(52, 52)), bronze)
	g.draw_rect(Rect2(c - Vector2(18, 18), Vector2(36, 36)), dark)
	# the graft core glints gold through the vault (pickup language)
	var pul := 0.75 + 0.25 * sin(g.t * (9.0 if cracked else 3.0))
	g.glow(c, 13.0, Color(1.0, 0.85, 0.3, 0.35 + 0.3 * pul))
	g.draw_rect(Rect2(c - Vector2(4, 4), Vector2(8, 8)), Color8(255, 224, 96))
	if cracked:
		g.draw_line(c + Vector2(-20, -24), c + Vector2(-6, -4), Color8(255, 210, 122), 1.0)
		g.draw_line(c + Vector2(16, 24), c + Vector2(4, 6), Color8(255, 210, 122), 1.0)
	if e.d.scratch > 0.0:
		g.draw_line(c + Vector2(-14, -28), c + Vector2(10, -28), Color8(200, 214, 230), 1.0)
