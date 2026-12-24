extends "res://scripts/courses/course.gd"
# SECOND HEART. Something up here is flying your flight, two and a half seconds late.
# THE ECHO retraces the player's own path LATE s behind and writes it in pink ink. Weave and it writes a thicket, fly calm and it writes
# a line; double back through it to feed. When you throw, it throws back: LATE s later, from the spot where you let go.
# The hand of this place: ink is only ever your own path. Everyone else fires round seeds, slow, in small plain shapes. Red is only the answer.
const LATE := 2.5
const LATE_END := 1.2
const HZ := 60                         # samples of your flight a second
const GAP := 14.0                      # px of travel from one touch of ink to the next
const DRY := 4.0                       # s until the ink is gone
const SLIDE := 35.0
const WET := 0.5                       # s a touch of ink is only a ghost of itself, before it can feed or hurt
const CLEAR := 34.0                    # it never writes this near to where you are now
const STROKE := 9                      # touches in a stroke, then a DOOR of as many left out
const DOOR := 3
const RIM := Color(1.0, 0.43, 0.75)
const BODY := Color(0.13, 0.015, 0.07)
const SEED_V := 80.0
const BOSS_Y := 176.0                 # under the health bar
const BOSS_SC := 1.25
const FLOOR := [0.70, 0.40, 0.0]
const MIN := [10.0, 11.0, 0.0]

class Ghost:
	var mir := false                   # flies your flight left for right
	var on := false
	var a := 0.0                       # how much of it is there, 0..1
	var p := Vector2(180, 700)
	var key := "hb0_p0"
	var live := false                  # there was a ship on this part of the path
	var lp := Vector2.INF              # where the pen last touched
	var n := 0
	var last = null
	var dir := 0.0
	var flare := 0.0                   # it has just thrown

var H: Array = []                      # your flight: [x, y, bank, flying, writing]
var tick_n := 0
var late := LATE
var e1 := Ghost.new()
var e2 := Ghost.new()
var inks: Array = []                   # [bullet, its first weight]
var ans: Array = []                    # throws still to be answered
var waves: Array = []                  # the answer's own clearing wave
var calm := 0.0                        # a planned breath: the clock does not run ahead
var masks := {}
var flips := {}
var was_alive := true
var boss = null
var ph := -1
var pt := 0.0
var split := 0.0
var both := false                      # the mirror answers too

func ready() -> void:
	e2.mir = true
	for i in range(-6, 7): _bake(_key(i / 6.0))

func beats() -> Array:
	return [
		[0.0, "OPENING", _opening],
		[11.0, "FOUR", func(): metronome(4, 1.9, -1.0)],
		[19.0, "SIX", func(): serpent(6, 1.0)],
		[24.0, "", func(): metronome(6, 1.6, 1.0)],
		[33.5, "", func(): serpent(8, -1.0)],
		[36.0, "", func(): st.supply_pod(300.0, {"drop": "core"})],
		[39.0, "SPEARS", func(): spears(8.0)],
		[42.0, "", func(): metronome(5, 1.6, -1.0, true)],
		[49.0, "THICK", func(): metronome(8, 1.5, 1.0, true)],
		[50.5, "", func(): serpent(9, 1.0)],
		[54.0, "", func(): spears(7.0)],
		[56.5, "", func(): serpent(9, -1.0)],
		[63.0, "SILENCE", _silence],
		[66.6, "TWO LINES", _two],
		[92.0, "BOTH HANDS", func():
			both = true
			metronome(7, 1.4, -1.0, true)],
		[94.0, "", func(): serpent(9, 1.0)],
		[98.0, "", func(): serpent(9, -1.0)],
		[104.0, "BOSS", _boss],
	]

# your own ink is always there, so it does not count as something to do
func busy() -> bool:
	if calm > 0.0: return true
	for f in g.foes:      # a big one that is still fighting, or a small one still on its way in
		if not f.dead and not f.gone and not f.cache and not f.invuln and (f.big or f.t < 3.0): return true
	var n := 0
	for b in g.shots:
		if b.tag != "echo" and b.y < 520.0 and b.y > 0.0: n += 1
	return n >= 34

# ---------------------------------------------------------------- the echo

func step(dt: float) -> void:
	calm = maxf(0.0, calm - dt)
	tick_n += 1
	if tick_n % (120 / HZ) == 0:
		H.append([g.pos.x, g.pos.y, g.bank, g.alive, g.alive and g.enter_t <= 0.0])
		if H.size() > int(LATE * HZ) + 4: H.pop_front()
	if was_alive and not g.alive: ans.clear()      # a ship that died owes nothing
	was_alive = g.alive
	_fly(e1, dt)
	_fly(e2, dt)
	for q in ans.duplicate():
		if g.t - q.t0 < q.get("w", late): continue
		ans.erase(q)
		_answer(q)
	_sweep(dt)
	if tick_n % 6 == 0: _dry()

func _fly(e: Ghost, dt: float) -> void:
	e.flare = maxf(0.0, e.flare - dt * 1.6)
	var i := H.size() - 1 - int(round(late * HZ))
	var h = H[i] if i >= 0 else null
	e.live = h != null and h[3]
	e.a = move_toward(e.a, 1.0 if e.on and e.live else 0.0, dt / 0.6)
	if h == null: return
	e.p = Vector2(360.0 - h[0] if e.mir else h[0], h[1])
	e.key = _key(-h[2] if e.mir else h[2])
	if not (e.on and h[4]):
		e.lp = Vector2.INF
		e.last = null
		return
	if e.lp == Vector2.INF or e.p.distance_squared_to(e.lp) > 6400.0:
		e.lp = e.p
		e.last = null
	var d := e.p - e.lp
	if d.length_squared() < GAP * GAP: return
	var way := d.angle()
	var bend := absf(angle_difference(e.dir, way)) if e.last != null else 0.0
	e.dir = way
	e.lp = e.p
	var k := e.n % (STROKE + DOOR)
	e.n += 1
	if k >= STROKE or e.p.distance_to(g.pos) < CLEAR:
		e.last = null
		return
	var w := clampf(0.48 + bend * 0.9, 0.0, 0.95)
	if k == 0 or k == STROKE - 1: w = 0.28
	var b = pink(e.p.x, e.p.y, PI / 2.0, SLIDE / quick(), w, way)
	if b == null: return
	b.tag = "echo"
	b.wait = WET
	b.life = DRY + 1.6 * g.heat            # the hotter you run, the longer your path stays
	b.ext = 20
	b.seq = e.n
	b.link = e.last
	e.last = b
	inks.append([b, w, b.life])

func quick() -> float: return 1.0 + float(g.FV.speed) * g.heat

func pink(x: float, y: float, a: float, v: float, w: float, dir: float):
	var b = g.fire(x, y, a, v, false, 20 if w > 0.70 else (21 if w > 0.30 else 22))
	if b != null:
		b.face = dir
		b.wt = w
		b.r = 4.4 if w > 0.70 else (3.6 if w > 0.30 else 2.8)
	return b

# ink thins as it dries, so you see which part of your path is about to go
func _dry() -> void:
	inks = inks.filter(func(q): return q[0].seen >= g.sim_n)
	for q in inks:
		var u: float = clampf(1.0 - q[0].life / 1.6, 0.0, 1.0)
		q[0].wt = q[1] * (1.0 - 0.85 * u)

# ---------------------------------------------------------------- the answer

func on_throw(n: int, og: bool, _hv) -> void:
	if n < 3: return
	for e in [e1, e2]:
		if not e.on: continue
		if e == e2 and not both and not og: continue      # at first the mirror only throws back to an Overgrowth
		ans.append({"x": 360.0 - g.pos.x if e.mir else g.pos.x, "y": g.pos.y, "n": n, "og": og, "t0": g.t, "e": e})

func _answer(q: Dictionary) -> void:
	var c := Vector2(q.x, q.y)
	var n: int = q.n
	if q.has("w"):
		_spokes(c, 16, 7 if q.og else 4, 1.0)
		return
	q.e.flare = 1.0
	var rk := n / 36.0
	g.sfx.play("sx_release", 0.55 + 0.35 * rk, 0.0, 0.62)
	if n >= 12:
		waves.append({"c": c, "a": 0.0, "R": 60.0 + 5.0 * n})
		g.shock(c.x, c.y, 0.5 + rk, 0.6 + 0.4 * rk)
	_spokes(c, 8 if n < 10 else (12 if n < 16 else 16), 2 + n / 6, 0.0)
	# a big one comes in two breaths: where the first was pink the second is red
	if n >= 24: ans.append({"x": q.x, "y": q.y, "n": n, "og": q.og, "t0": g.t, "e": q.e, "w": 1.6})

# pink and red by turns. A pink spoke is laid to pass just beside you: hold there and it feeds you, with a red on either side
func _spokes(c: Vector2, m: int, rows: int, turn: float) -> void:
	var to: Vector2 = g.pos - c
	var a0 := to.angle() + asin(clampf(13.0 / maxf(13.0, to.length()), 0.0, 1.0)) + turn * TAU / m
	var last := []
	last.resize(m)
	for j in rows:
		st.later(j * 0.15, func():
			for i in m:
				var a: float = a0 + i * TAU / m
				var p := c + Vector2.from_angle(a) * 12.0
				if p.distance_to(g.pos) < 34.0: continue      # never out from under you
				if i % 2 == 0:
					var b = pink(p.x, p.y, a, 90.0, 0.85 if j == 0 else maxf(0.35, 0.7 - 0.08 * j), a)
					if b == null: continue
					b.tag = "answer"
					b.seq = j
					b.link = last[i]
					last[i] = b
				else:
					var r = g.fire(p.x, p.y, a, 90.0, true, 30)
					if r == null: continue
					r.tag = "answer"
					r.wait = 0.45      # you see the red before it can hurt
					r.face = a)

# it clears the screen back: a wave of its own goes out over the seeds and the ink, and only its spokes are left standing
func _sweep(dt: float) -> void:
	for w in waves:
		w.a += dt
		var r: float = w.R * minf(1.0, w.a / 0.45)
		for b in g.shots:
			if b.tag == "answer" or b.life <= 0.0: continue
			if (b.x - w.c.x) * (b.x - w.c.x) + (b.y - w.c.y) * (b.y - w.c.y) > r * r: continue
			b.ext = 20
			b.life = 0.0
			g.spark(b.x, b.y, 1, RIM, 40.0)
	waves = waves.filter(func(w): return w.a < 0.6)

# ---------------------------------------------------------------- the small ones: round seeds, small shapes, and they keep you crossing

func more() -> int: return g.fever_band()

# a chevron, falling as it was written
func vee(x: float, y: float, a: float, arms: int, v: float = SEED_V) -> void:
	var f := Vector2.from_angle(a)
	var s := f.orthogonal()
	for i in range(-arms, arms + 1):
		var p := Vector2(x, y) - f * absf(i) * 9.0 + s * i * 12.0
		g.fire(p.x, p.y, a, v, false, 0)

# left, right, left: to shoot them you swing across the field, and the echo swings after you
func metronome(n: int, gap: float, sd: float, two: bool = false) -> void:
	var fm: Dictionary = st.form(n * (2 if two else 1), "SQUADRON")
	for i in n:
		var s: float = sd if i % 2 == 0 else -sd
		for j in (2 if two else 1):
			var path := func(t: float) -> Vector2:
				var u := clampf(t / 3.6, 0.0, 1.0)
				return Vector2(180.0 + s * (134.0 - 50.0 * u - j * 50.0), -50.0 + (262.0 - j * 48.0) * sin(PI * u))
			var f = st.flier(path, 3.6, i * gap + j * 0.16, 1.2 + j * 0.2, func(e): vee(e.x, e.y + 14.0, PI / 2.0 - s * 0.12, 3), 9.0)
			st._join(f, fm)

# a file that swims from one side to the other and lets go together: the wave it flies in is the shape that falls
func serpent(n: int, dir: float) -> void:
	var fm: Dictionary = st.form(n, "SQUADRON")
	var gap := 0.21
	var rows := 5 + more()
	st.warn(-dir, 150.0, 0.8)
	for i in n:
		var path := func(t: float) -> Vector2:
			var u := t / 5.0
			return Vector2(180.0 + dir * (-250.0 + 500.0 * u), 145.0 + 46.0 * sin(u * TAU * 1.4))
		var f = st.flier(path, 5.0, 0.7 + i * gap, 3.1 - i * gap, func(e):
			for r in rows: g.fire(e.x, e.y + 14.0 - r * 13.0, PI / 2.0, SEED_V, false, 0), 8.0)
		st._join(f, fm)

func spears(hold_s: float) -> void:
	var fm: Dictionary = st.form(2, "WING", 300)
	for s in [-1.0, 1.0]:
		var hand := {"ships": [], "at": 0.0}
		var f = st._join(st.spear(180.0 + s * 78.0, {"hp": 60.0, "ty": 118.0, "hold": hold_s, "hand": hand}), fm)
		var base: Callable = f.upd
		hand.at = g.t + (1.5 if s < 0.0 else 2.5)
		f.upd = func(e, dt):
			base.call(e, dt)
			if e.t >= e.hold or g.t < hand.at: return
			hand.at = g.t + 2.0
			if not st.in_view(e.x, e.y): return
			var m: Vector2 = st.at(e, "bio_r4", 48 * st.SP_S, 166 * st.SP_S)
			fan(m, g.aim(m.x, m.y), 9 + more(), 0.15, SEED_V)

func fan(m: Vector2, a: float, n: int, gap: float, v: float, edge: bool = false) -> void:
	for i in n:
		var r: bool = edge and i % 4 == 0
		g.fire(m.x, m.y, a + (i - (n - 1) / 2.0) * gap, v, r, 3 if r else 0)

# ---------------------------------------------------------------- the beats

# almost nothing up here, and two pods that send you from one side to the other. The first thing the echo writes is that crossing
func _opening() -> void:
	calm = 9.0
	e1.on = true
	st.supply_pod(78.0, {"drop": "core"})
	st.later(2.6, func(): st.supply_pod(286.0, {"drop": "core"}))
	st.later(1.6, func(): _lone(1.0))
	st.later(6.0, func(): _lone(-1.0))

func _lone(dir: float) -> void:
	var path := func(t: float) -> Vector2: return Vector2(180.0 + dir * (-240.0 + 96.0 * t), 130.0 + 22.0 * sin(t * 1.5))
	st.flier(path, 5.0, 0.0, 3.0, func(e): vee(e.x, e.y + 14.0, PI / 2.0, 1), 8.0)

func _silence() -> void:
	calm = 3.6
	e1.on = false

func _two() -> void:
	e1.on = true
	e2.on = true
	var f = st.gunship(180.0, {"hold": 24.0, "hp": 850.0, "ty": 150.0, "mute": true})
	var base: Callable = f.upd
	f.d["nx"] = 1.2
	f.d["k"] = 0
	f.upd = func(e, dt):
		base.call(e, dt)
		if e.gone or not e.d.arrived or e.t > e.hold: return
		e.x = 180.0 + 66.0 * minf(1.0, e.tt / 3.0) * sin(e.tt * 0.62)
		e.bk = clampi(roundi(cos(e.tt * 0.62) * 2.3), -2, 2)
		if e.tt < e.d.nx: return
		e.d.nx = e.tt + 1.0
		e.d.k += 1
		var s: float = -1.0 if e.d.k % 2 == 0 else 1.0
		if e.d.k % 4 == 0: vee(e.x, e.y + 62.0, PI / 2.0, 4)
		else: fan(Vector2(e.x + s * 63.0, e.y + 34.0), PI / 2.0 + s * 0.16, 8 + more(), 0.16, SEED_V)
	st.later(4.0, func(): metronome(9, 1.8, 1.0))
	for k in 3: st.later(7.5 + k * 6.0, func(): serpent(8, 1.0 if k % 2 == 0 else -1.0))

# ---------------------------------------------------------------- the boss: your own ghost, made solid

func _boss() -> void:
	hold = true
	e1.on = true
	e2.on = false
	both = false
	var f = g.new_foe("hb0_p0", e1.p.x, e1.p.y, 2400.0, 5000)
	boss = f
	f.big = true
	f.touch = false
	f.invuln = true
	f.boxes = [Vector3(0, 0, 26), Vector3(-24, -6, 14), Vector3(24, -6, 14)]
	f.d = {"name": "SECOND HEART", "bar": 1.0, "y0": e1.p.y, "nx": 0.0, "k": 0, "die": -1.0, "tells": []}
	f.drw = _draw_boss
	f.upd = _boss_upd
	f.on_die = func(e):
		e.dead = false
		e.dying = true
		e.d.die = g.t
		e.d.tells = []
		e1.on = false
		e2.on = false
		ans.clear()

func _boss_upd(f, dt: float) -> void:
	f.d.bar = maxf(0.0, f.hp / f.hp0)
	if f.dying:                              # it stops copying. One second, quite still
		if g.t - f.d.die >= 1.0 and not done:
			f.dead = true
			finish(f.x, f.y, f.t)
		return
	if ph < 0:                               # it lifts off your trail and goes up to stand in front of you
		var u := clampf(f.t / 1.5, 0.0, 1.0)
		u = u * u * (3.0 - 2.0 * u)
		f.x = e1.p.x
		f.y = lerpf(f.d.y0, BOSS_Y, u)
		if f.t < 1.7: return
		f.invuln = false
		f.touch = true
		g.boss = f
		_phase(f, 0)
	pt += dt
	if e1.live: f.x = move_toward(f.x, e1.p.x, 460.0 * dt)
	split = move_toward(split, 1.0 if ph == 1 else 0.0, dt / 0.7)
	var ox := off(f)
	f.boxes = [Vector3(0, 0, 26), Vector3(-24, -6, 14), Vector3(24, -6, 14)]
	if split > 0.0: f.boxes.append_array([Vector3(ox, 0, 26), Vector3(ox - 24, -6, 14), Vector3(ox + 24, -6, 14)])
	if ph < 2:
		f.hp = maxf(f.hp, f.hp0 * FLOOR[ph] + 1.0)
		if pt >= MIN[ph] and f.hp <= f.hp0 * FLOOR[ph] + 2.0: _phase(f, ph + 1)
	if ph == 2: late = move_toward(late, LATE_END, dt * 0.22)
	if not g.alive: f.d.nx = maxf(f.d.nx, pt + 1.0)
	f.d.tells = [[f.t + f.d.nx - pt, 0.0, 44.0, 12.0]]
	if ph == 1: f.d.tells.append([f.t + f.d.nx - pt, ox, 44.0, 12.0])
	if pt < f.d.nx: return
	var m := Vector2(f.x, f.y + 44.0)
	match ph:
		0:
			vee(m.x, m.y, g.aim(m.x, m.y), 4)
			vee(m.x, m.y - 26.0, g.aim(m.x, m.y), 2)
			f.d.nx = pt + 1.1
		1:
			# both at once: the two fans cross and leave a net of doors
			var lean := 0.09 if f.d.k % 2 == 0 else -0.09
			fan(m, PI / 2.0 + lean, 9, 0.18, 85.0)
			fan(m + Vector2(ox, 0), PI / 2.0 - lean, 9, 0.18, 85.0)
			f.d.nx = pt + 1.15
		2:
			fan(m, g.aim(m.x, m.y) + (0.09 if f.d.k % 2 == 0 else -0.09), 9, 0.17, 85.0, true)
			fan(m, g.aim(m.x, m.y) + (0.09 if f.d.k % 2 == 0 else -0.09), 4, 0.18, 68.0)
			f.d.nx = pt + 0.9
	f.d.k += 1

func off(f) -> float: return (360.0 - 2.0 * f.x) * split

func _phase(f, n: int) -> void:
	ph = n
	pt = 0.0
	f.d.nx = 1.2
	f.d.k = 0
	e2.on = n == 1
	both = n == 1
	if n > 0:
		g.shock(f.x, f.y, 1.2, 0.8)
		g.sfx.play("sx_release", 0.7, 0.0, 0.5)
	if g.mode == "bot": print("HEART phase %d at %.1f" % [n, g.t])

# ---------------------------------------------------------------- how it is drawn: your ship, gone dark, with a pink edge

func _key(bank: float) -> String:
	var a: float = floor(clampf(bank, -1.0, 1.0) * 6.0 + 0.5) * 7.5
	var k := absf(a)
	return "hb0_%s%s" % ["m" if a < 0.0 else "p", str(int(k)) if k == floor(k) else "%d_5" % int(k)]

func _bake(k: String) -> void:
	if masks.has(k) or not g.tex.has(k): return
	var im: Image = g.tex[k].get_image()
	if im.is_compressed(): im.decompress()
	im.convert(Image.FORMAT_RGBA8)
	var all := Rect2i(Vector2i.ZERO, im.get_size())
	var w := Image.create(all.size.x, all.size.y, false, Image.FORMAT_RGBA8)
	w.fill(Color.WHITE)
	var m := Image.create(all.size.x, all.size.y, false, Image.FORMAT_RGBA8)
	m.blit_rect_mask(w, im, all, Vector2i.ZERO)
	masks[k] = ImageTexture.create_from_image(m)
	var fl: Image = im.duplicate()
	fl.flip_y()
	m.flip_y()
	flips[k] = [ImageTexture.create_from_image(m), ImageTexture.create_from_image(fl)]

func _ship(p: Vector2, k: String, a: float, hot: float, solid: bool) -> void:
	if a <= 0.01 or not masks.has(k): return
	var d: Dictionary = g.dims[k]
	var sc := BOSS_SC if solid else 1.0
	var sz := Vector2(round(d.w * sc), round(d.h * sc))
	var c := Vector2(d.get("px", 0.0), d.get("py", 0.0)) * sc
	if solid: c.y = -c.y
	var tl := (p - sz / 2.0 - c).round()
	var mask: Texture2D = flips[k][0] if solid else masks[k]
	var skin: Texture2D = flips[k][1] if solid else g.tex[k]
	var rim := RIM.lerp(Color.WHITE, hot * 0.6)
	for o in [Vector2(-2, 0), Vector2(2, 0), Vector2(0, -2), Vector2(0, 2)]:
		g.draw_texture_rect(mask, Rect2(tl + o, sz), false, Color(rim, (0.34 + 0.4 * hot) * a))
	g.draw_texture_rect(mask, Rect2(tl, sz), false, Color(BODY, (1.0 if solid else 0.9) * a))
	g.draw_texture_rect(skin, Rect2(tl, sz), false, Color(0.78 + hot, 0.17 + hot, 0.31 + hot, (0.95 if solid else 0.6) * a))

func draw_front() -> void:
	for q in ans:
		var u := clampf((g.t - q.t0) / q.get("w", late), 0.0, 1.0)
		var c := Vector2(q.x, q.y)
		var big: float = 0.4 + 0.6 * q.n / 36.0
		g.glow(c, (8.0 + 40.0 * u * u) * big, Color(1.0, 0.2, 0.42, 0.18 + 0.5 * u))
		g.glow(c, (3.0 + 14.0 * u) * big, Color(1.0, 0.75, 0.88, 0.3 + 0.6 * u))
		g.hunter._px_arc(round(c.x), round(c.y), 10.0 + 70.0 * big * (1.0 - u), 2, Color(RIM, 0.2 + 0.7 * u))
	for w in waves:
		var u: float = minf(1.0, w.a / 0.45)
		var al: float = 1.0 - w.a / 0.6
		g.hunter._px_arc(round(w.c.x), round(w.c.y), w.R * u, 3, Color(1.0, 0.25, 0.45, 0.8 * al))
		g.hunter._px_arc(round(w.c.x), round(w.c.y), w.R * u * 0.93, 2, Color(RIM, 0.5 * al))
	for e in [e2, e1]:
		var near: float = clampf(e.p.distance_to(g.pos) / 70.0, 0.25, 1.0) if g.alive else 1.0
		var a: float = e.a * near * (0.55 if ph >= 0 else 1.0)
		if a > 0.05:
			for s in [-7.0, 7.0]: g.glow(e.p + Vector2(s, 54.0 + 2.0 * sin(g.t * 40.0)), 6.0, Color(RIM, 0.55 * a))
		_ship(e.p, e.key, a, e.flare, false)

func _draw_boss(f) -> void:
	var still: float = clampf((g.t - f.d.die) / 1.0, 0.0, 1.0) if f.dying else 0.0
	var hot: float = maxf(0.16 if g.t - f.hit_t < 0.035 else 0.0, still * still)
	var k: String = e1.key if not f.dying else "hb0_p0"
	var c := Vector2(f.x, f.y)
	if split > 0.0: _ship(c + Vector2(off(f), 0), _key(0.0), split, hot, true)
	g.glow(c + Vector2(0, -8), 20.0 + 26.0 * still, Color(1.0, 0.25, 0.5, 0.3 + 0.5 * still))
	_ship(c, k, 1.0, hot, true)
