extends RefCounted
# Boss target marks (HTML 11a9b-bio-reticle.js, Pat Dec 13/14): when a boss part becomes shootable a diamond
# mark swoops in from the nearest screen edge on a curve, spinning down and shrinking, then snaps shut onto
# the part with a tick. It idle-spins slowly so it never sits static, pinches in and goes white while the
# part takes hits, and bursts into cyan shards when the part breaks. Bold with a dark under-stroke so it
# holds over busy boss art (Pat's Dec 18 play note: too thin, easily lost). Dec 18 evening: Pat approved
# Gemini v2 chevron art (dark blue-gunmetal, chunky tick, no bone); bio_reticle.png is 24 pre-rotated
# frames of that one piece (15-degree steps, 64px cells, piece 44px), glow is code-side and pulses on
# lock/hit. Line chevrons stay as fallback until the sheet lands. Drawn with the player's shots, under
# enemy bullets (game.gd calls draw() there). Registering calls live in the family files via g.mark/mark_foe.

const FLY := 0.62
const CYAN := Color8(95, 220, 255)
const HOT := Color8(244, 255, 255)

var g
var list: Array = []

func _init(game) -> void:
	g = game

# get(): {x, y, r, live, hit, ready, broke} for the part right now, as bioMark in the HTML
func add(get: Callable, delay: float = 0.0) -> void:
	var n := 0
	for m in list: if not m.gone: n += 1
	list.append({"get": get, "d": delay + 0.14 * (n % 6), "a": -1.0, "sx": 0.0, "sy": 0.0, "cx": 0.0, "cy": 0.0,
		"x": 0.0, "y": 0.0, "rot": 0.0, "lock": 0.0, "gone": false, "burst": false, "st": {}})

func clear() -> void:
	list.clear()

func tick(dt: float) -> void:
	for i in range(list.size() - 1, -1, -1):
		var m: Dictionary = list[i]
		var s: Dictionary = m.get.call()
		m.st = s
		if s.is_empty() or not s.live:
			if m.a >= 1.0 and not m.burst and not s.is_empty() and s.get("broke", false):
				m.burst = true
				g.spark(m.x, m.y, 10, CYAN, 120.0)
			list.remove_at(i)
			continue
		if m.a < 0.0:   # waiting: for its stagger, and until the part can be hurt
			if not s.ready: continue
			m.d -= dt
			if m.d > 0.0: continue
			m.a = 0.0
			m.sx = -24.0 if s.x < g.W / 2.0 else g.W + 24.0
			m.sy = maxf(-20.0, s.y - 90.0 - randf() * 40.0)
			m.cx = (m.sx + s.x) / 2.0 + (-30.0 if s.x < g.W / 2.0 else 30.0)
			m.cy = minf(m.sy, s.y) - 110.0
		if m.a < 1.0:
			m.a = minf(1.0, m.a + dt / FLY)
			if m.a >= 1.0:
				m.lock = 1.0
				if g.sfx != null: g.sfx.play("bio_coin", 0.25, 0.0, 2.2, 30)   # the lock tick
		else:
			m.lock = maxf(0.0, m.lock - dt * 6.0)
			m.rot += dt * 0.35   # idle-spin (Pat, Dec 14): the mark never sits static

func _pos(m: Dictionary, s: Dictionary, a: float) -> Vector2:
	var u := 1.0 - pow(1.0 - a, 3.0)
	var v := 1.0 - u
	return Vector2(v * v * m.sx + 2.0 * v * u * m.cx + u * u * s.x,
		v * v * m.sy + 2.0 * v * u * m.cy + u * u * s.y)

func draw() -> void:
	for i in list.size():
		var m: Dictionary = list[i]
		var s: Dictionary = m.st
		if s.is_empty() or not s.live or m.a < 0.0: continue
		if m.a < 1.0:
			var v := pow(1.0 - m.a, 3.0)
			for trail in [[0.06, 0.25], [0.12, 0.12]]:
				var a2: float = maxf(0.0, m.a - trail[0] / FLY)
				var v2 := pow(1.0 - a2, 3.0)
				_shape(_pos(m, s, a2), s.r, 1.0 + 1.6 * v2, v2 * 2.6 * PI, 8.0, minf(1.0, m.a * 3.0) * trail[1] * 0.9, false)
			var p := _pos(m, s, m.a)
			m.x = p.x; m.y = p.y
			_shape(p, s.r, 1.0 + 1.6 * v, v * 2.6 * PI, 8.0, minf(1.0, m.a * 3.0) * 0.9, false)
		else:
			m.x = s.x; m.y = s.y
			var open: float = 8.0 * m.lock - (2.0 if s.hit else 0.0) + 0.8 * sin(g.t * 4.0 + i)
			_shape(Vector2(s.x, s.y), s.r, 1.0, m.rot, open, 1.0, s.hit or m.lock > 0.5)
			if m.lock > 0.0: g.glow(Vector2(s.x, s.y), s.r + 18.0, Color(0.63, 0.94, 1.0, 0.35 * m.lock))

# four chevrons on a diamond just outside the part, each with a tick pointing in. Art frames when the
# sheet is present, bold line chevrons as fallback; either way it reads on pale armour and dark sky
func _shape(c: Vector2, r: float, sc: float, rot: float, open: float, alpha: float, hot: bool) -> void:
	if alpha <= 0.01: return
	if g.tex.has("bio_reticle"):
		var d0 := (r + 18.0 + open) * sc
		var pulse := 0.75 + 0.25 * sin(g.t * 5.0)
		for q in 4:
			var a := rot + q * PI / 2.0
			var pc := c + Vector2(sin(a), cos(a)) * d0
			# code-side cyan glow behind the piece, stronger on lock/hit (hot), breathing otherwise
			g.glow(pc, 27.0 * sc, Color(0.25, 0.75, 1.0, alpha * (0.34 if hot else 0.17 * pulse)))
			var idx := posmod(int(round((PI - a) / (PI / 12.0))), 24)
			var cell := Vector2(idx % 6, idx / 6) * 64.0
			var size := 64.0 * sc
			var tl := Vector2(round(pc.x - size / 2.0), round(pc.y - size / 2.0))
			var mod := Color(1.55, 1.55, 1.55, alpha) if hot else Color(1, 1, 1, alpha)
			g.draw_texture_rect_region(g.tex["bio_reticle"], Rect2(tl, Vector2(size, size)), Rect2(cell, Vector2(64, 64)), mod)
		return
	var d := (r + 16.0 + open) * sc
	var l := 11.0 * sc
	var col := Color(HOT if hot else CYAN, alpha)
	var under := Color(0.02, 0.05, 0.08, alpha * 0.85)
	for q in 4:
		var a := rot + q * PI / 2.0
		var tip := c + Vector2(sin(a), cos(a)) * d
		var side := Vector2(cos(a), -sin(a))
		var back := Vector2(sin(a), cos(a)) * (l * 0.7071)
		var segs := [[tip - side * l * 0.7071 - back, tip], [tip, tip + side * l * 0.7071 - back],
			[tip - Vector2(sin(a), cos(a)) * (l + 3.0), tip - Vector2(sin(a), cos(a)) * (l - 2.0)]]
		for seg in segs: g.draw_line(seg[0], seg[1], under, 5.0)
		for seg in segs: g.draw_line(seg[0], seg[1], col, 3.0)
