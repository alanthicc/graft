extends RefCounted
# THE FENCE GUNSHIP (issues #18 and #19, Claude, Jan 1): the Gunship already in the game, with guns you can shoot off.
#   both guns    each plants itself and lays a file of red thorns straight down: two red fences, with a lane between the guns. The files
#                have doors, and the two sides take turns, so there is always a way across
#   one gun      its fence stops at once and that side is open. The other gun comes loose and sweeps; the hull starts throwing pink fans
#   no guns      nothing red is left. The hull throws rings of big pink halos until it goes
#   the release  once every cycle the red rests for `rest` seconds while one big pink ring opens: the moment to throw
# A gun comes off whole and falls, nothing else does (Pat, Dec 26: no loose bits off a ship). It hits nothing and is drawn under every bullet.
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
var rings := -1
var laid := [0, 0]                   # red thorns each gun has laid: a gun that is gone never adds one

func num(k: String, d: float) -> float: return float(o.get(k, d))
func guns() -> int:
	var n := 0
	for tu in e.d.tur: n += int(not tu.dead)
	return n

# the cycle's own clock: red for the first part, then the release
func cycle() -> float: return num("write", 5.0) + num("rest", 2.2)
func resting() -> bool: return fmod(e.tt, cycle()) >= num("write", 5.0)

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
		f.x = x + num("sway", 26.0) * minf(1.0, f.tt / 3.0) * sin(f.tt * 0.5)
		f.y = num("y", 118.0)
		f.bk = clampi(roundi(cos(f.tt * 0.5) * 1.4), -2, 2)
		_play(dt)
	var draw: Callable = e.drw
	e.drw = func(f):
		draw.call(f)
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
			q.d.ch = clampf((fmod(e.tt, cycle()) - cycle() + 0.5) / 0.5, 0.0, 1.0)      # it glows for half a second before the red comes back
		tu.after_die = func(q):
			if e.dead: return
			note("gun%d lost" % i)
			loose = 0.0
			wrecks.append({"i": i, "k": q.d.k, "at": Vector2(e.x, e.y), "vx": (-1.0 if i == 0 else 1.0) * 34.0, "vy": -36.0, "t": 0.0})
	e.after_die = func(_f): note("hull")

func note(what: String) -> void:
	log.append([what, snappedf(e.tt, 0.01)])
	if g.mode == "bot": print("FENCE %s at %.2f, laid %s, %d red and %d pink on screen" % [what, e.tt, laid, g.shots.filter(func(b): return b.red).size(), g.shots.filter(func(b): return not b.red).size()])

func _angle(i: int) -> float:
	if guns() == 2: return PI / 2.0
	var s := -1.0 if i == 0 else 1.0       # it swings in over the side its partner left open, and back
	return PI / 2.0 + s * num("sweep", 0.42) * 0.5 * (1.0 - cos(loose * TAU / num("sweep_secs", 4.0)))

func _muzzle(i: int) -> Vector2:
	var tu = e.d.tur[i]
	var mz: Array = st.MG.muz.o[tu.d.k]
	return Vector2(tu.x, tu.y - 10.0 * st.MG_S) + Vector2(mz[0], mz[1]) * st.MG_S

func _play(dt: float) -> void:
	pen.mt += dt
	loose += dt
	if not g.alive or g.mercy_t > 0.0: return
	var ramp: bool = g._no_ramp              # this drawing places its own red
	g._no_ramp = true
	var n := guns()
	var lap := int(floorf(e.tt / cycle()))
	if resting():
		clock = [0.0, 0.0]
		if n > 0 and rings != lap:           # the release: one big ring, and nothing red behind it
			rings = lap
			note("release")
			var k := int(num("ring", 16.0))
			for i in k: pen.big(g.fire(e.x, e.y + 58.0, PI / 2.0 + (i + 0.5) * TAU / k, num("ring_speed", 72.0), false, 2), 40)
	else:
		for i in 2:
			if e.d.tur[i].dead: continue
			clock[i] -= dt
			if clock[i] > 0.0: continue
			clock[i] += num("gap", 0.15)
			var c := int(floorf(fmod(e.tt, cycle()) / num("gap", 0.15)))
			var on := int(num("file", 6.0))
			var all := on + int(num("door", 6.0))
			if n == 2 and posmod(c + (all / 2 if i == 1 else 0), all) >= on: continue      # the door, open on one side while the other is shut
			if n == 1 and posmod(c, int(num("loose_file", 11.0)) + int(num("loose_door", 6.0))) >= int(num("loose_file", 11.0)): continue      # the sweeping line has doors too
			var m := _muzzle(i)
			laid[i] += 1
			if st.red_ok(m.x, m.y): st.blade(m.x, m.y, e.d.tur[i].d.a, num("red_speed", 104.0))
		if n == 1: pen.fan("open", num("fan_every", 1.3), Vector2(e.x, e.y + 58.0), int(num("fan", 5.0)), 0.3, 70.0, 40)
	if n == 0: pen.ring("bare", num("bare_every", 1.5), Vector2(e.x, e.y + 58.0), int(num("ring", 16.0)), 66.0, 40)
	g._no_ramp = ramp

func _fall(dt: float) -> void:
	for w in wrecks:
		w.t += dt
		w.vy += 150.0 * dt
		w.at += Vector2(w.vx, w.vy) * dt
	wrecks = wrecks.filter(func(w): return w.t < 2.4)

# the gun's own picture from the ship's sheet, whole, sinking out of the light. No turning: it drops straight
func _draw_gun(w: Dictionary) -> void:
	var u: float = w.t / 2.4
	var c := Color.WHITE.lerp(Color(0.30, 0.26, 0.32), smoothstep(0.35, 1.0, u))
	c.a = 1.0 - smoothstep(0.8, 1.0, u)
	st._mg2("bio_mg2_turrets", (w.at as Vector2).round() - st.MG2_SIZE / 2.0, w.k, w.i * 2, c)
