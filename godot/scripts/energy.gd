extends RefCounted
# Energy overhaul prototype (#17 Dec 19, Pat: "im eager to see what comes in the overhaul"), test only behind
# --energy until Pat picks it. One recipe for player energy, proved on two things first: the main shot and the graft
# seat. Each piece is a baked shape in stepped bands on the art-pixel grid (no smooth gradients, art rule 7):
#   hot core     white-hot spine, widest the instant it leaves the muzzle
#   sheath       the gun's colour in three steps outward, the outer step thin and faint
#   falloff      over its first 0.18 s a bolt cools: the core narrows and the sheath deepens; the tail stretches
# The graft seat replaces the wine line and bone spark: a pink-to-bone strand of the same recipe pulls the plate in,
# and when it seats a hot ring closes onto the slot. One cue, at the moment that matters (Muse's subtraction rule).

var g
var cache := {}
var seats: Array = []          # [x, y, t]: closing rings where a plate just seated

const HOT := [0.0, 0.08, 0.18]                       # bolt ages that pick the hot, warm and cool bake
const SEAT_LIFE := 0.2

func _init(game) -> void:
	g = game

# a capsule along +y (head at the top): w wide, l long; t (0 hot .. 2 cool) sets the core and band widths
func _bake(r: Array, w: int, l: int, t: int) -> Texture2D:
	var key := "%s_%d_%d_%d" % [str(r[2]), w, l, t]
	var it = cache.get(key)
	if it != null: return it
	var im := Image.create(w, l, false, Image.FORMAT_RGBA8)
	var core: float = [0.36, 0.28, 0.22][t]
	var hw := w * 0.5
	for y in l:
		# the head is the top hw px; below it the bolt tapers to a point at the tail
		var v := float(y) / float(l - 1)
		var head := hw / float(l)
		var half: float
		if v < head: half = hw * sqrt(maxf(0.0, 1.0 - pow((head - v) / head, 2.0)))
		else: half = hw * pow(1.0 - (v - head) / (1.0 - head), 0.7)
		for x in w:
			var dx := absf(x + 0.5 - hw)
			if half <= 0.01 or dx > half: continue
			var d := dx / half                                 # 0 spine .. 1 edge
			var fade := clampf(1.0 - (v - 0.5) / 0.5, 0.0, 1.0) if v > 0.5 else 1.0
			var c: Color
			if d < core and v < 0.8: c = r[0]
			elif d < core + 0.2: c = Color(r[1], 1.0)
			elif d < core + 0.42: c = Color(r[2], 1.0)
			elif d < 0.8: c = Color(r[3], 0.78)
			else: c = Color(r[4], 0.42)
			# the tail steps down in alpha (four bands), never a smooth ramp
			var fa := 1.0
			for b in [0.25, 0.5, 0.75, 1.0]:
				if fade >= b * 0.9: fa = b
			if fade < 0.2: fa = 0.0
			if t == 2 and d >= core + 0.45: fa *= 0.8
			c.a *= fa
			if c.a > 0.02: im.set_pixel(x, y, c)
	it = ImageTexture.create_from_image(im)
	cache[key] = it
	return it

func _ring(R: int, col_in: Color, col_out: Color) -> Texture2D:
	var key := "ring_%d" % R
	var it = cache.get(key)
	if it != null: return it
	var n := R * 2 + 2
	var im := Image.create(n, n, false, Image.FORMAT_RGBA8)
	for y in n:
		for x in n:
			var d := absf(Vector2(x + 0.5 - n * 0.5, y + 0.5 - n * 0.5).length() - R)
			if d < 0.7: im.set_pixel(x, y, col_in)
			elif d < 1.5: im.set_pixel(x, y, Color(col_out, 0.85))
			elif d < 2.4: im.set_pixel(x, y, Color(col_out, 0.35))
	it = ImageTexture.create_from_image(im)
	cache[key] = it
	return it

# the main shot: drawn head at the bolt, tail behind along its flight
func draw_main(s, r: Array) -> void:
	var t := 0
	for i in 3:
		if s.age >= HOT[i]: t = i
	var w := 11 if g.focus else 10
	var l := 40 + t * 5 + (6 if g.focus else 0)
	var tex := _bake(r, w, l, t)
	var v := Vector2(s.vx, s.vy)
	var a := atan2(v.x, -v.y) if v.length() > 0.01 else 0.0
	var head := Vector2(round(s.x), round(s.y) - 7.0)
	g.draw_set_transform(head + Vector2(-round(g.pan), 0) + g.draw_sk, a, Vector2.ONE)
	g.draw_texture(tex, Vector2(-w * 0.5, 0.0))
	g.draw_set_transform(Vector2(-round(g.pan), 0) + g.draw_sk)

# a plate in flight: a strand from the catch point to where the plate is now, pink at the catch, bone at the plate
func draw_strand(from: Vector2, to: Vector2, u: float) -> void:
	var pink: Array = g.GRAFT_PINK
	var d := to - from
	if d.length() < 1.0: return
	var n := Vector2(-d.y, d.x).normalized()
	var steps := int(d.length() / 2.0) + 2
	var a := 1.0 - u * 0.4
	for i in steps:
		var k := float(i) / float(steps - 1)
		var p := from + d * k + n * sin(k * PI) * 3.0 * (1.0 - u)
		var q := Vector2(round(p.x), round(p.y))
		var sheath: Color = pink[2] if k < 0.5 else g.C_BONE
		g.draw_rect(Rect2(q - Vector2(1, 1), Vector2(3, 3)), Color(sheath, 0.35 * a))
		g.draw_rect(Rect2(q, Vector2(1, 1)), Color(pink[0], a))

func seat(p: Vector2) -> void:
	seats.append([p.x, p.y, 0.0])

func tick(dt: float) -> void:
	for q in seats: q[2] += dt
	seats = seats.filter(func(q): return q[2] < SEAT_LIFE)

func draw_seats() -> void:
	var pink: Array = g.GRAFT_PINK
	for q in seats:
		var u: float = q[2] / SEAT_LIFE
		var R: int = int(round(lerpf(8.0, 3.0, u * u)))
		var tex := _ring(R, pink[0], pink[1] if u < 0.5 else g.C_BONE)
		var c := Vector2(round(q[0]), round(q[1]))
		g.draw_texture(tex, c - Vector2(R + 1, R + 1), Color(1, 1, 1, 1.0 - u * 0.6))
		if u < 0.35:
			g.draw_rect(Rect2(c - Vector2(0, 2), Vector2(1, 5)), pink[0])
			g.draw_rect(Rect2(c - Vector2(2, 0), Vector2(5, 1)), pink[0])
