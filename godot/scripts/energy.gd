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
	var key := "%s_%d_%d_%d" % [str(r), w, l, t]   # the whole ramp: two guns sharing a mid step must not share a bolt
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
			# four bands, falling monotonically with the fade (ChatGPT review: a fade of 0.20-0.225 used to fall
			# through every band and snap back to full)
			var fa := 0.0
			if fade >= 0.9: fa = 1.0
			elif fade >= 0.675: fa = 0.75
			elif fade >= 0.45: fa = 0.5
			elif fade >= 0.225: fa = 0.25
			if t == 2 and d >= core + 0.45: fa *= 0.8
			c.a *= fa
			if c.a > 0.02: im.set_pixel(x, y, c)
	it = ImageTexture.create_from_image(im)
	cache[key] = it
	return it

func _ring(R: int, col_in: Color, col_out: Color) -> Texture2D:
	var key := "ring_%d_%s_%s" % [R, col_in.to_html(), col_out.to_html()]   # the seat ring turns pink to bone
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

# a slanted ring round a shot (the TALON hoops), baked like the seat ring: a hot inner line, the colour, a faint
# outer step, on an ellipse rx by ry art px, so it stays on the pixel grid and is never a drawn stroke
func _hoop_tex(rx: int, ry: int, hot: Color, col: Color) -> Texture2D:
	var key := "hoop_%d_%d_%s_%s" % [rx, ry, hot.to_html(), col.to_html()]
	var it = cache.get(key)
	if it != null: return it
	var w := rx * 2 + 6
	var h := ry * 2 + 6
	var im := Image.create(w, h, false, Image.FORMAT_RGBA8)
	for y in h:
		for x in w:
			var dx := (x + 0.5 - w * 0.5)
			var dy := (y + 0.5 - h * 0.5)
			var e := sqrt(pow(dx / float(rx), 2.0) + pow(dy / float(ry), 2.0))
			var d := absf(e - 1.0) * float(ry + rx) * 0.5
			var front := dy > 0.0          # the near half (lower on screen) is hot, the far half cooler
			if d < 0.6: im.set_pixel(x, y, hot if front else Color(col, 0.9))
			elif d < 1.4: im.set_pixel(x, y, Color(col, 0.85 if front else 0.5))
			elif d < 2.3: im.set_pixel(x, y, Color(col, 0.3 if front else 0.15))
	it = ImageTexture.create_from_image(im)
	cache[key] = it
	return it

# a ring of hot light (Pat's reference, Dec 20 9:13 AM): a white-hot core line all the way round, a hot amber band,
# then two faint amber glow steps outward, even all round (no cool far side)
func _light_ring_tex(rx: int, ry: int) -> Texture2D:
	var key := "lring_%d_%d" % [rx, ry]
	var it = cache.get(key)
	if it != null: return it
	var w := rx * 2 + 10
	var h := ry * 2 + 10
	var im := Image.create(w, h, false, Image.FORMAT_RGBA8)
	var core := Color(1.0, 0.97, 0.9)
	var hot := Color(1.0, 0.66, 0.3)
	var amber := Color(1.0, 0.55, 0.2)
	for y in h:
		for x in w:
			var dx := (x + 0.5 - w * 0.5)
			var dy := (y + 0.5 - h * 0.5)
			var e := sqrt(pow(dx / float(rx), 2.0) + pow(dy / float(ry), 2.0))
			var d := absf(e - 1.0) * float(ry + rx) * 0.5
			if d < 0.55: im.set_pixel(x, y, core)
			elif d < 1.4: im.set_pixel(x, y, Color(hot, 0.95))
			elif d < 2.6: im.set_pixel(x, y, Color(amber, 0.42))
			elif d < 4.0: im.set_pixel(x, y, Color(amber, 0.16))
	it = ImageTexture.create_from_image(im)
	cache[key] = it
	return it

func draw_light_ring(c: Vector2, rx: float, ry: float, a: float, ang: float = 0.0) -> void:
	if a <= 0.02: return
	var tex := _light_ring_tex(maxi(3, int(round(rx))), maxi(1, int(round(ry))))
	var q := Vector2(round(c.x), round(c.y))
	g.draw_set_transform(q + Vector2(-round(g.pan), 0) + g.draw_sk, ang, Vector2.ONE)
	g.draw_texture(tex, -tex.get_size() * 0.5, Color(1, 1, 1, a))
	g.draw_set_transform(Vector2(-round(g.pan), 0) + g.draw_sk)

func draw_hoop(c: Vector2, fwd: Vector2, rx: float, ry: float, hot: Color, col: Color, a: float) -> void:
	if a <= 0.02: return
	var tex := _hoop_tex(maxi(2, int(round(rx))), maxi(1, int(round(ry))), hot, col)
	var ang := atan2(fwd.x, -fwd.y)
	var q := Vector2(round(c.x), round(c.y))
	g.draw_set_transform(q + Vector2(-round(g.pan), 0) + g.draw_sk, ang, Vector2.ONE)
	g.draw_texture(tex, -tex.get_size() * 0.5, Color(1, 1, 1, a))
	g.draw_set_transform(Vector2(-round(g.pan), 0) + g.draw_sk)

# the TALON lance's envelope (team "dream big", Pat Dec 20 8:54 AM "go bigger"): a wide churning plume baked in
# stepped bands from wrapping value noise, a dark turbulent interior with bright streaks and a ragged faint rim. It
# tiles top to bottom (period PH) so a column of them reads as one; four frames churn it.
const PH := 64
var _pn := []
func _pnoise(x: float, y: float, seed: int) -> float:
	if _pn.is_empty():
		var rng := RandomNumberGenerator.new()
		rng.seed = 4417
		for i in 64 * PH: _pn.append(rng.randf())
	var gx := int(floor(x)); var gy := int(floor(y))
	var fx := x - gx; var fy := y - gy
	var w := 64
	var a: float = _pn[(posmod(gy, PH) * w + posmod(gx + seed, w))]
	var b: float = _pn[(posmod(gy, PH) * w + posmod(gx + 1 + seed, w))]
	var c: float = _pn[(posmod(gy + 1, PH) * w + posmod(gx + seed, w))]
	var d: float = _pn[(posmod(gy + 1, PH) * w + posmod(gx + 1 + seed, w))]
	fx = fx * fx * (3.0 - 2.0 * fx); fy = fy * fy * (3.0 - 2.0 * fy)
	return lerpf(lerpf(a, b, fx), lerpf(c, d, fx), fy)

func _plume_tex(w: int, r: Array, fr: int) -> Texture2D:
	var key := "plume_%d_%d_%s" % [w, fr, str(r)]
	var it = cache.get(key)
	if it != null: return it
	var im := Image.create(w, PH, false, Image.FORMAT_RGBA8)
	var dark := Color(r[4].darkened(0.55), 1.0)
	for y in PH:
		for x in w:
			var d := absf(x + 0.5 - w * 0.5) / (w * 0.5)
			# octaves that wrap every PH rows (the noise grid is PH tall), stretched along the flight
			var yy := float(y + fr * 16)
			# calm (Pat Dec 20 9:04 AM: Gemini's busy swirls were "too much"): one big slow octave, few bright streaks,
			# and a soft rim that falls off in steps toward the edge, so it reads as a glow round the lance, not a pattern
			var n := _pnoise(x * 0.09, yy * 0.0625, 0) * 0.8 + _pnoise(x * 0.22, yy * 0.125, 7) * 0.2
			var edge := 0.9 + 0.1 * _pnoise(1.0, yy * 0.0625, 31)
			if d > edge: continue
			var u := d / edge
			var c: Color
			if u > 0.85: c = Color(r[4], 0.12)
			elif u > 0.68: c = Color(r[3], 0.22)
			elif u > 0.45:
				c = Color(r[3], 0.36) if n > 0.6 else Color(dark, 0.34)
			else:
				if n > 0.72: c = Color(r[2], 0.55)
				elif n > 0.5: c = Color(r[3], 0.46)
				else: c = Color(dark, 0.46)
			im.set_pixel(x, y, c)
	it = ImageTexture.create_from_image(im)
	cache[key] = it
	return it

# a run of the plume from top (its front) back along -fwd for len px; phase keeps the churn moving with the shot so
# neighbouring runs line up; al fades it
# SHEAR's sickle (Pat note37, Dec 20): a crescent cut from a disc by a second disc, so the tips taper for free. The
# convex edge is the hot cutting edge (white, then pale), the inner curve dark. T1 a thin even crescent, T2 heavier
# and hooked (the cut is pushed off centre so one horn curls long), T3 a double-edged reaping blade (a smaller crescent
# set back to back on the inner side). Stepped bands only.
func sickle_tex(r: Array, t: int) -> Texture2D:
	var key := "sickle_%d_%s" % [t, str(r)]
	var it = cache.get(key)
	if it != null: return it
	var S: int = [17, 19, 23][clampi(t, 1, 3) - 1]
	var im := Image.create(S, S, false, Image.FORMAT_RGBA8)
	var c := Vector2(S * 0.5, S * 0.5)
	var R := S * 0.44
	var cut: Array = [[0.92, 0.46, 0.0], [0.88, 0.40, 0.22], [0.84, 0.36, 0.30]][clampi(t, 1, 3) - 1]
	var Ri: float = R * cut[0]
	var ci := c + Vector2(R * cut[1], R * cut[2])
	for y in S:
		for x in S:
			var p := Vector2(x + 0.5, y + 0.5)
			var col := Color(0, 0, 0, 0)
			var dout := R - p.distance_to(c)
			var din := p.distance_to(ci) - Ri
			if dout >= 0.0 and din >= 0.0:
				if dout < 1.0: col = Color(r[0], 1.0)
				elif dout < 2.0: col = Color(r[1], 1.0)
				elif din < 1.1: col = Color(r[1], 1.0) if t >= 3 else Color(r[4], 0.92)   # T3: the inner curve cuts too
				elif t >= 3 and din < 2.2: col = Color(r[4], 0.92)
				elif dout < 3.2: col = Color(r[2], 1.0)
				else: col = Color(r[3], 0.95)
			elif false:
				# the back blade (tried and dropped: two crescents back to back read as a ring, not one vicious shape): a smaller crescent whose convex edge faces the other way, inside the main cut
				var c2 := c + Vector2(R * 0.55, 0)
				var R2 := R * 0.62
				var ci2 := c2 - Vector2(R2 * 0.42, 0)
				var d2o := R2 - p.distance_to(c2)
				var d2i := p.distance_to(ci2) - R2 * 0.84
				if d2o >= 0.0 and d2i >= 0.0 and din < 0.0:
					if d2o < 1.0: col = Color(r[0], 1.0)
					elif d2i < 1.0: col = Color(r[4], 0.9)
					else: col = Color(r[2], 1.0)
			if col.a > 0.0: im.set_pixel(x, y, col)
	it = ImageTexture.create_from_image(im)
	cache[key] = it
	return it

func draw_tex_rot(tex: Texture2D, c: Vector2, ang: float, a: float) -> void:
	var h := Vector2(round(c.x), round(c.y))
	g.draw_set_transform(h + Vector2(-round(g.pan), 0) + g.draw_sk, ang, Vector2.ONE)
	g.draw_texture(tex, -Vector2(tex.get_width(), tex.get_height()) * 0.5, Color(1, 1, 1, a))
	g.draw_set_transform(Vector2(-round(g.pan), 0) + g.draw_sk)

# SHEAR's sword of energy (Pat note38): a long leaf blade, both cutting edges hot and bold, the body dark between
# them with a thin pale fuller up the middle; the tip is a narrowing point, not an arrowhead (no barbs, no shoulders).
func sword_tex(r: Array, w: int, l: int) -> Texture2D:
	var key := "sword_%d_%d_%s" % [w, l, str(r)]
	var it = cache.get(key)
	if it != null: return it
	var im := Image.create(w, l, false, Image.FORMAT_RGBA8)
	var hw := w * 0.5
	for y in l:
		var v := float(y) / float(l - 1)            # 0 tip .. 1 base
		# leaf profile: widest a third of the way up from the base, narrowing to the point and a little to the guard
		var half := hw * (pow(sin(clampf(v / 0.68, 0.0, 1.0) * PI * 0.5), 0.8) if v < 0.68 else 1.0 - 0.35 * (v - 0.68) / 0.32)
		for x in w:
			var dx := absf(x + 0.5 - hw)
			if dx > half or half < 0.3: continue
			var e := half - dx                       # distance in from the edge
			var col: Color
			# hot white edges on both sides, a pale fuller, and two deep channels either side of it (ChatGPT review)
			if e < 1.5: col = Color(r[0], 1.0)
			elif e < 2.5: col = Color(r[1], 1.0)
			elif dx < 0.75: col = Color(r[1], 0.9)    # the fuller
			elif dx < 2.0: col = Color(r[4].darkened(0.35), 0.95)   # the channels
			elif e < 3.5: col = Color(r[2], 0.95)
			else: col = Color(r[4], 0.85)
			im.set_pixel(x, y, col)
	it = ImageTexture.create_from_image(im)
	cache[key] = it
	return it

# ChatGPT's SHEAR sword concept (Dec 20 A/B, F3 in game): its light, cut to a material strip by
# tools/godot/shear_sword_cut.py (art/fx_shear_sword_mat.png, u across the blade, v tip to base), sampled into the
# game's own leaf silhouette so the hit shape stays exactly the drawn shape; the edges keep the same hot bands
var sword_mat: Image
func sword_tex_mat(r: Array, w: int, l: int) -> Texture2D:
	var key := "swordmat_%d_%d_%s" % [w, l, str(r)]
	var it = cache.get(key)
	if it != null: return it
	if sword_mat == null:
		var t: Texture2D = load("res://art/fx_shear_sword_mat.png")
		sword_mat = t.get_image()
		if sword_mat.is_compressed(): sword_mat.decompress()
	var mw := sword_mat.get_width()
	var mh := sword_mat.get_height()
	var im := Image.create(w, l, false, Image.FORMAT_RGBA8)
	var hw := w * 0.5
	for y in l:
		var v := float(y) / float(l - 1)
		var half := hw * (pow(sin(clampf(v / 0.68, 0.0, 1.0) * PI * 0.5), 0.8) if v < 0.68 else 1.0 - 0.35 * (v - 0.68) / 0.32)
		for x in w:
			var dx := absf(x + 0.5 - hw)
			if dx > half or half < 0.3: continue
			var e := half - dx
			var col: Color
			if e < 1.5: col = Color(r[0], 1.0)
			elif e < 2.5: col = Color(r[1], 1.0)
			else:
				var u := clampf((x + 0.5 - hw) / half * 0.5 + 0.5, 0.0, 0.999)
				var L: float = sword_mat.get_pixel(int(u * mw), clampi(int(v * mh), 0, mh - 1)).r
				if L > 0.8: col = Color(r[0], 0.95)
				elif L > 0.6: col = Color(r[1], 0.92)
				elif L > 0.4: col = Color(r[2], 0.9)
				elif L > 0.2: col = Color(r[3], 0.85)
				else: col = Color(r[4].darkened(0.3), 0.8)
			im.set_pixel(x, y, col)
	it = ImageTexture.create_from_image(im)
	cache[key] = it
	return it

# the true-art A/B (ChatGPT 7891440342): the concept's own silhouette (art/fx_shear_sword_art.png, cut by
# tools/godot/shear_sword_art.py), resized to the sword and recoloured into SHEAR's ramp in stepped bands; its rims
# keep the hot edge, its channels stay dark
var sword_art: Image
func sword_tex_art(r: Array, W: int, l: int) -> Texture2D:
	var key := "swordart_%d_%d_%s" % [W, l, str(r)]
	var it = cache.get(key)
	if it != null: return it
	if sword_art == null:
		var t: Texture2D = load("res://art/fx_shear_sword_art.png")
		sword_art = t.get_image()
		if sword_art.is_compressed(): sword_art.decompress()
	var im: Image = sword_art.duplicate()
	im.resize(W, l, Image.INTERPOLATE_BILINEAR)
	for y in l:
		for x in W:
			var c := im.get_pixel(x, y)
			if c.a < 0.2:
				im.set_pixel(x, y, Color(0, 0, 0, 0))
				continue
			var L := c.r
			var col: Color
			if L > 0.82: col = Color(r[0], 1.0)
			elif L > 0.62: col = Color(r[1], 1.0)
			elif L > 0.42: col = Color(r[2], 0.95)
			elif L > 0.22: col = Color(r[3], 0.9)
			else: col = Color(r[4].darkened(0.3), 0.88)
			if c.a < 0.55: col.a *= 0.55   # its soft outer flares stay faint (ambient, not edge)
			im.set_pixel(x, y, col)
	it = ImageTexture.create_from_image(im)
	cache[key] = it
	return it

# ChatGPT's sickles (F3 A/B): art/fx_shear_sickle_art1..3.png, cut and turned by tools/godot/shear_sickle_art.py so the
# horns point +x like ours, recoloured into the ramp in bands at our sickle's size (so the hit points still line up)
var sickle_art: Array = []
func sickle_tex_art(r: Array, t: int) -> Texture2D:
	t = clampi(t, 1, 3)
	var key := "sickleart_%d_%s" % [t, str(r)]
	var it = cache.get(key)
	if it != null: return it
	if sickle_art.is_empty():
		for i in 3:
			var tx: Texture2D = load("res://art/fx_shear_sickle_art%d.png" % (i + 1))
			var img := tx.get_image()
			if img.is_compressed(): img.decompress()
			sickle_art.append(img)
	var S: int = [17, 19, 23][t - 1]
	var im: Image = sickle_art[t - 1].duplicate()
	im.resize(S, S, Image.INTERPOLATE_BILINEAR)
	for y in S:
		for x in S:
			var c := im.get_pixel(x, y)
			if c.a < 0.25:
				im.set_pixel(x, y, Color(0, 0, 0, 0))
				continue
			var L := c.r
			# Carapace T1 is thin after the shrink: lift it so the cutting edge still lands on the hot band (ChatGPT's note)
			if t == 1: L = minf(1.0, pow(L, 0.7) * 1.08)
			var col: Color
			if L > 0.8: col = Color(r[0], 1.0)
			elif L > 0.6: col = Color(r[1], 1.0)
			elif L > 0.4: col = Color(r[2], 0.95)
			elif L > 0.22: col = Color(r[3], 0.92)
			else: col = Color(r[4].darkened(0.3), 0.9)
			if c.a < 0.55: col.a *= 0.55
			im.set_pixel(x, y, col)
	it = ImageTexture.create_from_image(im)
	cache[key] = it
	return it

func draw_plume(top: Vector2, fwd: Vector2, w: int, len: float, r: Array, phase: float, al: float) -> void:
	if len < 1.0 or al <= 0.02: return
	var tex := _plume_tex(w, r, int(g.t * 14.0) % 4)
	var ang := atan2(fwd.x, -fwd.y)
	var h := Vector2(round(top.x), round(top.y))
	g.draw_set_transform(h + Vector2(-round(g.pan), 0) + g.draw_sk, ang, Vector2.ONE)
	var y := 0.0
	var off := fposmod(phase, float(PH))
	while y < len:
		var src_y := fposmod(off + y, float(PH))
		var take := minf(float(PH) - src_y, len - y)
		g.draw_texture_rect_region(tex, Rect2(-w * 0.5, y, w, take), Rect2(0, src_y, w, take), Color(1, 1, 1, al))
		y += take
	g.draw_set_transform(Vector2(-round(g.pan), 0) + g.draw_sk)

# the main shot: drawn head at the bolt, tail behind along its flight
func draw_main(s, r: Array) -> void:
	# sized by the Focus state it was fired in, so bolts already in flight don't jump when Focus toggles (ChatGPT review)
	draw_bolt(s, r, 11 if s.fk else 10, 40 + (6 if s.fk else 0))

# any straight bolt (every gun's darts and lances share the recipe): w wide, l long at its coolest
func draw_bolt(s, r: Array, w: int, l0: int) -> void:
	var t := 0
	for i in 3:
		if s.age >= HOT[i]: t = i
	var l := l0 + t * 5
	var tex := _bake(r, w, l, t)
	var v := Vector2(s.vx, s.vy)
	var a := atan2(v.x, -v.y) if v.length() > 0.01 else 0.0
	# the head sits 7 px ahead of the bolt along its flight (straight up for most shots; angled wings and talons too)
	var fwd := v.normalized() if v.length() > 0.01 else Vector2(0, -1)
	var head := Vector2(round(s.x + fwd.x * 7.0), round(s.y + fwd.y * 7.0))
	g.draw_set_transform(head + Vector2(-round(g.pan), 0) + g.draw_sk, a, Vector2.ONE)
	g.draw_texture(tex, Vector2(-w * 0.5, 0.0))
	g.draw_set_transform(Vector2(-round(g.pan), 0) + g.draw_sk)

# the same baked bolt placed by its head point and heading, for drawn shots that are not one bolt each (the TALON
# lance's wake and slugs): head is where the rounded front sits, age picks the hot/warm/cool bake
func draw_bolt_at(head: Vector2, fwd: Vector2, age: float, r: Array, w: int, l: int) -> void:
	var t := 0
	for i in 3:
		if age >= HOT[i]: t = i
	var tex := _bake(r, w, l, t)
	var a := atan2(fwd.x, -fwd.y)
	var h := Vector2(round(head.x), round(head.y))
	g.draw_set_transform(h + Vector2(-round(g.pan), 0) + g.draw_sk, a, Vector2.ONE)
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

var seat_t := [-9.0, -9.0, -9.0]   # game time of the last seat ring per plate row: one ring per row at a time

func seat(p: Vector2, ri: int) -> void:
	if ri >= 0 and ri < 3:
		if g.t - seat_t[ri] < 0.12 and g.t >= seat_t[ri]: return
		seat_t[ri] = g.t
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

# ---------------------------------------------------------------- the same recipe on rings and glows
# an energy ring: a faint deep halo, the coloured sheath, a hot core line that cools from white to the colour as heat
# falls (1 hot .. 0 cool). Three solid passes, no gradients.
func ring(c: Vector2, r: float, col: Color, deep: Color, w: float, heat: float, a: float) -> void:
	if r <= 0.5 or a <= 0.01: return
	var n := 96 if r > 120.0 else 64
	g.draw_arc(c, r, 0.0, TAU, n, Color(deep, 0.28 * a), w * 2.6)
	g.draw_arc(c, r, 0.0, TAU, n, Color(col, 0.85 * a), w * 1.3)
	var hot := col.lerp(Color(1.0, 0.98, 0.94), clampf(heat, 0.0, 1.0))
	g.draw_arc(c, r, 0.0, TAU, n, Color(hot, a), maxf(1.0, w * 0.45))

# an energy glow (every g.glow under --energy): the stepped soft light as before, plus a sheath step and a hot
# core in the glow's own colour lifted toward white. Enemy glows stay under the bullets: the core never goes white
# and never past 0.75 alpha (Dec 4 rule: enemy bullets brightest)
func glow_core(c: Vector2, r: float, col: Color) -> void:
	if r < 3.0: return
	# only amber/ember enemy light and cyan/blue player light take a core: a wine or violet glow lifted toward white
	# turns pink, which is reserved for enemy bullets (art rule 6)
	var h := col.h
	if not ((h > 0.02 and h < 0.17) or (h > 0.45 and h < 0.68)): return
	var q := Vector2(round(c.x), round(c.y))
	var sh := maxf(1.0, round(r * 0.42))
	g.draw_circle(q, sh, Color(col.lightened(0.2), minf(0.6, col.a * 0.9)))
	var cr := maxf(1.0, round(r * 0.2))
	g.draw_circle(q, cr, Color(col.lightened(0.5), minf(0.75, col.a * 1.5)))

# an energy stroke for drawn shapes (SEEKER trails, SHEAR blades, LEECH tails): deep faint halo, the colour, a hot core
func line(a: Vector2, b: Vector2, w: float, r: Array, al: float) -> void:
	g.draw_line(a, b, Color(r[4], 0.3 * al), w * 2.2)
	g.draw_line(a, b, Color(r[2], al), w * 1.2)
	g.draw_line(a, b, Color(r[0], al), maxf(1.0, w * 0.4))

func poly(pts: PackedVector2Array, w: float, r: Array, al: float) -> void:
	g.draw_polyline(pts, Color(r[4], 0.3 * al), w * 2.2)
	g.draw_polyline(pts, Color(r[2], al), w * 1.2)
	g.draw_polyline(pts, Color(r[0], al), maxf(1.0, w * 0.4))
