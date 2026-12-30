extends RefCounted
# THE ADMIRAL'S STORM (Dec 23), in place of his old fight (commit b2fa4744). Same ship, same parts, same order, same art.
# HIS HAND: a navy's. Rice in ranks, red lances, searchlights. Everything is straight and drilled. Then the armour comes off and what is
# under it is not drilled at all: the mask's hair is ink, and the heart throws halos. Nothing else in the game writes with rice and lances.
#   port        THE RAIN: every port along the hull fires at once, a sheet of rice with one dry lane that wanders. Volleys, then lances
#   starboard   the same drill, slanted the other way, with a searchlight walking through it
#   chest       MILLSTONES: the two roots turn wheels of rice against each other, the beams close like scissors
#   the mask    THE HAIR: strokes of ink swing from it, lances come through the parting
#   the heart   BLOOM AND HALO: rice curls out both ways at once, halos fly out, hang, and fall
var c
var g
var st
var pen
var key := ""
var mt := 0.0

func setup(o) -> void:
	c = o
	g = o.g
	st = o.st
	pen = load("res://scripts/family/gunshipStorm.gd").new()
	pen.st = st
	pen.g = g
	pen.e = o.e
	pen.rel = g.stats.releases

func tick(dt: float, k: String) -> void:
	if k != key:
		key = k
		pen.mt = 0.0
		pen.tm.clear()
		pen.pens.clear()
	pen.mt += dt
	mt = pen.mt
	pen.veins = k == "chest_open"
	if pen.beat(dt): return
	var calm: bool = g.mercy_t > 0.0
	var lv: int = pen.lv
	match k:
		"port", "stbd":
			var sd := -1 if k == "port" else 1
			_rain(lv, 0.20 * sd)
			var b = c.batts[0 if sd < 0 else 1]
			var q = c.bays[0 if sd < 0 else 1]
			if not b.dead: _volley("vb", 2.3 - 0.1 * lv, Vector2(b.x, b.y + 36.0), 11)
			if not q.dead and pen.due("brood", 6.5): c._brood(sd, 6)
			if not calm: _lances(2.9 if not (b.dead or q.dead) else 2.2, Vector2(b.x, b.y + 36.0) if not b.dead else Vector2(q.x, q.y + 20.0), 1)
			if k == "stbd" and not calm: _search()
		"chest":
			for i in 2:
				var r = c.roots[i]
				if r.dead: continue
				_wheel("w%d" % i, Vector2(r.x, r.y + 20.0), 9 + lv / 2, 88.0, 0.62 if i == 0 else -0.62, 0.115)
			if pen.due("sq", 7.5): c._squadron(6)
			if not calm: _lances(3.0, c.face_pos(), 1)
			if not calm and pen.due("sc", 7.0): _scissors()
		"chest_open":
			var f: Vector2 = c.face_pos()
			var last: bool = c.face.hp < c.face.hp0 * 0.45
			pen.ribbons("h", dt, f + Vector2(0, 8), 11 + lv, 0.215 - 0.006 * lv, 92.0, 0.24, 0.115, 4.0, 0, 0)
			_volley("vf", 2.4 if not last else 1.7, f + Vector2(0, 14), 9)
			if pen.due("sq", 6.5): c._squadron(6)
			if not calm: _lances(3.2 if not last else 2.3, f, 3)
		"heart":
			var h := Vector2(c.e.x, c.e.y + 6.0)
			var low: bool = c.e.hp < c.e.hp0 * 0.45
			_bloom(h, 6 + lv / 2, 96.0, 0.105)
			if pen.due("halo", 3.6 if not low else 2.7): _halos(h, 26 + 2 * lv)
			if not calm: _lances(3.4 if not low else 2.4, h, 3)
			if low and not calm and pen.due("beam", 7.6):
				var way := 1.0 if int(mt / 7.6) % 2 == 0 else -1.0
				for i in 2: g.laser(c.e, 0.0, 6.0, PI / 2.0 + (0.85 if i == 0 else -0.85) - way * 0.28, way * 0.15, 1.5, 3.0, 4.0, true)

# a sheet of rice from wall to wall, and the one dry lane in it. The lane is the whole fight: it wanders, you wander with it
func _lane_x(t: float) -> float: return 180.0 + 92.0 * sin(t * 0.60) + 26.0 * sin(t * 1.55 + 0.8)

func _rain(lv: int, slant: float) -> void:
	var u := fmod(mt, 7.4)
	if u > 6.0: return                       # it lifts for a breath, then falls again
	if not pen.due("rain", 0.15): return
	var n: int = int(pen.tm.get("rain#", 0))
	pen.tm["rain#"] = n + 1
	var L := _lane_x(mt)
	var half := 50.0 - 2.5 * lv
	var a := PI / 2.0 + slant * sin(mt * 0.45)
	var x := -86.0 + 15.0 * (n % 2)
	# up the ladder the lane's walls run red in stretches, one side and then the other, longer each step from x3 (half the time
	# from x8): lean to the pink wall to graze, never into the red one
	var S: int = pen.ladder()
	var run: int = 0 if S < 3 else mini(S, 8)
	while x < 446.0:
		var dx: float = absf(x - L)
		if dx > half and posmod(int(x * 0.5) + n * 7, 5) != 0:
			var sd: int = 8 if x > L else 0
			var r: int = run if dx <= half + 30.0 else 0
			if r > 0 and posmod(n + sd, 16) < r:
				var rb = pen.sharp(x, 196.0, a, 128.0)
				if rb != null: rb.life = 10.0
			else:
				var b = g.fire(x, 196.0, a, 128.0, false, 1)
				if b != null: b.life = 10.0
		x += 30.0

# a rank: three rows, dressed, the middle one stepped into the gaps
func _volley(k: String, every: float, p: Vector2, n: int) -> void:
	if not pen.due(k, every): return
	var w: int = int(pen.tm.get(k + "#", 0))
	pen.tm[k + "#"] = w + 1
	var lean := 0.12 if w % 2 == 0 else -0.12
	for r in 3:
		st.later(r * 0.13, func():
			if c.die_t >= 0.0: return
			for i in n - (r % 2):
				g.fire(p.x, p.y, PI / 2.0 + lean + (i - (n - 1 - (r % 2)) / 2.0) * 0.155, 98.0, false, 1))

# the red spear: a flash, half a breath, then it goes where you were. Three of them leave two gaps either side of you
func _lances(every: float, p: Vector2, n: int) -> void:
	if not pen.due("lance", every): return
	g.spark(p.x, p.y, 12, Color8(255, 110, 80), 130.0)
	st.later(0.45, func():
		if c.die_t >= 0.0 or not g.alive: return
		var a: float = g.aim(p.x, p.y)
		for i in n:
			for j in 3:
				var q := a + (i - (n - 1) / 2.0) * 0.30
				var b = g.fire(p.x - cos(q) * 22.0 * j, p.y - sin(q) * 22.0 * j, q, 196.0, true, 11)
				if b != null: b.r = 4.0)

# a pink searchlight from the mask, wall to middle: ride its edge
func _search() -> void:
	if not pen.due("search", 6.8): return
	c.sweep_n += 1
	var dir := 1.0 if c.sweep_n % 2 == 1 else -1.0
	var f: Vector2 = c.face_pos()
	var src := {"x": f.x, "y": f.y, "dead": false, "gone": false}
	c.sweeps.append(src)
	g.laser(src, 0.0, 0.0, PI / 2.0 - dir * 0.66, dir * 0.20, 1.25, 3.0, 4.0, false)

func _scissors() -> void:
	for i in 2:
		var r = c.roots[i]
		if r.dead: continue
		var sd := -1.0 if i == 0 else 1.0
		g.laser(c.e, r.x - c.e.x, r.y - c.e.y, PI / 2.0 + sd * 0.70, -sd * 0.13, 1.7, 3.2, 4.0, false)

func _wheel(k: String, p: Vector2, n: int, spd: float, w: float, every: float) -> void:
	if not pen.due(k, every): return
	var i0: int = int(pen.tm.get(k + "#", 0))
	pen.tm[k + "#"] = i0 + 1
	var a0: float = float(pen.tm.get(k + "a", 0.0)) + w * every
	pen.tm[k + "a"] = a0
	if posmod(i0, 17) > 12: return
	var reds: int = clampi(pen.ladder() - 3, 0, 2)      # from x4 a red arm in each wheel, two from x5
	for i in n:
		if reds > 0 and posmod(i * reds, n) < reds:
			pen.sharp(p.x, p.y, a0 + i * TAU / n, spd)
		else: g.fire(p.x, p.y, a0 + i * TAU / n, spd, false, 1)

# the heart: rice that leaves straight and curls, odd arms one way and even the other
func _bloom(p: Vector2, n: int, spd: float, every: float) -> void:
	if not pen.due("bloom", every): return
	var i0: int = int(pen.tm.get("bloom#", 0))
	pen.tm["bloom#"] = i0 + 1
	if posmod(i0, 22) > 16: return
	var a0: float = floorf(i0 / 22.0) * 0.37 + i0 * 0.021
	# up the ladder the arms that curl one way turn red, one more each step from x4, until every one of them is red: ride the pink
	# curl, slip the red one turning against it
	var reds: int = clampi(pen.ladder() - 3, 0, n)
	for i in n * 2:
		var red: bool = i % 2 == 1 and reds > 0 and posmod((i / 2) * reds, n) < reds
		var b = g.fire(p.x, p.y, a0 + i * PI / n, spd, red, 30 if red else 1)
		if b != null:
			b.av = 0.55 if i % 2 == 1 else -0.55
			b.av_t = 2.2

# halos fly out, stop, hang round it, and fall in two arcs. One honest gap
func _halos(p: Vector2, n: int) -> void:
	var w: int = int(pen.tm.get("halo#", 0))
	pen.tm["halo#"] = w + 1
	var gap: float = PI / 2.0 + [0.0, 0.5, -0.45, 0.65, -0.6][w % 5]
	var sp: int = clampi(pen.ladder() - 4, 0, 4)      # from x5 red blades hang among the halos and fall with them
	for i in n:
		var a := i * TAU / n
		if absf(angle_difference(a, gap)) < 0.36: continue
		var red: bool = sp > 0 and posmod(i * sp, n) < sp
		var b = g.fire(p.x, p.y, a, 176.0, red, 30 if red else 2)
		if b == null: continue
		if not red: pen.big(b, 40)
		b.acc = -Vector2(b.vx, b.vy).length() / 1.05
		b.mins = 0.0
		b.go_t = 1.9
		b.go_a = PI / 2.0 + (0.34 if cos(a) >= 0.0 else -0.34)
		b.go_acc = 110.0
		b.go_max = 82.0
