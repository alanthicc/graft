extends RefCounted
# High Orbit stage: runs the authored timeline (data/timeline.json, exported from TL2B on claude/s1-newlook by
# tools/agent/export-timeline.mjs), its gates, the popcorn squads between waves, and the enemies the timeline calls.
# Each spawn function is a port of the HTML function of the same name (11a2-bioarmour.js, 11a7-bio-waves.js,
# 11a4-biofam.js, 09c-caches.js); coordinates, speeds and timings are the HTML's. A function not ported yet is
# skipped and counted (see `skipped`), so the clock still runs on time.

const W := 360.0
const H := 640.0
const PAN := 90.0
const FIELD_L := -PAN
const FIELD_R := W + PAN

var g                                   # the game node (game.gd)
var events: Array = []
var ev_i := 0
var stage_t := 0.0
var wait_t := 0.0
var hold_timeline := false
var laters: Array = []                  # [game time, Callable]
var pop_t := 0.0
var pop_quiet := 0.0
var pop_n := 0
var section := ""
var veins_in: Array = []               # sections whose squads write one red file (timeline.json "veins")
var reds_floor: Dictionary = {}         # the least red a section's waves carry, at any Fever (timeline.json "reds_floor")
var lane_n := 0                         # sweeps flown: the safe lanes swap sides each time
var course = null                      # a new stage's bones running in place of the main one (scripts/courses/course.gd)
const COURSES := {"lantern": "LANTERN TIDE", "swallow": "SWALLOW", "heart": "SECOND HEART", "ebb": "EBB"}
var skipped := {}
var warns: Array = []                   # side warnings: {side, y, t, dur}
var enabled := true
var over := false                     # the end boss has fallen: no more waves or popcorn, only queued calls

var MG: Dictionary = {}
var gs3 := false

func _init(game) -> void:
	g = game
	# the Gunship Pat approved on Jan 1 (tools/godot/gunship3.py); --oldgunship flies the one before
	gs3 = ResourceLoader.exists("res://art/bio_gs_body.png") and not OS.get_cmdline_user_args().has("--oldgunship")
	var fg := FileAccess.open("res://data/gunship3.json" if gs3 else "res://data/gunship.json", FileAccess.READ)
	if fg != null: MG = JSON.parse_string(fg.get_as_text())
	var f := FileAccess.open("res://data/timeline.json", FileAccess.READ)
	if f != null:
		var d = JSON.parse_string(f.get_as_text())
		events = d.events
		veins_in = d.get("veins", [])
		reds_floor = d.get("reds_floor", {})

func reset() -> void:
	ev_i = 0; stage_t = 0.0; wait_t = 0.0; laters.clear(); pop_t = 0.0; pop_quiet = 0.0; pop_n = 0
	warns.clear(); skipped.clear(); hold_timeline = false; section = ""; lane_n = 0
	_warm()

# HO-02 (#17, Codex Dec 19): the first Kagura froze a frame for ~60 ms building her rig and lit textures mid-stage;
# build it (and load every family script the timeline calls) at the start of the run instead
func _warm() -> void:
	var seen := {}
	for ev in events:
		for sp in ev.get("spawns", []):
			var fn: String = str(sp.get("fn", ""))
			var path := "res://scripts/family/%s.gd" % fn
			if seen.has(fn) or not ResourceLoader.exists(path): continue
			seen[fn] = true
			var s = load(path).new()
			if s.has_method("_rig"): s._rig(g)

func later(dt: float, fn: Callable) -> void:
	laters.append([g.t + dt, fn])

# ---------------------------------------------------------------- the clock

# FLOW: one take. The hushes are gone, a big ship no longer makes the clock wait, and when there is nothing to shoot and nothing to dodge
# the clock runs ahead to the next wave. Only the last boss still gets its silence

var idle := 0.0
# Pat, Dec 24 4:16 PM: "Long stretch still where nothing spawned or no bullets spawned". It goes by what is coming at you, not by whether
# the screen is empty: one ship that has already fired used to keep the clock waiting. Thin for a moment: the next wave comes now
const THIN := 34
const THIN_LATE := 64                  # after the Ossuary the stage was at its emptiest just when it should be closing in (Dec 25)
func _hurry(dt: float) -> float:
	if not hold_timeline and stage_t > 89.85 and stage_t < 92.75: return dt * 9.0      # the swarm is done: straight to his warning
	if hold_timeline or stage_t > 89.7 or g.mercy_t > 0.0:
		idle = 0.0
		return 0.0
	var big := 0.0
	var ink := 0
	for f in g.foes:
		if f.dead or f.gone or f.cache: continue
		if f.big and f.y > -40.0 and f.t < f.hold: big += maxf(f.heavy, 0.34)
		elif not f.big and f.t < 2.6: ink += 4 if stage_t < 46.0 else 2      # a squad on its way in is something coming
	for b in g.shots:
		if b.y > -20.0 and b.y < 520.0: ink += 1
	idle = idle + dt if ink < (14 if stage_t < 33.0 else (THIN if stage_t < 46.0 else THIN_LATE)) else 0.0      # the opening is meant to breathe
	if idle < 0.35: return 0.0
	pop_quiet = 0.0
	pop_t = minf(pop_t, 0.25)
	return dt * (5.0 if big < 0.3 else 1.5)

var picked := false
func _pick() -> void:                  # on the run's first step: High Orbit, or a new stage
	picked = true
	for a in OS.get_cmdline_user_args():      # TEST: come in at that second of the stage, to film one part of it
		if a.begins_with("--from="):
			stage_t = float(a.substr(7))
			while ev_i < events.size() and events[ev_i].t < stage_t: ev_i += 1
	g.FV.big_look = 2.0      # Lantern Tide has its own
	if g.show != null: return
	if g.course_id == "" and g.craft_n > 0 and not g.tour:      # one of High Orbit's own set pieces by itself
		course = load("res://scripts/courses/high.gd").new()
		course.name = "HIGH ORBIT"
		course.begin(self)
		return
	if not COURSES.has(g.course_id): return
	course = load("res://scripts/courses/%s.gd" % g.course_id).new()
	course.name = COURSES[g.course_id]
	course.begin(self)

func tick(dt: float) -> void:
	if not enabled: return
	if not picked: _pick()
	var due := []
	var keep := []
	for l in laters:
		if l[0] <= g.t: due.append(l)
		else: keep.append(l)
	laters = keep
	for l in due: l[1].call()
	if over: return
	for w in warns: w.t += dt
	warns = warns.filter(func(w): return w.t < w.dur)
	if course != null:
		course.tick(dt)
		return
	_popcorn(dt)
	if hold_timeline: return
	var rush := _hurry(dt)
	if rush > 0.0 or not _gate_wait(dt): stage_t += dt + rush
	while ev_i < events.size() and events[ev_i].t <= stage_t:
		var ev = events[ev_i]
		ev_i += 1
		if ev.get("section") != null: section = ev.section
		if absf(ev.t - 77.2) < 0.05:      # the pods and the pair here give way to the gates
			gates()
			continue
		for s in ev.spawns:
			var fn: String = s.fn
			var args: Array = s.args
			if s.dt > 0.0: later(s.dt, func(): run(fn, args))
			else: run(fn, args)

func heavy_load() -> float:
	var n := 0.0
	for f in g.foes:
		if not f.dead and not f.gone and f.y > -40.0 and f.t < f.hold: n += f.heavy
	return n

func _gate_wait(dt: float) -> bool:
	if ev_i >= events.size() or events[ev_i].t > stage_t + dt:
		wait_t = 0.0
		return false
	var gate = events[ev_i].get("gate")
	if gate == "B" and events[ev_i].t < 80.0:      # the Ossuary comes in over whatever is still flying
		wait_t = 0.0
		return false
	var thr := 1.05
	var cap := 2.0
	match gate:
		"B": thr = 0.0; cap = 2.0      # less dead air before a boss
		"D": cap = 4.0
		"d": thr = 1.4; cap = 4.0
		"H": pass
		"K":
			# Kagura fights alone (Pat, Dec 18: a unique first-half enemy): the next wave waits while it is up and not
			# leaving, up to 8 s (her whole life was the old rule, before the one take)
			var ku := false
			for f in g.foes:
				if f.tag == "kagura" and not f.dead and not f.gone and not f.d.get("leaving", false): ku = true
			if ku and wait_t < 8.0:
				wait_t += dt
				return true
			wait_t = 0.0
			return false
		"W":
			# the hush waits while the wave Warden is up and not leaving, up to 4 s
			var up := false
			for f in g.foes:
				if f.tag == "warden" and not f.dead and not f.gone and not f.d.get("leaving", false): up = true
			if up and wait_t < 4.0:
				wait_t += dt
				return true
			wait_t = 0.0
			return false
		_:
			wait_t = 0.0
			return false
	if heavy_load() > thr and wait_t < cap:
		wait_t += dt
		return true
	wait_t = 0.0
	return false

func run(fn: String, a: Array) -> void:
	if fn == "heldBreath" and a.is_empty() and stage_t < 80.0: return      # the swarm that hangs has moved: it opens the way to the last boss
	if fn == "helixGunship": fn = "gunshipStorm"      # the timeline still calls the Gunship's fight by its first name
	match fn:
		"diverV": diver_v(a[0], int(a[1]), a[2])
		"loopChain": loop_chain(a[0], int(a[1]), a[2])
		"podForm": pod_form(a[0], int(a[1]) if a.size() > 1 else 0)
		"sweepLine": sweep_line(a[0], int(a[1]), a[2])
		"crossPair": cross_pair(int(a[0]))
		"bioBraid": long_ride(int(a[0]))
		"sutureZipper": zipper(int(a[0]), a.size() > 1 and bool(a[1]))
		"fighterSnake": fighter_snake(a[0], int(a[1]))
		"spearPair": spear_pair(a[0], a[1] if a.size() > 1 else {})
		"spearRow":
			if stage_t > 82.0: vice()
			else: spear_row(int(a[0]))
		"bioShell": shell(a[0], a[1] if a.size() > 1 else {})
		"supplyPod": supply_pod(a[0], a[1] if a.size() > 1 else {})
		"bioLancer": lancer(a[0], a[1] if a.size() > 1 else {})
		"bioQuiet":
			if stage_t > 89.0:
				load("res://scripts/family/heldBreath.gd").new().spawn(self, [])      # the river, the swarm that hangs, then him
				pop_quiet = maxf(pop_quiet, a[0])
		"showBanner": pass   # the LASERS card and its dip in the music are both gone (Pat, Dec 26: the song turned down "for no clear reason")
		_:
			# enemies another agent ports live in their own file (scripts/family/<fn>.gd with spawn(stage, args)),
			# so two writers never edit this one
			var path := "res://scripts/family/%s.gd" % fn
			if ResourceLoader.exists(path): load(path).new().spawn(self, a)
			else: skipped[fn] = skipped.get(fn, 0) + 1

# ---------------------------------------------------------------- helpers

func spread_x(x: float, m: float = 30.0) -> float:
	return clampf(W / 2.0 + (x - W / 2.0) * (W + 2.0 * PAN) / W, FIELD_L + m, FIELD_R - m)

# Fever: does this shot of a fan come red? j of n, from one edge to the other. Clean: none. Sick: one edge, turn about. Very sick: every
# other fan has both, the middle stays pink to ride. Red cannot be grafted and breaks plates, so it comes for the shell you are hoarding. It is
# asked as the fan is fired; nothing already flying changes. Same shots, same shape, same count
var sour_n := 0
func sour(j: int, n: int) -> bool:
	var b: int = g.fever_band()
	if b == 0: return false
	if j == 0: sour_n += 1
	if b == 2 and sour_n % 2 == 0: return j == 0 or j == n - 1      # both edges only every other fan, or there is too little left to graft (ChatGPT)
	return (j == 0) if (sour_n >> (b - 1)) % 2 == 0 else (j == n - 1)

# THE VEINS (red placement test, Dec 30): in the sections timeline.json names under "veins", reds are woven into the graze lines the
# way the Gunship does it. Every squad drawing has one red file (ship n/2 writes red), the long braid and the split shells run red in
# stretches. Same shots, same count, same shapes: a share of the pink is red instead. A vein is a red blade laid along its own line
func vein(i: int, n: int) -> bool:
	return chorus() and veins_in.has(section) and i == n / 2

# REDS IN THE WAVES (Dec 30, red team): each wave's puzzle of pink and red carries more red at each whole Fever number on screen,
# 0 at x1 up to 5 at x6, and one more at x9 and at x12 on the climb (game.gd climb_steps). timeline.json "reds_floor" lets a
# teaching section show a little red even at x1. Asked as a wave is laid out; nothing already flying changes
func rk() -> int:
	var k: int = g.whole_step() - 1 + g.climb_steps() - int(g.FV.waves_late)
	return maxi(k, int(reds_floor.get(section, 0)))

# THE TEETH (a V's chevron): from x2 a ship of the V also lays a red file halfway to its neighbour, between two pink ones: the middle
# ship first, every other ship from x4, every gap from x6, and past x8 the outside of the end ships too. The pink files all stay, so the
# chevron is pink lanes with red teeth between
func _tooth(i: int, n: int) -> bool:
	var k := rk()
	if k >= 6: return true
	if k >= 5: return i < n - 1
	if k >= 3: return i % 2 == 1
	return k >= 1 and i == n / 2

# which ship of a squad writes its drawing in red. THE CHASE (a loop's spiral): the last ship from x3, the last two from x5,
# a red arm going round after the pink. THE NET (two that cross): each side's middle file from x3, every other from x5.
# The veins sections keep their middle file red at any Fever
func file_red(i: int, n: int, kind: String) -> bool:
	if not chorus(): return false
	if vein(i, n): return true
	var k := rk()
	match kind:
		"loop":
			return (k >= 2 and i == n - 1) or (k >= 4 and i == n - 2)
		"cross":
			if k >= 4: return i % 2 == 1
			return k >= 2 and i == n / 2
	return false

# a red is never written from a ship you can't see, whatever its look
func red_ok(x: float, y: float) -> bool:
	return in_view(x, y, 6.0)

# a red that stands by itself is a thorn (Pat, Dec 31: "They are mostly the line looking reds when we could be using more of the red
# thorns"). The line look is kept for true strokes: the bars, the Vice's one blade, a rib, the red stretch of an ink stroke
func blade(x: float, y: float, a: float, spd: float, line: bool = false):
	var b = g.fire(x, y, a, spd, true, 30 if line else 3)
	if b != null: b.face = a
	return b

func write_seed(x: float, y: float, a: float, spd: float, red: bool) -> void:
	if red: blade(x, y, a, spd)
	else: g.fire(x, y, a, spd, false, 0)

func heat_extra(n: int) -> int:
	return int(round(n * 0.5 * g.step_k()))

func form(n: int, kind: String, per: int = 120) -> Dictionary:
	g.stats.forms += 1   # squadrons met, for the tally's SQUADRONS WIPED
	return {"n": n, "k": 0, "kind": kind, "per": per}

func at(f, key: String, u: float, v: float) -> Vector2:
	var d: Dictionary = g.dims[key]
	return Vector2(f.x - d.w / 2.0 + u, f.y - d.h / 2.0 + v)

func every(f, id: String, period: float, offset: float, fn: Callable) -> void:
	var t0: float = f.d.get("em_" + id, offset)
	if f.tt >= t0:
		fn.call()
		f.d["em_" + id] = t0 + period
	else:
		f.d["em_" + id] = t0

# fire on a clock shared by every enemy on screen: spearheads in a row or a pair loose their fans on the same
# beat, so the volley reads as one designed shape (Pat note20 Dec 19: "careful formations ... beautiful fun patterns")
func every_sync(f, id: String, period: float, fn: Callable) -> void:
	var beat := int(floor(g.t / period))
	var last: int = f.d.get("sy_" + id, -1)
	if last == -1:
		f.d["sy_" + id] = beat     # arrived: wait for the next shared beat
	elif beat != last:
		f.d["sy_" + id] = beat
		fn.call()

func bank_idx(f, vx: float, k: float, max_k: int, dt: float) -> int:
	f.svx += (vx - f.svx) * minf(1.0, dt * 6.0)
	var v: float = 0.0 if absf(f.svx) < 5.0 else f.svx
	return clampi(int(round(v * k)), -max_k, max_k)

func in_view(x: float, y: float, m: float = 10.0) -> bool:
	var cam: float = g.cam_x()
	return x > cam + m and x < cam + W - m and y > 8.0 and y < H - 60.0

# is x across the screen as it is panned now (any height): a red is never fired from a ship you can't see
func in_view_x(x: float, m: float = 0.0) -> bool:
	var cam: float = g.cam_x()
	return x > cam + m and x < cam + W - m

# a beam lives as long as the ship that fires it is neither dead nor gone, and a boss's staged death keeps it alive for seconds:
# put its beams out when it is beaten (they go with the full white flash that clears its bullets)
func end_beams(src) -> void:
	for i in range(g.lasers.size() - 1, -1, -1):
		if is_same(g.lasers[i].src, src): g.lasers.remove_at(i)

func warn(side: float, y: float, dur: float = 0.9) -> void:
	warns.append({"side": side, "y": y, "t": 0.0, "dur": dur})

func ff_muzzle(f) -> Vector2:
	return at(f, "bio_ff_k3", 41, 77)

func seed_down(spd: float) -> Callable:
	return func(f): var m := ff_muzzle(f); g.fire(m.x, m.y, PI / 2.0, spd, false, 0)

func seed_aim(spd: float) -> Callable:
	return func(f): var m := ff_muzzle(f); g.fire(m.x, m.y, g.aim(m.x, m.y), spd, false, 0)

static func bez(a: float, b: float, c: float, u: float) -> float:
	return (1.0 - u) * (1.0 - u) * a + 2.0 * (1.0 - u) * u * b + u * u * c

func _join(f, fm):
	if fm != null: f.form = fm
	return f

# ---------------------------------------------------------------- popcorn between waves

const POP_SEQ := [["v", -1], ["loop", 1], ["v", 1], ["sweep", -1], ["v", 0], ["loop", -1], ["cross", 0], ["sweep", 1]]

func _popcorn(dt: float) -> void:
	if hold_timeline:
		pop_t = 0.0; pop_quiet = 0.0
		return
	if pop_quiet > 0.0:
		pop_quiet -= dt
		pop_t = maxf(pop_t, 0.5)
		return
	pop_t -= dt
	if pop_t > 0.0: return
	var small := 0
	for f in g.foes:
		if not f.big and not f.dead and not f.cache: small += 1
	if small > 9:
		pop_t = 0.4
		return
	pop_t = 1.6 if not chorus() else 1.35
	var q = POP_SEQ[pop_n % POP_SEQ.size()]
	pop_n += 1
	var s: int = q[1]
	match q[0]:
		"v": diver_v(W / 2.0 + s * 120.0, 5, s if s != 0 else (1 if pop_n % 2 == 1 else -1))
		"loop": loop_chain(W / 2.0 + s * 110.0, 5, s)
		"sweep": sweep_line(s, 5, 150.0 + (pop_n % 3) * 30.0)
		_: cross_pair(3)

# the big layered hulls lean into a turn (Pat, Dec 22 5:41 PM; tools/godot/hull_bank_bake.py). Looks only: shots, hit circles and paths stay
var LEAN: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://data/hull_bank.json"))
func _leans(f, k: float, max_k: int) -> void:
	var up: Callable = f.upd
	f.upd = func(e, dt):
		up.call(e, dt)
		var v: float = e.vel.x      # how it really moved last step: some fights place the ship themselves (gunshipStorm.gd)
		e.bk = bank_idx(e, v if absf(v) < 500.0 else 0.0, k, max_k, dt)

func _pose(bk: int) -> String:
	return "" if bk == 0 else ("b%s%d_" % ["l" if bk < 0 else "r", absi(bk)])

# ---------------------------------------------------------------- the small fliers

# a flier on a path(s) -> Vector2, banking with its sideways speed; fire(f) once at fire_at when on view
func flier(path: Callable, dur: float, wait: float = 0.0, fire_at: float = -1.0, fire: Callable = Callable(), hp: float = 2.0):
	var p0: Vector2 = path.call(0.0)
	var f = g.new_foe(DIVER_KEY, p0.x, -400.0, hp, 150)
	f.banked = true
	f.boxes = [Vector3(0, 12, 15), Vector3(-22, -8, 8), Vector3(22, -8, 8)]
	f.d = {"shot": false}
	f.upd = func(e, dt):
		var s: float = e.t - wait
		if s < 0.0:
			e.y = -400.0
			return
		var p: Vector2 = path.call(s)
		var vx: float = (p.x - e.x) / maxf(dt, 0.001) if s > dt else 0.0
		e.x = p.x; e.y = p.y
		e.bk = bank_idx(e, vx, 0.012, 2, dt)
		if not e.d.shot and fire.is_valid() and fire_at >= 0.0 and s >= fire_at and in_view(e.x, e.y):
			e.d.shot = true
			fire.call(e)
		if s > dur: e.gone = true
	return f

# SQUADS DRAW TOGETHER (Dec 23). A squad used to fire one aimed seed a ship and leave: about 5 pink on screen for the first half
# minute, and then the storm out of nowhere. Now each formation writes one small drawing in round seeds, and it is the shape the squad
# flies in: a V falls as a chevron, a sweep drags a curtain, a loop throws a spiral, two that cross leave a net. Light at first, thicker
# by the Gunship, thickest before the last boss. Beside a big ship they hold their fire: that is its page
func chorus() -> bool: return g.boss == null and not hold_timeline
func tier() -> int: return 0 if stage_t < 12.0 else (1 if stage_t < 46.0 else (2 if stage_t < 54.0 else (3 if stage_t < 80.0 else 4)))      # from the Ossuary on it only climbs

func _write_as(f, from: float, till: float, gap: float, put: Callable) -> void:
	var up: Callable = f.upd
	f.d["wr"] = from
	f.upd = func(e, dt):
		up.call(e, dt)
		var s: float = e.t - float(e.d.get("wait0", 0.0))
		if s < e.d.wr or s > till: return
		e.d.wr += gap
		if in_view(e.x, e.y, -30.0) and g.pos.y - e.y > 60.0: put.call(e, s)

# the popcorn diver: rush in on an eased curve, brake and fire one aimed seed, peel off sideways.
# Diver v1 (Codex's Foundry package, lab 87854cac, Modern atlas; Pat locked the mask and swept wings) draws the
# diver, loop and sweep squadrons as bio_dv_k0..6, and (Pat's notes, Dec 18: "old enemy art") every other small
# flier and fighter too, so bio_ff_k is no longer drawn. Same 82x86 frame, muzzle and hit circles: the swept tips are
# decoration only.
const DIVER_KEY := "bio_dv_k"

func diver(x0: float, tx: float, ty: float, dir: float, delay: float):
	var f = g.new_foe(DIVER_KEY, x0, -40.0, 2.0, 120)
	f.banked = true
	f.boxes = [Vector3(0, 12, 15), Vector3(-22, -8, 8), Vector3(22, -8, 8)]
	f.d = {"shot": false, "vx": 0.0, "vy": 0.0}
	f.upd = func(e, dt):
		if e.t < delay:
			e.y = -60.0
			return
		var u: float = e.t - delay
		if u < 0.55:
			var k := u / 0.55
			var s := 1.0 - pow(1.0 - k, 3.0)
			var px: float = e.x
			var py: float = e.y
			e.x = x0 + (tx - x0) * s
			e.y = -40.0 + (ty + 40.0) * s
			e.d.vx = (e.x - px) / maxf(dt, 0.001)
			e.d.vy = (e.y - py) / maxf(dt, 0.001)
		elif u < 0.95:
			e.d.vx *= pow(0.02, dt); e.d.vy *= pow(0.02, dt)
			e.x += e.d.vx * dt; e.y += e.d.vy * dt
			if not e.d.shot and u > 0.7:
				e.d.shot = true
				var m := ff_muzzle(e)
				if chorus():      # one angle for the whole V, a file from each ship: it falls as one chevron
					var ca: float = PI / 2.0 + clampf(g.aim(tx, 160.0) - PI / 2.0, -0.35, 0.35) if e.d.get("va") == null else e.d.va
					var rv: bool = e.d.get("vein", false) and red_ok(m.x, m.y)
					for r in 3 + tier(): write_seed(m.x - cos(ca) * 13.0 * r, m.y - sin(ca) * 13.0 * r, ca, 108.0, rv)
					if e.d.get("tooth", false):      # its red tooth: a file of blades halfway to the next ship (the first ship's on its outside too, past x8)
						for ox in ([21.0, -21.0] if e.d.get("tooth2", false) else [21.0]):
							if not red_ok(m.x + ox, m.y): continue
							for r in 2 + tier(): blade(m.x + ox - cos(ca) * 13.0 * r, m.y - sin(ca) * 13.0 * r - 6.0, ca, 108.0)
				else: g.fire(m.x, m.y, g.aim(m.x, m.y), 110.0, false, 0)
		else:
			var a := minf(1.0, (u - 0.95) * 2.0)
			e.d.vx += dir * 900.0 * dt * a
			e.d.vy += 380.0 * dt * a
			e.x += e.d.vx * dt; e.y += e.d.vy * dt
		e.bk = bank_idx(e, e.d.vx, 0.012, 3, dt)
		if e.y > H + 60.0 or e.x < FIELD_L - 80.0 or e.x > FIELD_R + 80.0: e.gone = true
	return f

func diver_v(cx: float, n: int, side: float) -> void:
	if n <= 0: n = 5
	var fm := form(n, "SQUADRON")
	var h := (n - 1) / 2.0
	for i in n:
		var k := i - h
		var off := k * 42.0
		var dv = _join(diver(cx + off * 1.5 + side * 70.0, cx + off, 205.0 - absf(k) * 24.0, (side if side != 0 else 1.0) if k == 0 else signf(k), absf(k) * 0.07), fm)
		if chorus():
			dv.d["va"] = PI / 2.0 + clampf(g.aim(cx, 205.0) - PI / 2.0, -0.4, 0.4)
			dv.d["vein"] = file_red(i, n, "v")
			dv.d["tooth"] = _tooth(i, n)
			dv.d["tooth2"] = i == 0 and rk() >= 6

func sweep_line(side: float, n: int, y0: float) -> void:
	n += heat_extra(n)
	var fm := form(n, "SQUADRON")
	var xa := (FIELD_L - 40.0) if side < 0 else (FIELD_R + 40.0)
	var xc := (FIELD_R + 40.0) if side < 0 else (FIELD_L - 40.0)
	var D := 3.1
	warn(side, y0, 0.95)
	# THE LANES (red team, Dec 30): the curtain falls as upright files, one where each write was laid. From x2 a red file of blades
	# falls between two pink ones, more at each whole number: in one gap in four, one in three, every other, then every gap. The pink
	# files are the lanes to ride, the red between them the walls, and the next sweep moves them over by one. The pink stays all there
	var k := rk()
	var per: int = [0, 4, 3, 2, 1][mini(k, 4)]
	var ph := lane_n
	lane_n += 1
	for i in n:
		var path := func(s: float) -> Vector2:
			var u := minf(1.0, s / D)
			return Vector2(xa + (xc - xa) * (u * (1.15 - 0.15 * u)), y0 + 120.0 * sin(PI * u) - 30.0 * u)
		var sing := chorus()
		var f = flier(path, D, 0.9 + i * 0.17, -1.0 if sing else maxf(0.05, 1.45 - 0.17 * i), seed_down(90.0))
		f.key = DIVER_KEY
		_join(f, fm)
		if sing:                        # the curtain: it hangs off their path and falls straight
			f.d["wait0"] = 0.9 + i * 0.17
			var rd := vein(i, n)
			var gap := 0.42 - 0.07 * tier()
			if per == 0: _write_as(f, 0.35, 2.6, gap, func(e, _s): write_seed(e.x, e.y + 12.0, PI / 2.0, 92.0, rd))
			else: _write_as(f, 0.35, 2.6, gap / 2.0, func(e, s):
				var j := int(round((s - 0.35) / (gap / 2.0)))
				if j % 2 == 0: write_seed(e.x, e.y + 12.0, PI / 2.0, 92.0, rd and red_ok(e.x, e.y + 12.0))
				elif posmod(j / 2 + ph, per) == 0 and red_ok(e.x, e.y + 12.0):
					blade(e.x, e.y + 12.0, PI / 2.0, 92.0)
					if k >= 6: blade(e.x, e.y + 4.0, PI / 2.0, 92.0))      # past x8 the walls are solid

func loop_chain(x: float, n: int, dir: float) -> void:
	n += heat_extra(n)
	var fm := form(n, "SQUADRON")
	var cy := 215.0
	var r := 58.0
	var T1 := 0.55
	var T2 := 1.35
	var path := func(s: float) -> Vector2:
		if s < T1:
			var u := s / T1
			var k := 1.0 - (1.0 - u) * (1.0 - u)
			return Vector2(x, -50.0 + (cy + 50.0) * k)
		if s < T1 + T2:
			var a := (s - T1) / T2 * TAU
			return Vector2(x - dir * r + dir * r * cos(a), cy + r * sin(a))
		var w := s - T1 - T2
		return Vector2(x + dir * w * 60.0, cy - w * 420.0)
	for i in n:
		var sing := chorus()
		var f = flier(path, T1 + T2 + 1.2, i * 0.2, -1.0 if sing else T1 + T2 * 0.25, seed_aim(112.0))
		f.key = DIVER_KEY
		_join(f, fm)
		if sing:                        # the spiral: thrown off the outside of the loop as they go round it
			f.d["wait0"] = i * 0.2
			var rd := file_red(i, n, "loop")
			_write_as(f, T1 + 0.1, T1 + T2, 0.27 - 0.04 * tier(), func(e, _s):
				if rd and not red_ok(e.x, e.y): return
				write_seed(e.x, e.y, atan2(e.y - cy, e.x - (x - dir * r)), 86.0, rd))

func cross_pair(n: int) -> void:
	n += heat_extra(n)
	var fm := form(2 * n, "SQUADRON")
	for s in [-1.0, 1.0]:
		var xa: float = W / 2.0 + s * 230.0
		var xb: float = W / 2.0 - s * 330.0
		var xm: float = W / 2.0 + s * 40.0
		for i in n:
			var path := func(q: float) -> Vector2:
				var u := q / 2.2
				return Vector2(bez(xa, xm, xb, u), bez(-40.0, 300.0, 400.0, u))
			var sing := chorus()
			var f = _join(flier(path, 2.2, i * 0.18 + (0.09 if s > 0 else 0.0), -1.0 if sing else 0.95, seed_aim(110.0)), fm)
			if sing:                    # the net: two seeds down and out, both ways, so the two files knit
				f.d["wait0"] = i * 0.18 + (0.09 if s > 0 else 0.0)
				var rd := file_red(i, n, "cross")
				_write_as(f, 0.35, 1.5, 0.36 - 0.05 * tier(), func(e, _s):
					if rd and not red_ok(e.x, e.y + 10.0): return
					for k in [-1.0, 1.0]: write_seed(e.x, e.y + 10.0, PI / 2.0 + k * 0.38, 90.0, rd))

# THE LONG RIDE, Fever only (ChatGPT's pick of encounter, Muse's timing).
# One question: throw now, or ride to the end? Two Divers a side lead and write as they fly: their two strokes fall as one braid you
# can stay on. While its last bends are still coming, the rest of the squadron drops in as a tight pack right above you and brakes.
# Throw early and you clear some bullets; ride the last bend and the pack is there for a full, sick throw. The sides stay open
const RIDE_IN := 2.3                   # s after the lead when the pack enters
# Pat, Dec 23, playing: "Few seconds of nothing happening before the Warden". The ride used to hold the stage 6.6 s even when both writers
# were already dead. Now the stage goes on once the writers are gone and little of their ink is left, and the Warden follows straight away
func _ride_over(till: float, few: int = 14, quiet: float = 1.0) -> void:
	if over or not hold_timeline: return
	var busy := false
	for f in g.foes:
		if not f.dead and not f.gone and not f.cache: busy = true
	var ink := 0
	for b in g.shots:
		if not b.red and in_view(b.x, b.y): ink += 1
	if (busy or ink > few) and g.t < till:
		later(0.1, func(): _ride_over(till, few, quiet))
		return
	hold_timeline = false
	pop_quiet = maxf(pop_quiet, quiet)
	for i in range(ev_i, events.size()):
		var tw := false
		for sp in events[i].spawns:
			if sp.fn == "wardenWave": tw = true
		if tw:
			stage_t = maxf(stage_t, float(events[i].t) - 0.2)
			break

func long_ride(n: int) -> void:
	hold_timeline = true               # it needs its own room; the Warden behind it waits
	pop_quiet = maxf(pop_quiet, 7.5)
	later(2.0, func(): _ride_over(g.t + 4.6))
	n += heat_extra(n)
	var fm := form(2 * n, "SQUADRON")
	var hand = load("res://scripts/family/helixGunship.gd").new()
	var veined := veins_in.has(section)
	for sg in [-1.0, 1.0]:
		var link := [null]
		var seq := [0]
		# the writer crosses the screen twice on the way down, then climbs out
		var path := func(q: float) -> Vector2:
			var v := minf(1.0, q / 3.1)
			var up := maxf(0.0, q - 3.1)
			return Vector2(W / 2.0 + sg * 84.0 * sin(v * TAU * 0.75) + sg * 190.0 * up, -30.0 + 150.0 * v - 260.0 * up * up)
		var f = _join(flier(path, 4.2, 0.0, -1.0, Callable(), 60.0), fm)
		var base: Callable = f.upd
		f.d["ink"] = 0.35
		f.upd = func(e, dt):
			base.call(e, dt)
			e.d.ink -= dt
			if e.d.ink > 0.0 or e.t > 3.0 or not in_view(e.x, e.y): return
			e.d.ink += 0.062
			var c: float = absf(cos(minf(1.0, e.t / 3.1) * TAU * 0.75))
			var face: float = PI / 2.0 + sg * 0.6 * cos(minf(1.0, e.t / 3.1) * TAU * 0.75)
			# veins: one strand runs red for six beads in every twenty-seven, the Gunship's count. Ride the pink strand, or step off for the blade
			if sg > 0.0 and veined and posmod(seq[0] + 1, 27) < 6:
				seq[0] += 1
				link[0] = null
				var v = blade(e.x, e.y + 14.0, PI / 2.0, 118.0, true)
				if v != null:
					v.face = face
					v.seq = seq[0]
				return
			var b = hand.ink(g, e.x, e.y + 14.0, PI / 2.0, 118.0, 0.25 + 0.75 * (1.0 - c), face)
			if b == null: return
			seq[0] += 1
			b.seq = seq[0]
			b.link = link[0]
			link[0] = b
	# the pack: a wedge that drops fast, brakes over the last bend, hangs, fires one aimed seed each and peels away
	var m := 2 * n - 2
	for i in m:
		var row := int(sqrt(float(i)))
		var col := float(i - row * row) - row
		var to := Vector2(W / 2.0 + col * 34.0, 262.0 - row * 38.0)
		var out := (1.0 if col >= 0.0 else -1.0)
		var p2 := func(q: float) -> Vector2:
			var v := 1.0 - pow(1.0 - minf(1.0, q / 0.9), 3.0)
			var up := maxf(0.0, q - 3.3)
			return Vector2(to.x + out * 240.0 * up * up, -50.0 + (to.y + 50.0) * v + 3.0 * sin(q * 5.0 + i) - 120.0 * up)
		_join(flier(p2, 4.6, RIDE_IN + row * 0.10, 2.7 + 0.06 * i, func(e):
			var mz := ff_muzzle(e)
			g.fire(mz.x, mz.y, g.aim(mz.x, mz.y), 120.0, false, 0), 9.0), fm)

func zipper(rows: int, flip: bool) -> void:
	if rows <= 0: rows = 6
	var fm := form(2 * rows + 1, "SUTURE", 120)
	var sgn := -1.0 if flip else 1.0
	var lane := func(i: int) -> float:
		return W / 2.0 + sgn * 60.0 * sin(float(i) / maxf(1.0, rows - 1) * PI * 1.5 - PI / 2.0)
	var l0: float = lane.call(0)
	var dart := func(f):
		var m := ff_muzzle(f)
		g.fire(m.x, m.y, PI / 2.0, 230.0, true, 3)
	_join(flier(func(q: float) -> Vector2:
		var u := minf(1.0, q / 0.7)
		return Vector2(l0, -40.0 + 150.0 * u - maxf(0.0, q - 0.9) * 260.0), 1.7, 0.0, 0.68, dart), fm)
	# THE SUTURE (red team, Dec 30): the two walls are the teeth, and from x2 they bite in red: the rows that lean in first, then every row
	# from x4, two beads a tooth from x4 and three from x6, so a wall can only be crossed by paying plates. A needle flies the lane between them and lays a pink thread down its middle: follow the thread
	# and graze it, the red teeth either side
	var k := rk()
	for i in rows:
		for s in [-1.0, 1.0]:
			var bite := 10.0 if i % 2 == 1 else 0.0
			var tx: float = lane.call(i) + s * (58.0 - bite)
			var red := (k >= 1 and i % 2 == 1) or k >= 3
			var tooth := func(f):
				var m := ff_muzzle(f)
				for r in (1 if k < 3 else (2 if k < 5 else 3)):
					if red and red_ok(m.x, m.y): blade(m.x, m.y - r * 14.0, PI / 2.0, 92.0)
					elif not red: g.fire(m.x, m.y - r * 14.0, PI / 2.0, 92.0, false, 0)
			_join(flier(func(q: float) -> Vector2:
				var u := minf(1.0, q / 0.8)
				var peel := maxf(0.0, q - 1.05)
				return Vector2(tx + s * peel * peel * 190.0, -40.0 + 185.0 * u - peel * 240.0), 1.8, 0.25 + i * 0.45, 0.78, tooth), fm)
	if chorus(): _needle(lane, rows, fm)

# the suture's needle: drops in over the lane as the first teeth bite, follows the lane's bends row by row and lays a thread of pink seeds
# down the middle, then climbs out. Shoot it and the thread stops
func _needle(lane: Callable, rows: int, fm) -> void:
	var t0 := 1.03                     # the first row's teeth (0.25 + 0.78)
	var span := 0.45 * (rows - 1)
	var path := func(q: float) -> Vector2:
		var u := clampf((q - t0) / 0.45, 0.0, rows - 1.0)
		var i0 := int(floor(u))
		var w := u - i0
		var x: float = lerpf(lane.call(i0), lane.call(mini(i0 + 1, rows - 1)), w * w * (3.0 - 2.0 * w))
		var y := -40.0 + 172.0 * minf(1.0, q / t0) - 300.0 * pow(maxf(0.0, q - t0 - span - 0.2), 2.0)
		return Vector2(x, y)
	var f = _join(flier(path, t0 + span + 1.4, 0.0, -1.0, Callable(), 6.0), fm)
	fm.n += 1
	f.key = DIVER_KEY
	_write_as(f, t0, t0 + span + 0.1, 0.11, func(e, _s):
		var m := ff_muzzle(e)
		g.fire(m.x, m.y, PI / 2.0, 92.0, false, 0))

# the fast fighter: snakes down in lines, one aimed seed each, every third with a red dart too
func fighter(x0: float, dir: float, red: bool):
	var f = g.new_foe(DIVER_KEY, x0, -40.0, 3.0, 200)
	f.banked = true
	f.boxes = [Vector3(0, 12, 15), Vector3(-22, -8, 8), Vector3(22, -8, 8)]
	f.d = {"shot": false}
	f.upd = func(e, dt):
		e.y = -40.0 + 240.0 * e.t
		e.x = x0 + dir * 110.0 * sin(2.1 * e.t)
		e.bk = bank_idx(e, dir * 231.0 * cos(2.1 * e.t), 0.018, 3, dt)
		if not e.d.shot and e.t > 0.8 and e.y < H * 0.62:
			e.d.shot = true
			var m := ff_muzzle(e)
			g.fire(m.x, m.y, g.aim(m.x, m.y), 110.0, false, 0)
			if red: g.fire(m.x, m.y, g.aim(m.x, m.y), 235.0, true, 3)
		if e.y > H + 60.0: e.gone = true
	return f

func fighter_snake(side: String, n: int) -> void:
	if n <= 0: n = 6
	n += heat_extra(n)
	var go := func(x0: float, dir: float):
		var fm := form(n, "FLIGHT", 120)
		for i in n:
			later(i * 0.22, func(): _join(fighter(x0, dir, i % 3 == 2), fm))
	if side != "right": go.call(spread_x(95.0), 1.0)
	if side != "left": go.call(spread_x(W - 95.0), -1.0)

# ---------------------------------------------------------------- seed pods

func pod(x0: float, vy: float, vx: float, amp: float, burst_y: float = 410.0):
	var f = g.new_foe("bio_pod_k", x0, -45.0, 3.0, 150)
	f.banked = true
	f.boxes = [Vector3(0, -4, 22)]
	f.pop_quiet = true
	var ph: float = g.rng.randf() * TAU
	f.d = {"x0": x0}
	f.drw = func(e): _draw_pod(e, vy, burst_y)
	f.upd = func(e, dt):
		e.y += vy * dt
		e.d.x0 += vx * dt
		e.x = e.d.x0 + sin(e.t * 1.7 + ph) * amp
		e.bk = bank_idx(e, vx + cos(e.t * 1.7 + ph) * 1.7 * amp, 0.08, 3, dt)
		if e.y > burst_y:
			# left alone it bursts low: a ring of 10 with one seed straight down, and a red dart aimed at you.
			# The open husk hangs a moment and fades as the seeds burst out in an amber flash with shell chips
			# (Pat's notes, Dec 18: "it simply disappears")
			e.gone = true
			g.husk("bio_pv_32", e.x, e.y, 0.0, vy * 0.25, 0.4)
			g.part(e.x, e.y - 8.5, 0.0, 0.0, 0.2, 9.0, "bloom", Color(1.0, 0.62, 0.2, 0.55))
			g.part(e.x, e.y - 8.5, 0.0, 0.0, 0.12, 4.0, "bloom", Color(1.0, 0.92, 0.75, 0.8))
			g.chips(e.x, e.y, 8, 150.0)
			g.sfx.play("bio_snap", 0.55, 0.08, 1.3, 50)
			# three pink seeds aimed at you instead of a slow ring of 10 that hung over the lower screen
			# (Pat note20 Dec 19: "Bullets just feel like spam. Maybe this is because of the Pods releasing a spread")
			var pa: float = g.aim(e.x, e.y)
			for j in 3:
				var rd := sour(j, 3)
				g.fire(e.x, e.y, pa + (j - 1.0) * 0.16, 120.0, rd, 3 if rd else 0)
			# THE BRACKETS (red team, Dec 30): from x3 a red blade either side of the pink, two deep from x5: graze the middle, not the edges
			var pk := rk()
			if pk >= 2 and red_ok(e.x, e.y):
				for sd in [-1.0, 1.0]:
					for q in (1 if pk < 4 else 2):
						blade(e.x, e.y, pa + sd * 0.44, 120.0 - q * 16.0)
			g.fire(e.x, e.y, pa, 215.0, true, 3)
		if e.x < FIELD_L - 60.0 or e.x > FIELD_R + 60.0: e.gone = true
	return f

# Pod v04 (Codex's Foundry package, lab ea124796; Pat approved): the two shell halves slide apart as the pod nears
# its burst line and the six-port disk shows, its core glowing amber brighter as the burst comes (Pat's notes,
# Dec 18: no bead line or ring, a glow on the core). Drawing only: the burst height, the ten seeds and the red
# dart are the pod's own (bio_pv_0..32, 90x78, frame 0 closed).
func _draw_pod(e, vy: float, burst_y: float) -> void:
	var left: float = (burst_y - e.y) / maxf(vy, 0.001)       # seconds to the burst
	var fr := clampi(roundi(smoothstep(0.0, 1.0, (0.72 - left) / 0.56) * 32.0), 0, 32)
	var c := Vector2(round(e.x), round(e.y))
	g._spr("bio_pv_%d" % fr, c)
	var ch := smoothstep(0.0, 1.0, (0.6 - left) / 0.55)
	if ch > 0.0:
		var core := c + Vector2(0, -8.5)
		g.tell(core, ch, 12.0)

func pod_form(kind: String, n: int) -> void:
	var fm := form(0, "POD SWARM", 100)
	var go := func(x: float, d: float, vy: float, vx: float, amp: float):
		later(d, func(): _join(pod(x, vy, vx, amp), fm))
	if kind == "v":
		if n <= 0: n = 7
		n += heat_extra(n)
		fm.n = n
		var h := (n - 1) / 2.0
		for i in n:
			var k := i - h
			go.call(W / 2.0 + k * 62.0, absf(k) * 0.16, 135.0, 0.0, 5.0)
	elif kind == "cols":
		if n <= 0: n = 4
		n += heat_extra(n)
		fm.n = 2 * n
		for i in n:
			for s in [-1.0, 1.0]:
				go.call(W / 2.0 + s * (150.0 + (i % 2) * 34.0), i * 0.32 + (0.16 if s > 0 else 0.0), 145.0, 0.0, 4.0)
	elif kind == "zip":
		if n <= 0: n = 10
		n += heat_extra(n)
		fm.n = n
		var span := FIELD_R - FIELD_L - 120.0
		for i in n:
			var u := float(i) / (n - 1)
			var z := u * 2.0 if u < 0.5 else 2.0 - u * 2.0
			go.call(FIELD_L + 60.0 + span * z, i * 0.19, 150.0, 0.0, 0.0)
	else:
		if n <= 0: n = 6
		n += heat_extra(n)
		fm.n = n
		var s := 1.0 if kind == "left" else -1.0
		for i in n:
			go.call(((FIELD_L + 40.0) if s > 0 else (FIELD_R - 40.0)) + s * i * 18.0, i * 0.17, 150.0, s * 32.0, 6.0)

# ---------------------------------------------------------------- heavies

# the spearhead: rushes to a hold, a 5-rice wedge aimed at you every 1.35 s, one red dart pair, then peels away.
# 0.8x since Dec 19 (Pat's note on a row of them; tools/godot/spear_scale.py): anchors are in the old 98x168 art, times SP_S
const SP_S := 0.8
# the three Spears Pat approved on Dec 31 (military, stretched jaw, twisted spine; tools/godot/spear_v2.py): looks only. They take turns as
# they arrive, so a run always shows the same ones, and no dice of the fight are touched. --oldspear shows the one before
var spear_n := 0
var old_spear := OS.get_cmdline_user_args().has("--oldspear")
func spear_key() -> String:
	if old_spear: return "bio_r4_k"
	spear_n += 1
	return ["bio_spm_k", "bio_spa_k", "bio_spb_k"][spear_n % 3]
# its two side guns, from its middle
func spear_guns() -> Array: return [Vector2(-31.0, 30.6), Vector2(32.2, 30.6)] if old_spear else [Vector2(-17.0, 0.0), Vector2(17.0, 0.0)]

func spear(x: float, o: Dictionary):
	x = spread_x(x, 50.0)
	var f = g.new_foe(spear_key(), x, -100.0, o.get("hp", 16.0), 600)
	f.banked = true
	f.big = true
	f.heavy = 1.0 / 3.0
	f.hold = o.get("hold", 3.4)
	f.boxes = [Vector3(0, -12 * SP_S, 30 * SP_S), Vector3(0, -56 * SP_S, 16 * SP_S), Vector3(0, 30 * SP_S, 18 * SP_S)]
	var ty: float = o.get("ty", g.rng.randf_range(95.0, 140.0))
	var ph: float = g.rng.randf() * TAU
	f.d = {"darted": false}
	f.upd = func(e, dt):
		var ex := 0.0 if e.t < e.hold else (-1.0 if e.x < W / 2.0 else 1.0) * minf(300.0, (e.t - e.hold) * 340.0)
		e.bk = bank_idx(e, cos(e.t * 1.1 + ph) * 11.0 if e.t < e.hold else ex * 0.06, 0.18, 3, dt)
		if e.t >= e.hold:
			e.y += minf(460.0, (e.t - e.hold) * 520.0) * dt
			e.x += ex * dt
			if e.y > H + 100.0 or e.x < FIELD_L - 90.0 or e.x > FIELD_R + 90.0: e.gone = true
			return
		e.y += minf(560.0 * dt, (ty - e.y) * minf(1.0, dt * 6.0))
		e.x = x + sin(e.t * 1.1 + ph) * 10.0
		if e.y < ty - 30.0: return
		e.tt += dt
		# the glow before each shot: the tail barrel on the shared beat, the two shoulders for the dart pair
		var next: float = e.t + (floor(g.t / 1.6) + 1.0) * 1.6 - g.t
		e.d["tells"] = [[next, -1.0, 81.0 * SP_S, 13.0]] if next < e.hold else []
		if not e.d.darted:
			for u in spear_guns(): e.d.tells.append([e.t + 2.3 - e.tt, u.x, u.y, 8.0])
		# one readable shape: an aimed three-seed fan, quicker and sparser than the old five (Pat note20 Dec 19)
		if o.has("hand"):      # the Vice and the Gates: the row writes one shape together, at the time they set
			e.d.tells = [[e.t + o.hand.at - g.t, -1.0, 81.0 * SP_S, 13.0]] if o.hand.at > g.t and o.hand.at - g.t < e.hold - e.t else []
			return
		if o.has("teeth"):     # a row or a pair: THE TEETH (_teeth_beat)
			var nx: float = e.t + (floor(g.t / TEETH_DT) + 1.0) * TEETH_DT - g.t
			e.d.tells = [[nx, -1.0, 81.0 * SP_S, 13.0]] if nx < e.hold else []
			every_sync(e, "teeth", TEETH_DT, func(): _teeth_beat(e, o.teeth))
			return
		every_sync(e, "fan", 1.6, func():
			var m := at(e, "bio_r4", 48 * SP_S, 166 * SP_S)
			var a: float = g.aim(m.x, m.y)
			for j in 3:
				var rd := sour(j, 3)
				g.fire(m.x, m.y, a + (j - 1.0) * 0.13, 135.0, rd, 3 if rd else 1))
		if not e.d.darted and e.tt >= 2.3:
			e.d.darted = true
			for u in spear_guns():
				var m2: Vector2 = Vector2(e.x, e.y) + u
				g.fire(m2.x, m2.y, g.aim(m2.x, m2.y), 230.0, true, 3)
	return f

# THE GATES (Pat, Dec 23: red bars never again across a pattern, but "if you want to craft an encounter with dozens of them thats fine").
# This is that encounter, and there is nothing else in it. Five spearheads in line write one red bar together, twenty-eight times, each
# with a door a little further along than the last: a red canyon that winds down the screen, with a thread of seeds to follow through it.
# A throw does not clear red, so you fly it. Kill a ship and its fifth of every bar is gone: open the wall, or thread the door
const GATE_N := 28
const GATE_DT := 0.37
# Pat, Dec 24, playing: "Long stretch of time where these guys or the red bar pattern was not coming on screen". The first bars now fall
# fast and settle, and with two ships or fewer left the stage goes on under them
func gates() -> void:
	hold_timeline = true
	var fm := form(5, "WING", 400)
	var ships: Array = []
	for i in 5:
		var w := i * 90.0
		var t0: float = g.t + 0.8
		var f = _join(spear(180.0 + (w - 180.0) / 1.504, {"ty": 96.0 - absf(i - 2) * 12.0, "hp": 85.0, "hold": 2.0 + GATE_N * GATE_DT, "hand": {"at": t0}}), fm)
		ships.append(f)
	for k in GATE_N:
		later(0.9 + k * GATE_DT, func():
			if g.mercy_t > 0.0: return
			var d := 180.0 + 96.0 * sin(k * 0.40) + 34.0 * sin(k * 0.17 + 1.0)
			var half := lerpf(56.0, 42.0, float(k) / GATE_N)
			var v: float = lerpf(230.0, 118.0, minf(1.0, k / 5.0)) / (1.0 + float(g.FV.speed) * g.heat + g.dare_spd())
			for i in 5:
				var f = ships[i]
				if f.dead or f.gone: continue
				var lo := i * 90.0 - 45.0 if i > 0 else -92.0
				var hi := i * 90.0 + 45.0 if i < 4 else 452.0
				var x := ceilf(lo / 15.0) * 15.0
				while x < hi:
					if absf(x - d) > half:
						var b = g.fire(x, 150.0, PI / 2.0, v, true, 30)
						if b != null:
							b.face = 0.0
							b.seq = int(x / 15.0) + k * 3
							b.life = 14.0
							b.wait = 0.0
					x += 15.0
			g.fire(d, 150.0, PI / 2.0, v, false, 0))
	_gates_over(ships, g.t + 0.9 + GATE_N * GATE_DT + 0.4)

# shoot all five and it is over there and then: the stage never waits on a clock for you
func _gates_over(ships: Array, till: float) -> void:
	if over: return
	var up := ships.filter(func(f): return not f.dead and not f.gone)
	if up.size() <= 2 or g.t >= till:
		hold_timeline = false
		return
	later(0.2, func(): _gates_over(ships, till))

func spear_row(n: int) -> void:
	if n <= 0: n = 4
	var fm := form(n, "WING", 300)
	var T := {"ships": [], "a": {}}
	var h := (n - 1) / 2.0
	for i in n:
		var x := 50.0 + i * (260.0 / maxf(1.0, n - 1))
		var ty := 85.0 + absf(i - h) * 28.0
		later(absf(i - h) * 0.22, func():
			var f = _join(spear(x, {"ty": ty, "teeth": T}), fm)
			T.ships.append(f))

# THE VICE, Fever only (ChatGPT's setpiece for "the throw as the way out", Dec 23). Once, late in the stage. Two spearheads each draw one
# rigid stroke down a side of the field; the strokes close on you, the middle ship sends one red blade down between them. Three ways out:
# the door (three bullets left out of both strokes at one height, above you or below), over the top end, or stay in and throw as they shut.
# A ship killed before it writes takes its stroke with it. Nothing else fires until it is over.
const VICE_T := 3.4
func vice() -> void:
	hold_timeline = true
	if hand_pen == null: hand_pen = load("res://scripts/family/helixGunship.gd").new()
	var fm := form(3, "WING", 300)
	var hd := {"at": g.t + 1.3}
	var close: float = lerpf(VICE_T, 2.9, g.step_k())
	var up := func(e) -> bool: return not e.dead and not e.gone and in_view(e.x, e.y)
	var S := {"cx": 180.0, "flip": pop_n % 2 == 1}
	for q in [[84.0, 105.0, 24.0, 1.0], [276.0, 105.0, 24.0, -1.0], [180.0, 80.0, 50.0, 0.0]]:
		var sd: float = q[3]
		var f = _join(spear(q[0], {"ty": q[1], "hp": q[2], "hold": 4.4, "hand": hd if sd != 0.0 else {"at": g.t + 1.3 + close - 1.1}}), fm)
		if sd != 0.0:
			later(1.3, func():
				if up.call(f): _jaw(f, sd, close, S))
			continue
		later(1.3 + close - 1.1, func():
			if not up.call(f) or g.mercy_t > 0.0: return
			var m := at(f, "bio_r4", 48 * SP_S, 166 * SP_S)
			var a: float = g.aim(m.x, m.y)
			var spd: float = m.distance_to(g.pos) / 1.05 / (1.0 + float(g.FV.speed) * g.heat + g.dare_spd())
			for j in 6:
				var b = g.fire(m.x - cos(a) * 13.0 * j, m.y - sin(a) * 13.0 * j, a, spd, true, 30)
				if b != null: b.face = a)
	later(2.2, func(): _ride_over(g.t + 5.8, 60, 0.0))      # its three dead, the next wave comes in over what is left of the strokes (Pat, Dec 24)

func _jaw(e, sd: float, close: float, S: Dictionary) -> void:
	var m := at(e, "bio_r4", 48 * SP_S, 166 * SP_S)
	var P: Vector2 = g.pos if g.alive else Vector2(180.0, 480.0)
	S.cx = clampf(P.x, 70.0, 290.0)
	var yc := clampf(P.y - 30.0, 330.0, 470.0)
	var x0: float = g.pan + (4.0 if sd > 0.0 else 356.0)
	var F := {"x": m.x, "y": m.y, "rot": 0.0, "k": 0.05, "at": -1, "t": 0.0, "step": Callable()}
	F.step = func(o, dt):
		o.t += dt
		if o.t < 0.9:
			var u := smoothstep(0.0, 0.9, o.t)
			o.x = lerpf(m.x, x0, u)
			o.y = lerpf(m.y, yc, u)
			o.k = lerpf(0.05, 1.0, u)
			if g.alive: S.cx = clampf(g.pos.x, 70.0, 290.0)
		elif o.t < close:
			o.k = 1.0
			o.x = lerpf(x0, S.cx - sd * 34.0, pow((o.t - 0.9) / (close - 0.9), 1.35))
		else: o.x += sd * 90.0 * dt
	# both strokes leave the same door, so one height is safe from both
	var door := clampf(P.y + (-85.0 if S.flip else 62.0), yc - 105.0, yc + 105.0) - yc
	var last = null
	for j in 18:
		var y := -150.0 + j * 17.5
		if absf(y - door) < 35.0:
			last = null
			continue
		var b = hand_pen.ink(g, m.x, m.y, PI / 2.0, 100.0, 0.95 - 0.6 * absf(y) / 150.0, PI / 2.0)
		if b == null: continue
		# bent like a bracket, the ends leading, so the pair shuts like jaws
		var o := Vector2(sd * 22.0 * (y / 150.0) * (y / 150.0), y)
		b.fig = F
		b.fr = o.length()
		b.fa = o.angle()
		b.ff = Vector2(sd * 44.0 * y / 22500.0, 1.0).angle()
		b.life = 12.0
		b.seq = j
		b.link = last
		last = b

func spear_pair(x: float, o: Dictionary) -> void:
	var fm := form(2, "WING", 300)
	var T := {"ships": [], "a": {}}
	o = o.duplicate()
	o["teeth"] = T
	for s in [-1.0, 1.0]:
		var f = _join(spear(180.0 + s * x, o), fm)
		T.ships.append(f)

# THE TEETH for spearheads (Dec 30, in place of the Closing Hand: Pat, "wipe that Hand formation... I dont quite get it and it's
# visually uninteresting"). On a shared beat every spearhead of a row or a pair drops a straight file of pink seeds, all at one angle
# (a little toward you), so the row falls as parallel pink lanes. From x2 a red file falls halfway between two of them, in more of the
# gaps up the number (one in three, every other from x4, every gap from x9, and at x12 outside the end ships too), longer from
# x5, and the red gaps move over by one each beat: pick a pink file and ride it. Shoot a spearhead and its file and its gap are gone.
# The red is the Gunship's red blade, never written from a ship out of view
const TEETH_DT := 0.8
var hand_pen = null
func _teeth_beat(e, T: Dictionary) -> void:
	var bt := int(floor(g.t / TEETH_DT))
	var L: Array = T.ships.filter(func(f): return not f.dead and not f.gone and f.t < f.hold and f.y > 40.0)
	if not L.has(e): return
	L.sort_custom(func(p, q): return p.x < q.x)
	if not T.a.has(bt): T.a[bt] = PI / 2.0 + clampf(g.aim(180.0, 130.0) - PI / 2.0, -0.3, 0.3)
	var ca: float = T.a[bt]
	var m := at(e, "bio_r4", 48 * SP_S, 166 * SP_S)
	for r in 4 + tier() / 2: write_seed(m.x - cos(ca) * 13.0 * r, m.y - sin(ca) * 13.0 * r, ca, 108.0, false)
	var k := rk()
	if k <= 0: return
	var per: int = 3 if k < 3 else (2 if k < 6 else 1)
	var deep: int = 2 + (1 if k >= 4 else 0)
	var p: int = L.find(e)
	var xs: Array = []
	if p < L.size() - 1 and posmod(p + bt, per) == 0:
		var m2 := at(L[p + 1], "bio_r4", 48 * SP_S, 166 * SP_S)
		xs.append((m + m2) * 0.5)
	if k >= 7:      # at x12 the outside of each end ship too
		if p == 0: xs.append(m + Vector2(-40.0, 0.0))
		if p == L.size() - 1: xs.append(m + Vector2(40.0, 0.0))
	for q in xs:
		for r in deep:
			var bx: float = q.x - cos(ca) * 13.0 * r
			var by: float = q.y - sin(ca) * 13.0 * r - 6.0
			if red_ok(bx, by): blade(bx, by, ca, 108.0)

# the split shell (placeholder for the Kagura rig): halves slide open over the flesh before each spiral burst
func shell_open(tt: float) -> float:
	if tt < 0.3: return 0.0
	var q := fmod(tt - 0.3, 2.6)
	if q < 0.3: return q / 0.3
	if q < 1.6: return 1.0
	if q < 2.0: return 1.0 - (q - 1.6) / 0.4
	return 0.0

# Each half is a part of its own (Pat, Dec 12: "platelets that ablate off, broken along the seams of the shell. Like
# little puzzle pieces"): as a half is hurt its 15 plates come off lowest first, baring the muscle; shot off, the rest
# go at once and that side's two bared orbs fire aimed rice pairs. Halves: 20 hp, 500 points, r22 at
# (+/-44, -2) riding the slide. Under the halves, four energy channels fill with amber light from the orbs to the
# muzzle as it opens (Pat: "a glow that fills the line to the cannon"). Kagura builds on this with halves off.
const SHELL_ORBS := {"L": [Vector2(46, 28), Vector2(47, 46)], "R": [Vector2(84, 28), Vector2(83, 46)]}
# Split Shell v4 (Codex lab 2cec7a44, Pat Dec 21): new art on the old fight. Every point, radius, beat and HP is the same;
# only the 15 plates' own centres moved (they set which way a plate flies). tools/godot/split_shell_import.py
const SHELL_N_PLATES := {"L": [["bio_r5n_Lp0", 45, 78], ["bio_r5n_Lp1", 33, 78], ["bio_r5n_Lp2", 41, 65], ["bio_r5n_Lp3", 56, 64], ["bio_r5n_Lp4", 17, 67], ["bio_r5n_Lp5", 47, 54], ["bio_r5n_Lp6", 13, 55], ["bio_r5n_Lp7", 34, 51], ["bio_r5n_Lp8", 52, 42], ["bio_r5n_Lp9", 10, 41], ["bio_r5n_Lp10", 36, 38], ["bio_r5n_Lp11", 31, 35], ["bio_r5n_Lp12", 14, 29], ["bio_r5n_Lp13", 32, 26], ["bio_r5n_Lp14", 47, 16]], "R": [["bio_r5n_Rp0", 84, 78], ["bio_r5n_Rp1", 95, 79], ["bio_r5n_Rp2", 110, 70], ["bio_r5n_Rp3", 88, 65], ["bio_r5n_Rp4", 73, 64], ["bio_r5n_Rp5", 82, 54], ["bio_r5n_Rp6", 100, 55], ["bio_r5n_Rp7", 111, 56], ["bio_r5n_Rp8", 122, 47], ["bio_r5n_Rp9", 79, 40], ["bio_r5n_Rp10", 101, 39], ["bio_r5n_Rp11", 81, 28], ["bio_r5n_Rp12", 117, 30], ["bio_r5n_Rp13", 98, 25], ["bio_r5n_Rp14", 83, 16]]}
var shell_plates_on := OS.get_cmdline_user_args().has("--shellplates")   # OFF (Pat Dec 21 9:03 PM: "until we can implement it looking right"): a half stays whole till it is shot off
func shell_fill(tt: float) -> float:
	if tt < 0.3: return 0.0
	var q := fmod(tt - 0.3, 2.6)
	return clampf((q - 0.04) / 0.32, 0.0, 1.0) if q < 1.6 else 1.0

# Pat note17 (Dec 19: "large enemies move in uninteresting ways, usually just swaying from side to side"), shell
# first per Claude's #17 review: authored anchor-to-anchor moves instead of the sine sway. The shell dwells at an
# anchor while it is open and firing, leans toward the next anchor as it closes (the telegraph), then transits
# while closed and settled before it opens again — movement never smears a pattern (note20). Anchors are offsets
# from the spawn point, one low press and one high anchor in the sequence; a paired shell starts one anchor later
# so the pair does not move in lockstep, and the phase turn-taking below is untouched.
func shell_pos(x: float, ty: float, tt: float, shift: int) -> Vector2:
	var seq := [Vector2(0, 0), Vector2(-40, 30), Vector2(34, -18), Vector2(40, 26), Vector2(-34, -14)]
	var at_i := func(i: int) -> Vector2:
		var a: Vector2 = seq[(i + shift) % seq.size()]
		return Vector2(clampf(x + a.x, FIELD_L + 70.0, FIELD_R - 70.0), ty + a.y)
	if tt < 0.3: return at_i.call(0)
	var n := int(floor((tt - 0.3) / 2.6))
	var q := fmod(tt - 0.3, 2.6)
	if q < 0.3:
		if n == 0: return at_i.call(0)
		var u := (q + 0.6) / 0.9
		return at_i.call(n - 1).lerp(at_i.call(n), 0.06 + 0.94 * u * u * (3.0 - 2.0 * u))
	if q >= 2.0:
		# start from the leaned point, not back at the anchor (Claude's review: the 6% lean snapped, a 2-3 px pop)
		var u2 := (q - 2.0) / 0.9
		return at_i.call(n).lerp(at_i.call(n + 1), 0.06 + 0.94 * u2 * u2 * (3.0 - 2.0 * u2))
	if q > 1.7:
		var u3 := (q - 1.7) / 0.3
		return at_i.call(n).lerp(at_i.call(n + 1), 0.06 * u3 * u3 * (3.0 - 2.0 * u3))
	return at_i.call(n)

func shell(x: float, o: Dictionary):
	x = spread_x(x, 70.0)
	var f = g.new_foe("bio_r5", x, -70.0, o.get("hp", 50.0), 2000)
	f.big = true
	f.heavy = 1.0
	f.hold = o.get("hold", 7.0)
	f.boxes = [Vector3(0, 0, 34)]
	f.draw_kind = ""
	f.drw = func(e): _draw_shell(e)
	var halves: bool = o.get("halves", true)
	var ty: float = o.get("ty", 125.0)
	var shift: int = 1 if o.get("phase", 0.0) > 0.0 else 0
	var veins := veins_in.has(section)
	# THE CHASER (red team, Dec 30): from x3 a red stream follows one pink sweep round, a beat behind it, and from x5 both; the higher the
	# number the closer it follows. Ride the pink sweep ahead of the red, or step out of both
	var ck := rk()
	var chase: Array = [] if ck < 2 else ([1.0] if ck < 4 else [1.0, -1.0])
	var lag: float = 1.0 if ck < 4 else (0.8 if ck < 6 else 0.65)
	f.d = {"spin": 0.0, "op": 0.0, "ring": -1, "brk": {"L": false, "R": false}, "pl": {"L": 0, "R": 0}, "falls": [],
		"halves": halves, "arrived": false, "blend": 0.0, "y0": 0.0}
	# a pair of shells takes turns: phase holds this one's firing clock back so their sprays alternate (Pat note20)
	f.tt = -o.get("phase", 0.0)
	f.upd = func(e, dt):
		for q in e.d.falls:
			var k := pow(0.965, dt * 60.0)
			q.vx *= k
			q.vy = q.vy * k + 90.0 * dt
			q.x += q.vx * dt
			q.y += q.vy * dt
			q.life -= dt
		e.d.falls = e.d.falls.filter(func(q): return q.life > 0.0)
		if e.t >= e.hold:
			e.y -= minf(320.0, (e.t - e.hold) * 420.0) * dt
			e.d.op = maxf(0.0, e.d.op - dt * 2.5)
			if e.y < -90.0: e.gone = true
			return
		if not e.d.arrived:
			e.y += minf(420.0 * dt, (ty - e.y) * minf(1.0, dt * 4.0))
			e.x = shell_pos(x, ty, 0.0, shift).x
			if e.y < ty - 30.0: return
			e.d.arrived = true
			e.d.y0 = e.y
		e.tt += dt
		e.d.blend = minf(1.0, e.d.blend + dt / 0.8)
		var pos := shell_pos(x, ty, e.tt, shift)
		var bl: float = e.d.blend
		e.x = pos.x
		e.y = lerpf(e.d.y0, pos.y, bl * bl * (3.0 - 2.0 * bl))
		var w := shell_open(e.tt)
		e.d.op = w * w * (3.0 - 2.0 * w)
		var gap: float = round(e.d.op * 18.0)
		if not e.d.halves: e.boxes = [Vector3(0, 0, 34), Vector3(-40 - gap, 0, 22), Vector3(40 + gap, 0, 22)]
		var cyc := fmod(e.tt - 0.6, 2.6)
		if e.tt > 0.6 and cyc < 1.3:
			# veins: the last 0.4 s of each sweep, one stream runs red, the two sides taking turns
			var vs: float = (1.0 if int(floor((e.tt - 0.6) / 2.6)) % 2 == 0 else -1.0) if veins and cyc > 0.9 else 0.0
			every(e, "sp", 0.2, 0.6, func():
				e.d.spin += 0.5
				var m := at(e, "bio_r5", 62, 94)
				for s in [1.0, -1.0]:
					var a: float = PI / 2.0 + s * sin(e.d.spin) * 1.1
					if s == vs: blade(m.x, m.y, a, 125.0)
					else: g.fire(m.x, m.y, a, 125.0, false, 1)
					if chase.has(s) and red_ok(m.x, m.y): blade(m.x, m.y, PI / 2.0 + s * sin(e.d.spin - lag) * 1.1, 125.0))
		var rq := fmod(e.tt - 0.3, 2.6)
		var rn := int(floor((e.tt - 0.3) / 2.6))
		if e.tt > 0.3 and rq >= 1.65 and e.d.ring != rn:   # from the dwell, before the anchor transit (note17)
			e.d.ring = rn
			var m2 := at(e, "bio_r5", 65, 94)   # out of the barrel, the finish of its spray (Pat, Dec 21 9:41 PM; was her chin, 62,36)
			for q in 8: g.fire(m2.x, m2.y, PI / 2.0 + (q + (rn % 2) * 0.5) * TAU / 8.0, 95.0, false, 0)
		# a side whose half was shot off: its two bared orbs fire aimed rice pairs (the weapons were under the shell)
		for sd in ["L", "R"]:
			if e.d.brk[sd]:
				every(e, "orb" + sd, 1.5, 0.3 if sd == "L" else 1.05, func():
					for u in SHELL_ORBS[sd]:
						var mo := at(e, "bio_r5", u.x, u.y)
						var a0: float = g.aim(mo.x, mo.y)
						for wv in [-0.09, 0.09]: g.fire(mo.x, mo.y, a0 + wv, 110.0, false, 1))
		every(e, "dart", 2.8, 2.2, func():
			for pr in [["L", 30.0 - gap], ["R", 101.0 + gap]]:
				if e.d.brk[pr[0]]: continue
				var m3 := at(e, "bio_r5", pr[1], 12)
				g.fire(m3.x, m3.y, g.aim(m3.x, m3.y), 225.0, true, 3))
	if halves:
		for sd in ["L", "R"]:
			var h = g.new_foe("bio_r5_" + sd, x, -70.0, o.get("half_hp", 20.0), 500)
			h.parent = f
			f.d["half_" + sd] = h
			h.touch = false
			h.draw_kind = "none"
			h.boxes = [Vector3(0, 0, 22)]
			h.d = {"side": sd}
			h.upd = func(q, _dt):
				var p = q.parent
				if p.dead or p.gone:
					q.gone = true
					return
				q.x = p.x + (-1.0 if sd == "L" else 1.0) * (44.0 + round(p.d.op * 18.0))
				q.y = p.y - 2.0
				# one plate off for each share of damage, never the last one (that goes when the half is shot off)
				var n: int = SHELL_N_PLATES[sd].size()
				var want := mini(n - 1, int(floor(n * (1.0 - maxf(0.0, q.hp) / q.hp0))))
				while p.d.pl[sd] < want:
					_shell_plate_off(p, sd, p.d.pl[sd], 1.0)
					p.d.pl[sd] += 1
			h.after_die = func(q): _shell_half_gone(q.parent, sd)
	_leans(f, 0.032, 3)
	return f

func _shell_half_gone(e, sd: String) -> void:
	e.d.brk[sd] = true
	e.d["gone_" + sd] = [g.t, round(e.d.op * 18.0)]
	e.d["em_orb" + sd] = e.tt + 0.6
	var s := -1.0 if sd == "L" else 1.0
	var d: float = round(e.d.op * 18.0)
	var x: float = round(e.x) + s * d
	var y: float = round(e.y)
	for v in [-18.0, 6.0, 26.0]:
		later(g.rng.randf() * 0.12, func(): g.explode(x + s * 26.0, y + v, 0.6))
	if not shell_plates_on:
		g.explode(x + s * 44.0, y - 2.0, 1.5)   # one blast that covers the whole half as it goes
		g.chips(x + s * 44.0, y - 2.0, 14, 200.0)
	while e.d.pl[sd] < SHELL_N_PLATES[sd].size():
		_shell_plate_off(e, sd, e.d.pl[sd], 1.8)
		e.d.pl[sd] += 1

# one plate comes off where it was drawn and flies out from the spine and down, no spin (one pixel size)
func _shell_plate_off(e, sd: String, i: int, kick: float) -> void:
	var pl: Array = SHELL_N_PLATES[sd][i]
	var s := -1.0 if sd == "L" else 1.0
	var d: float = round(e.d.op * 18.0)
	var ov := Vector2(pl[1] - 65.0, pl[2] - 49.0)
	var r := maxf(1.0, ov.length())
	var fall := {"key": pl[0], "x": round(e.x) + s * d, "y": round(e.y), "life": 1.1,
		"vx": (ov.x / r * 45.0 + s * 25.0) * kick * g.rng.randf_range(0.7, 1.3),
		"vy": (ov.y / r * 30.0 + g.rng.randf_range(-30.0, 15.0)) * kick}   # rolled either way, so the fight's dice stay the same
	if shell_plates_on: e.d.falls.append(fall)

func _draw_shell(e) -> void:
	var c := Vector2(e.x, e.y)
	var gap: float = round(e.d.op * 18.0)
	_draw_shell_v4(e, c, gap)
	for q in e.d.falls:
		g._spr(q.key, Vector2(round(q.x), round(q.y)), 1.0, Color(1, 1, 1, minf(1.0, q.life / 1.1 * 2.5)))

func _draw_shell_v4(e, c: Vector2, gap: float) -> void:
	var P := "bio_r5n_" + _pose(e.bk)
	g._spr(P + "body", c)
	_shell_light(e, c, P + "body")
	for sd in ["L", "R"]:
		var cc := c + Vector2(-gap if sd == "L" else gap, 0)
		g.foe_mod = g.hit_mod(e.d.get("half_" + sd))      # each half flashes on its own
		if e.d.brk[sd]:
			var gn: Array = e.d.get("gone_" + sd, [-9.0, 0.0])
			var ga: float = 1.0 - clampf((g.t - gn[0] - 0.05) / 0.16, 0.0, 1.0)      # it burns away under the blast
			if ga > 0.0 and not shell_plates_on: g._spr(P + sd, cc, 1.0, Color(1, 1, 1, ga))
			continue
		var n: int = e.d.pl[sd] if shell_plates_on else 0
		if n == 0: g._spr(P + sd, cc)
		else:
			g._spr("bio_r5n_u" + sd, cc)
			g._spr("bio_r5n_%s_%02d" % [sd, mini(n, 14)], cc)
	g.foe_mod = g.hit_mod(e)
	g._spr(P + "spine", c)
	g.foe_mod = Color.WHITE
	_shell_light(e, c, P + "spine")

# the painted orbs and tendons light from the top down to the barrel as it opens (Pat Dec 12: "a glow that fills the line
# to the cannon"); a side whose half is gone keeps burning. The front is feathered over a few rows, not a cut line
func _shell_light(e, c: Vector2, key: String) -> void:
	var on := clampf((e.d.op - 0.2) * 1.25, 0.0, 1.0)
	var bare: bool = e.d.brk.L or e.d.brk.R
	if on <= 0.0 and not bare: return
	var o := Vector2(round(c.x) - 83.0, round(c.y) - 49.0)
	var tx: Texture2D = g.tex.get("%s_hot%d_lit" % [key, int(e.tt * 11.0) % 8])   # molten, not flat orange (Pat, Dec 21 9:24 PM); tools/godot/split_shell_heat.py
	if tx == null: return
	var pulse := 0.93 + 0.07 * sin(e.tt * 7.0)
	for sd in ["L", "R"]:
		var b: bool = e.d.brk[sd]
		var a: float = (1.0 if b else on) * pulse
		if a <= 0.0: continue
		var mid: float = 83.0 + (0.0 if e.bk == 0 else round(float(LEAN.shell[_pose(e.bk).substr(1, 2)])))      # the spine slides as it leans
		var x0: float = 0.0 if sd == "L" else mid
		var wd: float = mid if sd == "L" else 166.0 - mid
		var front: float = 98.0 if b else lerpf(20.0, 104.0, shell_fill(e.tt))
		var y := 0.0
		while y < 98.0:
			var k := clampf((front - y) / 10.0, 0.0, 1.0)
			if k <= 0.0: break
			var h := 98.0 - y if front >= 104.0 or b else 2.0
			g.draw_texture_rect_region(tx, Rect2(o + Vector2(x0, y), Vector2(wd, h)), Rect2(x0, y, wd, h), Color(1.08, 1.5, 1.35, a * k if h < 3.0 else a))
			y += h

# supply pod (Pat note18 Dec 19: the Vault is deleted, pods stay and some contain graft cores and some may not):
# falls slowly, never shoots, you fly over it; shoot it open. What is inside is authored in the timeline, never
# rolled: "drop" is "core" (a graft core); "empty" holds
# nothing but the burst of shell. The old "core": true spelling still reads as a core pod. Claude owns the gold-seam
# tell on core pods; the others stay a surprise. The seed pod above is an enemy and keeps its own small burst (note20) — not this.
func supply_pod(x: float, o: Dictionary):
	var drop: String = str(o.get("drop", "core" if o.get("core", false) else "empty"))
	var f = g.new_foe("st_pod0", x, -34.0, 30.0, 800)
	f.cache = true
	f.touch = false
	f.scale = 1.3
	f.boxes = [Vector3(-15, 0, 12), Vector3(0, 0, 12), Vector3(15, 0, 12)]
	f.d = {"core": drop == "core", "drop": drop, "bounty": str(o.get("bounty", ""))}   # the 68 s edge pod carries SUPPLY RUN
	if drop == "core":
		f.after_die = func(e): g.drop_core(e.x, e.y)
		f.drw = func(e): _core_pod_draw(e)
	f.upd = func(e, dt):
		e.y += 40.0 * dt
		e.x = x + sin(e.t * 0.9) * 3.0
		if e.y > H + 40.0: e.gone = true
	return f

# the core pod's tell (note18 consensus, Claude): the pod's blue window runs gold, with a slow breathing glow,
# so a player learns "gold window = graft core inside"; medal and empty pods keep the plain blue window.
func _core_pod_draw(e) -> void:
	g._spr(("st_pod1" if e.hp < e.hp0 * 0.5 else "st_pod0"), Vector2(e.x, e.y), e.scale)
	var sc: float = e.scale
	var cx: float = round(e.x)
	var cy: float = round(e.y)
	var br := 0.75 + 0.25 * sin(e.t * 3.2)
	var hw: float = round(14.6 * sc)                       # the window spans 24%..76% of the 57-wide pod
	var top: float = round(cy - 3.5 * sc)
	g.draw_rect(Rect2(cx - hw, top, hw * 2.0, round(6.0 * sc)), Color(1.0, 0.72, 0.22, 0.78))
	g.draw_rect(Rect2(cx - hw + 1.0, top + round(2.0 * sc), hw * 2.0 - 2.0, round(1.5 * sc)), Color(1.0, 0.95, 0.7, 0.9 * br))
	g.glow(Vector2(cx, cy), 15.0 * sc, Color(1.0, 0.75, 0.3, 0.16 * br))
	g.glow(Vector2(cx, cy), 6.0 * sc, Color(1.0, 0.88, 0.55, 0.28 * br))

# the lancer: drops in, and every 4.4 s both orbs burn pink graftable beams straight down (every other cycle
# they pinch in); a column of 4 seeds drops down the lane between them while they warn; a red dart stream
# follows the burn. Pat note17: no sine sway — it dwells at an authored anchor through warn+burn, leans toward
# the next column as the beams die, then repositions and settles before the next warn, so the beam columns are
# a placement puzzle. A side lancer's anchors mirror inward (the pair pinches toward centre together); the
# dart triplet at q=3.7 is the one token aimed shot mid-transit.
const LC_ORBS := [Vector2(28, 189), Vector2(65, 189)]   # the orange muzzle dot at each barrel end

func lancer_pos(x: float, ty: float, tt: float) -> Vector2:
	var seq := [Vector2(0, 0), Vector2(-52, 16), Vector2(44, -14), Vector2(52, 20), Vector2(-44, -12)]
	if x < 120.0: seq = [Vector2(0, 0), Vector2(44, 16), Vector2(8, -14), Vector2(58, 20), Vector2(18, -12)]
	elif x > 240.0: seq = [Vector2(0, 0), Vector2(-44, 16), Vector2(-8, -14), Vector2(-58, 20), Vector2(-18, -12)]
	var at_i := func(i: int) -> Vector2:
		var a: Vector2 = seq[i % seq.size()]
		return Vector2(clampf(x + a.x, 45.0, W - 45.0), ty + a.y)
	if tt < 0.6: return at_i.call(0)
	var n := int(floor((tt - 0.6) / 4.4))
	var q := fmod(tt - 0.6, 4.4)
	if q >= 3.2:
		var u := (q - 3.2) / 1.1
		return at_i.call(n).lerp(at_i.call(n + 1), 0.06 + 0.94 * u * u * (3.0 - 2.0 * u))
	if q > 2.9:
		var u2 := (q - 2.9) / 0.3
		return at_i.call(n).lerp(at_i.call(n + 1), 0.06 * u2 * u2 * (3.0 - 2.0 * u2))
	return at_i.call(n)

func lancer(x: float, o: Dictionary):
	x = spread_x(x, 125.0)
	var f = g.new_foe("bio_lc_k", x, -120.0, o.get("hp", 42.0), 2500)
	f.banked = true
	f.big = true
	f.heavy = 1.0
	f.hold = o.get("hold", 13.0)
	f.boxes = [Vector3(0, -38, 28), Vector3(-19, 18, 11), Vector3(19, 18, 11), Vector3(-19, 55, 11), Vector3(19, 55, 11), Vector3(-19, 80, 11), Vector3(19, 80, 11)]
	var ty: float = o.get("ty", 118.0)
	f.d = {"burst": 0, "charge": -9.0, "arrived": false, "y0": 0.0, "blend": 0.0}
	f.drw = func(e): _draw_lancer(e)
	f.upd = func(e, dt):
		if e.t > e.hold:
			e.bk = bank_idx(e, 0.0, 0.10, 3, dt)
			e.y -= minf(460.0, (e.t - e.hold) * 520.0) * dt
			if e.y < -160.0: e.gone = true
			return
		if not e.d.arrived:
			e.y += minf(480.0 * dt, (ty - e.y) * minf(1.0, dt * 4.5))
			e.x = lancer_pos(x, ty, 0.0).x
			e.bk = bank_idx(e, 0.0, 0.10, 3, dt)
			if e.y < ty - 20.0: return
			e.d.arrived = true
			e.d.y0 = e.y
		e.tt += dt
		e.d.blend = minf(1.0, e.d.blend + dt / 0.8)
		var pos := lancer_pos(x, ty, e.tt)
		var bl: float = e.d.blend
		e.x = pos.x
		e.y = lerpf(e.d.y0, pos.y, bl * bl * (3.0 - 2.0 * bl))
		# bank into the transit (Pat's banking rule), level on the dwell
		e.bk = bank_idx(e, (lancer_pos(x, ty, e.tt + 0.08).x - pos.x) / 0.08, 0.10, 3, dt)
		every(e, "beam", 4.4, 0.6, func():
			var pinch: bool = e.d.burst % 2 == 1
			e.d.burst += 1
			e.d.charge = e.tt
			for k in 4:
				later(k * 0.22, func():
					if e.dead or e.gone: return
					var by: float = at(e, "bio_lc_k3", 47, 189).y
					# down the lane, alternating 9 px either side of centre (Pat's note Dec 19 17:27: hit "well within the
					# middle", where these used to fall), still inside the 18 px graze ring and clear of both beams
					g.fire(e.x + (9.0 if k % 2 == 0 else -9.0), by, PI / 2.0, 140.0, false, 0))
			# THE CAGE (red team, Dec 30): from x3 each beam has a red bar falling just outside it, longer from x5: the pink is inside, between
			# the beams, so dive in and ride their inner edges
			var ck := rk()
			if ck >= 2 and not pinch:
				for i in 2:
					var sx := -1.0 if i == 0 else 1.0
					var orb2: Vector2 = LC_ORBS[i]
					for j in (3 if ck < 4 else 5):
						later(j * 0.16, func():
							if e.dead or e.gone: return
							var bx: float = e.x + orb2.x - 47.0 + sx * 30.0
							var byy: float = e.y + orb2.y - 104.5
							if red_ok(bx, byy): blade(bx, byy, PI / 2.0, 140.0))
			for i in 2:
				var s := 1.0 if i == 1 else -1.0
				var orb: Vector2 = LC_ORBS[i]
				g.laser(e, orb.x - 47.0, orb.y - 104.5, PI / 2.0 - (s * 0.24 if pinch else 0.0), (s * 0.24 / 1.9) if pinch else 0.0, 1.0, 1.9, 3.0, false))
		every(e, "dart", 4.4, 4.3, func():
			var m := at(e, "bio_lc_k3", 47, 66)
			for k in 3:
				later(k * 0.12, func():
					if not e.dead: g.fire(m.x, m.y, g.aim(m.x, m.y), 225.0, true, 3)))
	return f

# Lancer v01 (Codex's Foundry package, lab 9058843a; Pat approved): the bank frame, then the two beam apertures glow
# amber from a fixed mask while this lancer's own beams warn and burn (up to 0.82, held through the burn, fading
# over its last 28%). The beams themselves, their timing and grafting stay in game.gd.
func _draw_lancer(e) -> void:
	var c := Vector2(e.x, e.y)
	g._spr("bio_lc_k%d" % (e.bk + 3), c)
	var k := 0.0
	for b in g.lasers:
		if b.src != e: continue
		if b.t < b.warn: k = maxf(k, smoothstep(0.0, b.warn, b.t) * 0.82)
		else: k = maxf(k, 0.82 * (1.0 - smoothstep(0.72, 1.0, clampf((b.t - b.warn) / b.burn, 0.0, 1.0))))
	if k > 0.0: g._spr("bio_lc_charge", c, 1.0, Color(g.C_AMBER, k))

# the modular gunship (11a6-bio-gunship.js): two turret pods that track and fire 3 aimed rice, three iris ports
# down the spine that open top to bottom and throw one wide slow pink fan (9 seeds, leaning left then right),
# then a red dart pair from the face; one pattern at a time on a 4.2 s cycle. Hull plates peel off with damage.
const MG_C := Vector2(57, 80)
# Pat's play note, Dec 19: the Gunship 1.5x on screen with more hit points; every anchor below scales from MG_C by MG_S
# (the art was resampled to match by tools/godot/gunship_scale.py)
const MG_S := 1.5
const MG_CYC := 4.2
const AMBER := Color(1.0, 0.63, 0.24, 0.6)

func mg_pt(e, u: float, v: float) -> Vector2:
	return Vector2(round(e.x) + (u - MG_C.x) * MG_S, round(e.y) + (v - MG_C.y) * MG_S)

func mg_phase(e) -> float:
	return -1.0 if e.tt < 0.4 else fmod(e.tt - 0.4, MG_CYC)

# Pat notes 17+31: no sine sway — the gunship dwells at a flank anchor through its 4.2 s pattern cycle
# (turrets, spine fan, dart pair), leans after the darts, then crosses to the next anchor and settles before
# the turrets open again. Slow and weighty: one anchor per cycle, a low press and a high crossing in the
# sequence. Turrets track during transit (they read the parent position); the main pattern fires from dwell.
func gunship_pos(x: float, ty: float, tt: float) -> Vector2:
	var seq := [Vector2(0, 0), Vector2(-58, 18), Vector2(58, -16), Vector2(0, 22), Vector2(-58, -12)]
	var at_i := func(i: int) -> Vector2:
		var a: Vector2 = seq[i % seq.size()]
		return Vector2(clampf(x + a.x, 105.0, W - 105.0), ty + a.y)
	if tt < 0.4: return at_i.call(0)
	var n := int(floor((tt - 0.4) / MG_CYC))
	var q := fmod(tt - 0.4, MG_CYC)
	if q < 0.5 and n > 0:
		var u := (q + 0.75) / 1.25
		return at_i.call(n - 1).lerp(at_i.call(n), 0.06 + 0.94 * u * u * (3.0 - 2.0 * u))
	if q >= 3.45:
		var u2 := (q - 3.45) / 1.25
		return at_i.call(n).lerp(at_i.call(n + 1), 0.06 + 0.94 * u2 * u2 * (3.0 - 2.0 * u2))
	if q > 3.2:
		var u3 := (q - 3.2) / 0.25
		return at_i.call(n).lerp(at_i.call(n + 1), 0.06 * u3 * u3 * (3.0 - 2.0 * u3))
	return at_i.call(n)

static func mg_port(q: float, i: int) -> float:
	var a := 1.65 + i * 0.15
	if q < a: return 0.0
	if q < a + 0.15: return (q - a) / 0.15
	if q < 2.75: return 1.0
	if q < 2.95: return 1.0 - (q - 2.75) / 0.2
	return 0.0

static func mg_charge(q: float) -> float:
	if q < 1.1: return 0.0
	if q < 1.7: return (q - 1.1) / 0.6
	if q < 2.75: return 1.0
	if q < 3.1: return 1.0 - (q - 2.75) / 0.35
	return 0.0

const MG2_SIZE := Vector2(216, 300)   # 144x200 cells at MG_S
const MG2_BANDS := [7, 13, 19, 25, 31, 37, 43, 49]

func _mg2(k: String, o: Vector2, col: int, row: int = 0, mod: Color = Color.WHITE) -> void:
	# one cell of a Gunship v02 sheet (216x300 at MG_S), drawn at the cell's top left
	if not g.tex.has(k): return
	g.draw_texture_rect_region(g.lt(k), Rect2(o, MG2_SIZE), Rect2(Vector2(col, row) * MG2_SIZE, MG2_SIZE), mod * g.foe_mod * g.white_k)

# the approved Gunship: one painted body and two guns that turn flat on their round mounts, 5 degrees a step
func _gs3(e, org: Vector2, q: float) -> void:
	var A := gs_at(e)
	var ln := gs_lean(e.bk)
	g.draw_texture_rect(g.lt("bio_gs_body" + ("_" + ln if ln != "" else "")), Rect2(org, MG2_SIZE), false, g.hit_mod(e, true) * g.white_k)      # the soft flash: the full one bleaches the face
	for i in 3:
		var op := 0.0 if q < 0.0 else mg_port(q, i)
		if op > 0.0: g.tell(mg_pt(e, A.ports[i][0], A.ports[i][1]).round(), op, 5.5 * MG_S)
	if q >= 3.02 and q < 3.25:
		for u in [51, 63]: g.tell(mg_pt(e, u, 150), smoothstep(3.02, 3.25, q), 4.0 * MG_S)
	var c := Vector2(MG.gun[0], MG.gun[1])
	for i in e.d.tur.size():
		var tu = e.d.tur[i]
		if tu.dead or (tu.gone and not e.dead): continue      # its wreck keeps the guns it still had
		var so: Array = A.sockets[i]
		g.foe_mod = g.hit_mod(tu, true)      # each gun flashes on its own
		g.draw_texture_rect_region(g.lt("bio_gs_guns"), Rect2((mg_pt(e, so[0], so[1]) - Vector2(MG.gun[2], MG.gun[3])).round(), c), Rect2(Vector2(tu.d.k * c.x, 0), c), g.foe_mod * g.white_k)
		if tu.d.ch > 0.0: g.tell(gs_muz(e, i), tu.d.ch, 5.5 * MG_S)
	g.foe_mod = Color.WHITE

# the painted lean shown for bank step bk ("" = level), and where its mounts, ports and engines are
func gs_lean(bk: int) -> String:
	for n in range(absi(bk), 0, -1):
		var k := ("l" if bk < 0 else "r") + str(n)
		if MG.lean.has(k): return k
	return ""
func gs_at(e) -> Dictionary:
	var k := gs_lean(e.bk)
	return MG if k == "" else MG.lean[k]

# where gun i's mouth is now, and port i. They slide over with the lean in a quarter of a second, so a stroke of ink has no step in it
func gs_muz(e, i: int) -> Vector2:
	var so: Array = MG.sockets[i]
	var mz: Array = MG.muz.s[e.d.tur[i].d.k]
	return mg_pt(e, so[0] + e.d.slide[i], so[1]) + Vector2(mz[0], mz[1]) * MG_S
func gs_port(e, i: int) -> Vector2: return mg_pt(e, MG.ports[i][0] + e.d.slide[2], MG.ports[i][1])
func _gs_slide(f) -> void:
	f.d.slide = [0.0, 0.0, 0.0]
	var up: Callable = f.upd
	f.upd = func(e, dt):
		up.call(e, dt)
		var A := gs_at(e)
		for i in 3: e.d.slide[i] = move_toward(e.d.slide[i], (A.ports[2][0] - MG.ports[2][0]) if i == 2 else (A.sockets[i][0] - MG.sockets[i][0]), 60.0 * dt)

func gunship(x: float, o: Dictionary):
	x = spread_x(x, 110.0 * MG_S)
	var f = g.new_foe("bio_mg", x, -110.0 * MG_S, o.get("hp", 70.0), 3000)   # 70 hp (was 46): Pat, "a few more hit points"
	f.big = true
	f.heavy = 1.0
	f.hold = o.get("hold", 9.0)
	f.boxes = [Vector3(0, -18 * MG_S, 40 * MG_S), Vector3(0, 22 * MG_S, 30 * MG_S), Vector3(0, 54 * MG_S, 15 * MG_S)]
	var ty: float = o.get("ty", 160.0)   # lower than 122 so the bigger hull sits where Pat drew it
	var plates: Array = MG.plates
	f.d = {"thr": 1.0, "pl": 0, "falls": [], "fan": -1, "dart": -1, "tur": [], "arrived": false, "y0": 0.0, "blend": 0.0}
	f.upd = func(e, dt):
		for q in e.d.falls:
			var k := pow(0.97, dt * 60.0)
			q.vx *= k; q.vy = q.vy * k + 110.0 * dt
			q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt
		e.d.falls = e.d.falls.filter(func(q): return q.life > 0.0)
		# one plate off for each share of the hull's damage, never the last (that goes with the ship)
		var n := plates.size()
		var want := mini(n - 1, int(floor(n * (1.0 - maxf(0.0, e.hp) / e.hp0))))
		while e.d.pl < want:
			var pd: Array = plates[e.d.pl]
			var ov := Vector2(pd[1] - MG_C.x, pd[2] - MG_C.y)
			var r := maxf(1.0, ov.length())
			e.d.falls.append({"key": pd[0], "x": round(e.x), "y": round(e.y),
				"vx": (ov.x / r * 45.0 + signf(ov.x) * 20.0) * g.rng.randf_range(0.7, 1.3), "vy": ov.y / r * 30.0 + g.rng.randf_range(-30.0, 15.0), "life": 1.1})
			e.d.pl += 1
		if e.t > e.hold:
			e.d.thr += (0.25 - e.d.thr) * minf(1.0, dt * 4.0)
			e.y -= minf(340.0, (e.t - e.hold) * 360.0) * dt
			if e.y < -140.0 * MG_S: e.gone = true
			return
		if not e.d.arrived:
			var dy := minf(400.0 * dt, (ty - e.y) * minf(1.0, dt * 3.5))
			e.y += dy
			e.d.thr += ((1.6 if dy / dt > 60.0 else 0.55) - e.d.thr) * minf(1.0, dt * 5.0)
			e.x = gunship_pos(x, ty, 0.0).x
			if e.y < ty - 25.0: return
			e.d.arrived = true
			e.d.y0 = e.y
		e.tt += dt
		e.d.blend = minf(1.0, e.d.blend + dt / 0.8)
		var pos := gunship_pos(x, ty, e.tt)
		var bl: float = e.d.blend
		e.x = pos.x
		e.y = lerpf(e.d.y0, pos.y, bl * bl * (3.0 - 2.0 * bl))
		e.d.thr += ((1.1 if absf(gunship_pos(x, ty, e.tt + 0.08).x - pos.x) > 0.5 else 0.55) - e.d.thr) * minf(1.0, dt * 5.0)
		if o.get("mute", false): return        # someone else writes its patterns (family/gunshipStorm.gd)
		var q := mg_phase(e)
		if q < 0.0: return
		var cyc := int(floor((e.tt - 0.4) / MG_CYC))
		if mg_port(q, 2) >= 1.0 and e.d.fan != cyc:
			e.d.fan = cyc
			var lean := 0.08 if cyc % 2 == 1 else -0.08
			for j in range(-4, 5):
				var pp: Array = MG.ports[0 if j <= -2 else (1 if j <= 1 else 2)]
				var b := mg_pt(e, pp[0], pp[1])
				g.fire(b.x, b.y + 3.0 * MG_S, PI / 2.0 + lean + j * 0.16, 84.0, false, 0)
		if q >= 3.25 and e.d.dart != cyc:
			e.d.dart = cyc
			var bd := mg_pt(e, 57, 150)
			for s in [-1.0, 1.0]: g.fire(bd.x + s * 6.0 * MG_S, bd.y, g.aim(bd.x, bd.y) + s * 0.05, 225.0, true, 3)
	# Gunship v02 (Codex's Foundry package, enlarged 1.25x in a 144x200 cell, then 1.5x, MG_S): layered sheets
	# drawn round the same centre, every anchor (bearings, core, muzzles, ports, engines) on the legacy points scaled by
	# MG_S, hit circles too. Eight armour bands peel as the 49 legacy plates come off.
	f.drw = func(e):
		var q := mg_phase(e)
		var ch := 0.0 if q < 0.0 else mg_charge(q)
		var org := Vector2(round(e.x), round(e.y)) - MG2_SIZE / 2.0
		var P := "bio_mg2_" + _pose(e.bk)
		var ld: Dictionary = {} if e.bk == 0 or gs3 else LEAN.gun[_pose(e.bk).substr(1, 2)]      # how far each mount slides as it leans
		var sl := func(k: String, i: int) -> Vector2: return Vector2.ZERO if ld.is_empty() else Vector2(round(float(ld[k][i])), 0)
		var engs: Array = gs_at(e).engines if gs3 else MG.engines
		for en in engs:
			var gp: Vector2 = mg_pt(e, en[0], en[1]) + sl.call("engines", engs.find(en))
			var L: float = (8.0 + e.d.thr * 14.0) * MG_S
			for k in 5:
				var fk := k / 4.0
				g.glow(gp - Vector2(0, 1.0 + fk * L * (0.85 + 0.3 * sin(e.t * 31.0 + k * 1.7 + en[0]))), (6.5 - fk * 3.5) * 0.7 * MG_S, Color(1.0, 0.84, 0.63, 0.5 * (1.0 - fk * 0.6) * minf(1.0, e.d.thr)))
		# the cloth: seven bent poses on fixed roots, picked by thrust and age
		if gs3:
			_gs3(e, org, q)
			return
		var amp := minf(1.0, 0.35 + e.d.thr * 0.5)
		var cph: float = e.t * (3.6 + e.d.thr * 1.5)
		# the banners hang from behind the shoulder plates (Pat, Dec 22 5:31 PM), so they go under the frame; a row per lean
		for q2 in [["left", 0.0, 0.0], ["right", 166.0, 0.9]]:
			var bn: String = "bio_mg2_banner_" + q2[0]
			if g.tex.has(bn): g.draw_texture_rect_region(g.lt(bn), Rect2(org + Vector2(q2[1], 118), Vector2(50, 82)),
				Rect2(clampi(roundi(3.0 + 3.0 * amp * sin(cph + q2[2])), 0, 6) * 50, (e.bk + 2) * 82, 50, 82), g.foe_mod * g.white_k)
		_mg2(P + "rear", org, 0)
		var gone := 0
		for th in MG2_BANDS:
			if e.d.pl < th: break
			gone += 1
		_mg2(P + "armor", org, mini(gone, 7))
		if g.tex.has(P + "core"):
			g.draw_texture_rect(g.tex[P + "core"], Rect2(org, MG2_SIZE), false, Color(g.C_AMBER, 0.30 + 0.10 * sin(e.t * 3.2) + 0.35 * ch))
		# the seed ports: an amber glow as each opens. The drawn brown door boxes are gone (Pat's note Dec 18 8:03 PM:
		# "what are these squares... removed here or redone better"); the v02 art carries the ports itself.
		for i in 3:
			var pp2: Array = MG.ports[i]
			var pt: Vector2 = mg_pt(e, pp2[0], pp2[1]).round() + sl.call("ports", i)
			var op := 0.0 if q < 0.0 else mg_port(q, i)
			if op > 0.0: g.tell(pt + Vector2(0, 3) * MG_S, op, 5.5 * MG_S)
		# a short amber cue on the nose fittings before the red dart pair
		if q >= 3.02 and q < 3.25:
			for u in [51, 63]:
				g.tell(mg_pt(e, u, 150) + sl.call("nose", int(u > 57)), smoothstep(3.02, 3.25, q), 4.0 * MG_S)
		for i in e.d.tur.size():
			var tu = e.d.tur[i]
			if tu.dead or (tu.gone and not e.dead): continue      # its wreck keeps the guns it still had
			g.foe_mod = g.hit_mod(tu)      # each gun flashes on its own
			_mg2("bio_mg2_turrets", org + sl.call("tur", i), tu.d.k, i * 2 + (1 if tu.d.st == "o" else 0))
			if tu.d.ch > 0.0:
				var mz: Array = MG.muz[tu.d.st][tu.d.k]
				g.tell(Vector2(tu.x, tu.y - 10.0 * MG_S) + Vector2(mz[0], mz[1]) * MG_S + sl.call("tur", i), tu.d.ch, 5.5 * MG_S)
		# Pat note92 ("under the rim"): the housing's ring band and its inner shadow go back over the turrets, so each
		# gun sits down in its housing and the barrel passes under the rim (tools/godot/gunship_rim.py)
		g.foe_mod = g.hit_mod(e)
		_mg2(P + "rim", org, mini(gone, 7))
		g.foe_mod = Color.WHITE
		# the coarse falling armour: only the legacy fall at each band's threshold draws its band
		for fl in e.d.falls:
			var band: int = MG2_BANDS.find(int(String(fl.key).trim_prefix("bio_mg_p")) + 1)
			if band >= 0: _mg2("bio_mg2_falls", Vector2(round(fl.x), round(fl.y)) - MG2_SIZE / 2.0, band, 0, Color(1, 1, 1, minf(1.0, fl.life * 2.5)))
	var swing: float = o.get("swing", 0.52) if gs3 else 0.52
	# the two turret pods: parts with their own hit points, drawn by the ship
	for i in 2:
		var so: Array = MG.sockets[i]
		var tu = g.new_foe("bio_mg_t", x, -110.0 * MG_S, o.get("tur_hp", 16.0), 600)   # 16 (was 12)
		tu.parent = f
		tu.touch = false
		tu.draw_kind = "none"
		tu.boxes = [Vector3(0, 0, 11 * MG_S)]
		tu.d = {"st": "s", "k": 6 if gs3 else 3, "a": PI / 2.0, "ch": 0.0, "cyc": -1}
		f.d.tur.append(tu)
		tu.upd = func(e, dt):
			var p = e.parent
			if p.dead or p.gone:
				e.gone = true
				return
			var sp := mg_pt(p, so[0], so[1])
			e.x = sp.x; e.y = sp.y + 10.0 * MG_S
			var want := clampf(g.aim(sp.x, sp.y + 20.0), PI / 2.0 - swing, PI / 2.0 + swing)
			e.d.a += (want - e.d.a) * minf(1.0, dt * 3.0)
			e.d.k = clampi(3 - int(round((e.d.a - PI / 2.0) / (PI / 18.0))), 0, 6)
			if gs3: e.d.k = clampi(6 - int(round((e.d.a - PI / 2.0) / (PI / 36.0))), 0, 12)
			var q := mg_phase(p)
			var cyc := int(floor((p.tt - 0.4) / MG_CYC))
			var a0 := 0.15 + i * 0.35
			e.d.st = "o" if q >= a0 and q < a0 + 0.95 else "s"
			e.d.ch = (q - a0 - 0.1) / 0.3 if q >= a0 + 0.1 and q < a0 + 0.4 else 0.0
			if q >= a0 + 0.4 and e.d.cyc != cyc and p.t < p.hold and not o.get("mute", false):
				e.d.cyc = cyc
				for r in 3:
					later(r * 0.17, func():
						if e.dead or p.dead: return
						var mz: Array = MG.muz.o[e.d.k]
						var b := mg_pt(p, so[0], so[1]) + Vector2(mz[0], mz[1]) * MG_S
						g.fire(b.x, b.y, g.aim(b.x, b.y), 120.0, false, 1))
	_leans(f, 0.022, 2)
	if gs3: _gs_slide(f)
	return f
