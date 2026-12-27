extends RefCounted
# The High Orbit background (HTML drawOrbit in 16b-deep-bg.js, 16b2-bio-planet.js).
# Far to near: deep space, a few twinkling stars, the infected planet (20 Blender
# steps across 200 s that crossfade as it turns and grows), the tether spine
# (28 s to 84 s, 7 cut sizes that step nearer), satellites drifting down, dust
# streaks, and close debris rushing past. Everything stays well under the bullets'
# brightness. The whole layer slides with the side pan at half speed; the tether
# and satellites a quarter more, the near debris the full pan.
# When the Ossuary falls, its burnt wreck sinks toward the planet through 5 sizes made
# at art size (16b5-bio-wreck.js), and two seconds on the moon's eclipse limb crosses
# the planet while settlement lights flare and some go dark for good (16b2).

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

# Living Battlefield (#17): the journey follows the fight, not the clock. The planet's approach and the tether's
# slide and growth run on a geography clock that is the stage's own clock (stage.stage_t, which waits at gates and
# bosses) with a slow creep while it waits, so nothing ever stands still; scroll, stars, satellites, dust, the
# wreck and the eclipse stay on elapsed time. The planet reaches its last frame as the Admiral rises (stage 92.8).
# The title keeps the old clock.
const GEO_CREEP := 0.08
const GEO_LEAD := 4.0           # the creep never runs more than this ahead of the stage clock (ChatGPT/Muse review)
# stage time -> planet frame, picked from the 20-step contact sheet: a slow turn through the approach, the defence
# line, a visible swell through the run-in, the last frame held for the Admiral
const PL_KEYS := [[0.0, 0.0], [32.0, 6.0], [75.8, 13.0], [92.8, 18.4], [140.0, 19.0]]
# THE AIR (Pat, Dec 27: "Maybe the red tint to everything is the virus/alien propagation soaked into the atmosphere ... I like the idea of the
# halo turning"). The thin ring of air round the planet starts pale and cold and is dark red by the Admiral; the land under it goes with it.
# It follows the stage's clock, so it never jumps. PL_LIMB: middle x, y and radius of each planet picture's edge, in art pixels
const PL_LIMB := [[224.0, 556.1, 316.7], [224.2, 557.1, 321.3], [223.7, 558.7, 326.4], [224.4, 561.6, 332.9], [224.2, 561.3, 336.2],
	[224.3, 567.4, 345.5], [224.4, 567.7, 349.4], [225.1, 574.9, 360.1], [224.4, 569.8, 358.8], [223.9, 572.1, 364.6],
	[224.1, 574.5, 370.6], [224.3, 575.2, 374.9], [224.4, 577.6, 380.9], [224.3, 579.3, 386.2], [224.6, 582.7, 393.0],
	[224.6, 584.1, 398.0], [224.2, 583.9, 401.4], [224.5, 587.2, 408.3], [224.4, 590.5, 415.4], [224.0, 592.2, 422.3]]
const AIR := [[0.0, Color(0.28, 0.46, 0.60)], [18.0, Color(0.54, 0.30, 0.30)], [44.0, Color(0.56, 0.25, 0.19)], [75.0, Color(0.62, 0.11, 0.09)], [92.8, Color(0.66, 0.05, 0.06)]]
const AIR_OUT := [[-7.0, 0.0], [-2.5, 0.35], [-0.5, 1.0], [1.5, 0.92], [5.0, 0.62], [12.0, 0.36], [24.0, 0.16], [46.0, 0.0]]      # px from the edge, how strong
const AIR_ARC := 72
func sick() -> float: return smoothstep(8.0, 92.8, geo_t)

# The land reddens with the air, but the cities on the night side stay cold (Pat, Dec 27: "i think the contrast would look better").
# The line between day and night stands still while the planet turns under it, so the tint is a gradient over the picture, not over the land.
const LAND_SICK := Color(1.12, 0.74, 0.68)
const CITY := Color(1.10, 1.19, 1.28)     # takes the cream out of the painted lights, and lifts them a little
const DUSK := [Vector2(395, 235), Vector2(150, 640)]     # that line, in the picture's own pixels
const DUSK_W := 55.0

func _planet(key: String, x: float, a: float) -> void:
	if _tex(key) == null: return
	var day := Color.WHITE.lerp(LAND_SICK, sick())
	_night_mesh(_tex(key), x, Vector2.ZERO, Vector2(g.dims[key].w, g.dims[key].h), Vector2i(15, 16), Color(day, a), Color(CITY, a), 0.0)

# a picture at `at` on the planet's, tinted `day` on the sunny side of that line and `night` beyond it (starting `from` pixels past it)
func _night_mesh(tx: Texture2D, x: float, at: Vector2, size: Vector2, cells: Vector2i, day: Color, night: Color, from: float) -> void:
	var into: Vector2 = (DUSK[0] - DUSK[1]).normalized().orthogonal()
	if into.x < 0.0: into = -into
	var pts := PackedVector2Array()
	var cols := PackedColorArray()
	var uvs := PackedVector2Array()
	var idx := PackedInt32Array()
	var row := cells.x + 1
	for j in cells.y + 1:
		for i in row:
			var uv := Vector2(i, j) / Vector2(cells)
			var p := at + uv * size
			pts.append(p + Vector2(round(x), 0))
			uvs.append(uv)
			cols.append(day.lerp(night, smoothstep(from, DUSK_W, (p - DUSK[0]).dot(into))))
			if i < cells.x and j < cells.y:
				var v := j * row + i
				idx.append_array(PackedInt32Array([v, v + 1, v + row, v + 1, v + row + 1, v + row]))
	RenderingServer.canvas_item_add_triangle_array(cv.get_canvas_item(), idx, pts, cols, uvs, PackedInt32Array(), PackedFloat32Array(), tx.get_rid())

# Extra cities for the end of the stage (Pat, Dec 27: "few extra cities would probably be good"): the painted ones have turned out of
# sight by the time the planet is reddest. Cut from that same paint (tools/godot/night_towns.py). They ride the turning globe (fitted to
# its painted lights, within half a pixel) and come on as the night reaches them. Each: picture, middle x and y at the last planet picture
const TOWNS := [["bio_pl_town0", Vector2(312, 474)], ["bio_pl_town1", Vector2(366, 408)], ["bio_pl_town2", Vector2(268, 566)]]
const GLOBE_AXIS := Vector3(0.0, -0.30288, -0.95303)            # y down the screen, z away from us
const GLOBE_TURN := 0.0276114                                   # per picture

static func _globe(k: float) -> Vector3:                         # middle x, y and radius on picture k
	var r := 316.551 + 6.2364 * k
	return Vector3(225.0, 210.354 - 5.23005 * k + r, r)

func _cities(x: float, k: float) -> void:
	var last := _globe(PL_N - 1.0)
	var now := _globe(k)
	for t in TOWNS:
		if _tex(t[0]) == null: continue
		var u: Vector2 = (t[1] - Vector2(last.x, last.y)) / last.z
		var v := Vector3(u.x, u.y, -sqrt(maxf(0.0, 1.0 - u.length_squared()))).rotated(GLOBE_AXIS, GLOBE_TURN * (k - PL_N + 1.0))
		var size := Vector2(g.dims[t[0]].w, g.dims[t[0]].h)
		var at := (Vector2(now.x, now.y) + Vector2(v.x, v.y) * now.z - size / 2.0).round()
		_night_mesh(_tex(t[0]), x, at, size, Vector2i(6, 6), Color(CITY * 0.88, 0.0), Color(CITY * 0.88, 1.0), 12.0)

func _air(ox: float, k: float) -> void:
	var i := mini(PL_N - 2, int(k))
	var a: Array = PL_LIMB[i]
	var b: Array = PL_LIMB[i + 1]
	var c := Vector2(lerpf(a[0], b[0], k - i) + ox - 45.0, lerpf(a[1], b[1], k - i))
	var r := lerpf(a[2], b[2], k - i)
	var col: Color = AIR[-1][1]
	for j in range(AIR.size() - 1):
		if geo_t < AIR[j + 1][0]:
			col = AIR[j][1].lerp(AIR[j + 1][1], clampf((geo_t - AIR[j][0]) / (AIR[j + 1][0] - AIR[j][0]), 0.0, 1.0))
			break
	var pts := PackedVector2Array()
	var cols := PackedColorArray()
	var idx := PackedInt32Array()
	var n := AIR_OUT.size()
	for s in AIR_ARC + 1:
		var an := lerpf(-PI * 1.02, PI * 0.02, float(s) / AIR_ARC)
		var d := Vector2.from_angle(an)
		var lit := smoothstep(0.62, -0.30, d.x - 0.25 * d.y)      # the sun is on the left: the ring dies away into the night
		for q in n:
			pts.append(c + d * (r + AIR_OUT[q][0]))
			cols.append(Color(col, AIR_OUT[q][1] * lit))
			if s < AIR_ARC and q < n - 1:
				var v := s * n + q
				idx.append_array(PackedInt32Array([v, v + 1, v + n, v + 1, v + n + 1, v + n]))
	RenderingServer.canvas_item_add_triangle_array(cv.get_canvas_item(), idx, pts, cols)

var geo_t := 0.0
var geo_st := 0.0

var dust: Array = []
# eclipse and settlement lights
const ECL_CROSS := 9.0
var ecl_on := false
var ecl_t0 := 0.0
var lights: Array = []
# the Ossuary wreck
const WRECK_STEPS := [1.0, 0.74, 0.54, 0.4, 0.3]
const WRECK_AT := [0.0, 2.2, 5.5, 9.5, 14.0]
const WRECK_LEN := 22.0
const WRECK_EMBERS := [[140, 160], [121, 174], [100, 160], [96, 210], [146, 210], [121, 240]]
var wreck := {}
var wreck_tex: Array = []

# After the Ossuary falls the ship picks up speed (Pat, Dec 22 6:35 PM: "keep the speed up but drop the debris for now"): the spine
# and the dust run faster for 20 s while the planet stays put. Looks only: no dice, no clocks the fight reads.
# The wreckage field that went with it is on branch try/travel.
const TR_WAIT := 1.2
const TR_LEN := 20.0
var tr_t := -1.0                        # seconds since the wreck began to sink, -1 = not travelling
var tr_teth := 0.0                      # extra slide of the spine

func _tr_k() -> float:   # 0 to 1 and back: gathers speed, holds, eases off
	if tr_t < TR_WAIT: return 0.0
	return smoothstep(0.0, 3.0, tr_t - TR_WAIT) * (1.0 - smoothstep(TR_LEN - 5.0, TR_LEN, tr_t - TR_WAIT))

var rush := 0.0                         # 1 = flat out: the scenery tears past and the dust draws out into lines
var cv                                  # what it draws on: the game, or the scenery's own layer (areas.gd)

func _init(game) -> void:
	g = game
	cv = game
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
	vt *= 1.0 + 3.2 * rush
	if tr_t >= 0.0:
		tr_t += dt
		var tk := _tr_k()
		tr_teth += dt * 210.0 * tk
		vt *= 1.0 + 0.5 * tk
		if tr_t > TR_WAIT + TR_LEN: tr_t = -1.0
	scroll_v += (vt - scroll_v) * minf(1.0, dt * (1.6 if g.boss != null or rush > 0.0 else 0.55))
	scroll += scroll_v * dt
	# the geography clock: never behind the stage, creeping on while the stage waits; a restart starts it over
	if st.stage_t < geo_st - 0.5: geo_t = st.stage_t
	geo_st = st.stage_t
	geo_t = clampf(geo_t + GEO_CREEP * dt, st.stage_t, st.stage_t + GEO_LEAD)

# the clock the planet and the tether's growth follow (see GEO_CREEP)
func geo() -> float:
	return geo_t if g.mode != "title" else g.t

# the clock the tether's arrival and exit follow: the stage's own, so its entrance and exit stay on their beats
func beat() -> float:
	return g.stage.stage_t if g.mode != "title" else g.t

static func _pl_frame(t: float) -> float:
	for i in range(PL_KEYS.size() - 1):
		var a: Array = PL_KEYS[i]
		var b: Array = PL_KEYS[i + 1]
		if t <= b[0]: return lerpf(a[1], b[1], smoothstep(0.0, 1.0, (t - a[0]) / (b[0] - a[0])) * 0.5 + 0.5 * (t - a[0]) / (b[0] - a[0]))
	return PL_KEYS[PL_KEYS.size() - 1][1]

func _tex(k: String):
	return g.tex.get(k)

func _blit(k: String, x: float, y: float, a: float = 1.0, flip: bool = false) -> void:
	var tx = _tex(k)
	if tx == null: return
	var w: float = g.dims[k].w
	var h: float = g.dims[k].h
	var col := Color(1, 1, 1, a)
	if flip: cv.draw_texture_rect(g.flip_tex(k), Rect2(round(x), round(y), w, h), false, col)
	else: cv.draw_texture_rect(tx, Rect2(round(x), round(y), w, h), false, col)

# where the new stages hang the planet, and whether the spine passes (placeholders)
const SCENE := {"lantern": {"dy": 250.0, "mx": false, "my": false, "spine": false}, "swallow": {"dy": 0.0, "mx": false, "my": true, "spine": true},
	"heart": {"dy": 0.0, "mx": true, "my": false, "spine": true}, "ebb": {"dy": 170.0, "mx": true, "my": false, "spine": false}}
var spine := true

func draw(pan: float) -> void:
	var bt: float = g.t
	var W: float = g.W
	var H: float = g.H
	cv.draw_rect(Rect2(0, 0, W, H), Color8(4, 5, 12))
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
		cv.draw_rect(Rect2(round(sx) - 1, round(sy), 3, 1), c)
		cv.draw_rect(Rect2(round(sx), round(sy) - 1, 1, 3), c)
	# the infected planet: neighbouring steps crossfade
	var k := clampf(bt / PL_T, 0.0, 1.0) * (PL_N - 1)
	if g.mode != "title": k = clampf(_pl_frame(maxf(0.0, geo_t)), 0.0, PL_N - 1.0)
	var pi := mini(PL_N - 2, int(floor(k)))
	var pf := k - pi
	var sc: Dictionary = SCENE.get(g.course_id, {}) if g.stage.course != null and g.mode != "title" else {}
	spine = sc.get("spine", true)
	if not sc.is_empty():
		var at := Vector2(W if sc.mx else 0.0, (H if sc.my else 0.0) + sc.dy)
		cv.draw_set_transform(at, 0.0, Vector2(-1.0 if sc.mx else 1.0, -1.0 if sc.my else 1.0))
	var air: bool = g.course_id == "" and g.mode != "title"
	if air:
		_planet("bio_pl_%02d" % pi, ox - 45, 1.0)
		if pf > 0.01: _planet("bio_pl_%02d" % (pi + 1), ox - 45, pf)
		_cities(ox - 45, k)
		_air(ox, k)
	else:
		_blit("bio_pl_%02d" % pi, ox - 45, 0)
		if pf > 0.01: _blit("bio_pl_%02d" % (pi + 1), ox - 45, 0, pf)
	if not sc.is_empty(): cv.draw_set_transform(Vector2.ZERO)
	_eclipse(ox, bt)
	_wreck(ox - pan * 0.25, bt)
	_mid_layers(ox, pan, bt, geo(), beat())
	_streaks(ox)
	_near(ox, pan, bt)

# ---------------------------------------------------------------- eclipse and settlement lights

func eclipse_start() -> void:
	ecl_on = true
	ecl_t0 = g.t + 2.0

func _light_field() -> Array:
	if not lights.is_empty(): return lights
	var towns := [[70, 432, 30, 12, 30, 11, INF], [122, 502, 20, 10, 18, 23, 5.2], [188, 382, 24, 10, 20, 37, INF],
		[218, 472, 16, 9, 12, 41, 6.4], [96, 576, 24, 10, 14, 53, INF], [36, 548, 13, 8, 7, 67, INF],
		[152, 612, 16, 7, 8, 71, INF]]
	for tw in towns:
		var sd: int = tw[5]
		for i in int(tw[4]):
			var a := hash01(sd * 131 + i * 17) * TAU
			var r := pow(hash01(sd * 137 + i * 19), 1.6)
			lights.append({"x": tw[0] + cos(a) * r * tw[2], "y": tw[1] + sin(a) * r * tw[3],
				"s": 0.9 + hash01(sd + i * 3) * 0.9, "a": 0.35 + hash01(sd + i * 7) * 0.65,
				"die": float(tw[6]) + hash01(sd + i * 11) * 1.6})
	var rivers := [[[238, 302], [212, 362], [192, 432], [162, 512], [136, 592]],
		[[18, 392], [54, 442], [70, 502], [54, 572]],
		[[152, 622], [186, 562], [206, 502], [228, 432]]]
	for li in rivers.size():
		var line: Array = rivers[li]
		for sg in line.size() - 1:
			var p0: Array = line[sg]
			var p1: Array = line[sg + 1]
			var n := maxi(2, roundi(Vector2(p1[0] - p0[0], p1[1] - p0[1]).length() / 9.0))
			for i in n:
				var u := (i + hash01(li * 211 + sg * 31 + i * 13) * 0.7) / n
				if hash01(li * 223 + sg * 37 + i * 17) < 0.3: continue
				lights.append({"x": p0[0] + (p1[0] - p0[0]) * u + (hash01(li + i * 3 + sg) - 0.5) * 5.0,
					"y": p0[1] + (p1[1] - p0[1]) * u + (hash01(li + i * 5 + sg) - 0.5) * 4.0,
					"s": 0.8 + hash01(li * 7 + i + sg) * 0.8, "a": 0.3 + hash01(li * 11 + i * 3) * 0.6,
					"die": (6.0 + hash01(i * 7 + sg) * 1.8) if (li == 2 and sg > 1) else INF})
	return lights

func _ecl_alpha(d: float) -> float:
	# the HTML's radial gradient: 0.62 out to 170, 0.5 at 256, nothing at 275
	if d <= 170.0: return 0.62
	if d <= 256.1: return lerpf(0.62, 0.5, (d - 170.0) / 86.1)
	if d <= 275.0: return lerpf(0.5, 0.0, (d - 256.1) / 18.9)
	return 0.0

func _eclipse(ox: float, bt: float) -> void:
	if ecl_on and bt < ecl_t0 - 4.0: ecl_on = false     # a new run started under us
	var age := (bt - ecl_t0) if ecl_on else -1.0
	if age >= 0.0 and age < ECL_CROSS + 2.0:
		var u := clampf(age / ECL_CROSS, 0.0, 1.0)
		var ease := u * u * (3.0 - 2.0 * u)
		var cx: float = ox - 270.0 + ease * (g.W + 540.0)
		var cy := 470.0
		var fade := minf(1.0, minf(age / 1.5, (ECL_CROSS + 2.0 - age) / 2.0))
		# the moon's limb: a dark disc, softest at its edge
		var rings := [0.0, 0.55, 0.8, 0.9, 0.95, 1.0]
		var N := 56
		for ri in rings.size() - 1:
			for j in N:
				var a0 := TAU * j / N
				var a1 := TAU * (j + 1) / N
				var pts := PackedVector2Array()
				var cols := PackedColorArray()
				for q in [[rings[ri], a0], [rings[ri + 1], a0], [rings[ri + 1], a1], [rings[ri], a1]]:
					var v := Vector2(cos(q[1]) * 275.0 * q[0], sin(q[1]) * 300.0 * q[0])
					pts.append(Vector2(cx, cy) + v)
					cols.append(Color8(3, 4, 10, int(255.0 * _ecl_alpha(v.length()) * fade)))
				if pts[1].x < -10 and pts[2].x < -10 and pts[0].x < -10: continue
				if pts[1].x > g.W + 10 and pts[2].x > g.W + 10 and pts[0].x > g.W + 10: continue
				cv.draw_polygon(pts, cols)
		# (the thin bone-grey rim on the leading edge is gone: it read as a stray line, Pat's notes, Dec 18)
	# settlement lights on the night side: they flare as the limb passes; some go dark for good
	var base := 0.07
	if age >= 0.0: base = (0.14 + 0.34 * sin(minf(1.0, age / ECL_CROSS) * PI)) if age < ECL_CROSS else 0.2
	for p in _light_field():
		var a: float = base * p.a
		if age >= p.die: a *= maxf(0.0, 1.0 - (age - p.die) / 1.4)
		if a < 0.01 or p.y < 150.0: continue
		var c := Vector2(ox + p.x, p.y)
		cv.draw_circle(c, p.s * 2.6, Color8(232, 228, 214, int(255.0 * a * 0.16)))
		cv.draw_rect(Rect2(c.x - p.s / 2.0, c.y - p.s / 2.0, p.s, p.s), Color8(238, 234, 222, int(255.0 * a)))

# ---------------------------------------------------------------- the Ossuary wreck

func wreck_start(x: float, y: float) -> void:
	wreck = {"t0": g.t, "x": x, "y": y}
	tr_t = 0.0
	eclipse_start()

func _wreck_make() -> Array:
	# the death state the fight ended in: flesh under the damaged hull, kept whole,
	# shrunk smooth to each step size at art size (never scaled in the draw)
	var out := []
	if not g.tex.has("bio_os_F") or not g.tex.has("bio_osd_B"): return out
	var F: Image = g.tex["bio_os_F"].get_image()
	var B: Image = g.tex["bio_osd_B"].get_image()
	if F == null or B == null: return out
	F.convert(Image.FORMAT_RGBA8)
	B.convert(Image.FORMAT_RGBA8)
	var w := F.get_width()
	var h := F.get_height()
	var im := Image.create(w, h, false, Image.FORMAT_RGBA8)
	im.blend_rect(F, Rect2i(0, 0, w, h), Vector2i.ZERO)
	im.blend_rect(B, Rect2i(0, 0, w, h), Vector2i.ZERO)
	# her faces burn as they were at the end: broken (Pat, Dec 26)
	var bank: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://data/ossuary_bank.json"))
	for k in bank.h:
		var hd: Image = load("res://art/side/head_%s.png" % k).get_image()
		hd.convert(Image.FORMAT_RGBA8)
		im.blend_rect(hd, Rect2i(20 * 48, 3 * 56, 48, 56), Vector2i(int(bank.h[k][0]), int(bank.h[k][1])))
	for k in ["bio_sw_hair_left", "bio_sw_hair_right"]:
		var hr: Image = g.tex[k].get_image()
		hr.convert(Image.FORMAT_RGBA8)
		im.blend_rect(hr, Rect2i(0, 0, w, h), Vector2i.ZERO)
	# Pat's notes, Dec 18: the holes where the lost parts were cut out looked unfinished, so the wreck keeps its
	# whole burnt shape (the shear polygons are no longer cut)
	for k in WRECK_STEPS:
		var c := im.duplicate() as Image
		c.resize(maxi(2, roundi(w * k)), maxi(2, roundi(h * k)), Image.INTERPOLATE_LANCZOS)
		out.append(ImageTexture.create_from_image(c))
	return out

func _wreck(nx: float, bt: float) -> void:
	if wreck.is_empty(): return
	var a: float = bt - wreck.t0
	if a < -0.5 or a > WRECK_LEN:
		wreck = {}
		return
	if wreck_tex.is_empty(): wreck_tex = _wreck_make()
	if wreck_tex.is_empty(): return
	var i := 0
	while i < WRECK_AT.size() - 1 and a >= WRECK_AT[i + 1]: i += 1
	var nxt: float = WRECK_AT[i + 1] if i + 1 < WRECK_AT.size() else INF
	var f := (1.0 - (nxt - a) / 0.6) if nxt - a < 0.6 else 0.0
	# it sinks down and toward the middle, slowing as it goes
	var u := 1.0 - pow(1.0 - minf(1.0, a / WRECK_LEN), 2.0)
	var cx: float = nx + wreck.x + (180.0 - wreck.x) * 0.4 * u
	var cy: float = wreck.y + 34.0 + 230.0 * u
	var fade := (a / 0.4 if a < 0.4 else 1.0) * ((WRECK_LEN - a) / 5.0 if a > WRECK_LEN - 5.0 else 1.0)
	# burnt dark: the shape and a trace of its light, far under the bullets
	for pass_i in 2:
		var j := i + pass_i
		var al := (1.0 - f * 0.5) if pass_i == 0 else f
		if j >= wreck_tex.size() or al * fade <= 0.01: continue
		var tx: Texture2D = wreck_tex[j]
		cv.draw_texture(tx, Vector2(roundf(cx - tx.get_width() / 2.0), roundf(cy - tx.get_height() / 2.0)), Color(0.21, 0.19, 0.24, al * fade))
	# its seams cool: a few dim embers die out over the first seconds
	var heat := maxf(0.0, 1.0 - a / 9.0) * fade
	var k: float = WRECK_STEPS[i]
	if heat > 0.02:
		for j in WRECK_EMBERS.size():
			var em: Array = WRECK_EMBERS[j]
			var fl := 0.55 + 0.45 * sin(g.t * (5.0 + j) + j * 1.7)
			g.glow_on(cv, Vector2(roundf(cx + (em[0] - 121) * k), roundf(cy + (em[1] - 165.5) * k)), 3.0 + 2.0 * k, Color(1.0, 0.59, 0.27, 0.22 * heat * fl))

func _mid_layers(ox: float, pan: float, bt: float, gt: float, sb: float) -> void:
	var H: float = g.H
	if spine and _tex("bio_tz00") != null and sb > TETH_IN and sb < TETH_OUT + 5.0:
		var slide := 0.0
		if sb < TETH_IN + 5.0: slide = 1.0 - pl_ease((sb - TETH_IN) / 5.0)
		elif sb > TETH_OUT: slide = pl_ease((sb - TETH_OUT) / 5.0)
		var n := TETH_Z.size()
		var kk := clampf((gt - TETH_IN) / (TETH_NEAR - TETH_IN), 0.0, 1.0) * (n - 1)
		var zi := mini(n - 2, int(floor(kk)))
		var zf := kk - zi
		zf = 0.0 if zf < 0.7 else (zf - 0.7) / 0.3
		var len1 := Vector2(TETH_Z[4][1], TETH_Z[4][2]).length()
		var fr := fposmod((scroll * 0.22 + tr_teth) / len1, 1.0)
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
		var ln: float = (6.0 + 34.0 * sl if d.near else 2.0 + 8.0 * sl) * d.k * (1.0 + 0.012 * maxf(0.0, scroll_v - 420.0) / 4.2)
		var c := Color8(214, 196, 184) if d.near else Color8(170, 150, 190)
		c.a = (0.07 + 0.08 * sl) if d.near else (0.06 + 0.06 * sl)
		c.a += 0.07 * clampf((scroll_v - 420.0) / 900.0, 0.0, 1.0)
		cv.draw_rect(Rect2(round(ox + d.x), round(y - ln), 1, round(ln)), c)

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
