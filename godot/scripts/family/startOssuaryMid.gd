extends RefCounted
# The OSSUARY as High Orbit's mid-boss (ported from 11a7-ossuary.js, startOssuaryMid: parts and faces at 60% health,
# it holds the stage clock while it fights, and its death clears the field under a full white flash).
# A bone warship 242 x 331. Entrance: the background dims, the hull slides in on
# long engine plumes and lands with a shudder. Three phases, each one signature pattern on a fixed cycle:
#  1 BONE CURTAIN: the four gun clusters (the parts to break) sweep bands of pink rice across the field, the lower
#    ones answer with red darts, then a pink lane from the faces, a slow orb ring or an echo fan, and two eggs.
#  2 MARROW SHELLS: the two cannon arms lob braking seed shells that all burst on one beat into rice rings, then the
#    centre face turns a rice wheel; a dart triplet and a lane close the cycle.
#  3 REQUIEM SPIRAL: the faces are the target (painted damaged hull). Mirrored spirals from the side faces, a
#    double-helix corkscrew from the centre face, darts and a lane. Two flesh plates blow off at 50% and 20%.
# A broken part tumbles away down the screen and leaves an amber wound. A phase ends under a full white flash.
# Death: the plates go, blasts walk across the hull, the shoulders and the keel shear off, it sinks, then a full
# white flash, a shake (a mid-boss death is one of the two places shake is allowed) and the stage goes on.
# Not yet: the sinking wreck in the background (comes with the planet background), sound, the target marks.

const HP := {"cl": 95.0, "arm": 200.0, "face": 600.0}
const OLD := {
	"CL": {"TL": [14, 143, 3, 140], "BL": [10, 194, 2, 197], "TR": [228, 143, 239, 140], "BR": [232, 194, 240, 197]},
	"ARM": {"AL": [42, 292, 38, 324], "AR": [200, 292, 204, 324]},
	"FACES": [[106, 168], [119, 166], [132, 168]],
	"MOUTH": [120, 182],
	"FALL": {"TL": [23, 148, -1], "BL": [11, 195.5, -1], "TR": [219, 148, 1], "BR": [231, 195.5, 1], "AL": [46, 288.5, -1], "AR": [196.5, 288.5, 1]},
	"SOCK": {"TL": [34, 145], "BL": [30, 194], "TR": [208, 145], "BR": [212, 194], "AL": [50, 262], "AR": [192, 262]},
	"SHEAR": [
	{"k": "SR", "at": 0.75, "vx": 46.0, "P": [[206, 70], [178, 62], [144, 78], [142, 112], [164, 128], [198, 124], [208, 100]]},
	{"k": "SL", "at": 1.35, "vx": -46.0, "P": [[36, 70], [64, 62], [98, 78], [100, 112], [78, 128], [44, 124], [34, 100]]},
	{"k": "KL", "at": 1.95, "vx": -14.0, "P": [[86, 238], [156, 238], [152, 268], [121, 298], [90, 268]]}],
	"WALK": [[196, 96], [176, 120], [156, 140], [140, 160], [121, 174], [100, 160], [84, 140], [64, 118], [46, 96], [70, 180], [96, 210], [146, 210], [121, 240], [121, 270]],
	"PLATES": [["p0", 120, 246], ["p1", 125, 207]],
	"ENG": [[55, 74], [187, 74]], "CORE": [-2, 2],
}
# Ossuary restart v01 (Codex, lab e55322e4 runtime/rig.json; Pat Dec 21 7:10 PM "Fit it"): the new art puts its
# guns, faces, mouth, plates and engines elsewhere, so every point the fight reads moved with it. Timing, angles, HP
# and hit radii are unchanged. --oldoss flies the old art on the OLD points.
const NEW := {
	"CL": {"TL": [43.858, 98.363, 44.249, 91.337], "BL": [43.858, 165.89, 44.249, 161.987], "TR": [205.974, 98.363, 206.366, 91.337], "BR": [205.974, 165.89, 206.366, 161.987]},
	"ARM": {"AL": [37.201, 261.521, 19.579, 307.971], "AR": [212.239, 261.521, 230.644, 307.971]},
	"FACES": [[95.547, 129.59], [126.091, 128.419], [157.417, 129.59]],
	"MOUTH": [126.091, 155.351],
	"FALL": {"TL": [44, 98, -1], "BL": [44, 166, -1], "TR": [206, 98, 1], "BR": [206, 166, 1], "AL": [47, 255, -1], "AR": [202, 255, 1]},
	"SOCK": {"TL": [43.858, 98.363], "BL": [43.858, 165.89], "TR": [205.974, 98.363], "BR": [205.974, 165.89], "AL": [56.78, 215.853], "AR": [191.877, 215.853]},
	"SHEAR": [
		{"k": "SR", "at": 0.75, "vx": 46.0, "P": [[155, 47], [180, 47], [190, 55], [190, 68], [223, 75], [224, 91], [197, 101], [156, 90]]},
		{"k": "SL", "at": 1.35, "vx": -46.0, "P": [[22, 74], [32, 49], [62, 31], [92, 53], [85, 90], [53, 100], [29, 97]]},
		{"k": "KL", "at": 1.95, "vx": -14.0, "P": [[101, 239], [149, 239], [140, 265], [126, 289], [114, 270]]}],
	"WALK": [[190, 60], [170, 84], [150, 104], [126, 96], [102, 104], [80, 84], [60, 60], [62, 150], [190, 150], [96, 200], [156, 200], [126, 232], [126, 268]],
	"PLATES": [["p0", 126.091, 224.05], ["p1", 126.091, 183.455]],
	"ENG": [[83.799, 48.791], [173.472, 48.401]], "CORE": [5.091, -37.081],
}
const P1 := 5.0
const P2 := 4.8
const P3 := 5.4
const ENTER := 5.4
const DEATH_LEN := 2.9
const HPK := 0.5   # consensus B2 Dec 19: toward ~40-45 s no-death (was 0.6, ~49-55 s)

var old_oss := OS.get_cmdline_user_args().has("--oldoss")
var KP := "oo_" if old_oss else ""   # art key prefix: the old art lives under oo_<key>
var CL: Dictionary
var ARM: Dictionary
var FACES: Array
var MOUTH: Array
var FALL: Dictionary
var SOCK: Dictionary
var SHEAR: Array
var WALK: Array
var PLATES: Array
var ENG: Array
var CORE: Array
# FV.flow (Pat, Dec 23: "ditching the mid bosses halting the stage ... it should show up as part of the flow"): no alarm, card, bar,
# dimming, phase flash or silence after. It comes in fast over the last wave, squads keep crossing, the next wave enters as it burns
var flow := false
var enter_len := ENTER
var hpk := HPK
var storm = null
var st
var g
var e
var ph := 0
var phase := "enter"
var ent := 0.0
var clock := 0.0
var fight_t := 0.0                  # seconds of fight after the entrance (HTML ossT), for OSSUARY RUN
var anch_from := Vector2(180.0, 150.0)   # note17 anchor transit state (see _anchor_pos)
var anch_to := Vector2(180.0, 150.0)
var hold_p := Vector2(180.0, 150.0)   # where the hull holds through a phase flash (the shudder rides on top of it)
var anch_key := -1
var anch_next := 1   # next anchor index in the phase sequence (centre loom is phase 1's anchor 0)
var spin := 0.0
var shud := 0.0
var pend := false
var by := {}
var lost: Array = []
var falls: Array = []
var plate_falls: Array = []
var pl_n := 0
var shells: Array = []
var em := {}
var cyc = null
var ck_a := 0.0
var child_max := 0.0
var die_t := -1.0
var crit_next := 0.0
var walk_i := -1
var shear := {}
# turning guns (restart v01, Pat Dec 21 via ChatGPT: "rotate if their attacks justify it"; contract #17 7932595828):
# the four clusters turn through Codex's 7 yaw poses (-45..+45 deg in 15, clockwise, y3 = straight down). The lower
# pair tracks the ship before and through its dart burst, the upper pair shows its curtain sweep. Shots, timing and
# angles are untouched; only the drawing turns. The arms brace and kick back on each volley instead.
var yaw := {"TL": 0.0, "TR": 0.0, "BL": 0.0, "BR": 0.0}
var yaw_to := {"TL": 0.0, "TR": 0.0, "BL": 0.0, "BR": 0.0}
var yaw_hold := {"TL": 0.0, "TR": 0.0, "BL": 0.0, "BR": 0.0}
var kick := {"AL": 0.0, "AR": 0.0}
var p1_cq := -1.0

func spawn(stage, _a: Array) -> void:
	var P: Dictionary = OLD if old_oss else NEW
	CL = P.CL; ARM = P.ARM; FACES = P.FACES; MOUTH = P.MOUTH; FALL = P.FALL; SOCK = P.SOCK
	SHEAR = P.SHEAR; WALK = P.WALK; PLATES = P.PLATES; ENG = P.ENG; CORE = P.CORE
	st = stage
	g = stage.g
	# the old klaxon alarm as it arrives (Pat's note Dec 18 8:04 PM; no WARNING sign here, that is the end boss's),
	# under the music dip; its dialogue waits until it is on screen (below, when the entry ends)
	flow = g.fever_on and g.FV.flow > 0.0
	if not flow:
		g.audio_cue("banner")
		if g.sfx != null: g.sfx.play("bio_alarm", 0.9, 0.0, 1.0, 4000)
	else:
		g.bg.rush = 0.8                     # it runs alongside; nothing slows down for it
		enter_len = 2.6
		hpk = 0.52                          # no pauses between its phases any more, so each storm gets its time
	st.hold_timeline = true
	e = g.new_foe(KP + "bio_b4", 180.0, -240.0, 1.0, 20000)
	e.big = true
	e.touch = false
	e.invuln = true
	e.d = {"name": "OSSUARY", "bar": 1.0, "os": self}
	e.upd = _update
	e.drw = _draw
	e.on_die = _die
	if g.shot_f != null: e.d["dbg"] = func(): return "%d,%s,%d,%d,%d,%d" % [ph, "".join(lost.map(func(k): return "-" + k)), _yaw_frame("TL"), _yaw_frame("TR"), _yaw_frame("BL"), _yaw_frame("BR")]   # test only
	g.boss = e
	if flow:
		storm = load("res://scripts/family/ossuaryStorm.gd").new()
		storm.setup(self)
		e.d["bare"] = true                  # no name card, no bar: it is an enemy in the stream, not an appointment
	else: g.plate = {"t": 0.0, "dur": 3.6, "a": "OSSUARY", "b": "SENTINEL", "c": "A WARSHIP GROWN FROM BONE"}
	_phase(1)

func at(u: float, v: float) -> Vector2:
	return Vector2(e.x - 121.0 + u, e.y - 165.5 + v)

func live(k: String) -> bool:
	return by.has(k) and not by[k].dead

static func smooth(u: float) -> float:
	return 0.0 if u <= 0.0 else (1.0 if u >= 1.0 else u * u * (3.0 - 2.0 * u))

# the cycle clock: when the period changes (a part lost, low health) the count carries on from where it was
func cycle(T: float, P: float) -> Array:
	if cyc == null: cyc = {"b": 0.0, "t": T, "p": P}
	if cyc.p != P:
		cyc.b += (T - cyc.t) / cyc.p
		cyc.t = T
		cyc.p = P
	var x: float = cyc.b + (T - cyc.t) / P
	var n := int(floor(x))
	return [n, (x - n) * P]

func _phase(p: int) -> void:
	ph = p
	if storm != null: storm.start(p)
	if p > 1: anch_next = 0
	# note 23: the phase's named attack under the boss bar, with its no-hit bonus (web build names)
	e.d.atk = ["BONE CURTAIN", "MARROW SHELLS", "REQUIEM SPIRAL"][clampi(p, 1, 3) - 1]
	e.d.atk_full = 20000
	e.tt = 0.0
	em = {}
	pend = false
	cyc = null
	if p == 1:
		for k in CL: _part(k, CL[k][0], CL[k][1], round(HP.cl * hpk), 17.0)
		child_max = 4.0 * round(HP.cl * hpk)
	elif p == 2:
		for k in ARM: _part(k, ARM[k][0], ARM[k][1], round(HP.arm * hpk), 24.0)
		child_max = 2.0 * round(HP.arm * hpk)
	else:
		child_max = 0.0
		e.invuln = false
		e.hp = round(HP.face * hpk)
		e.hp0 = e.hp
		e.boxes = [Vector3(CORE[0], CORE[1], 26)]
		g.mark(func():
			var hurt: bool = not e.dead and not e.dying
			return {"x": e.x + CORE[0], "y": e.y + CORE[1], "r": 26.0, "live": hurt, "hit": e.d.get("flash", 0.0) > 0.0,
				"ready": hurt and not e.invuln, "broke": e.dead}, 0.4)

func _part(k: String, u: float, v: float, hp: float, r: float) -> void:
	var o = g.new_foe(KP + "bio_b4_" + k, 0, 0, hp, 3000 if ph == 1 else 5000)
	o.parent = e
	o.touch = false
	o.big = true
	o.draw_kind = "none"
	o.boxes = [Vector3(0, 0, r)]
	o.d = {"k": k, "u": u, "v": v, "flash": 0.0}
	var p := at(u, v)
	o.x = p.x
	o.y = p.y
	o.upd = func(q, _dt):
		var pp := at(q.d.u, q.d.v)
		q.x = pp.x
		q.y = pp.y
		q.invuln = phase == "enter" or die_t >= 0.0
		if q.hp < q.d.get("last", q.hp0): q.d.flash = 0.06
		q.d.last = q.hp
		q.d.flash = maxf(0.0, q.d.flash - _dt)
		if die_t >= 0.0: q.gone = true
	o.on_die = _part_gone
	by[k] = o
	g.mark_foe(o, r, 0.2 if ph == 1 else 0.6)   # target mark flies in when the part can be hurt

func _part_gone(o) -> void:
	var k: String = o.d.k
	var arm := k[0] == "A"
	g.explode(o.x, o.y, 1.6 if arm else 1.1)
	if not arm and not g.blasts.sounds(): g.sfx.play("sx_big_enemy", 0.9, 0.06, 1.1, 70)   # explode() is quiet under 1.2 (Pat's notes, Dec 18)
	g.sfx.play("bio_snap_big" if arm else "bio_snap", 1.0, 0.06, 1.0, 60)
	lost.append(k)
	lost_t[k] = clock
	var fp := at(FALL[k][0], FALL[k][1])
	var side: float = FALL[k][2]
	falls.append({"key": KP + ("bio_os_%s_s" if arm and not old_oss else "bio_os_%s_r") % k, "n": 32 if arm and not old_oss else 8, "x": fp.x, "y": fp.y,
		"vx": side * g.rng.randf_range(30, 45) if arm else side * g.rng.randf_range(55, 80),
		"vy": g.rng.randf_range(-20, 0) if arm else g.rng.randf_range(-70, -45),
		"fr": 0.0, "vr": side * (5.0 if arm else 9.0), "life": 2.6, "max": 2.6, "sm": 0.0})
	g.chips(o.x, o.y, 26 if arm else 16, 260.0 if arm else 210.0)
	var sp := at(SOCK[k][0], SOCK[k][1])
	g.spark(sp.x, sp.y, 14, Color8(255, 179, 71), 200.0)
	shud = maxf(shud, 0.35)
	for q in by.values():
		if not q.dead and q != o: return
	# the last part of the phase: a full white flash clears the field, the ship shudders, then the next phase
	pend = true
	if flow:                                # no flash and no wait: what is in the air stays in the air
		hold_p = Vector2(e.x, e.y)
		shud = 0.5
		st.later(0.5, func():
			if e.dead or die_t >= 0.0: return
			by = {}
			_phase(ph + 1))
		return
	g.hold("phase")
	hold_p = Vector2(e.x, e.y)
	g.clear_shots()
	shells.clear()
	shud = 1.3
	if g.fever_on and g.FV.thread > 0.0: _thread(30, 0.45)
	st.later(1.6 if not g.fever_on else 1.0, func():
		if e.dead or die_t >= 0.0: return
		by = {}
		_phase(ph + 1))

func _plate_off(i: int, kick: float) -> void:
	var pd: Array = PLATES[i]
	plate_falls.append({"key": (KP + "bio_osd_" if ph == 3 else KP + "bio_os_") + pd[0], "x": round(e.x), "y": round(e.y),
		"vx": (-18.0 if i != 0 else 14.0) * kick * g.rng.randf_range(0.7, 1.3), "vy": g.rng.randf_range(25, 55) * kick, "life": 1.1})
	var p := at(pd[1], pd[2])
	g.chips(p.x, p.y, 8, 150.0)

func _fx(dt: float) -> void:
	for q in plate_falls:
		var f := pow(0.97, dt * 60.0)
		q.vx *= f; q.vy = q.vy * f + 110.0 * dt
		q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt
	plate_falls = plate_falls.filter(func(q): return q.life > 0.0)
	for q in falls:
		q.vy += 150.0 * dt; q.vx *= pow(0.6, dt); q.x += q.vx * dt; q.y += q.vy * dt; q.fr += q.vr * dt; q.life -= dt
		q.sm -= dt
		if q.sm <= 0.0:
			q.sm = 0.05
			g.smoke(q.x, q.y)
			if g.rng.randf() < 0.5: g.part(q.x + g.rng.randf_range(-3, 3), q.y, g.rng.randf_range(-20, 20), g.rng.randf_range(-40, -10), 0.35, 4.0, "fire", Color8(255, 204, 110))
	falls = falls.filter(func(q): return q.life > 0.0 and q.y < 720.0)
	_sway_tick(dt)
	_tick_drips(dt)
	if die_t >= 0.0: return
	for k in lost:
		var s := at(SOCK[k][0], SOCK[k][1])
		if g.rng.randf() < dt * 5.0:
			if not embers_on or old_oss: g.smoke(s.x, s.y)
			else: g.smoke(s.x + (-15.0 if s.x < e.x else 15.0), s.y - 13.0)   # off the outer rim, never over the molten core
		if g.rng.randf() < dt * 3.0 and _cold(k) < 0.6: g.spark(s.x, s.y, 2, Color8(255, 179, 71), 70.0)
	for o in by.values():
		if o.dead: continue
		var f: float = o.hp / o.hp0
		if f < 0.5 and g.rng.randf() < dt * (7.0 if f < 0.25 else 3.0): g.smoke(o.x, o.y)
		if f < 0.25 and g.rng.randf() < dt * 4.0: g.spark(o.x, o.y, 3, Color8(255, 204, 110), 90.0)

func _bar() -> void:
	if ph == 3: e.d.bar = maxf(0.0, e.hp) / e.hp0
	elif child_max > 0.0:
		var s := 0.0
		for o in by.values(): s += maxf(0.0, o.hp) if not o.dead else 0.0
		e.d.bar = s / child_max

# Pat note17: no sine swing — the Ossuary dwells at an authored anchor through each pattern cycle, leans
# toward the next in the cycle's last moments, and transits across the cycle boundary, settling as the next
# cycle opens. Phase 1 looms centre then takes side anchors; phase 2 crosses between arm volleys; phase 3
# presses low (the flesh plates bared) and keeps pressing. Stateful from/to so a phase change (tt reset,
# white flash) never jumps the hull: the dwell simply continues from wherever it is. The cycle period is the
# phase's nominal one; a shortened cycle (parts lost) drifts against it slowly, which only moves the transit
# earlier into the next cycle, never mid-volley at full speed.
func _anchor_pos() -> Vector2:
	var per: float = [1.0, P1, P2, P3][ph]
	var seqs := {1: [Vector2(180, 150), Vector2(142, 158), Vector2(218, 158), Vector2(180, 138)],
		2: [Vector2(142, 150), Vector2(218, 150), Vector2(180, 166), Vector2(150, 138)],
		3: [Vector2(180, 172), Vector2(146, 164), Vector2(214, 164), Vector2(180, 180)]}
	var seq: Array = seqs[ph]
	var n := int(floor(e.tt / per))
	var q := fmod(e.tt, per)
	var key := ph * 1000 + n
	if q >= per - 1.5 and anch_key != key:
		anch_key = key
		anch_from = Vector2(e.x, e.y)
		anch_to = seq[anch_next % seq.size()]
		anch_next += 1
	if q < per - 1.5: return anch_to
	if q < per - 1.2: return anch_from.lerp(anch_to, 0.06 * smooth((q - (per - 1.5)) / 0.3))
	return anch_from.lerp(anch_to, 0.06 + 0.94 * smooth((q - (per - 1.2)) / 1.2))

func _update(_e, dt: float) -> void:
	clock += dt
	_fx(dt)
	if die_t >= 0.0:
		_dying(dt)
		return
	_bar()
	_turn(dt)
	if ph == 3 and e.hp0 > 0.0:
		var f: float = maxf(0.0, e.hp) / e.hp0
		var want := 2 if f <= 0.2 else (1 if f <= 0.5 else 0)
		while pl_n < want:
			_plate_off(pl_n, 1.0)
			pl_n += 1
	if phase == "enter":
		ent += dt
		var u := smooth((ent - (0.1 if flow else 1.0)) / (enter_len - (0.2 if flow else 1.2)))
		if not flow: g.dim = minf(0.42, ent * 0.5)
		e.y = -240.0 + (150.0 + 240.0) * u
		e.x = 180.0
		if ent >= enter_len:
			phase = "fight"
			if not flow: g.story_cue("ossuary")   # Muse's scene, now that it has arrived (Pat's note Dec 18 8:04 PM)
			e.y = 150.0
			shud = 0.6
		return
	if die_t < 0.0: fight_t += dt
	g.dim += ((0.0 if flow else (0.2 if ph == 3 else 0.14)) - g.dim) * minf(1.0, dt * 0.8)
	if pend:
		# hold position through the phase flash; the next phase dwells from here. Pat's note (Dec 19 17:32): it flew
		# off screen after every phase, because the shudder's upward kick was fed back in as the new hold each step
		# (about 380 px over the 1.6 s hold); now it shakes about a fixed point
		e.x = hold_p.x
		e.y = hold_p.y
		anch_to = hold_p
	else:
		var apos := _anchor_pos()
		e.x = apos.x
		e.y = apos.y
	if shud > 0.0:
		shud -= dt
		var k := minf(1.0, shud) * 2.2
		e.x += g.rng.randf_range(-k, k)
		e.y += g.rng.randf_range(-k, k) * 0.5 - 4.0 * minf(1.0, shud)
	# shells: seed orbs from the arms that brake and all burst on their beat into rice rings
	for s in shells:
		s.t += dt
		if s.t > s.at:
			s.done = true
			var b = s.b
			if g.shots.has(b):
				g.shots.erase(b)
				g.explode(b.x, b.y, 0.5)
				for q in s.n: g.fire(b.x, b.y, (q + s.off) * TAU / s.n + PI / 2.0, 80.0, false, 1)
	shells = shells.filter(func(s): return not s.get("done", false))
	if g.fever_on and g.FV.thread > 0.0 and not flow: _thread_tick()
	if pend: return
	e.tt += dt * (1.0 if not g.fever_on else float(g.FV.tempo))      # Fever: the same attacks with less waiting between them
	if e.tt < (1.0 if not flow else 0.3): return
	var F := []
	for fc in FACES: F.append(at(fc[0], fc[1]))
	if flow:
		storm.tick(dt, F)
		return
	var ln := lost.size()
	var T: float = e.tt - 1.0
	if ph == 1: _p1(T, F, ln)
	elif ph == 2: _p2(T, F, ln)
	else: _p3(T, F, dt)

func once(id: String, cq: float, cn: int, s: float, fn: Callable) -> void:
	if cq >= s and em.get(id, -1) != cn:
		em[id] = cn
		fn.call()

# THE THREAD, Fever only: one unbroken stroke unrolls from the mouth. Its head falls 14 px beside where you are, then draws away in
# one slow bend: hold still and it never touches you, follow it and it all pours in. It opens phases 2 and 3 and answers a big throw
const THR_SPD := 138.0
const THR_AMP := 52.0
const THR_HK := 3.3                    # the hand's wave, rad/s
const THR_HW := -2.1                   # the page turning against it: at your height the bend moves at most 62 px/s
const THR_DT := 0.066
var thr_hand = null
var thr_id := 0
var thr_side := -1.0
var thr_end := -9.0
var thr_due := -1.0
var thr_rel := -1
var thr_pl := 0
func _thread(n: int, wait: float) -> void:
	if thr_hand == null: thr_hand = load("res://scripts/family/helixGunship.gd").new()
	thr_id += 1
	thr_side = -thr_side
	thr_end = g.t + wait + n * THR_DT
	var id: int = thr_id
	var side: float = thr_side
	var q := {"tx": 180.0, "tau": 2.0, "last": null, "k": 1.0}
	for i in n:
		st.later(wait + i * THR_DT, func():
			if e.dead or die_t >= 0.0 or id != thr_id: return
			var m := at(MOUTH[0], MOUTH[1])
			if i == 0: q.k = 1.0 + float(g.FV.speed) * float(g.heat)      # one stroke, one speed: a throw halfway through must not bend it onto you
			var v: float = THR_SPD * float(q.k)
			if i == 0:                      # aimed once, where you are as it starts
				q.tx = g.pos.x
				q.tau = maxf(0.9, (g.pos.y - m.y) / v)
			var tau: float = q.tau
			var ha: float = asin(14.0 / THR_AMP) - THR_HW * tau + (THR_HK + THR_HW) * i * THR_DT
			var ax: float = clampf((float(q.tx) - m.x) / tau, -90.0, 90.0)
			var u: float = float(i) / float(n - 1)
			var b = thr_hand.ink(g, m.x, m.y, PI / 2.0, THR_SPD * float(q.k) / (1.0 + float(g.FV.speed) * float(g.heat)), clampf(1.05 * pow(1.0 - u, 0.6), 0.1, 1.0), PI / 2.0)
			if b == null: return
			b.hw = THR_HW
			b.hk = THR_HK
			b.ha = ha
			b.hr = side * THR_AMP
			b.hcx = m.x
			b.hvx = ax
			b.hgr = 0.8
			b.seq = i
			b.link = q.last
			q.last = b)

# a throw of 12 plates or more is answered 0.7 s later, never twice within 3 s, never across the corkscrew or a phase flash
func _thread_tick() -> void:
	var rel: int = int(g.stats.releases)
	var pl: int = int(g.stats.plates_thrown)
	if thr_rel >= 0 and rel > thr_rel and pl - thr_pl >= 12 and g.t > thr_end + 3.0: thr_due = g.t + 0.7
	thr_rel = rel
	thr_pl = pl
	if pend: thr_due = -1.0             # the next phase opens with its own
	if thr_due < 0.0 or g.t < thr_due: return
	if ph == 1 and g.FV.cage > 0.0:      # not across the rib cage: pink over its red bar hid the blade
		thr_due = -1.0
		return
	if ph == 3 and not gun_q.is_empty() and float(gun_q[0]) > 0.7 and float(gun_q[0]) < 3.8: return
	thr_due = -1.0
	_thread(22, 0.0)

func _p1(T: float, F: Array, ln: int) -> void:
	var r := cycle(T, P1 - 0.45 * ln)
	var cn: int = r[0]
	var cq: float = r[1]
	p1_cq = cq
	gun_q = [cq, P1 - 0.45 * ln]
	if g.fever_on and g.FV.cage > 0.0:      # Fever: one drawing instead of six loose ones, then his two lines to ride
		once("cage", cq, cn, 0.0, _rib_cage)
		once("lane", cq, cn, 3.5, func(): _lane(func(): return at(FACES[1][0], FACES[1][1]), 7, 115.0))
		return
	once("cTL", cq, cn, 0.0, func(): _curtain("TL", 1.0, ln))
	once("cTR", cq, cn, 1.3, func(): _curtain("TR", -1.0, ln))
	once("dart", cq, cn, 2.6, func():
		for k in ["BL", "BR"]:
			if not live(k): continue
			for i in 3:
				st.later(i * 0.09, func():
					if e.dead or pend or not live(k): return
					var m := at(CL[k][2], CL[k][3])
					_aim_to(k, g.aim(m.x, m.y), 0.25)
					g.fire(m.x, m.y, g.aim(m.x, m.y), 165.0, true, 3)))
	once("lane", cq, cn, 3.1, func(): _lane(func(): return at(FACES[1][0], FACES[1][1]), 7, 115.0))
	once("ring", cq, cn, 3.9, func():
		var c: Vector2 = F[1]
		if cn % 2 == 1: _echo_fan(c.x, c.y + 14.0, g.aim(c.x, c.y), 96.0, 5, 0.17)
		else:
			for q in 18: g.fire(c.x, c.y, q * TAU / 18.0, 55.0, false, 0))
	once("egg", cq, cn, 4.6, func():
		for s in [-1.0, 1.0]:
			var c: Vector2 = F[0 if s < 0.0 else 2]
			_egg(c.x, c.y + 14.0, g.aim(c.x, c.y) + s * 0.3, 62.0))

# THE RIB CAGE, Fever only (Dec 23, in place of the bone curtain, darts, ring and eggs). A bone ship closes its own ribs round you.
# Pairs of pink ribs unfold from its upper guns and shut on a line through where you are: hold that line and they pass 15 px either
# side, or trace one outward. Behind them a red bar with one door, 40 px off the line. The pink is thickest round you just before
# the bar arrives, so staying is the dare: a throw there turns it into armour. Shoot both guns off a side and its half is missing.
const RIB := [Vector2(15, 0), Vector2(15, 10), Vector2(18, 20), Vector2(27, 27), Vector2(36, 32), Vector2(46, 35), Vector2(56, 35), Vector2(65, 32), Vector2(72, 26)]
const RIB_V := 92.0
const RIB_GAP := 56.0
var cage_n := 0
func _rib_cage() -> void:
	if thr_hand == null: thr_hand = load("res://scripts/family/helixGunship.gd").new()
	cage_n += 1
	var v: float = RIB_V * (1.0 + float(g.FV.speed) * g.heat)      # one speed for the whole cage: a throw must not bend it
	var axis: float = clampf(g.pos.x, 70.0, 290.0)      # (26-334 was tried, Dec 23: no more grafts, twice the deaths)
	var n := 3 if g.heat < 0.2 else 4
	var door := 1.0 if cage_n % 2 == 0 else -1.0
	var wait := 0.0
	if g.heat >= 0.66:      # very sick: a bar leads as well, its door on the other side
		_rib_bar(axis, v, -door)
		wait = 62.0 / v
	for p in n:
		st.later(wait + p * RIB_GAP / v, func():
			if e.dead or pend or die_t >= 0.0: return
			for sd in [-1.0, 1.0]: _rib(sd, axis, v))
	st.later(wait + ((n - 1) * RIB_GAP + 74.0) / v, func():
		if not (e.dead or pend or die_t >= 0.0): _rib_bar(axis, v, door))

func _rib(sd: float, axis: float, v: float) -> void:
	var k := ("TL" if live("TL") else "BL") if sd < 0.0 else ("TR" if live("TR") else "BR")
	if not live(k): return
	var m := at(CL[k][2], CL[k][3])
	_aim_to(k, PI / 2.0 - sd * 0.3, 0.3)
	var top := at(MOUTH[0], MOUTH[1]).y - 20.0
	var F := {"x": m.x, "y": m.y, "rot": 0.0, "k": 0.05, "at": -1, "t": 0.0, "step": Callable()}
	F.step = func(q, dt):
		q.t += dt
		var u := smooth(q.t / 0.5)
		q.k = maxf(0.05, u)
		q.x = lerpf(m.x, axis + sd * 34.0 * (1.0 - smooth(q.t / 1.8)), u)
		q.y = lerpf(m.y, top, u) + v * q.t
	var last = null
	for i in RIB.size():
		var o := Vector2(RIB[i].x * sd, RIB[i].y)
		var nx: Vector2 = RIB[mini(i + 1, RIB.size() - 1)] - RIB[maxi(i - 1, 0)]
		var b = thr_hand.ink(g, m.x, m.y, PI / 2.0, RIB_V, 0.35 + 0.6 * sin(PI * float(i + 1) / 10.0), atan2(nx.y, nx.x * sd))
		if b == null: continue
		b.fig = F
		b.fr = o.length()
		b.fa = o.angle()
		b.ff = b.face
		b.seq = i
		b.link = last
		last = b

func _rib_bar(axis: float, v: float, door: float) -> void:
	if g.mercy_t > 0.0: return
	var y: float = at(MOUTH[0], MOUTH[1]).y - 20.0
	for i in 12:
		var x := -71.5 + 13.0 * i
		if absf(x - door * 40.0) < 27.0: continue
		var b = g.fire(axis + x, y, PI / 2.0, v / (1.0 + float(g.FV.speed) * g.heat), true, 30)
		if b != null:
			b.face = 0.0
			b.seq = i

func _curtain(k: String, s: float, ln: int) -> void:
	# each upper gun sweeps bands of rice from its own side across the field; a lower gun takes over a dead upper
	# gun's curtain; more bands as the ship loses guns
	var alt := "BL" if k == "TL" else "BR"
	var gk := k if live(k) else (alt if live(alt) else "")
	if gk == "": return
	var nb := 5 + ln
	for band in nb:
		st.later(band * 0.14, func():
			if e.dead or pend or not live(gk): return
			var m := at(CL[gk][2], CL[gk][3])
			var c := PI / 2.0 + s * (0.62 - band * 1.0 / (nb - 1)) + s * 0.1
			_aim_to(gk, c, 0.3)
			for j in 7:
				var rd: bool = band % 2 == 0 and st.sour(j, 7)      # Fever
				g.fire(m.x, m.y, c + (j - 3) * 0.13, 88.0, rd, 3 if rd else 1))

func _p2(T: float, F: Array, ln: int) -> void:
	var r := cycle(T, P2 - 0.9 if ln > 4 else P2)
	var cn: int = r[0]
	var cq: float = r[1]
	gun_q = [cq, P2 - 0.9 if ln > 4 else P2]
	once("vL", cq, cn, 0.0, func(): _volley("AL", 0, ln))
	once("vR", cq, cn, 1.3, func(): _volley("AR", 1, ln))
	once("dart", cq, cn, 2.4, func():
		for i in 3:
			st.later(i * 0.08, func():
				if e.dead or pend: return
				var m := at(MOUTH[0], MOUTH[1])   # where the mouth is now: the hull moves during the burst
				g.fire(m.x, m.y, g.aim(m.x, m.y), 165.0, true, 3)))
	if cq >= 2.8 and cq < 4.0:
		var dir := -1.0 if cn % 2 == 1 else 1.0
		var na := 6 if ln > 4 else 5
		st.every(e, "wheel", 0.16, 0.0, func():
			spin += 0.17 * dir
			var c: Vector2 = F[1]
			for a in na: g.fire(c.x, c.y, a * TAU / na + spin, 72.0, false, 1))
	else: e.d["em_wheel"] = e.tt
	once("lane", cq, cn, 4.1, func(): _lane(func(): return at(MOUTH[0], MOUTH[1]), 6, 120.0))

func _volley(k: String, idx: int, ln: int) -> void:
	# three braking shells from an arm, all bursting on the same beat; the two arms' rings sit half a step apart
	var alt := "AR" if k == "AL" else "AL"
	var gk := k if live(k) else (alt if live(alt) else "")
	if gk == "": return
	var m := at(ARM[gk][2], ARM[gk][3])
	var lean := 0.12 if gk == "AL" else -0.12
	var ws := [-0.6, 0.0, 0.6]
	for j in 3:
		var b = g.fire(m.x, m.y, PI / 2.0 + ws[j] + lean, 130.0, false, 0)
		if b == null: continue
		b.acc = -90.0
		b.mins = 22.0
		shells.append({"b": b, "t": 0.0, "at": 1.0 + 0.14 * (j if gk == "AL" else 2 - j), "n": 12 if ln > 4 else 10, "off": idx * 0.5})
	g.explode(m.x, m.y + 6.0, 0.5)
	kick[gk] = 1.0

func _p3(T: float, F: Array, dt: float) -> void:
	var f: float = e.hp / e.hp0
	var late := f < 0.5
	var last := f < 0.25
	var r := cycle(T, P3 * (0.85 if last else 1.0))
	var cn: int = r[0]
	var cq: float = r[1]
	gun_q = [cq, P3 * (0.85 if last else 1.0)]
	# mirrored spirals from the side faces, turning the other way each cycle
	if cq < 2.2:
		var dir := -1.0 if cn % 2 == 1 else 1.0
		var na := 3 if late else 2
		st.every(e, "sp", 0.13, 0.0, func():
			spin += 0.2 * dir
			for i in [0, 2]:
				var c: Vector2 = F[i]
				var m := -1.0 if i != 0 else 1.0
				for a in na: g.fire(c.x, c.y, a * TAU / na + m * spin + (PI if i != 0 else 0.0), 74.0, false, 1))
	else: e.d["em_sp"] = e.tt
	if last:
		once("orb", cq, cn, 2.3, func():
			var c: Vector2 = F[1]
			for q in 12: g.fire(c.x, c.y, (q + (cn % 2) * 0.5) * TAU / 12.0, 48.0, false, 0))
	# then the centre face throws a double-helix corkscrew at you (three under half health)
	if cq >= 2.5 and cq < 3.7:
		if em.get("ckN", -1) != cn:
			em["ckN"] = cn
			var c0: Vector2 = F[1]
			ck_a = g.aim(c0.x, c0.y)
		st.every(e, "ck", 0.1, 0.0, func():
			var c: Vector2 = F[1]
			for da in ([-0.55, 0.0, 0.55] if late else [0.0]):
				for p0 in [0.0, PI]:
					var b = g.fire(c.x, c.y, ck_a + da, 0.0, false, 1)
					if b != null: b.hx = {"ox": c.x, "oy": c.y, "a": ck_a + da, "d": 0.0, "sp": 100.0, "ph": p0})
	else: e.d["em_ck"] = e.tt
	once("dart", cq, cn, 3.95, func():
		for i in 5:
			st.later(i * 0.07, func():
				if e.dead or die_t >= 0.0: return
				var m := at(MOUTH[0], MOUTH[1])
				g.fire(m.x, m.y, g.aim(m.x, m.y), 165.0, true, 3)))
	once("lane", cq, cn, 4.5, func(): _lane(func(): return at(MOUTH[0], MOUTH[1]), 7, 120.0))
	if g.rng.randf() < dt * (2.0 + 8.0 * (1.0 - f)):
		var c: Vector2 = F[g.rng.randi() % 3]
		g.spark(c.x, c.y, 2, Color8(255, 170, 56), 80.0)

# ---------------------------------------------------------------- shared bio shots

func _lane(src: Callable, n: int, spd: float) -> void:
	# two lines of pink rice aimed to pass about 12 px either side of where you are when it starts:
	# holding still between them grazes (and grafts) every shot
	if g.fever_on and g.t < thr_end: return      # one line at a time
	var p0: Vector2 = src.call()
	var d := maxf(60.0, p0.distance_to(g.pos))
	var off := atan2(12.0, d)
	var a: float = g.aim(p0.x, p0.y)
	for k in n:
		st.later(k * 0.09, func():
			if e.dead or pend or die_t >= 0.0: return
			var p: Vector2 = src.call()
			for s in [-1.0, 1.0]: g.fire(p.x, p.y, a + s * off, spd, false, 1))

func _egg(x: float, y: float, a: float, spd: float) -> void:
	# a pink orb that pops after 1.4 s into a fixed 5-rice fan along its launch heading
	var b = g.fire(x, y, a, spd, false, 2)
	if b == null: return
	b.r = 6.0
	b.pop = 1.4
	b.on_pop = func(q):
		for k in [-1.0, -0.5, 0.0, 0.5, 1.0]: g.fire(q.x, q.y, a + k * 0.5, 112.0, false, 1)
		g.spark(q.x, q.y, 6, Color8(255, 156, 200), 90.0)

func _echo_fan(x: float, y: float, a: float, spd: float, n: int, spread: float) -> void:
	# a pink fan, then the same lanes again 0.8 s behind it (the HTML's hollow ghosts that turn solid)
	for i in n:
		var aa := a + (i - (n - 1) / 2.0) * spread
		g.fire(x, y, aa, spd, false, 0)
		st.later(0.8, func():
			if not e.dead and not pend and die_t < 0.0: g.fire(x, y, aa, spd, false, 0))

# ---------------------------------------------------------------- the staged death

func _die(_e) -> void:
	# it comes apart over DEATH_LEN seconds before it is gone
	e.dead = false
	e.dying = true
	e.d.bar = 0.0
	die_t = 0.0
	if flow:                                # the stage goes on while it comes apart
		g.bg.rush = 0.0
		g.boss = null
		st.hold_timeline = false
		st.pop_quiet = 0.0
	if g.menus != null and g.menus.bounties != null: g.menus.bounties.note_ossuary_down(g, fight_t)
	g.clear_shots()
	shells.clear()
	g.shake = maxf(g.shake, 0.6)
	g.sfx.play("bio_groan", 1.0, 0.0, 1.0, 2500)
	g.sfx.duck(0.3, 2.0)
	while pl_n < PLATES.size():
		_plate_off(pl_n, 1.8)
		pl_n += 1
	if g.blasts.on: g.blasts.fall(e, DEATH_LEN)      # the blasts close in on its core (scripts/blasts.gd, any boss)

func _dying(dt: float) -> void:
	die_t += dt
	var u := clampf(die_t / DEATH_LEN, 0.0, 1.0)
	e.y += 42.0 * u * u * dt
	g.dim = maxf(0.0, g.dim - dt * 0.12)
	if die_t < 1.0 and g.rng.randf() < dt * 12.0:
		var p := at(g.rng.randf_range(60, 182), g.rng.randf_range(80, 260))
		g.part(p.x, p.y, g.rng.randf_range(-10, 10), g.rng.randf_range(-50, -20), 0.5, 5.0, "fire", Color8(255, 154, 60))
	# the blasts walk across the hull
	var i := int(floor((die_t - 0.25) / 0.15))
	if not g.blasts.on and i >= 0 and i < WALK.size() and walk_i != i:
		walk_i = i
		var w := at(WALK[i][0], WALK[i][1])
		g.explode(w.x, w.y, 1.8 if i % 3 == 2 else 1.3)
		g.chips(w.x, w.y, 6, 180.0)
	# the shoulders and the keel shear off
	for s in SHEAR:
		if die_t >= s.at and not shear.has(s.k):
			g.sfx.play("bio_shear", 1.0, 0.04, 1.0, 250)
			shear[s.k] = {"t0": die_t, "vx": s.vx, "dx": 0.0, "dy": 0.0}
			var cu := 0.0
			var cv := 0.0
			for q in s.P:
				cu += q[0]; cv += q[1]
			var c := at(cu / s.P.size(), cv / s.P.size())
			g.explode(c.x, c.y, 2.0)
			if not g.blasts.on: g.chips(c.x, c.y, 20, 260.0)
			g.spark(c.x, c.y, 16, Color8(255, 204, 110), 240.0)
	for k in shear:
		var q: Dictionary = shear[k]
		var a: float = die_t - q.t0
		q.dx = q.vx * a
		q.dy = -14.0 * a + 120.0 * a * a
	# critical (HTML staged death): white pulses, faster and faster, sparks drawn into the core
	if die_t >= DEATH_LEN - 0.7 and die_t < DEATH_LEN:
		g.crit_sparks(e.x, e.y, dt)
		var cv := (die_t - (DEATH_LEN - 0.7)) / 0.7
		crit_next -= dt
		if crit_next <= 0.0:
			crit_next = 0.16 * (1.0 - cv) + 0.035
			g.flash = maxf(g.flash, 0.12)
	if die_t >= DEATH_LEN:
		# a full white flash, a big blast and a shake; the stage goes on
		g.death_ring(e.x, e.y)
		g.spark(e.x, e.y, 40, Color.WHITE, 320.0)
		g.spark(e.x, e.y, 30, Color8(0xff, 0x9a, 0xc0), 240.0)
		e.dying = false
		e.dead = true
		var bare: bool = g.shots.is_empty() or flow      # flow: the sky was cleared when it broke; the new wave keeps its shots
		if not flow: g.clear_shots()
		if bare and g.blasts.on: g.flash = 0.35      # nothing to wipe: the hull burns white, not the whole screen
		g.bg.wreck_start(e.x, e.y)       # its burnt hull sinks toward the planet; the eclipse follows
		if g.blasts.on:
			g.sfx.play("sx_guardian_death", 1.05, 0.0, 1.0, 4000)
			g.sfx.duck(0.15, 2.8)
			g.rumble(1.0, 1.0, 0.9)
			g.blasts.finale(e)
		else:
			for p in [[60, 110], [182, 110], [121, 230]]:
				var c := at(p[0], p[1])
				g.explode(c.x, c.y, 2.4)
			g.explode(e.x, e.y + 10.0, 3.0)
		g.shake = maxf(g.shake, 1.2)
		if not flow: g.hold("boss")
		g.dim = 0.0
		if not flow: g.boss = null
		g.drop_medals(e.x, e.y, 22, 170.0)   # the bounty: 22 medals burst from the wreck
		if g.slice:                       # the short test build ends here, with the real victory
			st.over = true
			g.start_victory(e.x, e.y, fight_t)
			return
		if not flow: st.hold_timeline = false
		# the wreck spills two slow rings of pink seeds, the popcorn holds off, then pods drop in a V
		var x: float = e.x
		var y: float = e.y + 20.0
		for r in ([[0.6, 20, 62.0, 0.0], [1.4, 24, 74.0, 0.5]] if not flow else []):
			st.later(r[0], func():
				for q in r[1]: g.fire(x, y, PI / 2.0 + (q + r[3]) * TAU / r[1], r[2], false, 0))
		if not flow:
			st.pop_quiet = maxf(st.pop_quiet, 3.2)
			st.later(2.2, func(): st.pod_form("v", 7))
		# the falling pieces still tumble for a moment: hand them to a stand-in that only draws them
		if not falls.is_empty() or not plate_falls.is_empty():
			var ghost = g.new_foe(KP + "bio_b4", e.x, e.y, 1.0, 0)
			ghost.touch = false
			ghost.invuln = true
			ghost.boxes = []
			ghost.upd = func(q, d2):
				_fx(d2)
				if falls.is_empty() and plate_falls.is_empty(): q.gone = true
			ghost.drw = func(_q): _draw_falls()

# a gun's drawn turn: shot angle a (0 right, PI/2 down) as clockwise degrees from down, held for a moment
func _aim_to(k: String, a: float, hold: float) -> void:
	if not yaw.has(k): return
	yaw_to[k] = clampf(wrapf(a - PI / 2.0, -PI, PI), -PI / 4.0, PI / 4.0)
	yaw_hold[k] = hold

func _turn(dt: float) -> void:
	if old_oss: return
	# an upper gun swings to its curtain's first angle 0.35 s before the sweep, so the shots leave along it and the
	# swing is the warning (it used to start turning only as it fired: 41 deg behind on the first band)
	if ph == 1 and not pend:
		var per: float = P1 - 0.45 * lost.size()
		var first: bool = e.tt < 1.0
		for q in [["TL", "BL", 1.0, (first and e.tt > 0.65) or (not first and p1_cq > per - 0.35)], ["TR", "BR", -1.0, not first and p1_cq > 0.95 and p1_cq < 1.3]]:
			if not q[3]: continue
			var gk: String = q[0] if live(q[0]) else q[1]
			if live(gk): _aim_to(gk, PI / 2.0 + float(q[2]) * 0.72, 0.4)
	for k in yaw:
		if not live(k): continue
		# the lower pair tracks the ship for 0.6 s before its darts (P1 cycle 2.0-2.6 s) and through the burst
		if ph == 1 and (k == "BL" or k == "BR") and p1_cq >= 2.0 and p1_cq < 2.9 and not pend:
			var m := at(CL[k][2], CL[k][3])
			_aim_to(k, g.aim(m.x, m.y), 0.15)
		yaw_hold[k] = maxf(0.0, yaw_hold[k] - dt)
		var want: float = yaw_to[k] if yaw_hold[k] > 0.0 else 0.0
		yaw[k] = move_toward(yaw[k], want, 3.2 * dt)
	for k in kick: kick[k] = maxf(0.0, kick[k] - dt * 4.0)

func _yaw_frame(k: String) -> int:
	return clampi(int(round(rad_to_deg(yaw[k]) / 15.0)) + 3, 0, 6)

# ---------------------------------------------------------------- drawing

func _hull(off: Vector2) -> void:
	var c := Vector2(e.x, e.y) + off
	var layered: bool = pl_n > 0 or die_t >= 0.0
	var bare := _swaying()          # the hull without its hair, cloth and charms: _sway_draw puts them back, moving
	if not layered:
		if bare: g._spr("bio_sw_dmg" if ph == 3 else "bio_sw_b4", c)
		else: g._spr(KP + "bio_os_dmg" if ph == 3 else KP + "bio_b4", c)
		return
	g._spr(KP + "bio_os_F", c)
	_tissue(c)
	if bare: g._spr("bio_sw_osd_B" if ph == 3 else "bio_sw_os_B", c)
	else: g._spr(KP + "bio_osd_B" if ph == 3 else KP + "bio_os_B", c)
	for i in range(pl_n, PLATES.size()): g._spr((KP + "bio_osd_" if ph == 3 else KP + "bio_os_") + PLATES[i][0], c)

# Living Battlefield (#17): the bared wine muscle is alive. Slow pressure (bands climbing its columns, three
# swells breathing out of step) as shading over the flesh layer only, under the hull and the plates still on it;
# no glow, no geometry, nothing the fight reads (tools/godot/ossuary_tissue.py; --noosstissue for the old look)
const TISSUE_N := 16
const TISSUE_LOOP := 3.2
var tissue_on := not OS.get_cmdline_user_args().has("--noosstissue")
func _tissue(c: Vector2) -> void:
	if not tissue_on or not g.tex.has(KP + "bio_os_tissue_00"): return
	var u: float = fposmod(clock / TISSUE_LOOP, 1.0) * TISSUE_N
	var k := int(floor(u))
	var fr: float = u - k
	g._spr(KP + "bio_os_tissue_%02d" % k, c, 1.0, Color(1, 1, 1, 1.0 - fr))
	g._spr(KP + "bio_os_tissue_%02d" % ((k + 1) % TISSUE_N), c, 1.0, Color(1, 1, 1, fr))

# Pat note 24 (Dec 19, "Just try the Ossuary only. We'll test effects on that for now"): damage you can see. Its
# own plate seams turn to ember cracks that spread along the seam network as it takes damage through phases 1
# and 2 (12 baked steps, tools/godot/seam_damage.py), crossfading step to step and breathing a little; phase 3
# keeps its own burnt hull and glow cracks. Never shrinks back: the hull only cracks further.
const SEAM_N := 12
var seam_f := 0.0
func _seams(c: Vector2) -> void:
	if ph < 1 or ph > 2 or die_t >= 0.0 or pl_n > 0: return
	var bar: float = clampf(e.d.get("bar", 1.0), 0.0, 1.0)
	seam_f = maxf(seam_f, (1.0 - bar) * 0.5 + (0.5 if ph == 2 else 0.0))
	var u: float = seam_f * SEAM_N
	var k := int(floor(u)) - 1
	var fr: float = u - floor(u)
	var br: float = 0.88 + 0.12 * sin(clock * 3.3)
	if k >= 0: g._spr(KP + "bio_os_seam_%02d" % mini(k, SEAM_N - 1), c, 1.0, Color(1, 1, 1, br))
	if k + 1 < SEAM_N and fr > 0.0: g._spr(KP + "bio_os_seam_%02d" % (k + 1), c, 1.0, Color(1, 1, 1, br * fr))

# Sway (director item 2, #17): Codex's loose hair, cloth and charms hang from fixed roots and answer the hull's own
# motion. Each is a two-link pendulum with its own weight: the middle lags the hull, the tip lags the middle, both
# swing past and settle. Drawn as rows of the painted piece slid sideways by whole art pixels, so nothing is rotated or
# resampled and the root row never leaves its mount. Looks only: no dice, no hit areas. The death uses the baked hull
# (it is cut into falling pieces) and swaps in under the white flash. --noosssway = before.
# key: [root row, last row, left, right, reach px, stiffness, damping, drift px, drift rate, drift phase]
const SWAY := {
	"cloth_left": [144, 197, 70, 82, 7.0, 30.0, 3.4, 1.7, 1.15, 0.0],
	"cloth_right": [144, 196, 169, 181, 7.0, 27.0, 3.2, 1.7, 1.02, 2.1],
	"trinket_left": [98, 161, 71, 81, 6.0, 52.0, 2.0, 0.9, 1.7, 1.0],
	"trinket_right": [98, 199, 166, 181, 7.0, 40.0, 1.8, 1.0, 1.45, 3.6],
	"hair_left": [98, 184, 103, 126, 4.0, 22.0, 4.2, 1.2, 0.85, 0.6],
	"hair_right": [98, 184, 126, 149, 4.0, 20.0, 4.0, 1.2, 0.78, 2.9],
}
var sway_on := not OS.get_cmdline_user_args().has("--noosssway")
var sway := {}                   # key -> [middle, its speed, tip, its speed], px at full length
var sway_vx := 0.0               # the hull's sideways speed, smoothed so the damage shudder does not rattle them
var sway_x := 1.0e9

func _swaying() -> bool:
	return sway_on and not old_oss and die_t < 0.0

func _sway_tick(dt: float) -> void:
	if not _swaying() or dt <= 0.0: return
	if sway_x > 1.0e8: sway_x = e.x
	var v: float = clampf((e.x - sway_x) / dt, -160.0, 160.0)
	sway_x = e.x
	sway_vx += (v - sway_vx) * minf(1.0, dt * 9.0)
	for k in SWAY:
		var p: Array = SWAY[k]
		if not sway.has(k): sway[k] = [0.0, 0.0, 0.0, 0.0]
		var q: Array = sway[k]
		var rest: float = clampf(-sway_vx * 0.11, -1.0, 1.0) * p[4] + sin(clock * p[8] + p[9]) * p[7]
		q[1] += ((rest - q[0]) * p[5] - q[1] * p[6]) * dt
		q[0] += q[1] * dt
		q[3] += ((q[0] - q[2]) * p[5] * 1.5 - q[3] * p[6] * 1.1) * dt
		q[2] += q[3] * dt

func _sway_draw(c: Vector2) -> void:
	var tl := Vector2(round(c.x - 121.0), round(c.y - 165.5))
	for k in SWAY:
		var p: Array = SWAY[k]
		var q: Array = sway.get(k, [0.0, 0.0, 0.0, 0.0])
		var t2: Texture2D = g.lt("bio_sw_" + k)
		if t2 == null: continue
		var w: float = p[3] - p[2] + 1
		var ln: float = p[1] - p[0]
		var a: int = p[0]
		var off := 0.0
		for y in range(int(p[0]), int(p[1]) + 2):
			var u: float = (y - p[0]) / ln
			var o: float = round(clampf(u * u * (q[0] * 1.35 * (1.0 - u) + q[2] * u) + u * (1.0 - u) * q[0] * 0.6, -p[4] - 3.0, p[4] + 3.0))
			if y <= int(p[1]) and o == off: continue
			if y > a: g.draw_texture_rect_region(t2, Rect2(tl + Vector2(p[2] + off, a), Vector2(w, y - a)), Rect2(p[2], a, w, y - a))
			a = y
			off = o

# Embers (Pat's note Dec 21 7:29 PM, approved 7:45 PM): a socket whose gun is gone is a churning molten pool that
# drips. Looks only: own dice, under the
# ship and every bullet, dim and short-lived so a drip never reads as a shot. --oldembers = before.
const EMBER_N := 8
const DRIP := [Color8(255, 214, 158), Color8(255, 164, 84), Color8(250, 112, 36), Color8(216, 68, 18), Color8(130, 30, 12)]
var embers_on := not OS.get_cmdline_user_args().has("--oldembers")
var drips: Array = []            # [x, y, vx, vy, age, life, size, cling]: a bead swells on the rim, lets go and falls
var drip_t := {}
var lost_t := {}                 # when each gun went: its molten core crusts over and cools (Pat, Dec 22 5:41 PM)
const COOL_WAIT := 1.5
const COOL_LEN := 9.0
func _cold(k: String) -> float:      # 0 molten .. 1 a cinder
	return clampf((clock - float(lost_t.get(k, clock)) - COOL_WAIT) / COOL_LEN, 0.0, 1.0)

var erng := RandomNumberGenerator.new()

func _flip(key: String, c: Vector2, rate: float, a: float) -> void:
	var u: float = fposmod(clock * rate, float(EMBER_N))
	var k := int(u)
	g._spr(key + "%02d" % k, c, 1.0, Color(1, 1, 1, a))
	g._spr(key + "%02d" % ((k + 1) % EMBER_N), c, 1.0, Color(1, 1, 1, a * (u - k)))

func _ember_socks() -> void:
	for k in lost:
		var s := at(SOCK[k][0], SOCK[k][1])
		var fl: float = 0.8 + 0.12 * sin(clock * 7.0 + s.x) + 0.08 * sin(clock * 17.0 + s.y)
		var cold := _cold(k)
		var hot := pow(1.0 - cold, 1.4)
		if hot > 0.02:
			g.glow(s, 25.0, Color(1.0, 0.28, 0.07, 0.30 * fl * hot))
			g.glow(s, 16.0, Color(1.0, 0.40, 0.10, 0.42 * fl * hot))
		var u := cold * 5.0
		var lv := int(u)
		var rate := lerpf(7.0, 1.2, minf(1.0, cold * 1.6))
		_flip("bio_os_molten_" if lv == 0 else "bio_os_cool%d_" % lv, s, rate, 1.0)
		if u > lv: _flip("bio_os_cool%d_" % (lv + 1), s, rate, u - lv)
		if hot > 0.02: g.glow(s + Vector2(0, 1), 5.0, Color(1.0, 0.74, 0.44, 0.60 * fl * hot * hot))
	for q in drips:
		var u: float = q[4] / q[5]
		var col: Color = DRIP[mini(DRIP.size() - 1, int(u * DRIP.size()))]
		var p := Vector2(round(q[0]), round(q[1]))
		if q[7] > 0.0:
			g.draw_rect(Rect2(p, Vector2(2, 2)), col)
			continue
		var ln: float = clampf(round(q[3] * 0.06), 2.0, 8.0)
		g.draw_rect(Rect2(p - Vector2(0, ln + 1), Vector2(1, ln + 1)), Color(DRIP[mini(DRIP.size() - 1, int(u * DRIP.size()) + 1)], 0.75 * (1.0 - u)))
		if q[6] > 1.0: g.glow(p + Vector2(1, 1), 3.5, Color(1.0, 0.4, 0.1, 0.35 * (1.0 - u)))
		g.draw_rect(Rect2(p, Vector2(q[6], q[6])), Color(col, minf(1.0, (1.0 - u) * 2.5)))

func _tick_drips(dt: float) -> void:
	if not embers_on or old_oss: return
	for k in lost:
		drip_t[k] = float(drip_t.get(k, 0.0)) - dt
		if drip_t[k] > 0.0: continue
		var cold := _cold(k)
		drip_t[k] = erng.randf_range(0.05, 0.16) * (1.0 + 9.0 * cold)      # fewer as it crusts, then none
		if cold > 0.45: continue
		var s := at(SOCK[k][0], SOCK[k][1])
		var ox := erng.randf_range(-7.0, 7.0)
		drips.append([s.x + ox, s.y + sqrt(maxf(0.0, 110.0 - ox * ox)), erng.randf_range(-7.0, 7.0), 8.0, 0.0,
			erng.randf_range(0.7, 1.25), 2.0 if erng.randf() < 0.65 else 1.0, erng.randf_range(0.05, 0.22)])
	for q in drips:
		if q[7] > 0.0:
			q[7] -= dt
			continue
		q[4] += dt
		q[3] += 210.0 * dt
		q[0] += q[2] * dt
		q[1] += q[3] * dt
	drips = drips.filter(func(q): return q[4] < q[5])

func _draw(_e) -> void:
	var c := Vector2(e.x, e.y)
	# the engines behind its shoulders: long plumes coming in, a steady wash while it fights
	var thr := 1.0 - 0.6 * smooth((ent - 3.2) / 2.2) if phase == "enter" else (0.2 if die_t >= 0.0 else 0.35)
	for en in ENG:
		var p := at(en[0], en[1])
		for i in 6:
			var r := (20.0 - i * 2.6) * (0.7 + 0.3 * thr) + 3.0 * sin(clock * 11.0 + en[0] + i)
			if r > 1.0: g.glow(p - Vector2(0, i * 16.0 * thr), r * 0.6, Color(0.75, 0.67, 1.0, 0.45 * (1.0 - i / 6.0) * (0.5 + thr) * 0.6))
	# the hull, with any piece sheared off at death cut out of it and drawn falling away on its own
	g.foe_mod = g.hit_mod(e, true)      # phase 3, when the hull itself is the target: softer, it fills the screen
	_hull(Vector2.ZERO)
	g.foe_mod = Color.WHITE
	_seams(c)
	if _swaying(): _sway_draw(c)
	for s in SHEAR:
		if not old_oss or not shear.has(s.k): continue   # the hull stays whole as it dies: blasts, chips and smoke carry it (Pat Dec 21 8:50 PM)
		var q: Dictionary = shear[s.k]
		var hk := KP + "bio_osd_B" if g.tex.has(KP + "bio_osd_B") else KP + "bio_b4"
		g.spr_poly(hk, c, s.P, Vector2.ZERO, Color8(58, 13, 22))      # the raw wine wound left behind
		var cu := 0.0
		var cv := 0.0
		for pp in s.P:
			cu += pp[0]; cv += pp[1]
		g.glow(at(cu / s.P.size(), cv / s.P.size()), 14.0 + 3.0 * sin(clock * 17.0), Color(1.0, 0.55, 0.2, 0.6))
		var al := clampf(1.6 - (die_t - q.t0), 0.0, 1.0)
		if al > 0.0:
			g.spr_poly(KP + "bio_os_F", c, s.P, Vector2(q.dx, q.dy), Color(1, 1, 1, al))
			g.spr_poly(hk, c, s.P, Vector2(q.dx, q.dy), Color(1, 1, 1, al))
	for k in ["TL", "BL", "TR", "BR", "AL", "AR"]:
		if lost.has(k): continue
		var o = by.get(k)
		var mod: Color = Color.WHITE if o == null or o.dead else g.hit_mod(o)
		if not old_oss and yaw.has(k) and g.tex.has("bio_os_%s_y3" % k):
			g._spr("bio_os_%s_y%d" % [k, _yaw_frame(k)], at(SOCK[k][0], SOCK[k][1]), 1.0, mod)
		elif not old_oss and kick.has(k) and kick[k] > 0.0:
			# the arm kicks back along its barrel (pivot to muzzle), whole pixels, then settles
			var ax := Vector2(ARM[k][2] - SOCK[k][0], ARM[k][3] - SOCK[k][1]).normalized()
			var off: Vector2 = (-ax * 3.0 * float(kick[k])).round()
			g._spr(KP + "bio_b4_" + k, c + off, 1.0, mod)
		else:
			g._spr(KP + "bio_b4_" + k, c, 1.0, mod)
	var gl := (1.3 + 0.5 * sin(clock * 4.0)) * 0.6
	g._spr(KP + "bio_b4_glow", c, 1.0, Color(1, 1, 1, minf(1.0, gl)))
	if ph == 3 and die_t < 0.0 and (old_oss or not embers_on):   # the flat peach seam glow is out (Pat: "replace it or remove it entirely")
		var hurt: float = 1.0 - maxf(0.0, e.hp) / e.hp0
		g._spr(KP + "bio_os_dmg_glow", c, 1.0, Color(1, 1, 1, minf(1.0, 0.6 + 0.25 * sin(clock * 3.1) + 0.4 * hurt)))
	# a weakened part glows hot from inside; a lost part's socket is an open amber wound
	for o in by.values():
		if o.dead: continue
		var f: float = o.hp / o.hp0
		if f < 0.6: g.glow(Vector2(o.x, o.y), (10.0 + 16.0 * (0.6 - f)) * 0.6, Color(1.0, 0.55, 0.2, 0.3 + 0.9 * (0.6 - f)))
	if embers_on and not old_oss: _ember_socks()
	else: for k in lost:
		var s := at(SOCK[k][0], SOCK[k][1])
		var A := 1.4 if k[0] == "A" else 1.0
		g.glow(s, 12.0 * A, Color(1.0, 0.47, 0.16, 0.22))
		g.glow(s, 7.0 * A, Color8(120, 20, 36, 140))
		g.glow(s, (3.5 + 1.0 * sin(clock * 9.0 + s.x)) * A, Color(1.0, 0.63, 0.27, 0.9))
	var mo := at(MOUTH[0], MOUTH[1])
	if old_oss: g.glow(mo, (16.0 if ph == 3 else 10.0) + 2.0 * sin(clock * 12.0), Color(1.0, 0.6, 0.2, 0.55 if ph == 3 else 0.4))
	else:
		# a pinpoint of light in the chin core, breathing with a quick shimmer; hotter in phase 3 (Pat's note Dec 21 8:15 PM)
		var li: float = (0.85 if ph == 3 else 0.62) + 0.15 * sin(clock * 3.0) + 0.05 * sin(clock * 23.0)
		g._spr("bio_os_pin_halo", mo, 1.0, Color(1, 1, 1, clampf(li, 0.0, 1.0)))
		g._spr("bio_os_pin", mo)
	if ph == 3 and die_t < 0.0 and old_oss:   # the orange discs on the hurt faces are out (Pat's note Dec 21 8:21 PM)
		var hf: float = 1.0 - maxf(0.0, e.hp) / e.hp0
		for fc in FACES:
			g.glow(at(fc[0], fc[1] + 2), (6.0 + 7.0 * hf) * 0.9, Color(1.0, 0.55, 0.2, 0.25 + 0.5 * hf))
	# the critical moment: it flashes white faster and faster before it goes
	if die_t >= 2.2:
		var rate := 6.0 + 30.0 * (die_t - 2.2)
		if int(die_t * rate) % 2 == 0: g._spr(KP + "bio_b4", c, 1.0, Color(2.0, 2.0, 2.0, 0.5))
	if g.tell_on: _tells()
	_draw_falls()

# the amber before it fires (game.gd tell), from the fight's own cycle: only the two arm cannons and the chin core, for the middle face
# and the mouth. The four gun clusters and the side faces stay dark (Pat, Dec 22 5:07 PM)
var gun_q: Array = []                  # [where the cycle is, how long it is]
func _tells() -> void:
	if ph < 1 or pend or die_t >= 0.0 or phase != "fight" or e.tt <= 0.0: return
	var first: bool = e.tt < 1.0
	var K := func(when: float, hold: float) -> float:
		if first: return smooth(1.0 - (1.0 - e.tt) / g.TELL_T) if when == 0.0 else 0.0
		return g.tell_k(gun_q[0], when, hold, gun_q[1]) if not gun_q.is_empty() else 0.0
	var gun := func(k: String, alt: String) -> String: return k if live(k) else (alt if live(alt) else "")
	var core := 0.0
	if ph == 1:
		core = maxf(K.call(3.1, 0.55), K.call(3.9, 0.0))
	elif ph == 2:
		for q in [["AL", "AR", 0.0], ["AR", "AL", 1.3]]:
			var gk: String = gun.call(q[0], q[1])
			if gk != "": g.tell(at(ARM[gk][2], ARM[gk][3]), K.call(q[2], 0.0), 17.0)
		core = maxf(K.call(2.4, 0.2), maxf(K.call(2.8, 1.2), K.call(4.1, 0.5)))
	else:
		core = maxf(K.call(2.5, 1.2), maxf(K.call(3.95, 0.3), K.call(4.5, 0.6)))
	g.tell(at(MOUTH[0], MOUTH[1]), core, 15.0)

func _draw_falls() -> void:
	for q in plate_falls:
		g._spr(q.key, Vector2(round(q.x), round(q.y)), 1.0, Color(1, 1, 1, minf(1.0, q.life / 1.1 * 2.5)))
	for q in falls:
		var n: int = posmod(int(round(q.fr * q.n / 8.0)), q.n)      # the cannons turn in 32 steps (tools/godot/ossuary_spin.py), the little guns in 8
		g._spr(q.key + str(n), Vector2(round(q.x), round(q.y)), 1.0, Color(1, 1, 1, minf(1.0, q.life / q.max * 3.0)))
