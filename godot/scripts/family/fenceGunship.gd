extends RefCounted
# THE FENCE GUNSHIP (issues #18 and #19, Claude, Jan 1): the Gunship already in the game, with guns you can shoot off.
#   both guns    each gun draws a red fence that breathes in and out, and you fly between them, in front of both guns
#   a gun goes   Pat, Jan 1, on the first try: he did not notice it. So now: a white flash takes that gun's red off the field, the ship is
#                knocked over, burns from the empty mount and holds its fire for `stun` seconds. Then it fights another way, leaning
#   one gun      the hull opens into a turning pink pinwheel; the last gun swings its red through it
#   no guns      nothing red is left: a wider pinwheel and rings of big halos until it goes
#   the release  after every `write` seconds it holds its fire for `rest` while one big pink ring opens: the moment to throw
# The gun falls whole and nothing else comes off (Pat, Dec 26: no loose bits off a ship). It hits nothing and is drawn under every bullet.
# Every number comes from args[0], written in data/encounters/*.json.
var st
var g
var e
var pen
var o := {}
var wrecks: Array = []                 # guns on their way down: {i, k, at, vx, vy, t}
var clock := [0.0, 0.0]                # s to each gun's next thorn
var loose := 0.0                       # s since a gun was lost: the sweep starts from straight down
var log := []                          # what happened when, for the fixtures: [name, seconds into its fight]
var rung := false
var ft := 0.0                          # s into this way of fighting; below zero it is stunned
var jolt := 9.0                        # s since it was last hit that hard
var hit_side := 0.0
var side := 0.0                        # the side it has lost: -1 left, 1 right, 0 none or both
var mine := [[], []]                   # each gun's red in the air: it goes with the gun
var burn := [0.0, 0.0]
var laid := [0, 0]                   # red thorns each gun has laid: a gun that is gone never adds one

func num(k: String, d: float) -> float: return float(o.get(k, d))
func guns() -> int:
	var n := 0
	for tu in e.d.tur: n += int(not tu.dead)
	return n

func cycle() -> float: return num("write", 5.0) + num("rest", 2.2)
func resting() -> bool: return ft >= num("write", 5.0)

func spawn(stage, a: Array) -> void:
	st = stage
	g = st.g
	o = a[0] if not a.is_empty() and a[0] is Dictionary else {}
	pen = load("res://scripts/family/gunshipStorm.gd").new()      # only its pen: rings, fans and the big halos
	pen.st = st
	pen.g = g
	var x := num("x", 180.0)
	e = st.gunship(x, {"hold": num("hold", 26.0), "hp": num("hp", 620.0), "ty": num("y", 118.0), "mute": true, "tur_hp": num("gun_hp", 70.0)})
	pen.e = e
	var fly: Callable = e.upd
	e.upd = func(f, dt):
		fly.call(f, dt)
		_fall(dt)
		if f.gone or not f.d.arrived or f.t > f.hold: return
		jolt += dt
		# the knock: thrown away from the blast, then it sags over the side it lost and stays there
		var kick := exp(-jolt * 2.6) * sin(minf(jolt * 9.0, PI)) * num("knock", 34.0)
		var sag := 0.0 if side == 0.0 else side * num("sag", 16.0) * smoothstep(0.3, 1.5, jolt)
		f.x = x + num("sway", 26.0) * minf(1.0, f.tt / 3.0) * sin(f.tt * 0.5) + sag - hit_side * kick
		f.y = num("y", 118.0) + absf(kick) * 0.5 + 10.0 * (2 - guns())
		f.bk = clampi(roundi(cos(f.tt * 0.5) * 1.4), -2, 2)
		if jolt < 1.3: f.bk = int(hit_side) * (-2 if jolt < 0.22 else 2)
		elif side != 0.0: f.bk = int(side) * (2 if sin(f.tt * 0.9) * side > 0.0 else 1)
		_play(dt)
	var draw: Callable = e.drw
	e.drw = func(f):
		draw.call(f)
		for i in 2:                      # the empty mount still burns inside
			if not f.d.tur[i].dead or f.dead: continue
			var m := _mount(i)
			g.glow(m, 15.0 + 3.0 * sin(f.t * 23.0 + i) + 16.0 * maxf(0.0, 1.0 - jolt), Color(1.0, 0.55, 0.2, 0.5))
		for w in wrecks: _draw_gun(w)
	for i in 2:
		var tu = e.d.tur[i]
		var aim: Callable = tu.upd
		tu.upd = func(q, dt):
			aim.call(q, dt)
			if q.gone: return
			q.d.a = _angle(i)                # planted on its fence, or sweeping: never on the player
			q.d.k = clampi(3 - int(round((q.d.a - PI / 2.0) / (PI / 18.0))), 0, 6)
			q.d.st = "s" if resting() else "o"
			q.d.ch = clampf((ft - cycle() + 0.5) / 0.5, 0.0, 1.0) if ft > 0.0 else clampf((ft + 0.5) / 0.5, 0.0, 1.0)      # it glows for half a second before its red starts
		tu.after_die = func(q):
			if e.dead: return
			note("gun%d lost" % i)
			_lost(i, q.d.k)
	e.after_die = func(_f): note("hull")

func note(what: String) -> void:
	log.append([what, snappedf(e.tt, 0.01)])
	if g.mode == "bot": print("FENCE %s at %.2f, laid %s, %d red and %d pink on screen" % [what, e.tt, laid, g.shots.filter(func(b): return b.red).size(), g.shots.filter(func(b): return not b.red).size()])

func _mount(i: int) -> Vector2:
	return st.mg_pt(e, st.MG.sockets[i][0], st.MG.sockets[i][1]) + Vector2(0, 8)

func _lost(i: int, k: int) -> void:
	hit_side = -1.0 if i == 0 else 1.0
	side = hit_side if guns() == 1 else 0.0
	jolt = 0.0
	ft = -num("stun", 1.5)
	rung = false
	clock = [0.0, 0.0]
	loose = -num("stun", 1.5)
	var m := _mount(i)
	# its red goes with it, under a full white flash
	var gone: Array = mine[i]
	g.shots = g.shots.filter(func(b): return not gone.has(b))
	mine[i] = []
	g.flash = 1.0
	g.blasts.pop(m.x, m.y, 2.2)
	for j in 4: st.later(0.10 + 0.13 * j, func():
		if e.gone: return
		var p := _mount(i) + Vector2(g.fxr.randf_range(-26.0, 26.0), g.fxr.randf_range(-22.0, 34.0))
		g.blasts.pop(p.x, p.y, 0.7))
	wrecks.append({"i": i, "k": k, "at": Vector2(e.x, e.y), "vx": hit_side * 30.0, "vy": -60.0, "t": 0.0, "f": 0.0})

func _angle(i: int) -> float:
	var s := -1.0 if i == 0 else 1.0
	# two guns: the fences lean out and breathe. One: it swings in over the side its partner left open, and back
	if guns() == 2: return PI / 2.0 - s * (num("lean", 0.13) + num("breathe", 0.11) * sin(maxf(0.0, ft) * TAU / num("breathe_secs", 3.4)))
	return PI / 2.0 + s * (num("sweep", 0.42) * (1.0 - cos(maxf(0.0, loose) * TAU / num("sweep_secs", 4.0))) * 0.5 - 0.12)

func _muzzle(i: int) -> Vector2:
	var tu = e.d.tur[i]
	var mz: Array = st.MG.muz.o[tu.d.k]
	return Vector2(tu.x, tu.y - 10.0 * st.MG_S) + Vector2(mz[0], mz[1]) * st.MG_S

func _play(dt: float) -> void:
	pen.mt += dt
	loose += dt
	for i in 2:                              # smoke and now and then a lick of fire, for as long as it flies
		if not e.d.tur[i].dead: continue
		burn[i] -= dt
		if burn[i] > 0.0: continue
		burn[i] += 0.07
		var p := _mount(i)
		g.smoke(p.x, p.y - 6.0)
		if g.fxr.randf() < 0.09: g.blasts.pop(p.x + g.fxr.randf_range(-12.0, 12.0), p.y, 0.16)
	if not g.alive or g.mercy_t > 0.0: return
	ft += dt
	if ft < 0.0: return
	if ft >= cycle():
		ft = 0.0
		rung = false
		clock = [0.0, 0.0]
	var ramp: bool = g._no_ramp              # this drawing places its own red
	g._no_ramp = true
	var n := guns()
	var at := Vector2(e.x, e.y + 58.0)
	if resting():
		if not rung:                         # the release: one big ring, and nothing behind it
			rung = true
			note("release")
			var k := int(num("ring", 16.0))
			for i in k: pen.big(g.fire(at.x, at.y, PI / 2.0 + (i + 0.5) * TAU / k, num("ring_speed", 72.0), false, 2), 40)
	else:
		for i in 2:
			if e.d.tur[i].dead: continue
			clock[i] -= dt
			if clock[i] > 0.0: continue
			clock[i] += num("gap", 0.15)
			var c := int(floorf(ft / num("gap", 0.15)))
			var on := int(num("file", 6.0) if n == 2 else num("loose_file", 11.0))
			var all := on + int(num("door", 6.0) if n == 2 else num("loose_door", 6.0))
			if posmod(c + (all / 2 if i == 1 and n == 2 else 0), all) >= on: continue      # the door: open on one side while the other is shut
			var m := _muzzle(i)
			laid[i] += 1
			if not st.red_ok(m.x, m.y): continue
			var b = st.blade(m.x, m.y, e.d.tur[i].d.a, num("red_speed", 104.0))
			if b != null: mine[i].append(b)
		if n < 2:
			pen.spiral("wheel%d" % n, at, int(num("arms_one" if n == 1 else "arms_none", 3.0)), num("wheel_speed", 76.0), -hit_side * num("wheel_turn", 0.75), num("wheel_every", 0.12))
		if n == 0: pen.ring("bare", num("bare_every", 1.5), at, int(num("ring", 16.0)), 66.0, 40)
	g._no_ramp = ramp

func _fall(dt: float) -> void:
	for w in wrecks:
		w.t += dt
		w.vy += 150.0 * dt
		w.at += Vector2(w.vx, w.vy) * dt
		w.f -= dt
		if w.f <= 0.0 and w.t < 1.5:         # it burns on the way down, so the eye follows it
			w.f += 0.16
			var so: Array = st.MG.sockets[w.i]
			var p: Vector2 = w.at + (Vector2(so[0], so[1]) - st.MG_C) * st.MG_S
			g.blasts.pop(p.x, p.y, 0.14)
	wrecks = wrecks.filter(func(w): return w.t < 2.4)

# the gun's own picture from the ship's sheet, whole, sinking out of the light. No turning: it drops straight
func _draw_gun(w: Dictionary) -> void:
	var u: float = w.t / 2.4
	var c := Color.WHITE.lerp(Color(0.30, 0.26, 0.32), smoothstep(0.35, 1.0, u))
	c.a = 1.0 - smoothstep(0.8, 1.0, u)
	st._mg2("bio_mg2_turrets", (w.at as Vector2).round() - st.MG2_SIZE / 2.0, w.k, w.i * 2, c)
