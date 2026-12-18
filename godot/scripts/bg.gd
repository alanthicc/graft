extends RefCounted
# The High Orbit background (HTML drawOrbit in 16b-deep-bg.js, 16b2-bio-planet.js).
# Far to near: deep space, a few twinkling stars, the infected planet (20 Blender
# steps across 200 s that crossfade as it turns and grows), the tether spine
# (28 s to 84 s, 7 cut sizes that step nearer), satellites drifting down, dust
# streaks, and close debris rushing past. Everything stays well under the bullets'
# brightness. The whole layer slides with the side pan at half speed; the tether
# and satellites a quarter more, the near debris the full pan.
# Not yet ported: the eclipse limb and settlement lights, the Ossuary wreck.

var g
var scroll := 0.0
var scroll_v := 420.0

const SKY_SPD := 1.5
const PL_N := 20
const PL_T := 200.0
const TETH_IN := 28.0
const TETH_OUT := 84.0
const TETH_NEAR := 89.0
const SAT_SLOT := 13.0
const DEB_N := 24
const DEB_SLOT := 1.1
const DEB_F := 24
# per tether step: size, copy step x, y, centre x, y (art px), from 16b4-teth-steps.js
const TETH_Z := [[0.800, -57.341, 248.371, 79.00, 136.50], [0.850, -60.925, 263.894, 84.00, 145.00],
	[0.900, -64.509, 279.418, 89.00, 153.50], [0.950, -68.092, 294.941, 94.00, 162.00],
	[1.000, -71.676, 310.464, 99.00, 171.00], [1.050, -75.260, 325.987, 104.00, 179.50],
	[1.100, -78.844, 341.511, 109.00, 188.00]]

var dust: Array = []

func _init(game) -> void:
	g = game
	var r := RandomNumberGenerator.new()
	r.seed = 77
	for i in 34:
		dust.append({"x": r.randf_range(4, 356), "y": r.randf_range(0, 640),
			"k": r.randf_range(1.1, 1.6) if i < 12 else r.randf_range(0.45, 0.7), "near": i < 12})

# the HTML's integer hash, so placements match the reference build
static func hash01(x: float) -> float:
	var m := 0xFFFFFFFF
	var n: int = int(x) & m
	n = (n ^ 61) ^ (n >> 16)
	n = (n + (n << 3)) & m
	n = n ^ (n >> 4)
	n = (n * 0x27d4eb2d) & m
	n = n ^ (n >> 15)
	return float(n) / 4294967296.0

static func pl_ease(u: float) -> float:
	u = clampf(u, 0.0, 1.0)
	return 1.0 - pow(1.0 - u, 3.0)

func tick(dt: float) -> void:
	# fast cruise, a hush eases it, the run-in surges, a boss slows it, the clear speeds off
	var st = g.stage
	var vt := 420.0
	if g.clear_t >= 0.0: vt = 520.0
	elif g.boss != null: vt = 260.0
	elif st.pop_quiet > 0.0: vt = 300.0
	elif st.stage_t >= 75.8 and st.stage_t < 89.8: vt = 470.0
	scroll_v += (vt - scroll_v) * minf(1.0, dt * (1.6 if g.boss != null else 0.55))
	scroll += scroll_v * dt

func _tex(k: String):
	return g.tex.get(k)

func _blit(k: String, x: float, y: float, a: float = 1.0, flip: bool = false) -> void:
	var tx = _tex(k)
	if tx == null: return
	var w: float = g.dims[k].w
	var h: float = g.dims[k].h
	var col := Color(1, 1, 1, a)
	if flip: g.draw_texture_rect(tx, Rect2(round(x) + w, round(y), -w, h), false, col)
	else: g.draw_texture_rect(tx, Rect2(round(x), round(y), w, h), false, col)

func draw(pan: float) -> void:
	var bt: float = g.t
	var W: float = g.W
	var H: float = g.H
	g.draw_rect(Rect2(0, 0, W, H), Color8(4, 5, 12))
	var ox: float = -roundf(pan * 0.5)
	# deep space, with mirrored copies either side for the pan
	if _tex("bio_far") != null:
		var th: float = g.dims.bio_far.h
		var y := fposmod(scroll * 0.08 * SKY_SPD, th)
		for yy in [y - th, y]:
			_blit("bio_far", ox, yy)
			_blit("bio_far", ox - W, yy, 1.0, true)
			_blit("bio_far", ox + W, yy, 1.0, true)
	# twinkle: a few stars flare and fade, behind the planet
	for i in 10:
		var ph := fmod(g.t * 0.3 + hash01(i * 5.3), 1.0)
		var a := pow(maxf(0.0, sin(ph * PI)), 4.0)
		if a < 0.05: continue
		var sx := ox + hash01(i * 9.1) * W
		var sy := fmod(hash01(i * 2.7) * H + scroll * 0.05, H)
		var c := Color(0.87, 0.91, 1.0, a)
		g.draw_rect(Rect2(round(sx) - 1, round(sy), 3, 1), c)
		g.draw_rect(Rect2(round(sx), round(sy) - 1, 1, 3), c)
	# the infected planet: neighbouring steps crossfade
	var k := clampf(bt / PL_T, 0.0, 1.0) * (PL_N - 1)
	var pi := mini(PL_N - 2, int(floor(k)))
	var pf := k - pi
	_blit("bio_pl_%02d" % pi, ox - 45, 0)
	if pf > 0.01: _blit("bio_pl_%02d" % (pi + 1), ox - 45, 0, pf)
	_mid_layers(ox, pan, bt)
	_streaks(ox)
	_near(ox, pan, bt)

func _mid_layers(ox: float, pan: float, bt: float) -> void:
	var H: float = g.H
	if _tex("bio_tz00") != null and bt > TETH_IN and bt < TETH_OUT + 5.0:
		var slide := 0.0
		if bt < TETH_IN + 5.0: slide = 1.0 - pl_ease((bt - TETH_IN) / 5.0)
		elif bt > TETH_OUT: slide = pl_ease((bt - TETH_OUT) / 5.0)
		var n := TETH_Z.size()
		var kk := clampf((bt - TETH_IN) / (TETH_NEAR - TETH_IN), 0.0, 1.0) * (n - 1)
		var zi := mini(n - 2, int(floor(kk)))
		var zf := kk - zi
		zf = 0.0 if zf < 0.7 else (zf - 0.7) / 0.3
		var len1 := Vector2(TETH_Z[4][1], TETH_Z[4][2]).length()
		var fr := fposmod(scroll * 0.22 / len1, 1.0)
		for pass_i in 2:
			var j := zi + pass_i
			var al := 1.0 if pass_i == 0 else zf
			if al <= 0.01: continue
			var z: Array = TETH_Z[j]
			var key := "bio_tz%02d" % j
			var th: float = g.dims[key].h
			var xa: float = ox - pan * 0.25 * z[0] + 70.0 - 300.0 * slide
			for c in range(-3, 4):
				var cx: float = xa + (c + fr) * z[1]
				var cy: float = H / 2.0 + (c + fr) * z[2]
				if cy - z[4] > H or cy + th - z[4] < 0.0: continue
				_blit(key, cx - z[3], cy - z[4], al)
	# satellites now and then, not on a beat
	var nx := ox - pan * 0.25
	var s0 := int(floor(bt / SAT_SLOT))
	for s in range(s0 - 1, s0 + 1):
		if s < 1 or hash01(s * 3.7) < 0.25: continue
		var key := "bio_sat%d" % int(floor(hash01(s * 1.9) * 4.0))
		if _tex(key) == null: continue
		var sw: float = g.dims[key].w
		var sh: float = g.dims[key].h
		var age := bt - s * SAT_SLOT
		var teth_up := s * SAT_SLOT > TETH_IN - 4.0 and s * SAT_SLOT < TETH_OUT + 4.0
		var x0 := (200.0 + hash01(s * 5.1) * 150.0) if teth_up else (-30.0 + hash01(s * 5.1) * 360.0)
		var y := age * 52.0 - sh
		var x := x0 + (hash01(s * 8.3) - 0.5) * 30.0 * age / SAT_SLOT
		if y > H: continue
		_blit(key, nx + x - sw / 2.0, y)

func _streaks(ox: float) -> void:
	# dust streaks between far space and the ships, so the speed reads; kept dim
	var sl := clampf((scroll_v - 60.0) / 360.0, 0.0, 1.0)
	if sl < 0.03: return
	for d in dust:
		var y: float = fposmod(d.y + scroll * d.k, g.H + 80.0) - 40.0
		var ln: float = (6.0 + 34.0 * sl if d.near else 2.0 + 8.0 * sl) * d.k
		var c := Color8(214, 196, 184) if d.near else Color8(170, 150, 190)
		c.a = (0.07 + 0.08 * sl) if d.near else (0.06 + 0.06 * sl)
		g.draw_rect(Rect2(round(ox + d.x), round(y - ln), 1, round(ln)), c)

func _near(ox: float, pan: float, bt: float) -> void:
	# close debris rushing past: one or two at a time, behind every ship and bullet
	var nx := ox - pan * 0.5
	var W: float = g.W
	var H: float = g.H
	var s0 := int(floor(bt / DEB_SLOT))
	for s in range(s0 - 4, s0 + 1):
		if s < 2 or hash01(s * 2.3 + 7.0) < 0.35: continue
		var idn := "bio_deb%02d" % int(floor(hash01(s * 4.1) * DEB_N))
		if _tex(idn) == null: continue
		var age := bt - s * DEB_SLOT
		var v := 230.0 + hash01(s * 6.7) * 170.0
		var side := hash01(s * 1.7) < 0.22
		var x: float
		var y: float
		var vx: float
		var vy: float
		if side:
			var dir := 1.0 if hash01(s * 5.9) < 0.5 else -1.0
			var a := 0.15 + hash01(s * 7.7) * 0.35
			vx = dir * v * cos(a)
			vy = v * sin(a)
			x = (-100.0 if dir > 0.0 else W + 100.0) + vx * age
			y = -40.0 + hash01(s * 9.3) * 360.0 + vy * age
		else:
			var a2 := (hash01(s * 5.9) - 0.5) * 1.4
			vx = v * sin(a2)
			vy = v * cos(a2)
			x = -60.0 + hash01(s * 9.3) * 480.0 - vx * 0.6 + vx * age
			y = -60.0 + vy * age
		if y > H + 80.0 or x < -200.0 or x > W + 200.0: continue
		var tumbles := _tex(idn + "r1") != null
		var spin := 0.0
		if tumbles and hash01(s * 8.1) >= 0.2:
			spin = (-1.0 if hash01(s * 3.9) < 0.5 else 1.0) * (0.25 + hash01(s * 6.1) * 0.4)
		var fi := 0
		if tumbles: fi = posmod(int(floor((hash01(s * 2.9) + spin * age) * DEB_F)), DEB_F)
		var key := idn + ("r%d" % fi if fi > 0 else "")
		if _tex(key) == null: key = idn
		var w: float = g.dims[key].w
		var h: float = g.dims[key].h
		_blit(key, nx + x - w / 2.0, y - h / 2.0, 1.0, hash01(s * 3.3) >= 0.5)
