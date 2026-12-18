extends RefCounted
# Kagura: Codex's rigged hull (issue #15), flown once in the first half in place of the first split shell
# (Pat, Dec 18: a one-off like the Warden; the split shell stays as the regular heavy). Moves, fires and takes hits
# as the split shell does (stage.gd shell()), so its ports are the shell's. The look is the rig: a banking atlas of
# 21 pre-rendered poses (-30..+30 deg) with two cloth strips and two belled chains on sockets, a 9-node rope each.
# Port of the HTML rigStep / rigDraw (src/game/09e-rig.js, Modern look at 1 art px = 1 game unit); the rope runs
# on a fixed 60 Hz step with the same constants Codex tuned in the lab.

const STEP := 1.0 / 60.0

func spawn(st, a: Array) -> void:
	var g = st.g
	var o: Dictionary = a[1] if a.size() > 1 else {}
	if not o.has("hp"): o["hp"] = 70.0
	o["halves"] = false   # Kagura keeps the single 3-box hull; only the split shell breaks into halves
	var f = st.shell(float(a[0]) if a.size() > 0 else 180.0, o)
	f.value = 3000
	f.draw_kind = ""
	var R: Dictionary = _rig(g)
	var s := {"x": f.x, "y": f.y, "vx": 0.0, "vy": 0.0, "bank": 0.0, "hp": f.hp, "pose": 10, "chains": [], "acc": 0.0}
	f.d["rig"] = s
	var base: Callable = f.upd
	f.upd = func(e, dt):
		base.call(e, dt)
		s.acc += dt
		while s.acc >= STEP:
			s.acc -= STEP
			_step(R, s, e)
	f.drw = func(e): _draw(g, R, s, e)

func _rig(g) -> Dictionary:
	if g.has_meta("kagura_rig"): return g.get_meta("kagura_rig")
	var R: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://data/kagura_rig.json"))
	var tx := {}
	for k in ["atlas", "left", "right", "link", "bell"]: tx[k] = load("res://art/rig/kagura_%s.png" % k)
	R["tex"] = tx
	g.set_meta("kagura_rig", R)
	return R

func _boxes(e) -> Array:
	var out := []
	for b in e.boxes: out.append(b)
	return out

func _step(R: Dictionary, s: Dictionary, e) -> void:
	var spec: Dictionary = R.spec
	var dx: float = e.x - s.x
	var dy: float = e.y - s.y
	var ax: float = s.vx - dx
	var ay: float = s.vy - dy
	var hit: bool = e.hp < s.hp
	s.bank += 0.16 * (clampf(dx * 100.0, -30.0, 30.0) - s.bank)
	s.x = e.x; s.y = e.y; s.vx = dx; s.vy = dy; s.hp = e.hp
	s.pose = clampi(int(roundf((s.bank + 30.0) / 3.0)), 0, R.angles.size() - 1)
	var w: float = spec.runtime[0]
	var h: float = spec.runtime[1]
	var boxes := _boxes(e)
	var mats: Array = spec.materials
	for i in mats.size():
		var m: Dictionary = mats[i]
		var side: float = m.side
		var length: float = m.length
		var width: float = m.width
		var pendant: bool = m.has("pendant")
		var sock: Array = R.anchors_normalized[s.pose][int(m.index)]
		var x: float = (sock[0] - R.pivot[0]) * w
		var y: float = (sock[1] - R.pivot[1]) * h
		if s.chains.size() <= i:
			var init := []
			for j in 9: init.append([x + side * j * 3.0, y - j * length, x + side * j * 3.0, y - j * length])
			s.chains.append(init)
		var pts: Array = s.chains[i]
		pts[0] = [x, y, x, y]
		for j in range(1, pts.size()):
			var p: Array = pts[j]
			var weight := j / 8.0
			var drag := 0.92 if pendant else 0.87
			var fx: float = ax * 0.36 - dx * 0.1 + side * (0.04 if pendant else 0.16) + (side * weight * 1.7 if hit else 0.0)
			var fy: float = ay * 0.38 - dy * 0.12 - 0.32 + (weight * 1.5 if hit else 0.0)
			pts[j] = [p[0] + drag * (p[0] - p[2]) + fx, p[1] + drag * (p[1] - p[3]) + fy, p[0], p[1]]
		for ps in 18:
			for j in range(1, pts.size()):
				var pa: Array = pts[j - 1]
				var pb: Array = pts[j]
				var X: float = pb[0] - pa[0]
				var Y: float = pb[1] - pa[1]
				var dl := sqrt(X * X + Y * Y)
				if dl == 0.0: dl = 1.0
				var k: float = (1.0 - length / dl) * (1.0 if j == 1 else 0.5)
				if j > 1:
					pa[0] += X * k; pa[1] += Y * k
				pb[0] -= X * k; pb[1] -= Y * k
				if j > 1 and ps < 5:
					var pp: Array = pts[j - 2]
					pb[0] += 0.06 * (2.0 * pa[0] - pp[0] - pb[0])
					pb[1] += 0.06 * (2.0 * pa[1] - pp[1] - pb[1])
				if j >= 5:
					for bx in boxes:
						var U: float = pb[0] - bx.x
						var V: float = pb[1] - bx.y
						var d := sqrt(U * U + V * V)
						var lim: float = bx.z + width / 2.0
						if d < lim:
							if d == 0.0: d = 1.0
							pb[0] = bx.x + U * lim / d; pb[1] = bx.y + V * lim / d
		for j in range(1, pts.size()):   # finish from the socket outward with exact link lengths
			var pa: Array = pts[j - 1]
			var pb: Array = pts[j]
			var an := atan2(pb[1] - pa[1], pb[0] - pa[0])
			pb[0] = pa[0] + length * cos(an); pb[1] = pa[1] + length * sin(an)

static func _quad(g, tex: Texture2D, o: Vector2, ux: Vector2, uy: Vector2, r: Rect2, src: Rect2) -> void:
	# a textured rectangle r (local, in the frame spanned by ux, uy at o) sampling src (texture pixels)
	var ts := tex.get_size()
	var pts := PackedVector2Array([o + ux * r.position.x + uy * r.position.y, o + ux * r.end.x + uy * r.position.y,
		o + ux * r.end.x + uy * r.end.y, o + ux * r.position.x + uy * r.end.y])
	var uv := PackedVector2Array([src.position / ts, Vector2(src.end.x, src.position.y) / ts, src.end / ts,
		Vector2(src.position.x, src.end.y) / ts])
	g.draw_colored_polygon(pts, Color.WHITE, uv, tex)

func _draw(g, R: Dictionary, s: Dictionary, e) -> void:
	var spec: Dictionary = R.spec
	var tx: Dictionary = R.tex
	var c := Vector2(roundf(e.x), roundf(e.y))
	var mats: Array = spec.materials
	for i in mats.size():   # cloth and chains hang behind the hull
		if s.chains.size() <= i: break
		var m: Dictionary = mats[i]
		var pts: Array = s.chains[i]
		var w: float = m.width
		var tex: Texture2D = tx[m.texture]
		var tw: float = tex.get_width()
		var th: float = tex.get_height()
		for j in range(1, pts.size()):
			var a := Vector2(pts[j - 1][0], pts[j - 1][1])
			var b := Vector2(pts[j][0], pts[j][1])
			var ln := a.distance_to(b)
			var an := (b - a).angle()
			var ux := Vector2.from_angle(an)
			var uy := ux.orthogonal()
			if m.has("pendant"):
				_quad(g, tex, c + a, ux, uy, Rect2(-0.5, -w / 2.0, ln + 1.0, w), Rect2(0, 0, tw, th))
				if j == pts.size() - 1:
					var bt: Texture2D = tx[m.pendant]
					var rx := Vector2.from_angle(an - PI / 2.0)
					_quad(g, bt, c + b, rx, rx.orthogonal(), Rect2(-4.5, -1, 9, 14), Rect2(Vector2.ZERO, bt.get_size()))
			else:
				var nb := Vector2(pts[j + 1][0], pts[j + 1][1]) if j + 1 < pts.size() else b * 2.0 - a
				var turn := (nb - b).angle() - an
				var seam := 0.8 + absf(sin(turn / 2.0)) * w * 0.5
				_quad(g, tex, c + a, ux, uy, Rect2(-0.6, -w / 2.0, ln + 0.6 + seam, w), Rect2((j - 1) * tw / 8.0, 0, tw / 8.0, th))
	# the hull: the pose's frame in three columns, the shoulders sliding apart on recessed rails as the shell opens
	var fw: float = spec.runtime[0]
	var fh: float = spec.runtime[1]
	var cut: float = spec.shell.split
	var k: int = s.pose
	var sx: float = (k % int(R.columns)) * fw
	var sy: float = floorf(k / float(R.columns)) * fh
	var o := c - Vector2(fw / 2.0, fh / 2.0)
	var gap: float = roundf(e.d.op * 18.0)
	var atlas: Texture2D = tx.atlas
	for side in [-1.0, 1.0]:
		var edge: float = cut if side < 0.0 else fw - cut
		if gap > 0.0:
			var left: float = o.x + edge + (-gap if side < 0.0 else 0.0)
			for off in [-16.0, 0.0]:
				var top: float = o.y + fh / 2.0 + off
				g.draw_rect(Rect2(left - 2.0, top, gap + 4.0, 8.0), Color8(30, 34, 41))
				g.draw_rect(Rect2(left - 2.0, top + 2.0, gap + 4.0, 2.0), Color8(136, 111, 101))
		var start: float = 0.0 if side < 0.0 else fw - cut
		g.draw_texture_rect_region(atlas, Rect2(o.x + start + side * gap, o.y, cut, fh), Rect2(sx + start, sy, cut, fh))
	g.draw_texture_rect_region(atlas, Rect2(o.x + cut, o.y, fw - 2.0 * cut, fh), Rect2(sx + cut, sy, fw - 2.0 * cut, fh))
