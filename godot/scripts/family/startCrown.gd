extends RefCounted
# THE PALE ADMIRAL, High Orbit's end boss (ported from 11a7b-crown.js, startCrown; the climb, the bite and the steal
# stay cut as they were in the HTML). The flagship grew into the Spire: a hull 722 x 1049, far bigger than the screen.
#  Act 2, the hull: it lowers over you and the view holds on one section at a time. Port: the left lens bay and its thorn battery.
#    Starboard: the same on the right. Chest: two fin-root knots under the chest plates, then the iris doors slide open and the mask
#    face is the target. A broken bay tears its whole shoulder shell off; a broken root blows its chest plate.
#    Camp a wall in a shoulder section and a squadron curves out of that wall.
#  Act 3, the heart: the blind flagship drifts up and away and the heart itself comes for you.
#  What he fires is written in admiralStorm.gd.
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
const DEATH_LEN := 5.5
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
var wall_t := 0.0
var wall_side := 0
var flank_cd := 0.0
var hull_y := 0.0
var storm = null               # family/admiralStorm.gd
var flinch_t := 0.0
var hit_t := 0.0
var last_hp := 0.0
var last_grafts := 0
var die_t := -1.0
var crit_next := 0.0
var dfalls: Array = []
var fight_t := 0.0
var heart_t := 0.0
var marks := {}
# Pat's note Dec 18 8:01 PM: "There should be a moment of no further waves before the boss arrives. Give the Warning
# time to scroll across the screen, then the boss comes." The timeline already holds (no waves, no popcorn); the hull
# and its parts wait off screen until the WARNING (4.2 s) has played out, then come in.
const ARRIVE := 4.4
var arrive_t := ARRIVE
# Beat 1, the arrival (note 21, Pat-approved Dec 19): after the WARNING the whole flagship passes over you, nose to
# tail, slow and huge (its pink ring was removed, Pat Dec 19 17:44); then it comes back down from above to fight. Invulnerable and silent while it crosses.
const CROSS := 5.0
# THE BOW (Pat's story, Dec 25: the enemy is cultured; the script's beat). Once at rest over you he lowers his mask, slowly, and lifts it. Then
# he opens fire. He does it again as he dies. The mask is bone: it hinges down as one plate, and nothing else moves
const BOW := 4.6
const BOW_BY := 26.0
const BOW_DIE := 1.7                   # the time his last bow adds before the hull breaks
var bow_t := -1.0
func bow_k() -> float:
	if die_t >= 0.0: return smoothstep(0.35, 1.7, die_t)
	if bow_t < 0.0 or bow_t >= BOW: return 0.0
	return smoothstep(0.2, 1.7, bow_t) * (1.0 - smoothstep(3.2, 4.5, bow_t))
var cross_t := CROSS

func spawn(stage, _a: Array) -> void:
	st = stage
	g = stage.g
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
	hp *= g.FV.adm_hp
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
	for side in [-1, 1]:
		roots.append(_part("root", side, HP.root, 30.0, 8000, root_pos, _root_avail, _root_gone))
	face = _part("face", 0, HP.face * 1.5, 26.0, 12000, face_pos, _face_avail, _face_gone)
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
		if cross_t < 1.1 and bow_t < 0.0:
			bow_t = 0.0
			g.radio.say("admiral")
		if cross_t <= 0.0 and bow_t < BOW:
			cross_t = 0.001                # he will not fight until he has straightened up
		if bow_t >= BOW - 0.5: g.hush_song = false      # he crosses in silence; his song comes in with the fight
		if bow_t >= 0.0: bow_t += dt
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
	var tired: bool = sec_t > 45.0      # he will not be farmed for ever: he turns the other side to you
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
	for s in sweeps:      # a beam leaves his face, wherever the face has gone
		var f := face_pos()
		s.x = f.x; s.y = f.y
	var open: bool = rd and face != null and face.d.avail
	if absf(SEC_X[sec] - e.x) < 40.0 and (not rd or open): storm.tick(dt, sec + ("_open" if rd else ""))
	if chest_t > 110.0: _act3_start()

func _brood(side: int, n: int) -> void:
	var o = bays[0 if side < 0 else 1]
	if o.dead or not o.d.avail:
		_squadron(n)
		return
	for i in n:
		st.later(int(i / 3.0) * 0.3, func():
			if o.dead or act != 2 or die_t >= 0.0: return
			var q = st.pod(o.x + (i % 3 - 1) * 34.0, 104.0, 0.0, 5.0, 480.0)
			q.y = o.y + 18.0)

# his escort crosses in one tight line above you, wall to wall. It does not fire: it is what your shell is for
func _squadron(n: int) -> void:
	var mid: float = clampf(g.pos.x, 60.0, 300.0)
	var path := func(q: float) -> Vector2:
		var u := clampf(q / 3.4, 0.0, 1.0)
		return Vector2(mid - 300.0 * (1.0 - 2.0 * u), 70.0 + 210.0 * sin(u * PI))
	for i in n: st.flier(path, 3.4, i * 0.17)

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
	e.tt = 0.0
	hull_y = e.y
	e.x = 180.0
	e.y = 210.0
	e.invuln = false
	e.hp = HP.heart * g.FV.adm_hp * 1.8      # the last storm gets its time: he was gone in 12 s
	e.hp0 = e.hp
	e.boxes = [Vector3(0, 0, 34)]
	g.mark_foe(e, 34.0, 0.4)
	last_hp = e.hp
	last_grafts = g.stats.grafts
	g.clear_shots()
	g.explode(180.0, 210.0, 2.0)
	_log("heart")

func _act3(dt: float) -> void:
	heart_t += dt
	if g.fever_on and heart_t > 60.0: g.damage(e, e.hp0 * dt / 30.0)      # the last storm cannot be farmed for ever: he burns himself out
	# Beat 4, the last stand (note 21, Pat-approved Dec 19): after three beats of motion the heart stops. It holds the
	# centre of the upper field and blooms (admiralStorm.gd). Survival is where you sit, not a race.
	e.tt += dt
	hull_y -= dt * 26.0
	var grafts: int = g.stats.grafts
	if last_hp - e.hp > 34.0 or grafts - last_grafts >= 6: flinch_t = maxf(flinch_t, 0.45)
	hit_t = 0.06 if e.hp < last_hp else maxf(0.0, hit_t - dt)
	last_hp = e.hp
	last_grafts = grafts
	flinch_t = maxf(0.0, flinch_t - dt)
	# it settles into the centre and stays (a flinch only twitches it upward)
	e.x += (180.0 - e.x) * minf(1.0, dt * 2.0)
	e.y += ((186.0 if flinch_t > 0.0 else 200.0) - e.y) * minf(1.0, dt * 2.0)
	if e.tt < 1.6: return
	storm.tick(dt, "heart")

# ---------------------------------------------------------------- the death

func _die(_e) -> void:
	e.dead = false
	e.dying = true
	e.d.bar = 0.0
	die_t = 0.0
	_end_sweeps()
	g.clear_shots()
	_log("down")

func _dying(dt: float) -> void:
	if die_t == 0.0:
		g.sfx.play("bio_groan", 1.0, 0.0, 1.0, 2500)
		g.sfx.duck(0.4, 2.5)
	die_t += dt
	hull_y += (-24.0 - hull_y) * minf(1.0, dt * 0.85)
	if g.rng.randf() < dt * 16.0: g.explode(e.x + g.rng.randf_range(-70, 70), e.y + g.rng.randf_range(-60, 60), 1.4)
	if die_t > 0.9 + BOW_DIE and not marks.has("snap"):
		marks.snap = true
		g.sfx.play("bio_snap_big", 1.0, 0.0)
		g.shake = maxf(g.shake, 0.8)
	if die_t >= 1.15 + BOW_DIE and not marks.has("split"):
		# the hull splits down the chest seam and the halves fall away (straight down and out: no free rotation)
		marks.split = true
		g.sfx.play("bio_shear", 1.0, 0.0)
		g.shake = maxf(g.shake, 0.7)
		for side in [-1, 1]: dfalls.append({"kind": "half", "side": side, "dx": 0.0, "dy": 0.0, "vx": side * 58.0, "vy": 34.0})
		for i in 6: g.explode(180.0 + g.rng.randf_range(-6, 6), hull_y - 200.0 + i * 70.0, 1.2)
	if die_t >= 2.05 + BOW_DIE and not marks.has("mask"):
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
		g.quiet_end = true
		g.hush_song = true
		g.radio.heart = true
		g.radio.beat_t = -1.6
		st.later(2.6, func(): g.radio.say("kill"))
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
	_bow_mask(c, _lit(face))
	# the mask's eyes follow you; cracks spread across it as the face takes damage
	var f := face_pos() + Vector2(0.0, roundf(BOW_BY * bow_k()))
	var look := clampf((g.pos.x - f.x) * 0.02, -3.0, 3.0)
	for s in [-1.0, 1.0]: g.glow(Vector2(f.x + s * 13.0 + look, f.y - 6.0), 6.0, Color(AMBER, 0.8))
	if face != null and not face.dead and face.hp < face.hp0:
		var dmg: float = 1.0 - face.hp / face.hp0
		var m := _lit(face)
		g._spr("bio_adm2_mask_cracked", Vector2(e.x, e.y + 331.0), 1.0, Color(m.r, m.g, m.b, clampf(dmg * 1.6, 0.0, 1.0)))

# the mask cut out of the hull and set lower, with the dark it leaves above it
func _bow_mask(c: Vector2, col: Color) -> void:
	var k := bow_k()
	if k <= 0.0: return
	var dy := roundf(BOW_BY * k)
	var mc := Vector2(HULL_W / 2.0, HULL_H / 2.0 + 325.0)
	var pts := []
	for i in 16:
		var q := i * TAU / 16.0
		pts.append([mc.x + cos(q) * 72.0, mc.y + sin(q) * 92.0])
	g.spr_poly("bio_adm2_hull", c, pts, Vector2.ZERO, Color(1.0, 1.0, 1.0).lerp(Color(0.30, 0.20, 0.22), k))
	g.spr_poly("bio_adm2_hull", c, pts, Vector2(0.0, dy), col * Color(1.0 - 0.18 * k, 1.0 - 0.18 * k, 1.0 - 0.18 * k, 1.0))

func _draw_heart_fight() -> void:
	# the blind flagship drifts up and away behind the heart, then comes back down to die
	if not marks.has("split"):
		if hull_y > -560.0:
			var al := clampf(1.0 - maxf(0.0, -hull_y - 60.0) / 240.0, 0.25, 1.0) if die_t < 0.0 else 1.0
			g._spr("bio_adm2_hull", Vector2(180.0, hull_y), 1.0, Color(1, 1, 1, al))
			_plates(Vector2(180.0, hull_y))
			_bow_mask(Vector2(180.0, hull_y), Color.WHITE)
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
	if die_t >= 2.6 + BOW_DIE:
		var rate := 6.0 + 30.0 * (die_t - 2.6 - BOW_DIE)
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
