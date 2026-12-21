extends RefCounted
## LEECH / THE HOLLOW: connected hungry threads (Pat note83, Dec 21: "threads emitting from the Hollow, not
## individual shots ... the same silvery violet colour as the folds ... seamless and connected").
## Visual only. Every shot still flies, hits and scores exactly as before: its head is the hit point, and the
## thread behind it is drawn from the path the head has already travelled (the same formula tick_bolts moves it
## by), joined down to the next newer shot of its lane and, for the newest, to a root on the mantle's upper rim
## (Focus) or at the Hunter's flank (open fire). No RNG, no nodes, no state the sim reads.
## A thread snaps free and recoils on a hit, on Focus release and on death. Rollback: --noleechribbons.
## Pat notes 87-88 (Dec 21): wide flat ribbons like the Hollow's folds, black inside with stars, silver edges that
## twist edge-on and carry stretched light, reaching the full height of the screen (not a short-range weapon).

const MANTLE_ART := preload("res://art/fx_leech_hollow_mantle.png")
const SPEED := 880.0            # LEECH heads climb at 840-980 px/s; used only to space the samples
const GAP := 0.2                # two shots of one lane fired more than this apart are not joined
const RECOIL := 0.15            # how long a freed thread takes to snap back and fade
const RIM_ROOTS := false       # roots on the mantle's folds (ribbon_root); off until the look is worked out again
const JOIN := 30.0              # the newest piece leaves its path this far above the root and curves into the fold
const DT_STAR := 0.0085         # one star place along a path every ~7.5 px (stable: keyed to the shot's own flight)
# the mantle's silver-violet ramp (sampled from fx_leech_hollow_mantle.png's lit folds, with the shader's fold gain)
const C_CORE := Color(0.025, 0.012, 0.045)
const C_DEEP := Color(0.24, 0.16, 0.33)
const C_MID := Color(0.46, 0.36, 0.60)
const C_SILVER := Color(0.76, 0.68, 0.90)
const C_HOT := Color(0.93, 0.91, 1.0)

var recoils: Array = []
var top_v := PackedFloat32Array()   # the mantle art's upper edge, v (0 top .. 1 bottom) per column, -1 where empty
var tip_u := 0.55
var was_focus := false
var was_alive := true

func _init() -> void:
	var img: Image = MANTLE_ART.get_image()
	if img == null: return
	if img.is_compressed(): img.decompress()
	var w := img.get_width()
	var h := img.get_height()
	var best := 2.0
	for i in 65:
		var x := int(round(i / 64.0 * (w - 1)))
		var v := -1.0
		for y in range(0, h, 2):
			if img.get_pixel(x, y).a > 0.5:
				v = float(y) / h
				break
		top_v.append(v)
		var u := i / 64.0
		if v >= 0.0 and u > 0.4 and u < 0.75 and v < best:
			best = v
			tip_u = u

func reset() -> void:
	recoils.clear()

# ---------------------------------------------------------------- where a shot has been

static func lane_of(s) -> int:
	if s.kind == "leechmaw": return 0
	if s.braid: return 1
	var outer: bool = absf(s.ph) > 2.0
	return (4 if outer else 2) + (1 if s.sd > 0.0 else 0)

# the head's position when it was tau old: tick_bolts' own formula, so the thread lies exactly on its path
static func path_at(s, tau: float) -> Vector2:
	var y: float = s.y - s.vy * (s.age - tau)
	if s.kind != "leech": return Vector2(s.x, y)
	var amp := 6.0 if s.braid else (3.0 if s.focus_flag else 8.0)
	var x: float = s.x0 + s.vx * tau * s.lk + sin(tau * 11.0 + s.ph) * amp * minf(1.0, tau * 5.0)
	return Vector2(x, y)

func _top(u: float) -> float:
	if top_v.is_empty(): return 0.3
	var f := clampf(u, 0.0, 1.0) * 64.0
	var i := int(f)
	var a: float = top_v[i]
	var b: float = top_v[mini(i + 1, 64)]
	if a < 0.0: a = b
	if b < 0.0: b = a
	if a < 0.0: return 0.36
	return lerpf(a, b, f - i)

# where this lane's thread leaves the ship: on the mantle's upper rim (just inside the lit fold) while the Hollow is
# open, the Hunter's flank otherwise; blended by how open the mantle is so nothing jumps
func root_for(s, wp) -> Vector2:
	var gg = wp.g
	var lane := lane_of(s)
	var p: Vector2 = gg.pos
	var fk := 0.6 if s.fk else 1.0
	var flank: Vector2
	match lane:
		0: flank = p + Vector2(0, -24)
		1: flank = p + Vector2(0, -18)
		2, 3: flank = p + Vector2(s.sd * 15.0 * fk, -6)
		_: flank = p + Vector2(s.sd * 20.0 * fk, -2)
	var hl = gg.hollow
	# Pat note91 (Dec 21): "just make them emit from the ship for now instead of from the field": rim roots off
	if not RIM_ROOTS or not s.fk or hl == null or wp.demo: return flank
	var open := smoothstep(0.08, 0.6, hl.openness)
	if open <= 0.0: return flank
	# ChatGPT's exact rim point (note84 handoff): the shader's own warp, depth, opening, drift and breathing,
	# authored at the two upper shoulder folds and the tapered tip
	var side := 0.0
	if lane >= 2: side = s.sd
	var rim: Vector2
	if hl.has_method("ribbon_root"):
		rim = hl.ribbon_root(p, side)
	else:
		rim = _rim_from_art(s, lane, p, hl)
	return flank.lerp(rim, open)

# fallback without ChatGPT's root: the art's own upper edge
func _rim_from_art(s, lane: int, p: Vector2, hl) -> Vector2:
	var u := tip_u
	match lane:
		2, 3: u = 0.5 + s.sd * 0.15
		4, 5: u = 0.5 + s.sd * 0.27
	var grow := lerpf(0.38, 1.0, smoothstep(0.0, 1.0, hl.openness))
	var span := Vector2(136.0 + 6.0 * hl.frenzy, 190.0 + 7.0 * hl.frenzy) * grow
	var v := _top(u) + 0.02
	return p + Vector2((u - 0.5) * span.x, (v - 0.46) * span.y)

# one shot's piece of its lane's ribbon, head first. mode "mate": back along its own path to the next newer shot of
# the lane (pulled onto that shot's head so the ribbon is unbroken); "root": the newest, down its path to JOIN above
# the root, then a curve into the fold; "free": a short loose tail. Stars ride the path part, keyed to the shot.
func piece(s, mode: String, tail_to: Vector2, tau_end: float, root: Vector2) -> Dictionary:
	var t0: float = s.age
	var t1 := clampf(tau_end, 0.0, t0)
	if mode == "free": t1 = maxf(0.0, t0 - 0.11)
	var pts := PackedVector2Array()
	var y0: float = s.y - s.vy * s.age
	if mode == "root":
		t1 = clampf((root.y - JOIN - y0) / s.vy, 0.0, t0)
	var n := clampi(int(ceil((t0 - t1) * SPEED / 9.0)), 1, 24)
	if t0 - t1 < 0.004: n = 0
	for k in n + 1:
		pts.append(path_at(s, lerpf(t0, t1, float(k) / maxf(1.0, n))))
	var off := Vector2.ZERO
	if mode == "mate" and n > 0:
		off = tail_to - pts[n]
		for k in n + 1:
			var q := float(k) / n
			pts[k] += off * q * q
	# the stars inside: fixed places along the path it flew, so they don't swim as the ribbon grows
	var stars: Array = []
	if n > 0:
		var seed := fposmod(y0 * 0.731 + lane_of(s) * 13.17 + float(s.sd) * 3.3, 1000.0)
		var i0 := int(ceil(t1 / DT_STAR))
		var i1 := int(floor(t0 / DT_STAR))
		for i in range(i0, i1 + 1):
			var h := _hash(seed, i)
			if h < 0.42: continue
			var ts := i * DT_STAR
			var c := path_at(s, ts)
			if mode == "mate":
				var q := (t0 - ts) / maxf(0.0001, t0 - t1)
				c += off * q * q
			stars.append(Vector4(c.x, c.y, (_hash(seed + 7.1, i) - 0.5) * 1.5, h))
	if mode == "root":
		# the curve out of the fold: leaves the rim heading up, meets the path going its way
		var a: Vector2 = pts[pts.size() - 1] if pts.size() > 0 else Vector2(s.x, s.y)
		var dir := Vector2(0, 1)
		if pts.size() >= 2: dir = (pts[pts.size() - 1] - pts[pts.size() - 2]).normalized()
		var c1 := a + dir * 12.0
		var c2 := root + Vector2(0, -14.0)
		var m := 8
		for k in range(1 if pts.size() > 0 else 0, m + 1):
			var q := float(k) / m
			var r := 1.0 - q
			pts.append(a * r * r * r + c1 * 3.0 * r * r * q + c2 * 3.0 * r * q * q + root * q * q * q)
	return {"pts": pts, "stars": stars, "mode": mode, "root_y": root.y, "lane": lane_of(s), "depth": int(s.depth),
		"sd": float(s.sd), "fk": bool(s.fk), "lead": false}

static func _hash(seed: float, i: int) -> float:
	return fposmod(sin(seed * 12.9898 + i * 78.233) * 43758.5453, 1.0)

# ---------------------------------------------------------------- events

func note_hit(s, wp, clock: float) -> void:
	if s.rf: return
	_free(s, wp, clock)

func _free(s, wp, clock: float) -> void:
	s.rf = true
	var root := root_for(s, wp)
	var pc := piece(s, "free", Vector2.ZERO, 0.0, root)
	pc["t"] = clock
	pc["lead"] = true
	if recoils.size() >= 48: recoils.pop_front()
	recoils.append(pc)

# ---------------------------------------------------------------- drawing

# half width of a lane's ribbon (logical px): the apex widest, the braid two narrower bands round each other
static func half_w(lane: int, depth: int) -> float:
	match lane:
		0: return 8.5
		1: return 3.6 + 0.5 * depth
		2, 3: return 5.0 + 0.9 * depth
	return 4.0 + 0.6 * depth

static func bands(lane: int) -> int:
	return 2 if lane == 1 else 1

# how strongly a ribbon shows this far above its root: it reaches the top of the screen, only easing a little
static func _reach(d: float) -> float:
	return 1.0 - 0.3 * smoothstep(160.0, 640.0, d)

# the ribbon turning: full width face-on, a bright edge where it turns edge-on (continuous across pieces: world y)
static func twist(y: float, clock: float, lane: int, band: int) -> float:
	return 0.42 + 0.58 * absf(cos(y * 0.04 + clock * 2.4 + lane * 1.1 + band * 1.6))

func draw_all(node: CanvasItem, wp, clock: float, origin: Vector2, flash_k: float) -> void:
	var gg = wp.g
	# Focus let go, or the ship died: every ribbon still tied to the old root snaps free
	var foc: bool = gg.focus
	var alive: bool = gg.alive
	if foc != was_focus or (was_alive and not alive):
		for s in gg.bolts:
			if (s.kind == "leech" or s.kind == "leechmaw") and not s.rf and not s.dead and (not alive or s.fk != foc):
				_free(s, wp, clock)
	was_focus = foc
	was_alive = alive
	node.draw_set_transform(origin)
	# newest first: each shot's piece reaches down to the shot below it; a head no older piece reaches is the lane's tip
	var pieces: Array = []
	var mate := {}
	var mate_pc := {}
	var i: int = gg.bolts.size() - 1
	while i >= 0:
		var s = gg.bolts[i]
		i -= 1
		if (s.kind != "leech" and s.kind != "leechmaw") or s.dead or s.rf: continue
		var lane := lane_of(s)
		var root := root_for(s, wp)
		var m = mate.get(lane)
		var pc: Dictionary
		if m != null and m.fk == s.fk and s.age - m.age < GAP and s.age > m.age:
			pc = piece(s, "mate", Vector2(m.x, m.y), m.age, root)
			mate_pc[lane]["lead"] = false
		elif m == null and s.age < GAP and s.y < root.y - 4.0:
			pc = piece(s, "root", Vector2.ZERO, 0.0, root)
		else:
			pc = piece(s, "free", Vector2.ZERO, 0.0, root)
		pc["lead"] = true
		mate[lane] = s
		mate_pc[lane] = pc
		pieces.append(pc)
	var tri := PackedVector2Array()
	var tcol := PackedColorArray()
	var star := PackedVector2Array()
	var scol := PackedColorArray()
	var edges: Array = []
	for pc in pieces:
		_ribbon(pc, clock, 1.0, flash_k, 0.0, tri, tcol, star, scol, edges)
	var keep: Array = []
	for pc in recoils:
		var u := clampf((clock - float(pc.t)) / RECOIL, 0.0, 1.0)
		if u >= 1.0: continue
		keep.append(pc)
		_ribbon(pc, clock, pow(1.0 - u, 1.5), flash_k, u, tri, tcol, star, scol, edges)
	recoils = keep
	var item := node.get_canvas_item()
	if tri.size() >= 3:
		var idx := PackedInt32Array()
		idx.resize(tri.size())
		for k in tri.size(): idx[k] = k
		RenderingServer.canvas_item_add_triangle_array(item, idx, tri, tcol)
	for e in edges:
		node.draw_polyline_colors(e[0], e[1], e[2], true)
	if star.size() >= 3:
		var sidx := PackedInt32Array()
		sidx.resize(star.size())
		for k in star.size(): sidx[k] = k
		RenderingServer.canvas_item_add_triangle_array(item, sidx, star, scol)
	for pc in pieces:
		if pc.lead and pc.pts.size() >= 2: _head(node, pc, flash_k)

# one piece as a flat ribbon: a black band (the Hollow's own dark) between a silver edge and a violet edge, light
# stretched along the edges and gathering where the band turns edge-on, stars in the open band. Recoil (u > 0) eats it
# from the head end and curls the freed end toward its side.
func _ribbon(pc: Dictionary, clock: float, alpha: float, flash_k: float, u: float, tri: PackedVector2Array,
		tcol: PackedColorArray, star: PackedVector2Array, scol: PackedColorArray, edges: Array) -> void:
	var src: PackedVector2Array = pc.pts
	var n := src.size()
	if n < 2 or alpha <= 0.01: return
	var first := 0
	if u > 0.0: first = mini(n - 2, int(floor(u * (n - 1) * 0.75)))
	var lane: int = pc.lane
	var mode: String = pc.mode
	var root_y: float = pc.root_y
	var lead: bool = pc.lead
	var wscale := 1.0 if pc.fk else 0.72
	var ascale := (1.0 if pc.fk else 0.8) * lerpf(0.6, 1.0, flash_k)   # FLASHES SOFT calms the whole band (Muse)
	var hw0 := half_w(lane, pc.depth) * wscale
	var nb := bands(lane)
	var curl_sd: float = pc.sd if pc.sd != 0.0 else (1.0 if lane % 2 == 1 else -1.0)
	var hs := PackedFloat32Array()
	hs.resize(n)
	hs[0] = 0.0
	for k in range(1, n):
		hs[k] = hs[k - 1] + src[k].distance_to(src[k - 1])
	var L: float = hs[n - 1]
	if L < 1.5: return
	for b in nb:
		var lp := PackedVector2Array()
		var rp := PackedVector2Array()
		var lc := PackedColorArray()
		var rc := PackedColorArray()
		var prev_l := Vector2.ZERO
		var prev_r := Vector2.ZERO
		var prev_a := 0.0
		for k in range(first, n):
			var p: Vector2 = src[k]
			var tng: Vector2 = src[mini(k + 1, n - 1)] - src[maxi(k - 1, 0)]
			var nrm := Vector2(-tng.y, tng.x).normalized() if tng.length() > 0.01 else Vector2.RIGHT
			var h: float = hs[k]
			var c := p
			if nb > 1:
				# the braid: two bands winding round each other
				c += nrm * sin(p.y * 0.07 + clock * 3.0 + b * PI) * hw0 * 0.75
			if u > 0.0:
				var q := 1.0 - float(k - first) / maxf(1.0, n - 1 - first)
				c += Vector2(curl_sd * 7.0 * u * q * q, 5.0 * u * q)
			var tw := twist(c.y, clock, lane, b)
			# narrow into the lane's leading head, the root, and a free tail; full width everywhere else
			var taper := 1.0
			if lead: taper *= clampf(h / 14.0, 0.25, 1.0)
			if mode == "root": taper *= clampf((L - h) / 18.0, 0.4, 1.0)
			if mode == "free": taper *= clampf((L - h) / maxf(8.0, L * 0.7), 0.0, 1.0)
			var hw := hw0 * tw * taper
			var a := alpha * ascale * _reach(root_y - c.y)
			if mode == "free": a *= clampf((L - h) / maxf(8.0, L * 0.5), 0.0, 1.0)
			var lpt := c + nrm * hw
			var rpt := c - nrm * hw
			if k > first:
				var ca := Color(C_CORE, prev_a * 0.9)
				var cb := Color(C_CORE, a * 0.9)
				tri.append_array(PackedVector2Array([prev_l, lpt, rpt, prev_l, rpt, prev_r]))
				tcol.append_array(PackedColorArray([ca, cb, cb, ca, cb, ca]))
			prev_l = lpt
			prev_r = rpt
			prev_a = a
			# light stretched along the edges (streaks running up the ribbon), brightest where it turns edge-on
			var streak := pow(0.5 + 0.5 * sin(c.y * 0.055 + clock * 8.0 + lane * 2.3 + b * 2.0), 10.0)
			var on_edge := 1.0 - (tw - 0.42) / 0.58
			var hot := clampf((0.18 + 0.45 * on_edge + 0.9 * streak) * flash_k, 0.0, 1.0)
			lp.append(lpt)
			rp.append(rpt)
			lc.append(Color(C_SILVER.lerp(C_HOT, hot), a * (0.75 + 0.25 * hot)))
			rc.append(Color(C_MID.lerp(C_SILVER, 0.5 * hot), a * (0.55 + 0.3 * hot)))
		if lp.size() >= 2:
			edges.append([lp, lc, 0.9])
			edges.append([rp, rc, 0.7])
	# the stars in the open band (only where it is face-on enough to have an inside)
	if u >= 0.5: return
	for st0 in pc.stars:
		var st: Vector4 = st0
		var c := Vector2(st.x, st.y)
		var tw := twist(c.y, clock, lane, 0)
		var hw := hw0 * tw
		if hw < 2.0: continue
		var nrm := Vector2(1, 0)
		var pos := c + nrm * st.z * hw * 0.7
		var a := alpha * ascale * _reach(root_y - c.y) * (0.35 + 0.6 * st.w) * (1.0 - u * 2.0)
		var r := 0.45 + 0.35 * st.w
		var col := Color(0.82, 0.86, 0.97, a)
		star.append_array(PackedVector2Array([pos + Vector2(-r, 0), pos + Vector2(0, -r), pos + Vector2(r, 0), pos + Vector2(-r, 0), pos + Vector2(r, 0), pos + Vector2(0, r)]))
		scol.append_array(PackedColorArray([col, col, col, col, col, col]))

# the leading head of a lane, where the ribbon narrows to a point: a small hot tip at the hit point
func _head(node: CanvasItem, pc: Dictionary, flash_k: float) -> void:
	var h: Vector2 = pc.pts[0]
	var a := _reach(pc.root_y - h.y) * (1.0 if pc.fk else 0.8)
	var big := 1.4 if pc.lane == 0 else 1.0
	node.draw_circle(h, 1.1 * big, Color(C_CORE, 0.9 * a))
	node.draw_circle(h, 0.7 * big, Color(C_HOT, (0.55 + 0.35 * flash_k) * a))
