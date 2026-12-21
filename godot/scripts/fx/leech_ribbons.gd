extends RefCounted
## LEECH / THE HOLLOW: connected hungry threads (Pat note83, Dec 21: "threads emitting from the Hollow, not
## individual shots ... the same silvery violet colour as the folds ... seamless and connected").
## Visual only. Every shot still flies, hits and scores exactly as before: its head is the hit point, and the
## thread behind it is drawn from the path the head has already travelled (the same formula tick_bolts moves it
## by), joined down to the next newer shot of its lane and, for the newest, to a root on the mantle's upper rim
## (Focus) or at the Hunter's flank (open fire). No RNG, no nodes, no state the sim reads.
## A thread snaps free and recoils on a hit, on Focus release and on death. Rollback: --noleechribbons.

const MANTLE_ART := preload("res://art/fx_leech_hollow_mantle.png")
const SPEED := 880.0            # LEECH heads climb at 840-980 px/s; used only to space the samples
const GAP := 0.2                # two shots of one lane fired more than this apart are not joined
const RECOIL := 0.15            # how long a freed thread takes to snap back and fade
const FADE_NEAR := 70.0         # full strength this far above the root...
const FADE_FAR := 390.0         # ...gone by here (open fire: shorter, see _far)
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
	var x: float = s.x0 + s.vx * tau * (0.55 if s.focus_flag else 0.25) + sin(tau * 11.0 + s.ph) * amp * minf(1.0, tau * 5.0)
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
	if not s.fk or hl == null or wp.demo: return flank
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

# one shot's piece of its lane's thread, head first: back along its own path to the next newer shot of the lane
# (pulled onto that shot's head so the thread is unbroken), or to the root, or, with neither, a short free tail
func piece(s, tail_to, tau_end: float, root_y: float) -> Dictionary:
	var t0: float = s.age
	var t1 := clampf(tau_end, 0.0, t0)
	if tail_to == null:
		t1 = maxf(0.0, t0 - 0.11)
	var n := clampi(int(ceil((t0 - t1) * SPEED / 9.0)), 1, 18)
	var pts := PackedVector2Array()
	for k in n + 1:
		pts.append(path_at(s, lerpf(t0, t1, float(k) / n)))
	if tail_to != null:
		var off: Vector2 = tail_to - pts[n]
		for k in n + 1:
			var q := float(k) / n
			pts[k] += off * q * q
	return {"pts": pts, "free": tail_to == null, "root_y": root_y, "lane": lane_of(s), "depth": int(s.depth), "sd": float(s.sd)}

# ---------------------------------------------------------------- events

func note_hit(s, wp, clock: float) -> void:
	if s.rf: return
	_free(s, wp, clock)

func _free(s, wp, clock: float) -> void:
	s.rf = true
	var root := root_for(s, wp)
	var pc := piece(s, null, 0.0, root.y)
	pc["t"] = clock
	if recoils.size() >= 48: recoils.pop_front()
	recoils.append(pc)

# ---------------------------------------------------------------- drawing

func _far(s) -> float:
	return FADE_FAR if s.fk else 240.0

static func strands(lane: int, depth: int) -> int:
	if lane == 0: return 3                        # the apex: heaviest
	if lane == 1: return 2                        # the centre braid: two twisting
	if lane >= 4: return 1 if depth < 3 else 2
	return clampi(depth, 1, 3)

static func body_w(lane: int) -> float:
	return [2.6, 1.7, 1.9, 1.9, 1.5, 1.5][lane]

func draw_all(node: CanvasItem, wp, clock: float, origin: Vector2, flash_k: float) -> void:
	var gg = wp.g
	# Focus let go, or the ship died: every thread still tied to the old root snaps free
	var foc: bool = gg.focus
	var alive: bool = gg.alive
	if foc != was_focus or (was_alive and not alive):
		for s in gg.bolts:
			if (s.kind == "leech" or s.kind == "leechmaw") and not s.rf and not s.dead and (not alive or s.fk != foc):
				_free(s, wp, clock)
	was_focus = foc
	was_alive = alive
	node.draw_set_transform(origin)
	var mate := {}     # lane -> the newer shot already drawn
	var i: int = gg.bolts.size() - 1
	while i >= 0:
		var s = gg.bolts[i]
		i -= 1
		if (s.kind != "leech" and s.kind != "leechmaw") or s.dead: continue
		var lane := lane_of(s)
		var root := root_for(s, wp)
		if s.rf:
			_head(node, s, lane, 1.0, flash_k)
			continue
		var tail_to = null
		var tau_end := 0.0
		var m = mate.get(lane)
		if m != null and m.fk == s.fk and s.age - m.age < GAP and s.age > m.age:
			tail_to = Vector2(m.x, m.y)
			tau_end = m.age
		elif m == null and s.age < GAP:
			# the newest of its lane: down to where the path crosses the root's height, then onto the root
			var y0: float = s.y - s.vy * s.age
			var tr := clampf((root.y - 3.0 - y0) / s.vy, 0.0, s.age)
			if s.y < root.y - 4.0:
				tail_to = root
				tau_end = tr
		mate[lane] = s
		var pc := piece(s, tail_to, tau_end, root.y)
		_strand_set(node, pc, clock, 1.0, flash_k, _far(s), 0.0)
		_head(node, s, lane, _fade(root.y - s.y, _far(s)), flash_k)
	var keep: Array = []
	for pc in recoils:
		var u := clampf((clock - float(pc.t)) / RECOIL, 0.0, 1.0)
		if u >= 1.0: continue
		keep.append(pc)
		_strand_set(node, pc, clock, pow(1.0 - u, 1.5), flash_k, FADE_FAR, u)
	recoils = keep

static func _fade(d: float, far: float) -> float:
	return 1.0 - smoothstep(FADE_NEAR, far, d)

# a piece drawn as 1-3 twisting strands: a near-black body with the fold's silver light on one edge and its violet
# on the other, a slow travelling glint, thinner the further it reaches; recoil (u > 0) eats it from the head end
# and curls the freed end back toward its side
func _strand_set(node: CanvasItem, pc: Dictionary, clock: float, alpha: float, flash_k: float, far: float, u: float) -> void:
	var src: PackedVector2Array = pc.pts
	var n := src.size()
	if n < 2 or alpha <= 0.01: return
	var first := 0
	if u > 0.0: first = mini(n - 2, int(floor(u * (n - 1) * 0.75)))
	var lane: int = pc.lane
	var ns := strands(lane, pc.depth)
	var free: bool = pc.free
	var root_y: float = pc.root_y
	# cumulative length from the head, for the envelopes and the travelling light
	var hs := PackedFloat32Array()
	hs.resize(n)
	hs[0] = 0.0
	for k in range(1, n):
		hs[k] = hs[k - 1] + src[k].distance_to(src[k - 1])
	var L: float = hs[n - 1]
	if L < 2.0: return
	var dmid := root_y - src[n / 2].y
	var wk := lerpf(1.0, 0.42, clampf(dmid / 320.0, 0.0, 1.0))
	var w: float = body_w(lane) * wk / (1.0 if ns == 1 else 0.82)
	var spread := 1.2 + 0.45 * float(pc.depth) + (0.6 if lane == 0 else 0.0)
	var curl_sd: float = pc.sd if pc.sd != 0.0 else (1.0 if lane % 2 == 1 else -1.0)
	for j in ns:
		var body := PackedVector2Array()
		var lit := PackedVector2Array()
		var dim := PackedVector2Array()
		var cb := PackedColorArray()
		var cl := PackedColorArray()
		var cd := PackedColorArray()
		for k in range(first, n):
			var p: Vector2 = src[k]
			var tng: Vector2 = (src[mini(k + 1, n - 1)] - src[maxi(k - 1, 0)])
			var nrm := Vector2(-tng.y, tng.x).normalized() if tng.length() > 0.01 else Vector2.RIGHT
			var h: float = hs[k]
			# alive between its two fixed ends: the head stays on the hit point, the tail on the next head / the root
			var env := minf(1.0, h / 22.0) * (1.0 if free else minf(1.0, (L - h) / 22.0))
			var wav := sin(h * 0.075 - clock * 6.5 + lane * 1.3) * 1.5 * env
			var tw := 0.0
			if ns > 1: tw = sin(h * 0.12 - clock * 5.0 + j * TAU / ns + lane * 0.9) * spread * env
			var c := p + nrm * (wav + tw)
			if u > 0.0:
				var q := 1.0 - float(k - first) / maxf(1.0, n - 1 - first)
				c += Vector2(curl_sd * 7.0 * u * q * q, 5.0 * u * q)
			var d := root_y - c.y
			var a := alpha * _fade(d, far)
			if free: a *= clampf((L - h) / maxf(8.0, L * 0.6), 0.0, 1.0)
			a *= clampf(h / 5.0 + 0.45, 0.0, 1.0)   # it narrows into the head rather than ending blunt
			var glint := 0.5 + 0.5 * sin(h * 0.09 - clock * 9.0 + lane * 2.1 + j * 1.7)
			var hot := (0.15 + 0.55 * glint * glint) * flash_k
			body.append(c)
			lit.append(c + nrm * w * 0.42)
			dim.append(c - nrm * w * 0.42)
			cb.append(Color(C_CORE, a * 0.9))
			cl.append(Color(C_SILVER.lerp(C_HOT, hot), a * (0.62 + 0.3 * glint * flash_k)))
			cd.append(Color(C_MID.lerp(C_DEEP, 0.4), a * 0.55))
		if body.size() < 2: continue
		node.draw_polyline_colors(body, cb, w, true)
		node.draw_polyline_colors(dim, cd, 0.55, true)
		node.draw_polyline_colors(lit, cl, 0.7, true)

# the head: where the shot is and what it hits. A small tapered barb, its tip the only hot point on the thread
func _head(node: CanvasItem, s, lane: int, a: float, flash_k: float) -> void:
	if a <= 0.02: return
	var h := Vector2(s.x, s.y)
	var back := path_at(s, maxf(0.0, s.age - 0.008)) - h
	if back.length() < 0.5: back = Vector2(0, 6)
	back = back.normalized()
	var big := 1.5 if lane == 0 else 1.0
	var b := h + back * 6.0 * big
	node.draw_line(b, h, C_CORE * Color(1, 1, 1, 0.9 * a), 2.0 * big, true)
	node.draw_line(b, h, Color(C_SILVER, 0.8 * a), 0.7, true)
	node.draw_circle(h, 0.9 * big, Color(C_HOT, (0.55 + 0.35 * flash_k) * a))
