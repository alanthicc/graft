extends RefCounted
# THE PALE ADMIRAL, High Orbit's end boss (ported from 11a7b-crown.js, startCrown; the climb, the bite and the steal
# stay cut as they were in the HTML). The flagship grew into the Spire: a hull 722 x 1049, far bigger than the screen.
#  Act 2, the hull: it lowers over you and the view holds on one section at a time. Port: the left lens bay (pods in
#    threes, eggs and spores) and its thorn battery (rice fans, red darts). Starboard: the same on the right, hotter.
#    Chest: two fin-root knots under the chest plates, then the iris doors slide open and the mask face is the
#    target. All through: pink sweep lasers from the face (graftable edge), crossing rice ribbons from the chest,
#    red spear pairs, a red reticle that tracks, freezes and fires three long red spears, and in the chest a breathing curtain.
#    A broken bay tears its whole shoulder shell off; a broken root blows its chest plate.
#    Camp a wall in a shoulder section and a squadron curves out of that wall.
#  Act 3, the heart: the blind flagship drifts up and away and the heart itself comes for you. Nested rings in three
#    sizes, eggs and seed clusters that open into flowers, echo fans, spores, red spear fans, the reticle.
#  Death: the hull drops back, splits down the chest seam and the halves fall away (no free rotation: they fall
#    straight), the mask falls last, then a full white flash, a big blast, a shake and slow motion (final boss only).
# Not ported: the flyover entry (it drew the hull at 0.42 scale, off the pixel grid), the squash on the heart (same),
# the victory tally, sound.

const SEC_X := {"port": 414.0, "stbd": -54.0, "chest": 180.0}
const ADM2 := 0.82
const HP := {"bay": 225.0, "batt": 140.0, "root": 150.0, "face": 250.0, "heart": 340.0}   # x0.88 on the hull parts (note 21 beats toward ~80 s no-death; was 255/160/170/280)
const CHEST_PLATE := {-1: Vector2(-59, 143), 1: Vector2(70, 139)}
const FL := -90.0
const FR := 450.0
const DEATH_LEN := 3.8
const AMBER := Color(1.0, 0.63, 0.27)
const WINE := Color8(120, 20, 36)
const HULL_W := 722.0
const HULL_H := 1049.0

var st
var g
var e
var act := 2
var sec := "port"
var clock := 0.0
var bays: Array = []
var batts: Array = []
var roots: Array = []
var face = null
var plates_on := {-1: true, 1: true}
var falls: Array = []
var door_open := 0.0
var shield := false
var chest_t := 0.0
var sec_t := 0.0
var sweeps: Array = []
var sweep_n := 0
var scissor_n := 0
var birth_n := 0
var egg_n := 0
var face_a := 0.0
var face_on := false
var curt := {}
var ret := {}
var wall_t := 0.0
var wall_side := 0
var flank_cd := 0.0
var hull_y := 0.0
var ring_t := 2.0
var storm = null               # family/admiralStorm.gd
var flinch_t := 0.0
var hit_t := 0.0
var last_hp := 0.0
var last_grafts := 0
var die_t := -1.0
var crit_next := 0.0
var dfalls: Array = []
var fight_t := 0.0
var marks := {}
# Pat's note Dec 18 8:01 PM: "There should be a moment of no further waves before the boss arrives. Give the Warning
# time to scroll across the screen, then the boss comes." The timeline already holds (no waves, no popcorn); the hull
# and its parts wait off screen until the WARNING (4.2 s) has played out, then come in.
const ARRIVE := 4.4
var arrive_t := ARRIVE
# Beat 1, the arrival (note 21, Pat-approved Dec 19): after the WARNING the whole flagship passes over you, nose to
# tail, slow and huge (its pink ring was removed, Pat Dec 19 17:44); then it comes back down from above to fight. Invulnerable and silent while it crosses.
const CROSS := 5.0
var cross_t := CROSS

func spawn(stage, _a: Array) -> void:
	st = stage
	g = stage.g
	# Muse's scene once the WARNING has played (Pat's note Dec 18: the dialogue cut into the sign); no-op for bots
	st.later(ARRIVE + 0.2, func(): g.story_cue("admiral"))
	st.hold_timeline = true
	g.song_boss = true   # the end boss song, from here through the death to the tally
	# Pat note95 (Dec 21): it waits below the screen through the WARNING, so no slice of the hull shows at the top
	# before it rises from behind the Hunter (it used to wait at the first flank's spot, y -420)
	e = g.new_foe("bio_adm2_hull", 180.0, g.H + 640.0, 1.0, 60000)
	e.big = true
	e.touch = false
	e.invuln = true
	e.boxes = []
	e.d = {"name": "THE PALE ADMIRAL", "bar": 1.0}
	e.upd = _update
	e.drw = _draw
	e.on_die = _die
	g.boss = e
	if g.fever_on and g.FV.adm > 0.0 and g.FV.adm_storm > 0.0:
		storm = load("res://scripts/family/admiralStorm.gd").new()
		storm.setup(self)
	g.plate = {"t": 0.0, "dur": 4.2, "a": "THE PALE ADMIRAL", "b": "GUARDIAN", "c": "THE FLAGSHIP GREW INTO THE SPIRE"}
	for side in [-1, 1]:
		bays.append(_part("bay", side, HP.bay, 38.0, 8000, bay_pos, _shoulder_avail, _bay_gone))
		batts.append(_part("batt", side, HP.batt, 30.0, 6000, batt_pos, _shoulder_avail, _batt_gone))

# ---------------------------------------------------------------- where the parts sit on the hull

func bay_pos(side: int) -> Vector2: return Vector2(e.x + side * 285.0 * ADM2, e.y + 260.0 * ADM2)
func batt_pos(side: int) -> Vector2: return Vector2(e.x + side * 150.0, e.y + 150.0)
func chest_pos() -> Vector2: return Vector2(e.x, e.y + 115.0 * ADM2 + 24.0)
func root_pos(side: int) -> Vector2: return Vector2(e.x + side * 112.0, e.y + 95.0 * ADM2 + 26.0)
func face_pos(_side: int = 0) -> Vector2: return Vector2(e.x, e.y + 397.0 * ADM2)
func door_pos(side: int) -> Vector2:
	var c := chest_pos()
	return Vector2(c.x + side * (40.0 + 56.0 * door_open), c.y)

func _shoulder_avail(o) -> bool:
	return sec == ("port" if o.d.side < 0 else "stbd")
func _root_avail(_o) -> bool:
	return sec == "chest"
func _face_avail(_o) -> bool:
	return sec == "chest" and _roots_dead() and door_open > 0.8

func _roots_dead() -> bool:
	if sec != "chest" or roots.is_empty(): return false
	for o in roots:
		if not o.dead: return false
	return true

# a part is shootable only when its section is the one in view and the pan has brought it inside the field
func _in_field(o) -> bool:
	return o.x > FL + 16.0 and o.x < FR - 16.0 and o.y > 36.0 and o.y < 580.0

func _part(kind: String, side: int, hp: float, r: float, value: int, posfn: Callable, availfn: Callable, gone: Callable):
	if g.fever_on and g.FV.adm > 0.0: hp *= g.FV.adm_hp
	var o = g.new_foe("adm_" + kind, 0.0, 0.0, hp, value)
	o.parent = e
	o.touch = false
	o.big = true
	o.draw_kind = "none"
	o.invuln = true
	o.boxes = [Vector3(0, 0, r)]
	o.d = {"side": side, "flash": 0.0, "avail": false, "kind": kind}
	var p: Vector2 = posfn.call(side)
	o.x = p.x
	o.y = p.y
	o.upd = func(q, dt):
		var pp: Vector2 = posfn.call(q.d.side)
		q.x = pp.x
		q.y = pp.y
		q.d.avail = act == 2 and die_t < 0.0 and cross_t <= 0.0 and availfn.call(q) and _in_field(q)
		q.invuln = not q.d.avail
		if q.hp < q.d.get("last", q.hp0): q.d.flash = 0.06
		q.d.last = q.hp
		q.d.flash = maxf(0.0, q.d.flash - dt)
		var own: bool = not (g.fever_on and g.FV.adm > 0.0)      # in Fever only his phrases fire: these aimed fans and darts killed in the chest, in chains
		if own and q.d.avail and kind == "batt": _batt_fire(q, dt)
		if own and q.d.avail and kind == "root": _root_fire(q, dt)
		if act != 2 or die_t >= 0.0: q.gone = true
	o.on_die = gone
	g.mark_foe(o, r, 0.3 + (0.4 if side > 0 else 0.0))   # crown parts marked too (HTML radii/delays)
	return o

# ---------------------------------------------------------------- parts breaking

func _bay_gone(o) -> void:
	# the whole shoulder shell tears off and falls past you
	g.explode(o.x, o.y, 2.2)
	g.sfx.play("bio_snap_big", 1.0, 0.06, 1.0, 60)
	g.chips(o.x, o.y, 28, 260.0)
	g.spark(o.x, o.y, 22, Color8(255, 179, 71), 220.0)
	falls.append({"key": "bio_adm2_shoulder", "flip": o.d.side < 0, "x": o.x, "y": o.y, "vx": o.d.side * 34.0, "vy": 26.0})

func _batt_gone(o) -> void:
	g.explode(o.x, o.y, 1.8)
	g.sfx.play("bio_snap_big", 1.0, 0.06, 1.0, 60)
	g.chips(o.x, o.y, 18, 220.0)
	g.spark(o.x, o.y, 20, Color8(255, 179, 71), 210.0)

func _root_gone(o) -> void:
	g.explode(o.x, o.y, 2.0)
	g.sfx.play("bio_snap_big", 1.0, 0.06, 1.0, 60)
	g.chips(o.x, o.y, 20, 240.0)
	g.spark(o.x, o.y, 26, Color8(255, 179, 71), 240.0)
	var side: int = o.d.side
	if plates_on[side]:
		plates_on[side] = false
		var off: Vector2 = CHEST_PLATE[side]
		falls.append({"key": "bio_adm2_chest_p" + ("L" if side < 0 else "R"), "flip": false, "x": e.x + off.x, "y": e.y + off.y,
			"vx": side * 34.0, "vy": 26.0})
		g.chips(e.x + off.x, e.y + off.y, 18, 190.0)

func _face_gone(o) -> void:
	g.clear_shots()
	g.explode(o.x, o.y, 2.6)
	g.sfx.play("bio_shear", 1.0, 0.0, 1.0, 250)
	g.chips(o.x, o.y, 30, 280.0)
	g.spark(o.x, o.y, 30, Color8(232, 226, 212), 280.0)
	_act3_start()

func _chest_start() -> void:
	sec = "chest"
	shield = true
	chest_t = 0.0
	face_a = 0.0
	for side in [-1, 1]:
		roots.append(_part("root", side, HP.root, 30.0, 8000, root_pos, _root_avail, _root_gone))
	face = _part("face", 0, HP.face * (1.5 if g.fever_on and g.FV.adm > 0.0 else 1.0), 26.0, 12000, face_pos, _face_avail, _face_gone)
	_log("chest")

func _end_sweeps() -> void:
	for s in sweeps: s.dead = true
	sweeps.clear()

func _log(what: String) -> void:
	if g.mode == "bot": print("ADMIRAL %s fight=%.1f stage_t=%.1f deaths=%d" % [what, fight_t, st.stage_t, g.stats.deaths])

# ---------------------------------------------------------------- the clock

func _update(_e, dt: float) -> void:
	if arrive_t > 0.0:
		arrive_t -= dt
		return
	if cross_t > 0.0:
		cross_t -= dt
		# Pat note25 (Dec 19): the flagship rises from behind the Hunter, overtakes it and slows to rest ahead of it,
		# then slides to its first flank. Parts can't be hit until it settles (cross_t > 0 keeps them unavailable).
		var u: float = clampf(1.0 - cross_t / CROSS, 0.0, 1.0)   # clamped: pow of a negative base is NaN on the last frame
		var k2 := 1.0 - pow(1.0 - u, 2.6)
		e.x = 180.0
		e.y = lerpf(g.H + 640.0, 30.0, k2)
		# the pink ring it shed as it rose is gone (Pat Dec 19 17:43-17:44 CST: "it feels and looks off" / "Remove it"):
		# the arrival is spectacle only, and the broadsides offer pink streams within seconds
		return
	clock += dt
	fight_t += dt
	# note 23: the beat under way, named under the boss bar with its no-hit bonus
	e.d.atk_full = 30000
	if act == 3: e.d.atk = "THE HEART TEARS FREE"
	elif sec == "port": e.d.atk = "PORT BROADSIDE"
	elif sec == "stbd": e.d.atk = "STARBOARD BROADSIDE"
	else: e.d.atk = "THE ARMOUR BREAKS"
	for f in falls:
		f.vy += dt * 130.0
		f.x += f.vx * dt
		f.y += f.vy * dt
	falls = falls.filter(func(f): return f.y < 860.0)
	g.dim += (0.2 - g.dim) * minf(1.0, dt * 0.8)
	if die_t >= 0.0:
		_dying(dt)
		return
	if act == 2: _act2(dt)
	else: _act3(dt)
	_bar()

func _bar() -> void:
	if act == 3:
		e.d.bar = maxf(0.0, e.hp) / e.hp0
		return
	var list: Array = roots + [face] if sec == "chest" else bays + batts
	var s := 0.0
	var m := 0.0
	for o in list:
		m += o.hp0
		if not o.dead: s += maxf(0.0, o.hp)
	e.d.bar = s / maxf(1.0, m)

func _act2(dt: float) -> void:
	e.tt += dt
	if sec == "chest": chest_t += dt
	var rd := _roots_dead()
	# with the roots gone the hull backs up the screen so the face phase leaves room to fly (Pat's note Dec 18)
	# beat 3 (note 21): once the chest armour breaks it presses lower than before (was -110) for the damage window
	var ty := -70.0 if rd else 30.0
	# beat 2 (note 21): it fights broadside from one flank, then crosses high to the other
	if sec == "stbd" and sec_t < 2.5: ty -= 90.0
	e.y += (ty - e.y) * minf(1.0, dt * 0.55)
	# the view holds on one section at a time; the hull sways slowly while it holds
	var tx: float = SEC_X[sec] + sin(e.tt * 0.32) * 8.0
	e.x += (tx - e.x) * minf(1.0, dt * 0.7)
	var was := sec
	var tired: bool = g.fever_on and g.FV.adm > 0.0 and sec_t > 45.0      # he will not be farmed for ever: he turns the other side to you
	if sec == "port" and ((bays[0].dead and batts[0].dead) or tired):
		sec = "stbd"
		_log("starboard")
	elif sec == "stbd" and ((bays[1].dead and batts[1].dead) or tired): _chest_start()
	sec_t = sec_t + dt if sec == was else 0.0
	if sec != was: _end_sweeps()
	if shield and rd:
		# both roots gone: the iris doors slide open on the heart, under a full white flash
		shield = false
		g.clear_shots()
		_log("doors")
	if not shield and sec == "chest": door_open = minf(1.0, door_open + dt * 0.8)
	if e.tt < 2.2: return
	_flank(dt)
	if storm != null:
		for s in sweeps:      # a beam leaves his face, wherever the face has gone
			var f := face_pos()
			s.x = f.x; s.y = f.y
		var open: bool = rd and face != null and face.d.avail
		if absf(SEC_X[sec] - e.x) < 40.0 and (not rd or open): storm.tick(dt, sec + ("_open" if rd else ""))
		if chest_t > 110.0: _act3_start()
		return
	if g.fever_on and g.FV.adm > 0.0:
		_phrases(dt, rd)
		if chest_t > 85.0: _act3_start()
		return
	var hot: bool = (sec == "port" and batts[0].dead) or (sec == "stbd" and batts[1].dead)
	# births: the open bay pours seed pods in threes
	st.every(e, "birth", 1.8 if hot else (2.0 if sec == "stbd" else 2.2), 0.6, func():
		var live: Array = bays.filter(func(o): return not o.dead and o.d.avail)
		if live.is_empty(): return
		birth_n += 1
		var o = live[birth_n % live.size()]
		for i in 3:
			st.later(i * 0.34, func():
				if o.dead or act != 2 or die_t >= 0.0: return
				var p = st.pod(o.x + (i - 1) * 16.0, 118.0, 0.0, 5.0, 470.0)
				p.y = o.y + 18.0))
	# pink sweeps from the mask face, only once the pan has settled on the section
	var fa: bool = face != null and not face.dead and face.d.avail
	st.every(e, "sweep", 5.0 if fa else (7.5 if sec == "port" else 7.0), 3.4, func():
		if absf(SEC_X[sec] - e.x) > 20.0: return
		var f := face_pos()
		sweep_n += 1
		var dir := 1.0 if sweep_n % 2 == 1 else -1.0
		var src := {"x": f.x, "y": f.y, "dead": false, "gone": false}
		sweeps.append(src)
		g.laser(src, 0.0, 0.0, PI / 2.0 - dir * 0.62, dir * 0.42, 1.25, 2.6, 3.2, false))
	# two weaving rice ribbons from the chest that cross (they stop with the roots)
	st.every(e, "ribbon", 2.6, 1.8, func():
		if _roots_dead(): return
		var c := chest_pos()
		var a: float = g.aim(c.x, c.y)
		for s in [-1.0, 1.0]: _ribbon(s * 16.0, c.y - e.y + 14.0, a + s * 0.34, 142.0, 18, 0.055, s * 2.6, 3.4))
	# CROSSING LANES (notes 26/27, preview approved by Pat Dec 19 16:32 CST "Build them",
	# docs/previews/2026-12-19): the broadside phrase. The bay and battery rows alternate diagonal
	# pink streams that interleave into one travelling corridor; one slow red lance per phrase
	# forces a lane change. Mirrors with the flank. The decision is which lane, not how dense.
	if sec != "chest":
		st.every(e, "lanes", 7.0, 3.0, func():
			if sec == "chest" or absf(SEC_X[sec] - e.x) > 24.0: return
			_crossing_lanes(-1 if sec == "port" else 1))
	# each open bay lobs an egg or a spore in turn
	st.every(e, "spore", 3.6, 3.0, func():
		for o in bays:
			if o.dead or not o.d.avail: continue
			egg_n += 1
			var a: float = g.aim(o.x, o.y)
			if egg_n % 2 == 1: _egg(o.x, o.y + 16.0, a + o.d.side * 0.2, 66.0)
			else: _spore(o.x, o.y + 16.0, a + o.d.side * 0.25, 62.0, 1.9, 14, 98.0))
	if not rd: _reticle(dt, face_pos(), 5.8)
	else: ret = {}
	# SCISSOR BLOOM (notes 26/27, preview approved by Pat Dec 19 16:32 CST "Build them",
	# docs/previews/2026-12-19): the armour-break phrase. Mirrored curving fans unfurl from the
	# bared chest roots and weave through each other while two pink lasers sweep shut like
	# scissors; the escape window is centre-bottom, open before they close. Pink = graze the
	# fan edges for plates while the scissors herd you. Curl alternates per phrase.
	if sec == "chest" and not rd:
		st.every(e, "scissor", 8.0, 2.0, func():
			if sec != "chest" or _roots_dead() or absf(SEC_X[sec] - e.x) > 24.0: return
			scissor_n += 1
			_scissor_bloom(1.0 if scissor_n % 2 == 1 else -1.0))
	if sec == "chest" and not rd:
		var stripped := 0
		for o in roots:
			if o.dead: stripped += 1
		_curtain(dt, 150.0, stripped)
	elif rd: curt = {}
	if not rd:
		st.every(e, "spear", 3.0, 2.4, func():
			var f := face_pos()
			var a: float = g.aim(f.x, f.y)
			for s in [-1.0, 1.0]: _spear(f.x + s * 10.0, f.y + 8.0, a + s * 0.16, 278.0))
	if fa:
		if not face_on:
			face_on = true
			e.d["em_faceSpiral"] = e.tt + 0.3
			e.d["em_eyeSpears"] = e.tt + 1.2
		var low: bool = face.hp < face.hp0 * 0.4
		st.every(e, "faceSpiral", 0.24, 0.3, func():
			var f := face_pos()
			face_a += 0.42
			var arms := 3 if low else 2
			for i in arms: g.fire(f.x, f.y + 20.0, PI / 2.0 + sin(face_a + i * TAU / arms) * 0.72, 80.0, false, 0))
		st.every(e, "eyeSpears", 2.6, 1.2, func():
			var f := face_pos()
			var a: float = g.aim(f.x, f.y)
			for sd in [-1.0, 1.0]: _spear(f.x + sd * 13.0, f.y - 6.0, a + sd * 0.09, 258.0)
			if low: _spear(f.x, f.y - 2.0, a, 258.0))
	if chest_t > 85.0: _act3_start()

# FEVER: HE SPEAKS IN PHRASES (Dec 23; the panel's first note: "looks the grandest and plays the smallest"). The normal fight runs
# up to nine attacks on nine clocks. Here one drawing is written at a time, in one order you can learn:
#   ink to ride  ->  something to throw at  ->  one red blade
# Only attacks he already has, nothing added but a squadron he already calls from the walls. His art is untouched. FV.adm 0 = the old fight.
var ph_key := ""
var ph_t := 0.0
var ph_i := 0          # next beat of the phrase
var ph_n := 0          # phrases spoken in this section
var finale := false
var fin_t := 0.0

func _phrases(dt: float, rd: bool) -> void:
	for s in sweeps:      # a beam leaves his face, wherever the face has gone
		var f := face_pos()
		s.x = f.x; s.y = f.y
	var key := sec + ("_open" if rd else "")
	if key != ph_key:
		ph_key = key; ph_t = 0.0; ph_i = 0; ph_n = 0; ret = {}; curt = {}
	if ph_i == 0 and absf(SEC_X[sec] - e.x) > 24.0: return      # he settles first
	if rd and not (face != null and face.d.avail): return
	_reticle(dt, face_pos(), 9999.0)
	var side := -1 if sec == "port" else 1
	var sick: float = g.heat
	var beats: Array
	var long := 7.0
	if sec != "chest":
		beats = [
			[0.5, func(): _crossing_lanes(side)],                     # the corridor, and its red lance 2.7 s in
			[3.6, func(): _brood(side, 6 if sick < 0.5 else 8)],      # the bay empties in one go: the pack
			[5.2, _ribbon_pair]]
	elif not rd:
		long = 7.6
		beats = [
			[0.3, func():
				if g.mercy_t > 0.0:      # just back from a death: his two ribbons, not the bloom that did it (it killed in chains)
					_ribbon_pair()
					return
				scissor_n += 1
				_scissor_bloom(1.0 if scissor_n % 2 == 1 else -1.0)],
			[3.4, func(): _squadron(6 if sick < 0.5 else 8)],
			[4.4, _ribbon_pair],
			[5.2, func(): if g.mercy_t <= 0.0: ret = {"st": "track", "t": 1.0, "a": PI / 2.0}]]      # (a restart at the ink after a death was tried, Dec 23: it doubled deaths here) tracks, freezes, then the lance
	else:
		# the open mask. Very sick, it weeps a second pair into the gap of the first: throw, and he calms down
		long = 7.0
		if not finale and face.hp < face.hp0 * 0.45:
			finale = true; fin_t = 0.0; ph_t = 0.0; ph_i = 0
			_end_sweeps()
		if finale:
			fin_t += dt
			if fin_t < 4.0: face.hp = maxf(face.hp, face.hp0 * 0.12)      # the cracked mask holds until his last phrase has been said once
		if not finale:
			beats = [
				[0.3, func(): _tears(2)],
				[1.3, func(): if g.heat >= 0.33: _tears(2, PI * 0.5)],
				[3.0, func(): _squadron(6 if g.heat < 0.5 else 8)],
				[3.9, func():      # here the beam is the blade, once the tears have fallen
					sweep_n += 1
					var dir := 1.0 if sweep_n % 2 == 1 else -1.0
					var f := face_pos()
					var src := {"x": f.x, "y": f.y, "dead": false, "gone": false}
					sweeps.append(src)
					g.laser(src, 0.0, 0.0, PI / 2.0 - dir * 0.62, dir * 0.21, 1.25, 2.3, 3.2, false)]]      # wall to the middle and no further: the other half is the door, and it changes sides
		else:
			# the last stand of the mask: everything he drew comes back at once, so you fill; the escort, so you throw; then red
			long = 6.8
			beats = [
				[0.2, _veil],
				[2.5, func(): _squadron(8)],
				[3.4, func(): ret = {"st": "track", "t": 1.0, "a": PI / 2.0}]]
	# he tires of you: quicker than he was from the first word, and quicker again once a part of the section is broken (Pat, Dec 23,
	# playing v21: "Admiral was easy")
	var hurt := false
	if sec == "port": hurt = bays[0].dead or batts[0].dead
	elif sec == "stbd": hurt = bays[1].dead or batts[1].dead
	elif not rd: hurt = roots[0].dead or roots[1].dead
	else: hurt = finale
	ph_t += dt * (1.0 if g.mercy_t > 0.0 else (g.FV.fury2 if hurt else g.FV.fury))
	if ph_i < beats.size() and ph_t >= beats[ph_i][0]:
		beats[ph_i][1].call()
		ph_i += 1
	if key == "chest" and g.mercy_t > g.FV.mercy - 0.05 and g.mercy_t > 0.0: ph_t = 0.0; ph_i = 0; ret = {}      # and he opens with them
	if ph_t >= long:
		ph_t = 0.0; ph_i = 0; ph_n += 1

# the open mask weeps: the old face spiral's sway, written as strokes and not as loose drops. Three streams once he is nearly done
func _tears(arms: int, off: float = 0.0) -> void:
	for j in 26:
		st.later(j * 0.095, func():
			if not _alive_act(2) or face == null or face.dead: return
			var f := face_pos()
			if off == 0.0: face_a += 0.166
			for i in arms: g.fire(f.x, f.y + 20.0, PI / 2.0 + sin(face_a + off + i * TAU / arms) * 0.72, 92.0, false, 1))

# the veil: two ribbons fall from each side of the brow and open slowly round you. They are one stroke each and stay one all the way
# down (the garlands and loose tears that stood here broke up into dots halfway; both blind judges marked it, Dec 23)
var hand = null
func _veil() -> void:
	if hand == null: hand = load("res://scripts/family/helixGunship.gd").new()
	var k: float = 1.0 + float(g.FV.speed) * g.heat      # one speed for the whole veil
	var last := {}
	for j in 44:
		st.later(j * 0.062, func():
			if not _alive_act(2) or face == null or face.dead: return
			var f := face_pos()
			var u := float(j) / 43.0
			for sd in [-1.0, 1.0]:
				for inner in [0, 1]:
					var b = hand.ink(g, f.x + sd * 12.0, f.y - 20.0, PI / 2.0, 138.0 * k / (1.0 + float(g.FV.speed) * g.heat), clampf(1.1 * sin(PI * (0.12 + 0.86 * u)), 0.1, 1.0) * (1.0 if inner == 0 else 0.55), PI / 2.0)
					if b == null: continue
					b.hw = -1.5
					b.hk = 3.6
					b.ha = j * 0.062 * 2.1
					b.hr = sd * (30.0 if inner == 0 else 14.0)
					b.hcx = f.x + sd * 12.0
					b.hvx = sd * (40.0 if inner == 0 else 17.0) * k
					b.hgr = 0.7
					b.seq = j
					var id := "%d%d" % [int(sd), inner]
					b.link = last.get(id)
					last[id] = b)

# two strokes fall one either side of where you are and draw away: hold still and neither touches you, follow one and it pours in. (The
# old weaving ribbons curled in and crossed on the ship: 17 of 20 deaths in the chest were theirs, Dec 23.) It is the Ossuary's thread, twice
func _ribbon_pair() -> void:
	if hand == null: hand = load("res://scripts/family/helixGunship.gd").new()
	var c := chest_pos()
	var m := Vector2(c.x, c.y + 14.0)
	var k: float = 1.0 + float(g.FV.speed) * g.heat
	var v: float = 138.0 * k
	var tx: float = g.pos.x
	var tau: float = maxf(0.9, (g.pos.y - m.y) / v)
	var amp := 52.0
	var hw := -2.1
	var hk := 3.3
	var n := 22
	var last := {}
	for j in n:
		st.later(j * 0.066, func():
			if not _alive_act(2): return
			for sd in [-1.0, 1.0]:
				var x0: float = m.x + sd * 10.0
				var b = hand.ink(g, x0, m.y, PI / 2.0, v / (1.0 + float(g.FV.speed) * g.heat), clampf(1.05 * pow(1.0 - float(j) / (n - 1), 0.6), 0.1, 1.0), PI / 2.0)
				if b == null: continue
				b.hw = hw
				b.hk = hk
				b.ha = asin(14.0 / amp) - hw * tau + (hk + hw) * j * 0.066
				b.hr = sd * amp
				b.hcx = x0
				b.hvx = clampf((tx - x0) / tau, -110.0, 110.0)
				b.hgr = 0.8
				b.seq = j
				b.link = last.get(sd)
				last[sd] = b)

func _brood(side: int, n: int) -> void:
	var o = bays[0 if side < 0 else 1]
	if o.dead or not o.d.avail:
		_squadron(n)
		return
	if ph_n >= 6: return      # an empty bay: sparing it to farm its pods ends after six phrases
	for i in n:
		st.later(int(i / 3.0) * 0.3, func():
			if o.dead or act != 2 or die_t >= 0.0: return
			var q = st.pod(o.x + (i % 3 - 1) * 34.0, 104.0, 0.0, 5.0, 480.0)
			q.y = o.y + 18.0)

# his escort crosses in one tight line above you, wall to wall. It does not fire: it is what your shell is for
func _squadron(n: int) -> void:
	var side := 1.0 if ph_n % 2 == 0 else -1.0
	var mid: float = clampf(g.pos.x, 60.0, 300.0)
	var path := func(q: float) -> Vector2:
		var u := clampf(q / 3.4, 0.0, 1.0)
		return Vector2(mid - side * 300.0 * (1.0 - 2.0 * u), 70.0 + 210.0 * sin(u * PI))
	if ph_n >= 6: return
	for i in n: st.flier(path, 3.4, i * 0.17)

func _crossing_lanes(side: int) -> void:
	var idx := 0 if side < 0 else 1
	for burst in 11:
		st.later(burst * 0.38, func():
			if not _alive_act(2) or sec == "chest": return
			var o = bays[idx] if burst % 2 == 0 else batts[idx]
			if o.dead: o = batts[idx] if burst % 2 == 0 else bays[idx]
			if o.dead: return
			var walk := -0.36 + 0.072 * burst
			var base := PI / 2.0 + side * (0.62 + walk)
			for j in range(-3, 4):
				g.fire(o.x, o.y + 30.0, base + j * 0.07, 122.0, false, 1))
	# the red lance: a spark telegraph at the battery, then one slow aimed spear 0.7 s later
	st.later(2.0, func():
		if _alive_act(2) and not batts[idx].dead:
			g.spark(batts[idx].x, batts[idx].y + 30.0, 10, Color8(255, 42, 60), 120.0))
	st.later(2.7, func():
		if _alive_act(2) and sec != "chest" and not batts[idx].dead:
			_spear(batts[idx].x, batts[idx].y + 30.0, g.aim(batts[idx].x, batts[idx].y), 215.0, 4))

func _scissor_bloom(curl: float) -> void:
	for j in (22 if not (g.fever_on and g.FV.adm > 0.0) else 13):      # in Fever the garlands end before the beams burn (both blind judges, Dec 23)
		st.later(j * 0.11, func():
			if not _alive_act(2) or sec != "chest" or _roots_dead(): return
			var sway := sin(j * 0.55) * 0.30
			for s in [-1, 1]:
				var o = roots[0 if s < 0 else 1]
				var px: float = o.x if not o.dead else e.x + s * 58.0
				var py: float = (o.y if not o.dead else chest_pos().y) + 28.0
				var b = g.fire(px, py, PI / 2.0 + s * (0.55 + sway), 104.0, false, 1)
				if b != null:
					b.av = -s * 0.62 * curl
					b.av_t = 2.4)
	# the scissors: 0.8 s preview lines, then the pink beams sweep shut over the burn,
	# closing from +-0.95 to about +-0.35 rad off vertical so centre-bottom stays open
	st.later(1.2, func():
		if not _alive_act(2) or sec != "chest" or _roots_dead(): return
		var f := face_pos()
		for s in [-1.0, 1.0]:
			var src := {"x": f.x, "y": f.y, "dead": false, "gone": false}
			sweeps.append(src)
			g.laser(src, 0.0, 0.0, PI / 2.0 + s * 0.95, -s * 0.20, 0.8, 3.0, 3.2, false))

func _batt_fire(o, dt: float) -> void:
	o.tt += dt
	var solo: bool = bays[0 if o.d.side < 0 else 1].dead
	st.every(o, "fan", 1.7 if solo else 2.1, 0.8, func():
		var a: float = g.aim(o.x, o.y)
		for j in range(-2, 3): g.fire(o.x, o.y + 36.0, a + j * 0.14, 132.0, false, 1))
	st.every(o, "dart", 2.8 if solo else 3.4, 1.7, func():
		# her red spear (Pat's note Dec 18: bigger and more aggressive than a thorn; still red, never grafts)
		var b = g.fire(o.x, o.y + 36.0, g.aim(o.x, o.y), 252.0, true, 11)
		if b != null: b.r = 4.0)

func _root_fire(o, dt: float) -> void:
	o.tt += dt
	st.every(o, "fan", 2.6, 0.5 if o.d.side < 0 else 1.8, func():
		var a: float = g.aim(o.x, o.y)
		for j in range(-1, 2): g.fire(o.x, o.y + 28.0, a + j * 0.14, 118.0, false, 1))

# camping a wall in a shoulder section: five fliers curve out of that wall above you
func _flank(dt: float) -> void:
	flank_cd = maxf(0.0, flank_cd - dt)
	var px: float = g.pos.x
	var side := -1 if px < FL + 60.0 else (1 if px > FR - 60.0 else 0)
	if sec == "chest" or side == 0 or not g.alive or g.pos.y < 220.0 or sec_t < 1.5:
		wall_t = 0.0
		wall_side = 0
		return
	if wall_side != side:
		wall_side = side
		wall_t = 0.0
	wall_t += dt
	if wall_t < 1.5 or flank_cd > 0.0: return
	wall_t = 0.0
	flank_cd = 4.0
	var edge := FL if side < 0 else FR
	var x0 := edge + side * 48.0
	var x1 := edge - side * 34.0
	var x2 := edge - side * 92.0
	var path := func(q: float) -> Vector2:
		var u := minf(1.0, q / 3.2)
		var k := u * u * (3.0 - 2.0 * u)
		var x := x0 + (x1 - x0) * (u / 0.45) if u < 0.45 else x1 + (x2 - x1) * ((u - 0.45) / 0.55)
		return Vector2(x, 76.0 + 354.0 * k)
	for i in 5:
		st.flier(path, 3.25, i * 0.22, 1.35, func(f): g.fire(f.x, f.y + 10.0, g.aim(f.x, f.y), 104.0, false, 0), 2.0)

# ---------------------------------------------------------------- act 3: the heart

func _act3_start() -> void:
	act = 3
	_end_sweeps()
	ret = {}
	curt = {}
	for k in e.d.keys():
		if str(k).begins_with("em_"): e.d.erase(k)
	e.tt = 0.0
	hull_y = e.y
	e.x = 180.0
	e.y = 210.0
	e.invuln = false
	e.hp = HP.heart * (g.FV.adm_hp if g.fever_on and g.FV.adm > 0.0 else 1.0) * (1.8 if storm != null else 1.0)      # the last storm gets its time: he was gone in 12 s
	e.hp0 = e.hp
	e.boxes = [Vector3(0, 0, 34)]
	ring_t = 2.0
	g.mark_foe(e, 34.0, 0.4)
	last_hp = e.hp
	last_grafts = g.stats.grafts
	g.clear_shots()
	g.explode(180.0, 210.0, 2.0)
	_log("heart")

func _act3(dt: float) -> void:
	# Beat 4, the last stand (note 21, Pat-approved Dec 19): after three beats of motion the heart stops. It holds the
	# centre of the upper field and fires slow, clean rings with one gap that turns a little each ring; low on health a
	# faster inner ring joins with the same gap. Survival is where you sit, not a race. One aimed red spear keeps you
	# honest. (Was: stalking, nested rings, eggs, clusters, echo fans, spores and the reticle.)
	e.tt += dt
	hull_y -= dt * 26.0
	var low: bool = e.hp < e.hp0 * 0.45
	var grafts: int = g.stats.grafts
	if last_hp - e.hp > 34.0 or grafts - last_grafts >= 6: flinch_t = maxf(flinch_t, 0.45)
	hit_t = 0.06 if e.hp < last_hp else maxf(0.0, hit_t - dt)
	last_hp = e.hp
	last_grafts = grafts
	flinch_t = maxf(0.0, flinch_t - dt)
	ring_t -= dt
	# it settles into the centre and stays (a flinch only twitches it upward)
	e.x += (180.0 - e.x) * minf(1.0, dt * 2.0)
	e.y += ((186.0 if flinch_t > 0.0 else 200.0) - e.y) * minf(1.0, dt * 2.0)
	if e.tt < 1.6: return
	# THE BROKEN HALO (note 27, preview approved by Pat Dec 19 15:30 CST, docs/previews/2026-12-19): each phrase is
	# 1 a bloom: eight petal streams of rice, odd ones curling clockwise and even ones the other way, so they weave;
	# 2 a halo: a ring of seeds flies out, brakes to a stop round the heart, hangs, then breaks and falls in two arcs
	#   that part below it, with one honest gap; 3 one slow aimed red spear that moves you off your line.
	# Low on health: the same shapes, faster. Colours keep their meaning (pink grafts, red breaks).
	if storm != null:
		storm.tick(dt, "heart")
		return
	if ring_t <= 0.0:
		var k := 1.25 if low else 1.0
		if g.fever_on and g.FV.adm > 0.0: k *= g.FV.fury if g.mercy_t <= 0.0 else 1.0
		ring_t = 3.4 / k
		egg_n += 1
		var rot: float = [0.0, 0.4, -0.3, 0.7][egg_n % 4]
		var gap_a: float = PI / 2.0 + [0.0, 0.9, -0.8, 1.2][egg_n % 4] * 0.5
		_halo_bloom(rot, k)
		st.later(1.3 / k, func(): if _alive_act(3): _halo_ring(gap_a, k))
		st.later(2.6 / k, func():
			if _alive_act(3): _spear(e.x, e.y + 16.0, g.aim(e.x, e.y), 236.0 * k))

func _halo_bloom(rot: float, k: float) -> void:
	for j in 16:
		st.later(j * 0.07 / k, func():
			if not _alive_act(3): return
			for p in 8:
				var b = g.fire(e.x, e.y + 6.0, rot + p * PI / 4.0, 120.0 * k, false, 1)
				if b != null:
					b.av = 0.85 if p % 2 == 1 else -0.85
					b.av_t = 2.4)

func _halo_ring(gap_a: float, k: float) -> void:
	var out_t := 1.0
	for i in 32:
		var a: float = i * TAU / 32.0
		var fall: float = PI / 2.0 + (0.3 if cos(a) >= 0.0 else -0.3)
		# the gap: seeds that would fall through the honest route are never fired
		if absf(angle_difference(a, gap_a)) < 0.42: continue
		var b = g.fire(e.x, e.y + 6.0, a, 190.0, false, 0)
		if b == null: continue
		b.acc = -Vector2(b.vx, b.vy).length() / out_t
		b.mins = 0.0
		b.go_t = out_t + 0.9 / k
		b.go_a = fall
		b.go_acc = 140.0 * k
		b.go_max = 90.0 * k

# ---------------------------------------------------------------- shot kinds (11a2c-bio-shots.js)

func _alive_act(a: int) -> bool:
	return not e.dead and die_t < 0.0 and act == a

func _spear(x: float, y: float, a: float, spd: float, n: int = 5, gap: float = 6.0) -> void:
	# red thorns in a line: a spear that never grafts
	for i in n: g.fire(x - cos(a) * gap * i, y - sin(a) * gap * i, a, spd, true, 3)

func _ribbon(ox: float, oy: float, a: float, spd: float, n: int, every: float, amp: float, f: float) -> void:
	# a stream of rice off the hull that weaves as it flies
	for i in n:
		st.later(i * every, func():
			if not _alive_act(2): return
			var b = g.fire(e.x + ox, e.y + oy, a, spd, false, 1)
			if b != null:
				b.wv = amp
				b.wf = f)

func _spore(x: float, y: float, a: float, spd: float, pop_t: float, n: int, rs: float) -> void:
	# a big spore that bursts into a ring of rice and a half ring of slower seeds
	var b = g.fire(x, y, a, spd, false, 10)
	if b == null: return
	b.r = 7.0
	b.pop = pop_t
	b.on_pop = func(q):
		var off: float = g.rng.randf() * TAU
		for i in n: g.fire(q.x, q.y, off + i * TAU / n, rs, false, 1)
		var h := int(n / 2.0)
		for i in h: g.fire(q.x, q.y, off + (i + 0.5) * TAU / h, rs * 0.62, false, 0)
		g.spark(q.x, q.y, 8, Color8(255, 156, 200), 120.0)

func _egg(x: float, y: float, a: float, spd: float) -> void:
	# a pink orb that pops after 1.4 s into a 5-rice fan along its heading
	var b = g.fire(x, y, a, spd, false, 2)
	if b == null: return
	b.r = 6.0
	b.pop = 1.4
	b.on_pop = func(q):
		for k in [-1.0, -0.5, 0.0, 0.5, 1.0]: g.fire(q.x, q.y, a + k * 0.5, 112.0, false, 1)
		g.spark(q.x, q.y, 6, Color8(255, 156, 200), 90.0)

func _cluster(x: float, y: float, a: float, spd: float, n: int, open_t: float, out_s: float) -> void:
	# seeds packed round an orb fly together, then open outward into a flower
	for i in n:
		var q := i * TAU / n
		var b = g.fire(x + cos(q) * 6.0, y + sin(q) * 6.0, a, spd, false, 0)
		if b != null:
			b.go_t = open_t
			b.go_a = q + 0.18
			b.go_acc = 140.0
			b.go_max = out_s
	g.fire(x, y, a, spd, false, 2)

func _echo_fan(x: float, y: float, a: float, spd: float, n: int, spread: float) -> void:
	# a fan of seeds, then the same lanes again 0.8 s behind it
	for i in n:
		var aa := a + (i - (n - 1) / 2.0) * spread
		g.fire(x, y, aa, spd, false, 0)
		st.later(0.8, func():
			if _alive_act(3): g.fire(x, y, aa, spd, false, 0))

func _reticle(dt: float, o: Vector2, period: float) -> void:
	# a red line that tracks you for a second, freezes, then a red lance goes down it
	if ret.is_empty(): ret = {"st": "wait", "t": period, "a": PI / 2.0}
	ret.t -= dt
	ret.ox = o.x
	ret.oy = o.y
	if ret.st == "wait":
		if ret.t <= 0.0:
			ret.st = "track"
			ret.t = 1.0
			ret.a = PI / 2.0
	elif ret.st == "track":
		var d := wrapf(g.aim(o.x, o.y) - ret.a, -PI, PI)
		ret.a += clampf(d, -1.6 * dt, 1.6 * dt)
		if ret.t <= 0.0:
			ret.st = "freeze"
			ret.t = 0.35
	elif ret.t <= 0.0:
		# the lance: three red spears down the frozen line, one behind the other
		var la: float = ret.a
		for k in 3:
			st.later(k * 0.08, func():
				if die_t >= 0.0 or e.dead: return
				var b = g.fire(o.x, o.y, la, 460.0, true, 11)
				if b != null: b.r = 4.0)
		g.spark(o.x, o.y, 8, Color8(255, 42, 60), 140.0)
		ret.st = "wait"
		ret.t = period

func _curtain(dt: float, y: float, stripped: int) -> void:
	# rows of seeds with a gap in the middle that breathes wide and narrow
	if curt.is_empty(): curt = {"beat": 0.0, "row": 0.0}
	var rate := minf(1.6, 1.0 + 0.3 * stripped)
	curt.beat += dt * rate * 1.5
	curt.row -= dt
	var gap: float = 34.0 + 78.0 * (0.5 + 0.5 * sin(curt.beat))
	if curt.row <= 0.0:
		curt.row = 0.55
		for x in range(18, 343, 26):
			if absf(x - 180.0) < gap / 2.0: continue
			g.fire(float(x), y, PI / 2.0, 74.0, false, 0)

# ---------------------------------------------------------------- the death

func _die(_e) -> void:
	e.dead = false
	e.dying = true
	e.d.bar = 0.0
	die_t = 0.0
	_end_sweeps()
	ret = {}
	g.clear_shots()
	_log("down")

func _dying(dt: float) -> void:
	if die_t == 0.0:
		g.sfx.play("bio_groan", 1.0, 0.0, 1.0, 2500)
		g.sfx.duck(0.4, 2.5)
	die_t += dt
	hull_y += (-24.0 - hull_y) * minf(1.0, dt * 0.85)
	if g.rng.randf() < dt * 16.0: g.explode(e.x + g.rng.randf_range(-70, 70), e.y + g.rng.randf_range(-60, 60), 1.4)
	if die_t > 0.9 and not marks.has("snap"):
		marks.snap = true
		g.sfx.play("bio_snap_big", 1.0, 0.0)
		g.shake = maxf(g.shake, 0.8)
	if die_t >= 1.15 and not marks.has("split"):
		# the hull splits down the chest seam and the halves fall away (straight down and out: no free rotation)
		marks.split = true
		g.sfx.play("bio_shear", 1.0, 0.0)
		g.shake = maxf(g.shake, 0.7)
		for side in [-1, 1]: dfalls.append({"kind": "half", "side": side, "dx": 0.0, "dy": 0.0, "vx": side * 58.0, "vy": 34.0})
		for i in 6: g.explode(180.0 + g.rng.randf_range(-6, 6), hull_y - 200.0 + i * 70.0, 1.2)
	if die_t >= 2.05 and not marks.has("mask"):
		marks.mask = true
		dfalls.append({"kind": "mask", "side": 0, "dx": 0.0, "dy": 0.0, "vx": 0.0, "vy": 26.0})
	for f in dfalls:
		f.vy += dt * 118.0
		f.dx += f.vx * dt
		f.dy += f.vy * dt
	# critical (HTML staged death): white pulses, faster and faster, sparks drawn into the core
	if die_t >= DEATH_LEN - 0.7 and die_t < DEATH_LEN:
		g.crit_sparks(e.x, e.y, dt)
		var cv := (die_t - (DEATH_LEN - 0.7)) / 0.7
		crit_next -= dt
		if crit_next <= 0.0:
			crit_next = 0.16 * (1.0 - cv) + 0.035
			g.flash = maxf(g.flash, 0.12)
	if die_t >= DEATH_LEN:
		# a full white flash, a big blast, a shake and slow motion: the final boss death
		g.death_ring(e.x, e.y)
		g.spark(e.x, e.y, 40, Color.WHITE, 320.0)
		g.spark(e.x, e.y, 30, Color8(0xff, 0x9a, 0xc0), 240.0)
		e.dying = false
		e.dead = true
		g.clear_shots()
		for i in 5: g.explode(e.x + g.rng.randf_range(-40, 40), e.y + g.rng.randf_range(-40, 40), 2.4)
		g.explode(e.x, e.y, 3.4)
		g.shake = maxf(g.shake, 1.2)
		g.slowmo(1.5, 0.38)
		g.dim = 0.0
		g.boss = null
		g.drop_medals(e.x, e.y, 22, 170.0)   # the bounty: 22 medals burst from the wreck
		st.hold_timeline = false
		st.over = true            # the stage ends here: no waves after the Admiral (Pat's notes, Dec 18)
		_log("fell")
		var ft: float = fight_t
		g.start_victory(e.x, e.y, ft)   # the Hunter dives through the wreck and corkscrews away, then the results
		# the halves still fall for a moment: a stand-in that only draws them
		var ghost = g.new_foe("bio_adm2_hull", e.x, e.y, 1.0, 0)
		ghost.touch = false
		ghost.invuln = true
		ghost.boxes = []
		ghost.upd = func(q, d2):
			for f in dfalls:
				f.vy += d2 * 118.0
				f.dx += f.vx * d2
				f.dy += f.vy * d2
			for f in falls:
				f.vy += d2 * 130.0
				f.y += f.vy * d2
			dfalls = dfalls.filter(func(f): return hull_y + f.dy < 1200.0)
			if dfalls.is_empty(): q.gone = true
		ghost.drw = func(_q):
			_draw_dfalls(Vector2(180.0, hull_y))

# ---------------------------------------------------------------- drawing

func _lit(o) -> Color:
	# a part under fire strobes light 2 frames of 4
	if o != null and not o.dead and o.d.get("flash", 0.0) > 0.0 and (int(g.t * 60.0) & 3) < 2: return Color(1.6, 1.5, 1.4)
	return Color.WHITE

func _plates(c: Vector2, only_side: int = 0, off: Vector2 = Vector2.ZERO) -> void:
	for side in [-1, 1]:
		if only_side != 0 and side != only_side: continue
		var key := "bio_adm2_chest_" + ("p" if plates_on[side] else "F") + ("L" if side < 0 else "R")
		g._spr(key, c + CHEST_PLATE[side] + off)

func _draw(_e) -> void:
	if act == 2 and die_t < 0.0: _draw_hull_fight()
	else: _draw_heart_fight()
	for f in falls:
		var p := Vector2(round(f.x), round(f.y))
		if f.flip: g.spr_flip(f.key, p)
		else: g._spr(f.key, p)
	_draw_reticle()

func _draw_hull_fight() -> void:
	var c := Vector2(e.x, e.y)
	g._spr("bio_adm2_hull", c, 1.0, _lit(face))
	_plates(c)
	var ch := chest_pos()
	g._spr("bio_adm2_heart", ch)
	g.glow(ch, 30.0 + 9.0 * sin(clock * 6.0), Color(AMBER, 0.32))
	# the iris doors over the chest cavity, a mirrored pair that slides apart
	for side in [-1, 1]:
		var d := door_pos(side)
		if side > 0: g.spr_flip("bio_adm2_iris", d)
		else: g._spr("bio_adm2_iris", d)
		g.glow(d + Vector2(side * 18.0, -62.0), 12.0 + 3.0 * sin(clock * 6.0 + side), Color(AMBER, 0.45))
	# the shoulder shells over the lens bays: lit when in view, dark when not; a lost one leaves raw flesh
	for o in bays:
		var side: int = o.d.side
		var p := bay_pos(side)
		if o.dead:
			g.glow(p, 26.0, Color(WINE, 0.5))
			continue
		if side < 0: g.spr_flip("bio_adm2_shoulder", p, 1.0, _lit(o))
		else: g._spr("bio_adm2_shoulder", p, 1.0, _lit(o))
		if o.d.avail: g.glow(p, 20.0 + 5.0 * sin(clock * 6.0 + side), Color(AMBER, 0.5))
		else: g.glow(p, 24.0, Color(0.16, 0.06, 0.09, 0.45))
		if o.hp < o.hp0 * 0.45 and g.rng.randf() < 0.3: g.spark(p.x + g.rng.randf_range(-16, 16), p.y + g.rng.randf_range(-16, 16), 1, Color8(255, 204, 110), 70.0)
	for o in batts:
		if o.dead: continue
		var p := batt_pos(o.d.side)
		if o.d.side > 0: g.spr_flip("bio_adm2_battery", p, 1.0, _lit(o))
		else: g._spr("bio_adm2_battery", p, 1.0, _lit(o))
		g.glow(p + Vector2(0, -22), 10.0 + 3.0 * sin(clock * 6.0 + o.d.side), Color(AMBER, 0.5) if o.d.avail else Color(0.16, 0.06, 0.09, 0.4))
	if sec == "chest":
		for o in roots:
			if o.dead: continue
			var p := root_pos(o.d.side)
			g._spr("bio_adm2_knot", p, 2.0, _lit(o))
			g._spr("bio_adm2_knot_glow", p, 2.0, Color(1, 1, 1, clampf(0.7 + 0.4 * sin(clock * 6.0 + o.d.side), 0.0, 1.0)))
	# the mask's eyes follow you; cracks spread across it as the face takes damage
	var f := face_pos()
	var look := clampf((g.pos.x - f.x) * 0.02, -3.0, 3.0)
	for s in [-1.0, 1.0]: g.glow(Vector2(f.x + s * 13.0 + look, f.y - 6.0), 6.0, Color(AMBER, 0.8))
	if face != null and not face.dead and face.hp < face.hp0:
		var dmg: float = 1.0 - face.hp / face.hp0
		var m := _lit(face)
		g._spr("bio_adm2_mask_cracked", Vector2(e.x, e.y + 331.0), 1.0, Color(m.r, m.g, m.b, clampf(dmg * 1.6, 0.0, 1.0)))

func _draw_heart_fight() -> void:
	# the blind flagship drifts up and away behind the heart, then comes back down to die
	if not marks.has("split"):
		if hull_y > -560.0:
			var al := clampf(1.0 - maxf(0.0, -hull_y - 60.0) / 240.0, 0.25, 1.0) if die_t < 0.0 else 1.0
			g._spr("bio_adm2_hull", Vector2(180.0, hull_y), 1.0, Color(1, 1, 1, al))
			_plates(Vector2(180.0, hull_y))
	else: _draw_dfalls(Vector2(180.0, hull_y))
	if e.dead: return
	var c := Vector2(e.x, e.y)
	var lit := Color(1.6, 1.5, 1.4) if hit_t > 0.0 and (int(g.t * 60.0) & 3) < 2 else Color.WHITE
	g._spr("bio_adm2_heart_free", c, 1.0, lit)
	if e.hp < e.hp0:
		g._spr("bio_adm2_heart_damaged", c, 1.0, Color(lit.r, lit.g, lit.b, clampf((1.0 - maxf(0.0, e.hp) / e.hp0) * 1.6, 0.0, 1.0)))
	var beat: float = 5.0 + 7.0 * (1.0 - maxf(0.0, e.hp) / e.hp0)
	var pulse: float = 0.6 + 0.4 * sin(clock * beat)
	g.glow(c + Vector2(0, 6), 30.0 * pulse + 12.0, Color(AMBER, 0.3))
	if die_t >= 2.6:
		var rate := 6.0 + 30.0 * (die_t - 2.6)
		if int(die_t * rate) % 2 == 0: g._spr("bio_adm2_heart_free", c, 1.0, Color(2.0, 2.0, 2.0, 0.5))

func _draw_dfalls(hc: Vector2) -> void:
	var half := HULL_W / 2.0
	for f in dfalls:
		var off := Vector2(f.dx, f.dy)
		if f.kind == "half":
			var x0 := 0.0 if f.side < 0 else half
			var pts := [[x0, 0.0], [x0 + half, 0.0], [x0 + half, HULL_H], [x0, HULL_H]]
			g.spr_poly("bio_adm2_hull", hc, pts, off)
			_plates(hc, f.side, off)
			# the burning seam along the split edge
			var sx: float = round(hc.x + off.x) + (-2.0 if f.side < 0 else 0.0)
			g.draw_rect(Rect2(Vector2(sx, round(hc.y + off.y) - 420.0), Vector2(2.0, 760.0)), Color(1.0, 0.47, 0.35, 0.5))
		else:
			# the mask falls last, cracked
			var mc := Vector2(half, HULL_H / 2.0 + 325.0)
			var pts := []
			for i in 12:
				var q := i * TAU / 12.0
				pts.append([mc.x + cos(q) * 72.0, mc.y + sin(q) * 92.0])
			g.spr_poly("bio_adm2_hull", hc, pts, off)
			g._spr("bio_adm2_mask_cracked", hc + Vector2(0, 331.0) + off)

func _draw_reticle() -> void:
	if ret.is_empty() or ret.st == "wait": return
	var o := Vector2(ret.ox, ret.oy)
	var to := o + Vector2(cos(ret.a), sin(ret.a)) * 520.0
	var red := Color8(255, 42, 60)
	if ret.st == "track":
		g.draw_dashed_line(o, to, Color(red, 0.55), 1.0, 7.0)
	else:
		g.draw_line(o, to, Color(red, 0.95 if int(g.t * 24.0) % 2 == 1 else 0.45), 2.0)
		g.draw_line(o, to, Color8(255, 208, 212), 1.0)
	g.glow(o, 9.0 if ret.st == "freeze" else 6.0, Color(red, 0.75))
