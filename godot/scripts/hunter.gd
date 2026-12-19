extends RefCounted
# The Hunter's details, ported from the HTML build (17d-hunter.js with its rig data 17c*): Blender bank frames for
# every Focus pose (-45..45 in 15s), the two singed sash tails as verlet ropes drawn from baked slices pre-made at
# 15-degree steps (nearest pixels, no free rotation), the lopsided trinket chain on a verlet rope, engines that
# react, the muzzle flash in the prongs, the heart pulse along the wine seams, the Focus seam up the closed spear,
# the ring-lock sweep, the Overgrowth-ready aura and motes, the graft pearls on their gyroscope bands, and the torn
# sash and cloth scraps when the ship is lost. All of it draws under the enemy bullets (bullets stay brightest).
# Effects use their own RNG, so bot runs are unchanged by anything here.

var g                                  # the game
var rig: Dictionary = {}
var rng := RandomNumberGenerator.new()
var dt_last := 0.0
var x0 := 0.0
var y0 := 0.0
var vx0 := 0.0
var vx := 0.0
var ax := 0.0
var bank0 := 0.0
var bank_imp := 0.0
var fwd := 0.0
var side := 0.0
var fire_t := -9.0
var vol := 0
var lock_t := -9.0
var foc_t := -9.0
var k0 := 0.0
var locks: Array = []                  # {ri, t0}
var motes: Array = []
var rags: Array = []
var ring_full := [false, false, false]
var born := {}                         # pearl landing time by ring*100+slot

# Motion v2 (HO-04 in #17, Pat "Start it" Dec 19): cosmetic only, the hitbox and controls are untouched. Off until
# Pat picks it from the proof (--motion=new turns it on):
#  - the bank rides a light spring, so a hard reversal swings through and settles instead of easing over;
#  - the outer engine burns longer than the inner one in a bank, and flares on a reversal;
#  - the sash and charms whip harder on a reversal;
#  - Focus closes crisply (0.12 s) and the ship settles: the chain and sash jolt, the engines flare.
var motion2 := false
var vbank := 0.0                       # the drawn bank, -1..1
var vbank_v := 0.0
var vfold := 0.0                       # the drawn Focus fold, 0..1
var flare := [0.0, 0.0]                # left, right engine flare left (seconds)
var side_sign := 0
const BK_K := 260.0                    # spring stiffness and damping (about 8% overshoot)
const BK_D := 17.7

# ---------------------------------------------------------------- colours
const BR := [Color8(0x84, 0x62, 0x3a), Color8(0x5c, 0x44, 0x28)]
const DK := Color8(0x2e, 0x22, 0x16)
const CHARM := {
	"tooth": [[0, 0, "ece4d0"], [1, 0, "ece4d0"], [0, 1, "ece4d0"], [1, 1, "bcae90"], [0, 2, "c8bca0"], [1, 2, "968a70"], [0, 3, "968a70"]],
	"ring": [[-1, 0, "967040"], [0, 0, "b08854"], [1, 0, "967040"], [-1, 1, "765630"], [1, 1, "765630"], [-1, 2, "563e22"], [0, 2, "563e22"], [1, 2, "563e22"]],
	"bead": [[0, 0, "c85664"], [1, 0, "96283a"], [0, 1, "96283a"], [1, 1, "601624"]],
	"pod": [[0, 0, "e2dac4"], [-1, 1, "e2dac4"], [0, 1, "96283a"], [1, 1, "c8bca0"], [-1, 2, "c8bca0"], [0, 2, "781e2e"], [1, 2, "aa9e82"], [0, 3, "968a70"]]}
const CH := [[4, "bead", 2], [6, "tooth", 4], [8, "ring", 3], [10, "pod", 6], [12, "bead", 3]]
const CH_N := 15
const FL := [Color8(0xe8, 0xff, 0xfe), Color8(0x9f, 0xf0, 0xf2), Color8(0x3f, 0xc8, 0xcc), Color8(0x23, 0x7a, 0x76)]
const MZ := [Color8(0xff, 0xff, 0xff), Color8(0xf4, 0xff, 0xfa), Color8(0x7d, 0xff, 0xc8), Color8(0x5c, 0xf0, 0xb0), Color8(0x2f, 0xb6, 0x7c)]
const PL := [Color8(0x1e, 0x6f, 0x96), Color8(0x2f, 0xb0, 0xe0), Color8(0x5f, 0xdc, 0xff)]
const LK := [Color8(0xff, 0xff, 0xff), Color8(0xc8, 0xf6, 0xff), Color8(0x5f, 0xdc, 0xff), Color8(0x2f, 0xb0, 0xe0), Color8(0x1e, 0x6f, 0x96)]
const EMB := [Color8(0xff, 0xf0, 0xc8), Color8(0xff, 0xb3, 0x47), Color8(0xe0, 0x58, 0x2a), Color8(0x7a, 0x2a, 0x1e)]
const CLOTH := [Color8(0x0c, 0x0e, 0x12), Color8(0x25, 0x23, 0x2a), Color8(0x3f, 0x2b, 0x39), Color8(0x3c, 0x33, 0x3b)]
const CYAN := Color8(0x5f, 0xdc, 0xff)
const MINT_G := Color8(0x4a, 0xde, 0x80)

# ---------------------------------------------------------------- pearls (the graft display, HTML v12)
const P_U := [[0.5, -0.866, 0.0], [1.0, 0.0, 0.0], [0.5, 0.866, 0.0]]
const P_V := [[0.364, 0.21, 0.908], [0.0, 0.42, 0.908], [-0.364, 0.21, 0.908]]
const P_DRIFT := [0.45, -0.36, 0.28]
var globe: Texture2D
var film: Texture2D
var film_ready: Texture2D

func _init(game) -> void:
	g = game
	rng.seed = 4242
	var f := FileAccess.open("res://data/hunter_rig.json", FileAccess.READ)
	if f: rig = JSON.parse_string(f.get_as_text())
	globe = _radial([[0.0, Color(1.0, 0.957, 0.973, 1.0)], [0.35, Color(1.0, 0.498, 0.69, 0.55)], [1.0, Color(1.0, 0.498, 0.69, 0.0)]])
	film = _radial([[0.0, Color(0.29, 0.87, 0.5, 0.8)], [1.0, Color(0.29, 0.87, 0.5, 0.0)]])
	_bake("hv_tl")                     # bake the sash slices at load, not mid-run
	_bake("hv_tr")
	film_ready = _radial([[0.0, Color(0.37, 0.86, 1.0, 0.9)], [1.0, Color(0.37, 0.86, 1.0, 0.0)]])

func _radial(stops: Array) -> Texture2D:
	var gr := Gradient.new()
	gr.offsets = PackedFloat32Array(stops.map(func(s): return s[0]))
	gr.colors = PackedColorArray(stops.map(func(s): return s[1]))
	var tx := GradientTexture2D.new()
	tx.gradient = gr
	tx.fill = GradientTexture2D.FILL_RADIAL
	tx.fill_from = Vector2(0.5, 0.5)
	tx.fill_to = Vector2(1.0, 0.5)
	tx.width = 32
	tx.height = 32
	return tx

func reset() -> void:
	locks.clear(); motes.clear(); rags.clear(); sash.clear(); born.clear()
	chain = []
	ring_full = [false, false, false]
	fire_t = -9.0
	lock_t = -9.0
	foc_t = -9.0

func ok() -> bool:
	return g.tex.has("hb0_p0") and not rig.is_empty()

static func jr(x: float) -> float:
	return floor(x + 0.5)            # JS Math.round

func bank_v() -> float:
	return vbank if motion2 else g.bank

func fold() -> float:
	return vfold if motion2 else g.hvk

# the hinged-wing frames (Dec 19, Pat "Fold it in") come every 7.5 degrees; 7.5 is written 7_5 in names and rig keys
func bank_deg() -> float:
	return jr(clampf(bank_v(), -1.0, 1.0) * 6.0) * 7.5

static func deg_s(a: float) -> String:
	var b := absf(a)
	return str(int(b)) if b == floor(b) else "%d_5" % int(b)

# the victory corkscrew rolls through the HTML's roll frames (hr_*, every 15 degrees); 0 when not rolling
func roll_k() -> int:
	if g.victory.is_empty(): return 0
	var r: float = g.victory.get("roll", 0.0)
	if r == 0.0: return 0
	var d := fposmod(rad_to_deg(r) + 180.0, 360.0) - 180.0
	var k := int(jr(d / 15.0)) * 15
	return 180 if k == -180 else k

func key() -> String:
	var rk := roll_k()
	if rk != 0: return "hr_%s%d" % ["m" if rk < 0 else "p", absi(rk)]
	var a := bank_deg()
	return "hb%d_%s%s" % [int(jr(fold() * 3.0)), "m" if a < 0 else "p", deg_s(a)]

func rg() -> Dictionary:
	var rk := roll_k()
	if rk != 0 and rig.roll.has(str(rk)): return rig.roll[str(rk)]
	var a := bank_deg()
	return rig.bank[("-" if a < 0 else "") + deg_s(a)]

func heart_beat() -> float:
	var rate := 1.0 + clampf(g.heat, 0.0, 1.0) * 1.2
	var ph := fmod(g.t * rate, 1.0)
	var b1 := exp(-pow(ph / 0.09, 2.0))
	var b2 := exp(-pow(fmod(ph - 0.16 + 1.0, 1.0) / 0.07, 2.0))
	return clampf(b1 + 0.55 * b2, 0.0, 1.0)

func og_ready() -> bool:
	return g.plate_count() == 36 and g.full_t >= g.OVERGROW_HOLD

# ---------------------------------------------------------------- events from the game
func fired() -> void:
	fire_t = g.t
	vol += 1

func ring_lock(ri: int) -> void:
	locks.append({"ri": ri, "t0": g.t})
	if locks.size() > 3: locks.pop_front()
	lock_t = g.t

func rip() -> void:
	# the hurt reaction: both sash tails tear free and burn up as they fall, cloth scraps flutter down
	if not g.tex.has("hv_tl") or rig.is_empty(): return
	var r0: Dictionary = rig.bank["0"]
	for e in [["hv_tl", r0.tl, rig.tail.l, -1.0], ["hv_tr", r0.tr, rig.tail.r, 1.0]]:
		rags.append({"k": e[0], "x": g.pos.x + e[1][0] + e[2][0], "y": g.pos.y + e[1][1] + e[2][1], "vx": e[3] * rng.randf_range(30, 55),
			"vy": rng.randf_range(-40, -15), "t": 0.0, "life": 1.5, "ph": rng.randf_range(0, 6), "w": 0, "c": CLOTH[0]})
	for i in 12:
		var a := rng.randf() * TAU
		var v := rng.randf_range(40, 120)
		rags.append({"k": "", "x": g.pos.x + rng.randf_range(-8, 8), "y": g.pos.y + rng.randf_range(4, 26), "vx": cos(a) * v, "vy": sin(a) * v - 30.0,
			"t": 0.0, "life": rng.randf_range(0.7, 1.3), "ph": rng.randf_range(0, 6), "w": 2 + i % 3, "c": CLOTH[1 + i % 3]})
	sash.clear()
	chain = []

# ---------------------------------------------------------------- tick (on the game clock)
func tick(dt: float) -> void:
	_tick_rags(dt)
	for ri in 3:
		var full := true
		for gg in g.rings[ri]:
			if gg == null or gg.fly > 0.0: full = false
		if full and not ring_full[ri] and g.alive: ring_lock(ri)
		ring_full[ri] = full
		for si in g.RING_N[ri]:
			var gg = g.rings[ri][si]
			var id: int = ri * 100 + si
			if gg != null and gg.fly <= 0.0:
				if not born.has(id): born[id] = g.t
			else: born.erase(id)
	if not g.alive or not ok() or dt <= 0.0:
		x0 = g.pos.x
		y0 = g.pos.y
		return
	vx = clampf((g.pos.x - x0) / dt, -600, 600)
	ax = clampf((vx - vx0) / dt, -3000, 3000)
	var vy := clampf((g.pos.y - y0) / dt, -600, 600)
	x0 = g.pos.x
	y0 = g.pos.y
	vx0 = vx
	if motion2: _motion2(dt)
	bank_imp = (bank_v() - bank0) / dt
	bank0 = bank_v()
	var e := minf(1.0, dt * 12.0)
	fwd += (clampf(-vy / 260.0, -1, 1) - fwd) * e
	side += (clampf(vx / 260.0, -1, 1) - side) * e
	var r: Dictionary = rg()
	_chain_step(r.cl, r.cr, ax / 2.0, dt / 2.0)
	_chain_step(r.cl, r.cr, ax / 2.0, dt / 2.0)
	_sash_step("hv_tl", r.tl, rig.tail.l, 0.0, dt)
	_sash_step("hv_tr", r.tr, rig.tail.r, 1.9, dt)
	if fold() >= 1.0 and k0 < 1.0:
		foc_t = g.t
		if motion2: _settle()
	k0 = fold()
	if og_ready() and g.mode == "play":
		if rng.randf() < 0.95:
			var sd := -1.0 if rng.randf() < 0.5 else 1.0
			var u := rng.randf()
			motes.append({"x": sd * (8 + u * 40), "y": 2 + u * 24, "vx": sd * (4 + rng.randf() * 8), "vy": -(14 + rng.randf() * 16), "a": 0.0, "i": motes.size()})
	for m in motes:
		m.a += dt
		m.x += m.vx * dt
		m.y += m.vy * dt
	motes = motes.filter(func(m): return m.a <= 1.3)
	if motes.size() > 110: motes = motes.slice(motes.size() - 110)

# ---------------------------------------------------------------- trinket chain
var chain: Array = []
var chain_q: Array = []
var charms: Array = []
var chain_len := 0.0

func _chain_init(A: Array, B: Array) -> void:
	chain = []
	for i in CH_N:
		var u := float(i) / (CH_N - 1)
		chain.append(Vector2(A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u + 4.0 * sin(PI * u)))
	chain_q = chain.duplicate()
	chain_len = 1.45 * Vector2(B[0] - A[0], B[1] - A[1]).length() / (CH_N - 1)
	charms = []
	for c in CH:
		var p := Vector2(chain[c[0]].x, chain[c[0]].y + c[2])
		charms.append([p, p])

func _chain_step(A: Array, B: Array, axx: float, dt: float) -> void:
	var pa := Vector2(A[0], A[1])
	var pb := Vector2(B[0], B[1])
	if chain.is_empty() or chain[0].distance_to(pa) > 12.0: _chain_init(A, B)
	var gv := Vector2((-0.55 if motion2 else -0.35) * axx, 60.0)
	var d2 := dt * dt
	for i in CH_N:
		var p: Vector2 = chain[i]
		var v: Vector2 = (p - chain_q[i]) * 0.96
		chain_q[i] = p
		chain[i] = p + v + gv * d2
	for it in 12:
		chain[0] = pa
		chain[CH_N - 1] = pb
		for i in CH_N - 1:
			var a: Vector2 = chain[i]
			var b: Vector2 = chain[i + 1]
			var dv := b - a
			var L := dv.length() + 1e-6
			var k := (L - chain_len) / L * 0.5
			if i > 0: chain[i] = a + dv * k
			if i + 1 < CH_N - 1: chain[i + 1] = b - dv * k
	chain[0] = pa
	chain[CH_N - 1] = pb
	for j in CH.size():
		var c: Array = charms[j]
		var p: Vector2 = c[0]
		var v: Vector2 = (p - c[1]) * 0.93
		c[1] = p
		p += v + gv * d2
		var h: Vector2 = chain[CH[j][0]]
		var dv := p - h
		c[0] = h + dv / (dv.length() + 1e-6) * CH[j][2]

func _line(X: float, Y: float, a: Vector2, b: Vector2, col, dy: float, alt: Array) -> void:
	var n := int(maxf(maxf(absf(b.x - a.x), absf(b.y - a.y)), 1.0))
	for j in n + 1:
		var c: Color = col if col != null else BR[alt[0] % 2]
		if col == null: alt[0] += 1
		g.draw_rect(Rect2(X + jr(a.x + (b.x - a.x) * j / n), Y + jr(a.y + (b.y - a.y) * j / n) + dy, 1, 1), c)

func _chain_draw(X: float, Y: float) -> void:
	if chain.is_empty(): return
	var P := []
	for q in chain: P.append(Vector2(jr(q.x), jr(q.y)))
	var alt := [0]
	for i in CH_N - 1: _line(X, Y, P[i], P[i + 1], DK, 1.0, alt)
	for i in CH_N - 1: _line(X, Y, P[i], P[i + 1], null, 0.0, alt)
	for j in CH.size():
		var p0: Vector2 = P[CH[j][0]]
		var p1 := Vector2(jr(charms[j][0].x), jr(charms[j][0].y))
		var n := int(maxf(maxf(absf(p1.x - p0.x), absf(p1.y - p0.y)), 1.0))
		for k in range(1, n): g.draw_rect(Rect2(X + jr(p0.x + (p1.x - p0.x) * k / n), Y + jr(p0.y + (p1.y - p0.y) * k / n), 1, 1), BR[1])
		for px in CHARM[CH[j][1]]: g.draw_rect(Rect2(X + p1.x + px[0], Y + p1.y + px[1], 1, 1), Color(px[2]))

# ---------------------------------------------------------------- sash tails
const EXT := 40                        # the 2x sash Pat picked
const CUT := 33
const BODY := [24, 33]
const SEG := 6
var bakes := {}                         # k -> {w, H, seg, slices: [{angle: [tex, ax, ay]}]}
var sash := {}                          # k -> {p: [], q: []}

func _bake(k: String):
	if bakes.has(k): return bakes[k]
	bakes[k] = null
	if not g.tex.has(k): return null
	var src: Image = g.tex[k].get_image()
	if src == null: return null
	src = src.duplicate()
	if src.is_compressed(): src.decompress()
	src.convert(Image.FORMAT_RGBA8)
	var w := src.get_width()
	var h := src.get_height()
	var sp := []
	for r in h:
		var a := -1
		var b := -1
		for x in w:
			if src.get_pixel(x, r).a > 0.5:
				if a < 0: a = x
				b = x
		sp.append([a, b])
	var H := h + EXT
	var flat := Image.create(w, H, false, Image.FORMAT_RGBA8)
	var put := func(dx: int, dy: int, sx: int, sy: int):
		if dx < 0 or dx >= w or dy < 0 or dy >= H: return
		var c := src.get_pixel(sx, sy)
		if c.a > 0.0: flat.set_pixel(dx, dy, c)
	for r in CUT:
		for x in w: put.call(x, r, x, r)
	var a0: int = sp[CUT - 1][0]
	var b0: int = sp[CUT - 1][1]
	var a1: int = sp[BODY[0]][0]
	var b1: int = sp[BODY[0]][1]
	var c0 := (a0 + b0) / 2.0
	var drift := ((a0 + b0) - (a1 + b1)) / 2.0 / (CUT - 1 - BODY[0])
	var w0 := b0 - a0 + 1
	var ea: int = sp[CUT][0]
	var eb: int = sp[CUT][1]
	var we := maxi(2, eb - ea + 1)
	var n: int = BODY[1] - BODY[0]
	for j in EXT:
		var u := float(j) / EXT
		var q := (j >> 1) % (2 * n - 2)
		var sr: int = BODY[0] + (q if q < n else 2 * n - 2 - q)
		var sa: int = sp[sr][0]
		var sb: int = sp[sr][1]
		if sa < 0: continue
		var ww := maxi(we, int(jr(w0 + (we - w0) * u)))
		var sw := sb - sa + 1
		var cx := c0 + drift * j * (1.0 - 0.5 * u)
		var xs := int(jr(cx - ww / 2.0 + 0.5))
		for i in ww:
			if (i == 0 or i == ww - 1) and ((j * 13 + i * 7 + (0 if k == "hv_tl" else 5)) % 11) < 3.0 * u: continue
			put.call(xs + i, CUT + j, sa + mini(sw - 1, int(floor(float(i) * sw / ww))), sr)
	var ce := c0 + drift * EXT * 0.5
	var sh := int(jr(ce - (ea + eb) / 2.0))
	for r in range(CUT, h):
		for x in w: put.call(x + sh, EXT + r, x, r)
	# greyer at the root, browning only toward the tips (Pat, Dec 14)
	for y in H:
		var u := float(y) / maxf(1.0, H - 1)
		var gm := 0.65 * maxf(0.0, 1.0 - u / 0.65)
		if gm <= 0.0: break
		for x in w:
			var c := flat.get_pixel(x, y)
			if c.a < 0.03: continue
			var lum := 0.299 * c.r + 0.587 * c.g + 0.114 * c.b
			flat.set_pixel(x, y, Color(c.r + (lum - c.r) * gm, c.g + (lum - c.g) * gm, c.b + (lum - c.b) * gm, c.a))
	var seg := float(H) / SEG
	var slices := []
	for i in SEG:
		var ya := int(floor(i * seg))
		var yb := mini(H, int(ceil((i + 1) * seg)) + (3 if i < SEG - 1 else 0))
		var cx := w / 2.0
		var vars := {}
		for ang in range(-75, 76, 15):
			var th := deg_to_rad(ang)
			var c := cos(th)
			var s := sin(th)
			var mnx := 1e9
			var mny := 1e9
			var mxx := -1e9
			var mxy := -1e9
			for pp in [[0, ya], [w, ya], [0, yb], [w, yb]]:
				var dx: float = pp[0] - cx
				var dy: float = pp[1] - ya
				var rx := dx * c + dy * s
				var ry := -dx * s + dy * c
				mnx = minf(mnx, rx); mxx = maxf(mxx, rx); mny = minf(mny, ry); mxy = maxf(mxy, ry)
			var vw := int(ceil(mxx - mnx)) + 1
			var vh := int(ceil(mxy - mny)) + 1
			var out := Image.create(vw, vh, false, Image.FORMAT_RGBA8)
			for y in vh:
				for x in vw:
					var rx := x + mnx
					var ry := y + mny
					var sx := int(jr(cx + rx * c - ry * s))
					var sy := int(jr(ya + rx * s + ry * c))
					if sx < 0 or sx >= w or sy < ya or sy >= yb: continue
					var col := flat.get_pixel(sx, sy)
					if col.a < 0.03: continue
					out.set_pixel(x, y, col)
			vars[ang] = [ImageTexture.create_from_image(out), -mnx, -mny]
		slices.append(vars)
	bakes[k] = {"w": w, "H": H, "seg": seg, "slices": slices, "flat": ImageTexture.create_from_image(flat), "h": h}
	return bakes[k]

func _sash_step(k: String, root: Array, off: Array, ph: float, dt: float) -> void:
	var bake = _bake(k)
	if bake == null: return
	var pin := Vector2(root[0] + off[0] + bake.w / 2.0, root[1] + off[1])
	var st: Dictionary = sash.get(k, {})
	if st.is_empty() or st.p[0].distance_to(pin) > 14.0:
		st = {"p": [], "q": []}
		for i in SEG + 1: st.p.append(pin + Vector2(0, i * bake.seg))
		st.q = st.p.duplicate()
		sash[k] = st
	for sub in 2:
		var hh := dt / 2.0
		var damp := exp(-2.4 * hh)
		for i in range(1, SEG + 1):
			var u := float(i) / SEG
			var p: Vector2 = st.p[i]
			var q: Vector2 = st.q[i]
			var whip := (90.0 if motion2 else 60.0) * u
			var gx := clampf(-ax * 0.18, -320, 320) - vx * 0.45 - clampf(bank_imp, -3, 3) * whip + sin(g.t * TAU * 2.6 - 5.5 * u + ph) * 55.0 * u
			var gy := 300.0
			st.q[i] = p
			st.p[i] = p + (p - q) * damp + Vector2(gx, gy) * hh * hh
		for it in 3:
			st.p[0] = pin
			for i in SEG:
				var a: Vector2 = st.p[i]
				var b: Vector2 = st.p[i + 1]
				var dv := b - a
				var L := dv.length() + 1e-6
				var kk: float = (L - bake.seg) / L
				if i == 0: st.p[i + 1] = b - dv * kk
				else:
					st.p[i] = a + dv * kk * 0.5
					st.p[i + 1] = b - dv * kk * 0.5
		st.p[0] = pin

func _sash_draw(k: String, X: float, Y: float) -> void:
	var bake = _bake(k)
	if bake == null or not sash.has(k): return
	var st: Dictionary = sash[k]
	for i in range(SEG - 1, -1, -1):
		var a: Vector2 = st.p[i]
		var b: Vector2 = st.p[i + 1]
		var step := clampi(int(jr(rad_to_deg(atan2(b.x - a.x, b.y - a.y)) / 15.0)) * 15, -75, 75)
		var v: Array = bake.slices[i][step]
		g.draw_texture(v[0], Vector2(jr(X + a.x - v[1]), jr(Y + a.y - v[2])))

# ---------------------------------------------------------------- engines, muzzle, pulse, spear, lock
func _engines(X: float, Y: float, r: Dictionary) -> void:
	var foc: float = fold()
	var base := 12.0 - 3.5 * foc + (8.5 if fwd > 0.0 else 6.0) * fwd
	var asym := 5.0 if motion2 else 2.5
	var flick := (int(floor(g.t * 24.0)) % 3) - 1
	for e in [[r.nl, -1.0], [r.nr, 1.0]]:
		var nz: Array = e[0]
		var sd: float = e[1]
		var fl: float = flare[0 if sd < 0 else 1] if motion2 else 0.0
		var L := maxi(3, int(jr(base - asym * sd * side + flick * (1 if sd < 0 else -1) + fl * 26.0)))
		var hot := 2 if fwd > 0.25 or fl > 0.05 else (1 if fwd > -0.3 else 0)
		var xa := X + jr(nz[0])
		var ya := Y + jr(nz[1])
		for rr in L:
			var u := float(rr) / L
			var dx := jr(-side * 3.0 * u * u)
			var w := 5 if u < 0.55 else (3 if u < 0.85 else 1)
			var x := xa - 2 + dx + (5 - w) / 2
			if w == 5:
				g.draw_rect(Rect2(x, ya + rr, 1, 1), FL[3])
				g.draw_rect(Rect2(x + 4, ya + rr, 1, 1), FL[3])
				g.draw_rect(Rect2(x + 1, ya + rr, 3, 1), FL[0] if rr < hot else (FL[1] if rr < hot + 2 and foc < 0.5 else FL[2]))
			else:
				g.draw_rect(Rect2(x, ya + rr, w, 1), FL[1] if w == 3 and rr < hot else FL[2 if w == 3 else 3])

func _muzzle(X: float, Y: float, k: String) -> void:
	var age: float = g.t - fire_t
	if age < 0.0 or age >= 0.066 or not rig.tips.has(k): return
	var st := 0 if age < 0.022 else (1 if age < 0.044 else 2)
	var T: Array = rig.tips[k]
	var one := T.size() < 2
	var big := 1 if one and fold() > 0.5 else 0
	var v := vol % 2
	for i in T.size():
		var tp: Array = T[i]
		var x := X + jr(tp[0] - 0.5)
		var y := Y + jr(tp[1])
		if st == 0:
			var R := 3 + big
			for j in range(-R, R + 1):
				var hw := R - absi(j)
				g.draw_rect(Rect2(x - hw, y - 2 + j, 2 * hw + 1, 1), Color(MZ[3], 0.24))
		var spk: int = maxi(1, [5 + 2 * big + v, 3 + big, 1][st])
		for j in spk:
			var c: Color = MZ[st] if j < [2, 1, 0][st] else MZ[2 + mini(2, st + (1 if j > spk - 2 else 0))]
			g.draw_rect(Rect2(x, y - 1 - j, 1, 1), c)
		g.draw_rect(Rect2(x, y, 1, 1), MZ[st + 1])
		var sides := [-1, 1] if one else [1 if i else -1]
		for sd in sides:
			var nn: int = maxi(0, [3 + big - v, 2, 1][st])
			for j in range(1, nn + 1): g.draw_rect(Rect2(x + sd * j, y - 1 - floor(j * 1.5), 1, 1), MZ[mini(4, 2 + st + (1 if j > 1 else 0))])
			if st == 0: g.draw_rect(Rect2(x + sd, y, 1, 1), MZ[2])

func _pulse(X: float, Y: float, k: String) -> void:
	if not rig.seam.has(k): return
	var S: Array = rig.seam[k]
	var ht := clampf(g.heat, 0.0, 1.0)
	var rate := 1.0 + ht * 1.2
	var ph := fmod(g.t * rate, 1.0)
	var n: int = g.plate_count()
	var reach := 22.0 + 14.0 * minf(1.0, n / 30.0)
	var gain := 1.0 + 0.25 * ht + 0.15 * minf(1.0, n / 30.0)
	var spd := 110.0 + 50.0 * ht
	var waves := []
	for wv in [[ph / rate, 1.0], [fmod(ph - 0.16 + 1.0, 1.0) / rate, 0.6]]:
		var f: float = wv[0] * spd
		if f < reach + 4.0: waves.append([f, wv[1]])
	var lk: float = g.t - lock_t
	var rch := reach
	if lk >= 0.0 and lk < 0.4:
		rch = 44.0
		waves.append([lk * 150.0, 1.8])
	var hb := heart_beat()
	if hb > 0.05:
		var R := 7 + int(jr(3 * hb))
		for j in range(-R, R + 1):
			var hw := R - absi(j)
			g.draw_rect(Rect2(X - hw, Y + j, 2 * hw + 1, 1), Color(PL[1], 0.42 * hb))
	if waves.is_empty(): return
	for i in range(0, S.size(), 3):
		var d: float = S[i + 2]
		var b := 0.0
		for wv in waves:
			var lim := rch if wv[1] > 1.5 else reach
			var z: float = (d - wv[0]) / 4.5
			if z > -2.5 and z < 2.5 and d <= lim: b = maxf(b, wv[1] * exp(-z * z) * (1.0 - 0.4 * d / lim))
		b *= gain
		if b < 0.18: continue
		var x: float = X + S[i]
		var y: float = Y + S[i + 1]
		g.draw_rect(Rect2(x, y, 1, 1), PL[2] if b > 0.66 else (PL[1] if b > 0.38 else PL[0]))
		if b > 0.45:
			g.draw_rect(Rect2(x - 1, y, 3, 1), Color(PL[1], 0.3 * b))
			g.draw_rect(Rect2(x, y - 1, 1, 3), Color(PL[1], 0.3 * b))

func _spear(X: float, Y: float, k: String) -> void:
	if not rig.spear.has(k) or fold() < 1.0: return
	var S: Array = rig.spear[k]
	var u: float = g.t - foc_t
	var top := 0.0
	for i in range(2, S.size(), 3): top = maxf(top, S[i])
	var f := u * 90.0
	var ht := clampf(g.heat, 0.0, 1.0)
	var br := 0.22 + 0.1 * sin(g.t * (5.0 + 3.0 * ht)) + 0.12 * ht
	for i in range(0, S.size(), 3):
		var x: float = X + S[i]
		var y: float = Y + S[i + 1]
		var z: float = (S[i + 2] - f) / 2.5
		var b := maxf(br, 1.4 * exp(-z * z) * (1.0 - u / 0.35)) if u < 0.35 else br
		g.draw_rect(Rect2(x, y, 1, 1), Color(Color.WHITE if b > 0.8 else PL[2], minf(1.0, b)))
		if b > 0.5: g.draw_rect(Rect2(x - 1, y, 3, 1), Color(PL[1], 0.35 * b))
	var tu := u - top / 90.0
	if tu > 0.0 and tu < 0.14:
		var tx := 0.0
		var ty := 99.0
		for i in range(0, S.size(), 3):
			if S[i + 1] < ty:
				ty = S[i + 1]; tx = S[i]
		var kk := 1.0 - tu / 0.14
		var R := 1 + int(jr(3 * kk))
		g.draw_rect(Rect2(X + tx - R, Y + ty - 1, 2 * R + 1, 1), Color(1, 1, 1, kk))
		g.draw_rect(Rect2(X + tx, Y + ty - 1 - R, 1, 2 * R + 1), Color(1, 1, 1, kk))
		g.draw_rect(Rect2(X + tx - 1, Y + ty - 2, 3, 3), Color(PL[2], 0.4 * kk))

func _px_arc(X: float, Y: float, R: float, sz: int, col: Color) -> void:
	var n := int(maxf(12.0, R * TAU))   # one dot per pixel of the circle: a solid pixel ring
	for i in n:
		var a := TAU * i / n
		g.draw_rect(Rect2(jr(X + cos(a) * R) - floor(sz / 2.0), jr(Y + sin(a) * R) - floor(sz / 2.0), sz, sz), col)

func _lock_draw(X: float, Y: float) -> void:
	locks = locks.filter(func(L): return g.t - L.t0 < 0.62 and g.t >= L.t0)
	for L in locks:
		var u: float = g.t - L.t0
		var n: int = g.RING_N[L.ri]
		var R0: float = (g.RING_R[L.ri] + 6.0) * g.shell_k
		var TR := 0.13
		for j in n:
			var a := -PI / 2.0 + j * TAU / n
			var on := TR * j / n
			if u < on: continue
			var b := u - on
			var k := (1.0 if b < 0.05 else 0.65) if u < TR + 0.08 else maxf(0.0, 1.0 - (u - TR - 0.08) / 0.3)
			if k <= 0.0: continue
			var R := R0 + (minf(14.0, (u - TR) * 60.0) if u > TR else 0.0)
			var x := jr(X + cos(a) * R)
			var y := jr(Y + sin(a) * R)
			g.draw_rect(Rect2(x - 2, y - 2, 5, 5), Color(LK[2], k * 0.45))
			var c: Color = LK[0] if b < 0.05 else LK[1]
			g.draw_rect(Rect2(x - 1, y, 3, 1), Color(c, k))
			g.draw_rect(Rect2(x, y - 1, 1, 3), Color(c, k))
		if u >= TR:
			var v := u - TR
			var R := R0 + minf(14.0, v * 60.0)
			var k := 1.0 if v < 0.06 else maxf(0.0, 1.0 - (v - 0.06) / 0.36)
			_px_arc(X, Y, R, 4 if v < 0.1 else 3, Color(LK[3], k * 0.5))
			_px_arc(X, Y, R, 2 if v < 0.1 else 1, Color(LK[0] if v < 0.06 else (LK[1] if v < 0.16 else LK[2]), k))

# ---------------------------------------------------------------- Overgrowth ready: aura and motes
func _aura(X: float, Y: float) -> void:
	var br := 0.5 + 0.5 * sin(g.t * 3.0)
	var f := minf(1.0, g.full_t - g.OVERGROW_HOLD)
	var hb := heart_beat()
	g.draw_circle(Vector2(X, Y + 4), 84 + 14 * br + 18 * hb, Color(MINT_G, 0.033 + 0.027 * br + 0.033 * hb))
	g.draw_circle(Vector2(X, Y + 4), 40 + 6 * br + 14 * f + 22 + 10 * hb, Color(CYAN, 0.13 + 0.07 * br + 0.25 * f + 0.08 + 0.1 * hb) * Color(1, 1, 1, 0.6))
	g.draw_circle(Vector2(X, Y + 2), 20 + 3 * br + 14 + 6 * hb, Color(Color8(160, 240, 255), (0.12 + 0.06 * br + 0.08 + 0.08 * hb) * 0.7))
	var ph := fmod(g.t, 2.0) / 2.0
	var rr := 24.0 + ph * 64.0
	_ellipse(X, Y + 4, rr, rr * 0.82, Color(CYAN, (1.0 - ph) * (1.0 - ph) * 0.65), 2.0)
	var ph2 := fmod(g.t + 1.0, 2.0) / 2.0
	var rr2 := 24.0 + ph2 * 64.0
	_ellipse(X, Y + 4, rr2, rr2 * 0.82, Color(Color8(0x86, 0xef, 0xac), (1.0 - ph2) * (1.0 - ph2) * 0.3), 2.0)
	for m in motes:
		var al := maxf(0.0, 1.0 - m.a / 1.3) * 0.9
		var c: Color = FL[0] if m.a < 0.25 else (CYAN if m.i % 3 else Color8(0x86, 0xef, 0xac))
		var ms := 3 if m.i % 4 == 0 else 2
		g.draw_rect(Rect2(jr(X + m.x) - 1, jr(Y + m.y) - 1, ms, ms), Color(c, al))

func _ellipse(x: float, y: float, rx: float, ry: float, col: Color, w: float) -> void:
	var pts := PackedVector2Array()
	for i in 49:
		var a := TAU * i / 48.0
		pts.append(Vector2(x + cos(a) * rx, y + sin(a) * ry))
	g.draw_polyline(pts, col, w)

# ---------------------------------------------------------------- pearls on the gyroscope bands
func _pearl_pos(ri: int, si: float, X: float, Y: float) -> Vector3:
	var bk := clampf(bank_v(), -1.0, 1.0)
	var k: float = (0.92 + 0.08 * g.shell_k) * (1.0 - 0.06 * fold())
	var a: float = si / g.RING_N[ri] * TAU + ri * 0.7 + g.t * P_DRIFT[ri]
	var u: Array = P_U[ri]
	var v: Array = P_V[ri]
	var ca := cos(a)
	var sa := sin(a)
	var x: float = ca * u[0] + sa * v[0]
	var y: float = ca * u[1] + sa * v[1]
	var z: float = ca * u[2] + sa * v[2]
	var pr := bk * 0.06
	var x2 := x * cos(pr) + z * sin(pr)
	z = -x * sin(pr) + z * cos(pr)
	x = x2
	var sw := sin(g.t * 0.16) * 0.105
	var x3 := x * cos(sw) - y * sin(sw)
	y = x * sin(sw) + y * cos(sw)
	x = x3
	return Vector3(X + (x * 40.0 + bk * 2.0) * k, Y + 2.0 + y * 46.0 * k, z)

func _pearls(X: float, Y: float, far: bool) -> void:
	var list := []
	for ri in 3:
		for si in g.RING_N[ri]:
			var gg = g.rings[ri][si]
			if gg == null or gg.fly > 0.0: continue
			var b0: float = born.get(ri * 100 + si, -9.0)
			list.append([ri, si, _pearl_pos(ri, si, X, Y), clampf(1.0 - (g.t - b0) / 0.35, 0.0, 1.0)])
	if list.is_empty(): return
	var rdy := og_ready()
	var hb := heart_beat() if rdy else 0.0
	var fs := film_ready if rdy else film
	for pl in list:
		var ri: int = pl[0]
		var nxt = g.rings[ri][(pl[1] + 1) % g.RING_N[ri]]
		var has: bool = nxt != null and nxt.fly <= 0.0
		var steps := 14 if has else 3
		for i in steps + 1:
			var u := float(i) / steps
			var q := _pearl_pos(ri, pl[1] + u * (1.0 if has else 0.22), X, Y)
			if (q.z < 0.0) != far: continue
			var fade := sin(u * PI) * 0.7 + 0.3 if has else 1.0 - u
			g.draw_texture_rect(fs, Rect2(q.x - 3, q.y - 3, 6, 6), false, Color(1, 1, 1, fade * (0.1 if far else 0.2) * (1.0 + hb * 0.4)))
	list.sort_custom(func(a, b): return a[2].z < b[2].z)
	for pl in list:
		var q: Vector3 = pl[2]
		if (q.z < 0.0) != far: continue
		var gi := 0 if q.z < -0.33 else (2 if q.z > 0.33 else 1)
		var d: float = [10.0, 14.0, 18.0][gi] * (1.0 + pl[3] * 0.35 + hb * 0.18)
		var al := minf(0.75, (0.38 if far else 0.68) * (1.0 + hb * 0.25 + pl[3] * 0.3))
		g.draw_texture_rect(globe, Rect2(q.x - d / 2.0, q.y - d / 2.0, d, d), false, Color(1, 1, 1, al))
		g.draw_rect(Rect2(q.x - 1, q.y - 1, 2, 2), Color(1, 1, 1, 0.5 if far else 0.9))

# ---------------------------------------------------------------- drawing the ship
func draw(blink: bool) -> bool:
	if not ok(): return false
	var X := jr(g.pos.x)
	var Y := jr(g.pos.y)
	var k := key()
	if not g.tex.has(k): return false
	var r: Dictionary = rg()
	if og_ready(): _aura(X, Y)
	if not blink:
		_sash_draw("hv_tl", X, Y)
		_sash_draw("hv_tr", X, Y)
		_engines(X, Y, r)
	_pearls(X, Y, true)
	if not blink:
		g._spr(k, Vector2(X, Y))
		if g.mode == "play" and roll_k() == 0:
			_pulse(X, Y, k)
			_spear(X, Y, k)
			_muzzle(X, Y, k)
	if not locks.is_empty(): _lock_draw(X, Y)
	if not blink and absi(roll_k()) <= 45: _chain_draw(X, Y)
	_pearls(X, Y, false)
	return true

# ---------------------------------------------------------------- the torn sash and cloth scraps
func _tick_rags(dt: float) -> void:
	var add := []
	for q in rags:
		q.t += dt
		if q.t >= q.life: continue
		q.vx *= 1.0 - dt * 2.2
		q.vy = q.vy * (1.0 - dt * 2.2) + 70.0 * dt
		var cloth: bool = q.k != "" or q.w > 0
		if not cloth: q.vy -= 110.0 * dt
		q.x += (q.vx + (22.0 * sin(q.t * 7.0 + q.ph) if cloth else 0.0)) * dt
		q.y += q.vy * dt
		if q.k != "" and rng.randf() < 0.5:
			var bake = _bake(q.k)
			var u: float = q.t / q.life
			if bake != null and u > 0.15:
				var keep: float = jr(bake.h * (1.0 - (u - 0.15) / 0.85))
				add.append({"k": "", "x": q.x + rng.randf_range(0, bake.w), "y": q.y + keep, "vx": rng.randf_range(-15, 15), "vy": rng.randf_range(-50, -20), "t": 0.0, "life": rng.randf_range(0.3, 0.6), "ph": 0.0, "w": 0, "c": CLOTH[0]})
	rags = rags.filter(func(q): return q.t < q.life)
	rags.append_array(add)

func draw_rags() -> void:
	for q in rags:
		var u: float = q.t / q.life
		if q.k != "":
			var tx: Texture2D = g.tex.get(q.k)
			if tx == null: continue
			var w := tx.get_width()
			var h := tx.get_height()
			var keep := maxi(0, int(jr(h * (1.0 - maxf(0.0, u - 0.15) / 0.85))))
			var c := cos(q.t * 9.0 + q.ph)
			var sw := maxi(1, int(jr(w * absf(c))))
			var left := jr(q.x + (w - sw) / 2.0)
			var top := jr(q.y)
			for rr in keep:
				var dx := jr(1.5 * sin(q.t * 11.0 - rr * 0.3))
				g.draw_texture_rect_region(tx, Rect2(left + dx, top + rr, sw, 1), Rect2(0, rr, w, 1))
			if keep > 0 and keep < h:
				for x in sw:
					var e := (x * 7 + int(floor(q.t * 20.0))) % 4
					g.draw_rect(Rect2(left + x, top + keep - 1, 1, 1), EMB[e + 1 if e < 2 else 2])
				g.draw_rect(Rect2(left - 1, top + keep - 2, sw + 2, 2), Color(EMB[1], 0.45))
		elif q.w > 0:
			var n := maxi(1, int(jr(q.w * absf(cos(q.t * 10.0 + q.ph)))))
			var xa := jr(q.x - n / 2.0)
			var ya := jr(q.y)
			var al := (1.0 - u) / 0.25 if u > 0.75 else 1.0
			g.draw_rect(Rect2(xa, ya, n, 2), Color(q.c, al))
			g.draw_rect(Rect2(xa, ya + 1, n, 1), Color(EMB[mini(3, int(floor(u * 4.0)))], al))
		else:
			g.draw_rect(Rect2(jr(q.x), jr(q.y), 1, 1), Color(EMB[0] if u < 0.3 else EMB[1], 1.0 - u))

# ---------------------------------------------------------------- motion v2 (HO-04)
func _motion2(dt: float) -> void:
	# the drawn bank chases the ship's sideways speed on a spring
	var tgt := clampf(vx / 150.0, -1.0, 1.0)
	vbank_v += (BK_K * (tgt - vbank) - BK_D * vbank_v) * dt
	vbank = clampf(vbank + vbank_v * dt, -1.25, 1.25)
	# Focus closes fast and opens a little slower
	vfold = move_toward(vfold, 1.0 if g.focus else 0.0, dt / (0.12 if g.focus else 0.18))
	# a reversal at speed: the engine on the new outer side flares
	var sg := 0 if absf(vx) < 90.0 else (1 if vx > 0.0 else -1)
	if sg != 0 and side_sign != 0 and sg != side_sign:
		flare[0 if sg > 0 else 1] = 0.18
	if sg != 0: side_sign = sg
	flare[0] = maxf(0.0, flare[0] - dt)
	flare[1] = maxf(0.0, flare[1] - dt)

func _settle() -> void:
	# Focus has just closed: the chain, charms and sash take a jolt and swing back, the engines flare
	for i in chain_q.size(): chain_q[i] = chain_q[i] - Vector2(0, 1.2)
	for c in charms: c[1] = c[1] - Vector2(rng.randf_range(-0.8, 0.8), 1.6)
	for k in sash:
		var st: Dictionary = sash[k]
		for i in st.q.size(): st.q[i] = st.q[i] - Vector2(0, 1.5 * float(i) / max(1, st.q.size() - 1))
	flare = [0.12, 0.12]
