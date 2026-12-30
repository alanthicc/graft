extends RefCounted
# The OSSUARY as High Orbit's mid-boss (ported from 11a7-ossuary.js, startOssuaryMid: parts and faces at 60% health,
# it holds the stage clock while it fights). A bone warship 242 x 331.
# It is an enemy in the stream (Pat, Dec 23: "ditching the mid bosses halting the stage ... it should show up as part of the flow"): no
# alarm, card, bar, dimming, phase flash or silence after. It comes in fast over the last wave, squads keep crossing, the next wave enters
# as it burns. Three phases, each a storm of its own (ossuaryStorm.gd):
#  1 its four gun clusters are the parts to break. 2 its two cannon arms. 3 its faces are the target (painted damaged hull); two flesh
#    plates blow off at 50% and 20%.
# A broken part tumbles away down the screen and leaves an amber wound.
# Death: the plates go, blasts walk across the hull, it sinks, then a big blast and a shake (a mid-boss death is one of the two places
# shake is allowed) and its burnt hull sinks toward the planet (bg.gd wreck_start).

const HP := {"cl": 95.0, "arm": 200.0, "face": 600.0}
# Ossuary restart v01 (Codex, lab e55322e4 runtime/rig.json; Pat Dec 21 7:10 PM "Fit it"): the new art puts its
# guns, faces, mouth, plates and engines elsewhere, so every point the fight reads moved with it. Timing, angles, HP
# and hit radii are unchanged.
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
const P1 := 5.6                       # s from one glide to the next, by phase
const P2 := 5.6
const P3 := 6.0
const ENTER := 2.6
const DEATH_LEN := 2.9
const LEAVE_AT := 90.0                  # s from her arrival: she leaves (Pat, Dec 29); no time bonus, no gold line, the kill or nothing
const HPK := 0.52   # no pauses between its phases any more, so each storm gets its time

var CL: Dictionary = NEW.CL
var ARM: Dictionary = NEW.ARM
var FACES: Array = NEW.FACES
var MOUTH: Array = NEW.MOUTH
var FALL: Dictionary = NEW.FALL
var SOCK: Dictionary = NEW.SOCK
var SHEAR: Array = NEW.SHEAR
var WALK: Array = NEW.WALK
var PLATES: Array = NEW.PLATES
var ENG: Array = NEW.ENG
var CORE: Array = NEW.CORE
var storm = null                       # family/ossuaryStorm.gd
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
var anch_key := -1
var anch_next := 1   # next anchor index in the phase sequence (centre loom is phase 1's anchor 0)
var shud := 0.0
var pend := false
var by := {}
var lost: Array = []
var falls: Array = []
var pl_n := 0
var child_max := 0.0
var die_t := -1.0
var crit_next := 0.0
var walk_i := -1
var shear := {}
# turning guns (restart v01, Pat Dec 21 via ChatGPT: "rotate if their attacks justify it"; contract #17 7932595828):
# the four clusters turn through Codex's 7 yaw poses (-45..+45 deg in 15, clockwise, y3 = straight down). Shots, timing and
# angles are untouched; only the drawing turns. The arms brace and kick back on each volley instead.
var yaw := {"TL": 0.0, "TR": 0.0, "BL": 0.0, "BR": 0.0}
var yaw_to := {"TL": 0.0, "TR": 0.0, "BL": 0.0, "BR": 0.0}
var yaw_hold := {"TL": 0.0, "TR": 0.0, "BL": 0.0, "BR": 0.0}
var kick := {"AL": 0.0, "AR": 0.0}

func spawn(stage, _a: Array) -> void:
	st = stage
	g = stage.g
	g.bg.rush = 0.8                     # it runs alongside; nothing slows down for it
	st.hold_timeline = true
	e = g.new_foe("bio_b4", 180.0, -240.0, 1.0, 20000)
	e.big = true
	e.touch = false
	e.invuln = true
	e.d = {"name": "OSSUARY", "bar": 1.0, "os": self}
	e.upd = _update
	e.drw = _draw
	e.on_die = _die
	if g.shot_f != null: e.d["dbg"] = func(): return "%d,%s,%d,%d,%d,%d" % [ph, "".join(lost.map(func(k): return "-" + k)), _yaw_frame("TL"), _yaw_frame("TR"), _yaw_frame("BL"), _yaw_frame("BR")]   # test only
	g.boss = e
	storm = load("res://scripts/family/ossuaryStorm.gd").new()
	storm.setup(self)
	e.d["bare"] = true                  # no name card, no bar: it is an enemy in the stream, not an appointment
	st.later(1.1, func(): g.radio.say("ossuary", 6.0))
	_phase(1)

# a point of the level ship, where it is now: on a banked hull it has moved, so shots, sockets and hit areas stay on what you see
func at(u: float, v: float) -> Vector2:
	return Vector2(e.x - 121.0 + u + _slide(u, v), e.y - 165.5 + v)

# THE BANK (Pat, Dec 26: "I want the Ossuary banking done right"). She is a great weight: she rolls first and then goes, and is
# level again as she arrives ("maybe it needs to move slower? it transitions weird from side to side and centered again"). The
# whole hull is drawn through one tilt map a pose (tools/godot/ossuary_bank.py), one a degree, 20 each way, so bone, muscle, damage and
# faces turn as one body; guns, sockets and arms are solid and slide with their mounts.
var BANK: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://data/ossuary_bank.json"))
const LEAN_MAX := 22.0                 # degrees, and poses: one is one
static var bank_mesh := {}
var pose := 0                          # the step drawn now, below 0 to the left
var lean := 0.0
var lean_v := 0.0
var base := Vector2(180.0, 150.0)      # where she is without the shudder and the knocks: the path alone
var base_v := Vector2.ZERO
var glide := 0.0                       # the roll the path asks for now, -1 to 1
var path_t := 0.0                      # its own clock: Fever hurries her guns, never her mass
var push := 0.0                        # her engines, -1 to 1: the far side burns to shove her off, then the near side to stop her
var push_s := 0.0
var arm_lean := 0.0                    # the cannon arms hang behind the roll

func _bank_tick(dt: float) -> void:
	if dt <= 0.0: return
	var want: float = (glide * LEAN_MAX + 1.4 * sin(clock * 0.8)) if phase == "fight" else 0.0      # never quite still
	if die_t >= 0.0: want = signf(lean if absf(lean) > 0.5 else 1.0) * 16.0      # dying she rolls on the way she was leaning: a dead weight
	var W0 := 4.0 if die_t < 0.0 else 1.3                    # critically damped: it eases in and out and never swings past
	lean_v += ((want - lean) * W0 * W0 - lean_v * 2.0 * W0) * dt
	lean += lean_v * dt
	if absf(lean - pose) > 0.55: pose = clampi(int(round(lean)), -20, 20)
	arm_lean += (lean - arm_lean) * minf(1.0, dt * 3.5)
	arm_lean = clampf(arm_lean, lean - 3.0, lean + 3.0)
	push_s += (push - push_s) * minf(1.0, dt * 5.0)

func _mount(u: float, v: float) -> String:
	if v > 205.0: return "AL" if u < 82.0 else ("AR" if u > 170.0 else "")
	for k in CL:
		if absf(u - SOCK[k][0]) < 26.0 and absf(v - SOCK[k][1]) < 26.0: return k
	return ""

func _slide(u: float, v: float) -> float:
	var k := _mount(u, v)
	var arm: bool = k.begins_with("A")
	var p := arm_pose() if arm else pose
	if p == 0: return 0.0
	if k != "" and not arm: return round(BANK.g[str(p)][k][0])
	var zz: Array = BANK.zr if p > 0 else BANK.zl
	var c: float = BANK.cell
	var gx := clampf(u / c, 0.0, zz[0].size() - 1.001)
	var gy := clampf(v / c, 0.0, zz.size() - 1.001)
	var i := int(gx)
	var j := int(gy)
	var z: float = lerpf(lerpf(zz[j][i], zz[j][i + 1], gx - i), lerpf(zz[j + 1][i], zz[j + 1][i + 1], gx - i), gy - j)
	var a := deg_to_rad(p * BANK.deg)
	var x: float = u - BANK.cx
	return round(x * cos(a) + z * sin(a) - x)

func arm_pose() -> int:
	return clampi(int(round(arm_lean)), -20, 20)

# her flank, from Pat's side paintings (tools/godot/ossuary_depth.py): it lies under the hull and rolls into view past its edge
static var side_tex := {}
func _flank(c: Vector2) -> void:
	if pose == 0: return
	var k := "%s%d" % ["l" if pose < 0 else "r", absi(pose)]
	if not side_tex.has(pose): side_tex[pose] = g.lit_rig(load("res://art/side/ossuary_%s.png" % k), "res://art/side/ossuary_%s_n.png" % k)
	g.draw_texture(side_tex[pose], Vector2(round(c.x - 121.0) - 48.0, round(c.y - 165.5)), g.foe_mod * g.white_k)

func _lay(k: String, c: Vector2, mod: Color = Color.WHITE, p: int = pose) -> void:
	if p == 0 or not g.tex.has(k):
		g._spr(k, c, 1.0, mod)
		return
	if not bank_mesh.has(p): bank_mesh[p] = load("res://data/ossuary_bank_%s%d.res" % ["l" if p < 0 else "r", absi(p)])
	var m: Color = mod * g.foe_mod * g.white_k
	g.draw_mesh(bank_mesh[p], g.lt(k), Transform2D(0.0, Vector2(round(c.x - 121.0), round(c.y - 165.5))), Color(m.r * 1.25, m.g * 1.25, m.b * 1.25, m.a))

# a solid part on its mount: whole, moved, and lit for the tilt
func _solid(k: String, on: String, c: Vector2, mod: Color = Color.WHITE) -> void:
	var l: float = 1.0 if pose == 0 else float(BANK.g[str(pose)][on][1])
	g._spr(k, c + Vector2(_slide(SOCK[on][0], SOCK[on][1]), 0.0), 1.0, Color(mod.r * l, mod.g * l, mod.b * l, mod.a))

func live(k: String) -> bool:
	return by.has(k) and not by[k].dead

static func smooth(u: float) -> float:
	return 0.0 if u <= 0.0 else (1.0 if u >= 1.0 else u * u * (3.0 - 2.0 * u))

func _phase(p: int) -> void:
	ph = p
	storm.start(p)
	if p > 1: anch_next = 0
	path_t = 0.0
	# no named attack and no no-hit bonus: she has no bar to show them under (bare, Pat Dec 23), so the bonus paid unseen
	# (BONE CURTAIN, MARROW SHELLS, REQUIEM SPIRAL, 20,000 each times the number on screen; Pat, Dec 28: no secret bonuses)
	e.tt = 0.0
	pend = false
	if p == 1:
		for k in CL: _part(k, CL[k][0], CL[k][1], round(HP.cl * HPK), 17.0)
		child_max = 4.0 * round(HP.cl * HPK)
	elif p == 2:
		for k in ARM: _part(k, ARM[k][0], ARM[k][1], round(HP.arm * HPK), 24.0)
		child_max = 2.0 * round(HP.arm * HPK)
	else:
		child_max = 0.0
		e.invuln = false
		e.hp = round(HP.face * HPK)
		e.hp0 = e.hp
		e.boxes = [Vector3(CORE[0], CORE[1], 26)]
		g.mark(func():
			var hurt: bool = not e.dead and not e.dying and not e.gone
			return {"x": e.x + CORE[0], "y": e.y + CORE[1], "r": 26.0, "live": hurt, "hit": e.d.get("flash", 0.0) > 0.0,
				"ready": hurt and not e.invuln, "broke": e.dead}, 0.4)

func _part(k: String, u: float, v: float, hp: float, r: float) -> void:
	var o = g.new_foe("bio_b4_" + k, 0, 0, hp, 3000 if ph == 1 else 5000)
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
		q.invuln = phase == "enter" or phase == "leave" or die_t >= 0.0
		if q.hp < q.d.get("last", q.hp0): q.d.flash = 0.06
		q.d.last = q.hp
		q.d.flash = maxf(0.0, q.d.flash - _dt)
		if die_t >= 0.0 or e.gone: q.gone = true
	o.on_die = _part_gone
	by[k] = o
	g.mark_foe(o, r, 0.2 if ph == 1 else 0.6)   # target mark flies in when the part can be hurt

func _part_gone(o) -> void:
	var k: String = o.d.k
	var arm := k[0] == "A"
	if "--pulse" in OS.get_cmdline_user_args(): print("OSSUARY part %s off at %.2f" % [k, g.t])
	var fp := at(FALL[k][0], FALL[k][1])
	var side: float = FALL[k][2]
	_burst(Vector2(o.x, o.y), 4.6 if arm else 2.8, Vector2(side * 0.7, 0.5))
	if arm: st.later(0.16, func(): _burst(at(SOCK[k][0], SOCK[k][1]), 3.0, Vector2(side, 0.2)))      # then the shoulder it hung from
	g.sfx.play("bio_snap_big" if arm else "bio_snap", 1.0, 0.06, 1.0, 60)
	lost.append(k)
	lost_t[k] = clock
	match lost.size():
		2: _faces_to("guns2")
		4: _faces_to("guns4")
		5: _faces_to("arm1")
		6: _faces_to("arm2")
	falls.append({"key": ("bio_os_%s_s" if arm else "bio_os_%s_r") % k, "n": 32 if arm else 8, "x": fp.x, "y": fp.y,
		"vx": side * g.rng.randf_range(30, 45) if arm else side * g.rng.randf_range(55, 80),
		"vy": g.rng.randf_range(-20, 0) if arm else g.rng.randf_range(-70, -45),
		"fr": 0.0, "vr": side * (5.0 if arm else 9.0), "life": 2.6, "max": 2.6, "sm": 0.0})
	var sp := at(SOCK[k][0], SOCK[k][1])
	g.spark(sp.x, sp.y, 14, Color8(255, 179, 71), 200.0)
	shud = maxf(shud, 0.35)
	for q in by.values():
		if not q.dead and q != o: return
	# the last part of the phase: no flash and no wait. The ship shudders, what is in the air stays in the air, then the next phase
	pend = true
	shud = 0.5
	if ph == 2: crack_t = 0.0
	st.later(0.5 if ph != 2 else CRACK, func():
		if e.dead or die_t >= 0.0 or phase == "leave": return      # she left in the pause: no next phase on a ship flying away
		by = {}
		_phase(ph + 1)
		if ph == 3: _chest_off())

# ARMOUR AND GUNS COMING OFF (Pat, Dec 26: the gun was a "tiny explosion or pop"). A thing this size is blown open: a white-hot middle, the real
# blast with smaller ones thrown out of it the way the part went, sparks, fire venting from the hole, the whole ship knocked back.
# NO loose bits: thrown plates, splinters and shards were turned down ("looks like debris from a different game"). Only the gun or arm itself falls.
# Looks only: its own dice (erng), under every bullet.
const CRACK := 0.75                    # s the chest plates hold, light breaking through, before they go
const CRACKS := [[116, 178], [104, 214], [140, 206], [112, 246], [138, 244], [93, 184], [158, 186], [126, 262]]
var crack_t := -1.0
var crack_i := 0
var bursts: Array = []                 # [place on the hull, age, size]
var jolt := Vector2.ZERO               # the hull thrown by a blast, and its speed: a stiff spring brings it back
var jolt_v := Vector2.ZERO

# one round light, smooth from its middle to nothing, at any size (g.glow bakes a picture per size: too dear for one that grows)
func _light(p: Vector2, r: float, col: Color) -> void: g.lamp(p, r, col)

func _burst(p: Vector2, k: float, out: Vector2) -> void:
	var z := sqrt(k)
	out = out.normalized()
	bursts.append([p - Vector2(e.x, e.y), 0.0, 34.0 * z])
	g.explode(p.x, p.y, k)
	for i in 3 + int(k):
		var a := out.angle() + erng.randf_range(-1.1, 1.1)
		var q := p + Vector2.from_angle(a) * erng.randf_range(14.0, 30.0) * z
		var w := erng.randf_range(0.05, 0.32)
		st.later(w, func(): g.explode(q.x, q.y, erng.randf_range(0.45, 0.78)))
	g.spark(p.x, p.y, int(16 * z), Color8(255, 236, 190), 330.0 * z)
	g.spark(p.x, p.y, int(12 * z), Color8(255, 150, 60), 210.0 * z)
	for i in int(9 * z):
		var a := out.angle() + erng.randf_range(-0.5, 0.5)
		var v := erng.randf_range(90.0, 300.0) * z
		g.part(p.x, p.y, cos(a) * v, sin(a) * v, erng.randf_range(0.3, 0.75), erng.randf_range(1.4, 2.8), "ember", Color8(255, 214, 130) if i % 2 else Color8(255, 140, 50))
	jolt_v += Vector2(-out.x * 9.0, -absf(out.y) * 11.0 - 4.0) * z      # a mass like hers gives a pixel or two and comes back slowly
	g.rumble(0.55, 0.35, 0.18)

# the two great plates over her chest, as the last cannon goes: each breaks across and the four pieces are thrown wide
func _chest_off() -> void:
	crack_t = -1.0
	crack_i = 0
	g.sfx.play("bio_snap_big", 1.0, 0.0, 0.8)
	g.sfx.play("bio_tear", 1.0, 0.0, 0.9)
	_burst(at(126, 212), 6.0, Vector2(0.0, 1.0))
	st.later(0.07, func(): _burst(at(98, 198), 2.4, Vector2(-1.0, 0.3)))
	st.later(0.12, func(): _burst(at(154, 198), 2.4, Vector2(1.0, 0.3)))
	g.shock(e.x, e.y + 45.0, 0.9, 0.6)
	shud = 0.55

func _plate_off(i: int) -> void:
	var p := at(PLATES[i][1], PLATES[i][2])
	_burst(p, 3.0, Vector2(0.0, 1.0))
	for x in [-24.0, 24.0]: st.later(0.05 if x < 0.0 else 0.11, func(): g.explode(p.x + x, p.y, 1.3))
	g.sfx.play("bio_snap_big", 1.0, 0.05, 1.0, 60)
	shud = maxf(shud, 0.4)

func _fx(dt: float) -> void:
	for q in falls:
		q.vy += 150.0 * dt; q.vx *= pow(0.6, dt); q.x += q.vx * dt; q.y += q.vy * dt; q.fr += q.vr * dt; q.life -= dt
		q.sm -= dt
		if q.sm <= 0.0:
			q.sm = 0.05
			g.smoke(q.x, q.y)
			if g.rng.randf() < 0.5: g.part(q.x + g.rng.randf_range(-3, 3), q.y, g.rng.randf_range(-20, 20), g.rng.randf_range(-40, -10), 0.35, 2.0, "ember", Color8(255, 204, 110))
	falls = falls.filter(func(q): return q.life > 0.0 and q.y < 720.0)
	_sway_tick(dt)
	_tick_drips(dt)
	for k in face_fl: face_fl[k] = maxf(0.0, face_fl[k] - dt * 5.0)
	for q in bursts: q[1] += dt
	bursts = bursts.filter(func(q): return q[1] < 0.45)
	jolt_v += (-jolt * 20.0 - jolt_v * 9.0) * dt
	jolt += jolt_v * dt
	if die_t >= 0.0: return
	if crack_t >= 0.0:      # the plates still hold: light breaks out along them, quicker and quicker
		crack_t += dt
		while crack_i < CRACKS.size() and crack_t > CRACK * (1.0 - pow(1.0 - (crack_i + 1.0) / (CRACKS.size() + 1.0), 1.6)):
			var c := at(CRACKS[crack_i][0], CRACKS[crack_i][1])
			g.explode(c.x, c.y, 0.5)
			g.spark(c.x, c.y, 8, Color8(255, 214, 140), 230.0)
			if crack_i % 2 == 0: g.sfx.play("bio_snap", 0.8, 0.08, 1.2, 60)
			crack_i += 1
	for k in lost:      # fire vents out of a fresh hole for a second or so
		var age: float = clock - float(lost_t.get(k, clock))
		if age < 1.3 and erng.randf() < dt * 60.0 * (1.3 - age):
			var h := at(SOCK[k][0], SOCK[k][1])
			var dir := Vector2(FALL[k][2] * 0.8, 0.6).angle() + erng.randf_range(-0.35, 0.35)
			var v := erng.randf_range(90.0, 190.0) * (1.3 - age)
			g.part(h.x, h.y, cos(dir) * v, sin(dir) * v, erng.randf_range(0.25, 0.5), erng.randf_range(1.2, 2.6), "ember", Color8(255, 190, 90))
	for k in lost:
		var s := at(SOCK[k][0], SOCK[k][1])
		if g.rng.randf() < dt * 5.0:
			g.smoke(s.x + (-15.0 if s.x < e.x else 15.0), s.y - 13.0)   # off the outer rim, never over the molten core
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
const GLIDE := 3.6                     # s from one place to the next
func _anchor_pos() -> Vector2:
	var per: float = [1.0, P1, P2, P3][ph]
	var seqs := {1: [Vector2(180, 150), Vector2(142, 158), Vector2(218, 158), Vector2(180, 138)],
		2: [Vector2(142, 150), Vector2(218, 150), Vector2(180, 166), Vector2(150, 138)],
		3: [Vector2(180, 172), Vector2(146, 164), Vector2(214, 164), Vector2(180, 180)]}
	var seq: Array = seqs[ph]
	var n := int(floor(path_t / per))
	var q := fmod(path_t, per)
	var key := ph * 1000 + n
	glide = 0.0
	push = 0.0
	# the shove comes first: her far engine flares while she still hangs there
	if q >= per - GLIDE - 0.55 and q < per - GLIDE: push = 0.7 * signf(seq[anch_next % seq.size()].x - base.x)
	if q >= per - GLIDE and anch_key != key:
		anch_key = key
		anch_from = base
		anch_to = seq[anch_next % seq.size()]
		anch_next += 1
		if g.sfx != null and absf(anch_to.x - anch_from.x) > 20.0: g.sfx.play("bio_groan", 0.22, 0.03, 0.62, 2500)      # the hull takes the load
	if q < per - GLIDE: return anch_to
	# one long glide, slow at both ends. The roll runs a little ahead of it, so she tips before she goes and is coming level as she stops
	var u := (q - (per - GLIDE)) / GLIDE
	var w := minf(1.0, u + 0.13)
	glide = tanh((anch_to.x - anch_from.x) / GLIDE * 30.0 * w * w * (1.0 - w) * (1.0 - w) / 30.0)
	var dir := signf(anch_to.x - anch_from.x)
	push = dir * (1.0 if u < 0.42 else (-0.75 if u > 0.55 and u < 0.9 else 0.0))
	var sink := 16.0 * u * u * (1.0 - u) * (1.0 - u) * 6.0 * minf(1.0, absf(anch_to.x - anch_from.x) / 70.0)      # tipped over, she loses lift
	return Vector2(0.0, sink) + anch_from.lerp(anch_to, u * u * u * (u * (u * 6.0 - 15.0) + 10.0))

func _update(_e, dt: float) -> void:
	clock += dt
	_fx(dt)
	if die_t >= 0.0 or phase == "enter": _bank_tick(dt)
	if die_t >= 0.0:
		_dying(dt)
		return
	if phase == "leave":
		_leaving(dt)
		return
	# THE CLOCK (Pat, Dec 29: "the same fly away timer as the Gunship"): when its time is up she leaves, and the kill and its bonus go with her
	if phase == "fight" and g.t - g._boss_t0 >= LEAVE_AT:
		_leave()
		return
	_bar()
	_turn(dt)
	if ph == 3 and e.hp0 > 0.0:
		var f: float = maxf(0.0, e.hp) / e.hp0
		var want := 2 if f <= 0.2 else (1 if f <= 0.5 else 0)
		while pl_n < want:
			_plate_off(pl_n)
			pl_n += 1
			_faces_to("half" if pl_n == 1 else "last")
	if phase == "enter":
		ent += dt
		var u := smooth((ent - 0.1) / (ENTER - 0.2))
		e.y = -240.0 + (150.0 + 240.0) * u
		e.x = 180.0
		if ent >= ENTER:
			phase = "fight"
			e.y = 150.0
			shud = 0.6
		return
	if die_t < 0.0: fight_t += dt
	g.dim += (0.0 - g.dim) * minf(1.0, dt * 0.8)
	if pend:
		# between phases she coasts to a stop; the next phase starts from there. (The shudder rides on top and is never fed back in: Pat's note
		# Dec 19 17:32, it flew off screen after every phase)
		glide = 0.0
		push = 0.0
		base_v *= exp(-3.0 * dt)
		base += base_v * dt
		anch_to = base
	else:
		path_t += dt
		var to := _anchor_pos()
		base_v = (to - base) / maxf(dt, 0.001)
		base = to
	e.x = base.x
	e.y = base.y
	_bank_tick(dt)
	if shud > 0.0:
		shud -= dt
		var k := minf(1.0, shud) * 1.2
		e.x += g.rng.randf_range(-k, k)
		e.y += g.rng.randf_range(-k, k) * 0.5 - 1.5 * minf(1.0, shud)
	e.x += jolt.x
	e.y += jolt.y
	if pend: return
	e.tt += dt * float(g.FV.tempo)      # Fever: the same attacks with less waiting between them
	if e.tt < 0.3: return
	var F := []
	for fc in FACES: F.append(at(fc[0], fc[1]))
	storm.tick(dt, F)

# ---------------------------------------------------------------- she leaves (the Gunship's exit: no card, no line, the stage goes on)

var leave_t := 0.0
var leave_y0 := 150.0
func _leave() -> void:
	phase = "leave"
	leave_t = 0.0
	leave_y0 = e.y
	e.invuln = true
	glide = 0.0
	push = 0.0
	g.boss = null                       # no kill, no time bonus, and nothing pays x1: she is simply gone
	g.bg.rush = 0.0
	st.hold_timeline = false
	st.pop_quiet = 0.0
	g.stats["ossuary_left"] = 1
	if g.mode == "bot": print("OSSUARY left at %.1f hp %.0f phase %d" % [g.t, e.hp, ph])

func _leaving(dt: float) -> void:
	leave_t += dt
	var u := smooth(leave_t / ENTER)
	e.y = leave_y0 + (-260.0 - leave_y0) * u      # back the way she came in
	_bank_tick(dt)
	if leave_t >= ENTER: e.gone = true

# ---------------------------------------------------------------- the staged death

func _die(_e) -> void:
	# it comes apart over DEATH_LEN seconds before it is gone
	e.dead = false
	e.dying = true
	e.d.bar = 0.0
	die_t = 0.0
	# the stage goes on while it comes apart
	g.bg.rush = 0.0
	g.boss = null
	st.hold_timeline = false
	st.pop_quiet = 0.0
	if g.menus != null and g.menus.bounties != null: g.menus.bounties.note_ossuary_down(g, fight_t)
	g.clear_shots()
	st.end_beams(e)                     # her red cross went on burning through the 2.9 s she takes to die
	g.shake = maxf(g.shake, 0.6)
	g.sfx.play("bio_groan", 1.0, 0.0, 1.0, 2500)
	g.sfx.duck(0.3, 2.0)
	while pl_n < PLATES.size():
		_plate_off(pl_n)
		pl_n += 1
	_faces_to("last")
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
	# two shoulders and the keel give way: a blast and a groan each. The hull stays whole as it dies: blasts, chips and smoke carry it (Pat Dec 21 8:50 PM)
	for s in SHEAR:
		if die_t >= s.at and not shear.has(s.k):
			g.sfx.play("bio_shear", 1.0, 0.04, 1.0, 250)
			shear[s.k] = true
			var cu := 0.0
			var cv := 0.0
			for q in s.P:
				cu += q[0]; cv += q[1]
			var c := at(cu / s.P.size(), cv / s.P.size())
			g.explode(c.x, c.y, 2.0)
			if not g.blasts.on: g.chips(c.x, c.y, 20, 260.0)
			g.spark(c.x, c.y, 16, Color8(255, 204, 110), 240.0)
	# critical (HTML staged death): white pulses, faster and faster, sparks drawn into the core
	if die_t >= DEATH_LEN - 0.7 and die_t < DEATH_LEN:
		g.crit_sparks(e.x, e.y, dt)
		var cv := (die_t - (DEATH_LEN - 0.7)) / 0.7
		crit_next -= dt
		if crit_next <= 0.0:
			crit_next = 0.16 * (1.0 - cv) + 0.035
			g.flash = maxf(g.flash, 0.12)
	if die_t >= DEATH_LEN:
		# a big blast and a shake; the stage goes on
		g.death_ring(e.x, e.y)
		g.spark(e.x, e.y, 40, Color.WHITE, 320.0)
		g.spark(e.x, e.y, 30, Color8(0xff, 0x9a, 0xc0), 240.0)
		e.dying = false
		e.dead = true
		if g.blasts.on: g.flash = 0.35      # nothing to wipe (the sky was cleared when it broke; the new wave keeps its shots): the hull burns white, not the whole screen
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
		g.dim = 0.0
		st.later(1.0, func(): g.radio.say("ossuary_down", 6.0))
		g.drop_medals(e.x, e.y, 22, 170.0)   # the bounty: 22 medals burst from the wreck
		if g.slice:                       # the short test build ends here, with the real victory
			st.over = true
			g.start_victory(e.x, e.y, fight_t)
			return
		# the falling pieces still tumble for a moment: hand them to a stand-in that only draws them
		if not falls.is_empty():
			var ghost = g.new_foe("bio_b4", e.x, e.y, 1.0, 0)
			ghost.touch = false
			ghost.invuln = true
			ghost.boxes = []
			ghost.upd = func(q, d2):
				_fx(d2)
				if falls.is_empty(): q.gone = true
			ghost.drw = func(_q): _draw_falls()

# a gun's drawn turn: shot angle a (0 right, PI/2 down) as clockwise degrees from down, held for a moment
func _aim_to(k: String, a: float, hold: float) -> void:
	if not yaw.has(k): return
	yaw_to[k] = clampf(wrapf(a - PI / 2.0, -PI, PI), -PI / 4.0, PI / 4.0)
	yaw_hold[k] = hold

func _turn(dt: float) -> void:
	# as phase 1 opens, the upper gun on the left swings out and back
	if ph == 1 and not pend and e.tt > 0.65 and e.tt < 1.0:
		var gk := "TL" if live("TL") else "BL"
		if live(gk): _aim_to(gk, PI / 2.0 + 0.72, 0.4)
	for k in yaw:
		if not live(k): continue
		yaw_hold[k] = maxf(0.0, yaw_hold[k] - dt)
		var want: float = yaw_to[k] if yaw_hold[k] > 0.0 else 0.0
		yaw[k] = move_toward(yaw[k], want, 3.2 * dt)
	for k in kick: kick[k] = maxf(0.0, kick[k] - dt * 4.0)

func _yaw_frame(k: String) -> int:
	return clampi(int(round(rad_to_deg(yaw[k]) / 15.0)) + 3, 0, 6)

# ---------------------------------------------------------------- drawing

# THE THREE FACES break as she loses the fight (Pat, Dec 26: "progressively damaged and cracked. With the center face the last"; his paintings).
# How far each one is gone, 0 to 3, after each loss. A face goes white for an instant and the new damage is there.
const FACE_STEP := {"guns2": [1, 0, 0], "guns4": [2, 1, 0], "arm1": [3, 2, 0], "arm2": [3, 3, 1], "half": [3, 3, 2], "last": [3, 3, 3]}      # left, right, center
const FACE_AT := {"L": [95.5, 129.0], "R": [157.4, 129.0], "C": [126.1, 128.4]}
const FACE_EYE := {"L": [89.3, 128.3], "R": [162.7, 128.3], "C": [132.5, 125.0]}      # the machine eye under the mask, open at 3
var face_lv := {"L": 0, "R": 0, "C": 0}
var face_fl := {"L": 0.0, "R": 0.0, "C": 0.0}

func _faces_to(step: String) -> void:
	var i := 0
	# in the last phase the fire pours out of the faces themselves and hides them, so she chokes on it for a breath as the center one goes
	var wait := 0.28
	if ph == 3 and die_t < 0.0:
		storm.choke = 1.15
		wait = 0.45
	for k in ["L", "R", "C"]:
		var lv: int = FACE_STEP[step][i]
		if lv > face_lv[k]: st.later(wait + 0.14 * i, func(): _face_break(k, lv))      # just after the blast, so it is seen
		i += 1

func _face_break(k: String, lv: int) -> void:
	if e.dead or lv <= face_lv[k]: return
	face_lv[k] = lv
	face_fl[k] = 1.0
	g.sfx.play("bio_snap", 0.7, 0.05, 1.5, 60)

# the faces are solid heads (Pat, Dec 26: "the faces twist and smear"): each pose of each is one whole picture (tools/godot/ossuary_heads.py)
const HEAD := Vector2(48.0, 56.0)
static var head_tex := {}
func _draw_faces(c: Vector2) -> void:
	for k in ["L", "R", "C"]:
		var fl: float = face_fl[k]
		if not head_tex.has(k): head_tex[k] = load("res://art/side/head_%s.png" % k)
		var m: Color = Color(1.0 + 5.0 * fl, 1.0 + 5.0 * fl, 1.0 + 5.0 * fl, 1.0) * g.foe_mod * g.white_k
		g.draw_texture_rect_region(head_tex[k], Rect2(Vector2(round(c.x - 121.0) + BANK.h[k][0], round(c.y - 165.5) + BANK.h[k][1]), HEAD),
			Rect2(Vector2((pose + 20) * HEAD.x, face_lv[k] * HEAD.y), HEAD), m)
		if fl > 0.0: g.lamp(at(FACE_AT[k][0], FACE_AT[k][1]), 30.0, Color(1, 1, 1, 0.9 * fl))
		if face_lv[k] == 3:
			var br := 0.45 + 0.12 * sin(clock * 2.6 + FACE_AT[k][0]) + 0.05 * sin(clock * 19.0)
			var a := deg_to_rad(pose * BANK.deg)
			var turn := Vector2(9.0 * sin(a) - (FACE_EYE[k][0] - FACE_AT[k][0]) * (1.0 - cos(a)), 0.0)
			g.lamp(at(FACE_EYE[k][0], FACE_EYE[k][1]) + turn, 13.0 if k == "C" else 10.0, Color(1.0, 0.55, 0.16, br))

func _hull(off: Vector2) -> void:
	var c := Vector2(e.x, e.y) + off
	var layered: bool = pl_n > 0 or die_t >= 0.0
	_flank(c)
	if not layered:      # the hull without its hair, cloth and charms: _sway_draw puts them back, moving
		_lay("bio_sw_dmg" if ph == 3 else "bio_sw_b4", c)
		_draw_faces(c)
		return
	_lay("bio_os_F", c)
	_tissue(c)
	if _swaying(): _lay("bio_sw_osd_B" if ph == 3 else "bio_sw_os_B", c)
	else: _lay("bio_osd_B" if ph == 3 else "bio_os_B", c)
	for i in range(pl_n, PLATES.size()): _lay(("bio_osd_" if ph == 3 else "bio_os_") + PLATES[i][0], c)
	_draw_faces(c)

# Living Battlefield (#17): the bared wine muscle is alive. Slow pressure (bands climbing its columns, three
# swells breathing out of step) as shading over the flesh layer only, under the hull and the plates still on it;
# no glow, no geometry, nothing the fight reads (tools/godot/ossuary_tissue.py)
const TISSUE_N := 16
const TISSUE_LOOP := 3.2
func _tissue(c: Vector2) -> void:
	if not g.tex.has("bio_os_tissue_00"): return
	var u: float = fposmod(clock / TISSUE_LOOP, 1.0) * TISSUE_N
	var k := int(floor(u))
	var fr: float = u - k
	_lay("bio_os_tissue_%02d" % k, c, Color(1, 1, 1, 1.0 - fr))
	_lay("bio_os_tissue_%02d" % ((k + 1) % TISSUE_N), c, Color(1, 1, 1, fr))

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
	if k >= 0: _lay("bio_os_seam_%02d" % mini(k, SEAM_N - 1), c, Color(1, 1, 1, br))
	if k + 1 < SEAM_N and fr > 0.0: _lay("bio_os_seam_%02d" % (k + 1), c, Color(1, 1, 1, br * fr))

# Sway (director item 2, #17): Codex's loose hair, cloth and charms hang from fixed roots and answer the hull's own
# motion. Each is a two-link pendulum with its own weight: the middle lags the hull, the tip lags the middle, both
# swing past and settle. Drawn as rows of the painted piece slid sideways by whole art pixels, so nothing is rotated or
# resampled and the root row never leaves its mount. Looks only: no dice, no hit areas. The death uses the baked hull
# (it is cut into falling pieces) and swaps in under the white flash.
# key: [root row, last row, left, right, reach px, stiffness, damping, drift px, drift rate, drift phase]
const SWAY := {
	"cloth_left": [144, 197, 70, 82, 7.0, 30.0, 3.4, 1.7, 1.15, 0.0],
	"cloth_right": [144, 196, 169, 181, 7.0, 27.0, 3.2, 1.7, 1.02, 2.1],
	"trinket_left": [98, 161, 71, 81, 6.0, 52.0, 2.0, 0.9, 1.7, 1.0],
	"trinket_right": [98, 199, 166, 181, 7.0, 40.0, 1.8, 1.0, 1.45, 3.6],
}
var sway := {}                   # key -> [middle, its speed, tip, its speed], px at full length
var sway_vx := 0.0               # the hull's sideways speed, smoothed so the damage shudder does not rattle them
var sway_x := 1.0e9

# Her hair (Pat, Dec 26: "move in a more natural way"). Each side is a hanging chain: every link follows the one above it a little late, so
# a turn of the head runs down it and flicks out at the tip. The wind of her flight sends slow ripples down it that never repeat. The
# painted lock is parted into strands, each with its own delay, over a dark copy of itself so no gap opens between them.
const HAIR := {"hair_left": [98, 184, 103, 126, 0.0, 1.0], "hair_right": [98, 184, 126, 149, 2.3, -1.0]}      # root row, last row, left, right, phase, which way is outward from the face (-x: 1)
const HAIR_N := 9                # links
const STRANDS := [[0.0, 0.30, 0.55], [0.30, 0.55, 0.0], [0.55, 0.78, 0.32], [0.78, 1.0, 0.8]]      # from, to (of the lock's width), delay
var hair_x := {}                 # key -> each link's offset, px
var hair_v := {}

func _hair_tick(dt: float) -> void:
	for k in HAIR:
		if not hair_x.has(k):
			hair_x[k] = PackedFloat32Array(); hair_x[k].resize(HAIR_N)
			hair_v[k] = PackedFloat32Array(); hair_v[k].resize(HAIR_N)
		var x: PackedFloat32Array = hair_x[k]
		var v: PackedFloat32Array = hair_v[k]
		# It falls the way she leans (Pat, Dec 26: it "should move to the side with it"): her roll is its down, and it gets there a little
		# after her. Her sideways speed no longer drags it back across her face
		var fall := clampf(lean / LEAN_MAX, -1.0, 1.0)
		for i in range(1, HAIR_N):
			var u := float(i) / (HAIR_N - 1)
			var up := x[i - 1] + fall * 2.6 * u + _wind(k, u, 0.0) * 0.5      # hangs from the link above, blown back by the flight
			v[i] += ((up - x[i]) * lerpf(190.0, 90.0, u) - v[i] * lerpf(15.0, 8.5, u)) * dt
			x[i] += v[i] * dt
		hair_x[k] = x
		hair_v[k] = v

# ripples running down the lock: two of them, slow and slower, so it never loops
func _wind(k: String, u: float, late: float) -> float:
	var ph: float = HAIR[k][4]
	var c := clock - late
	var gust := 0.65 + 0.35 * sin(c * 0.43 + ph * 1.7)
	return gust * u * (1.5 * sin(c * 2.1 - u * 3.6 + ph) + 0.8 * sin(c * 3.4 - u * 6.0 + ph * 2.0))

func _hair_draw(tl: Vector2) -> void:
	for k in HAIR:
		var p: Array = HAIR[k]
		var t2: Texture2D = g.lt("bio_sw_" + k)
		if t2 == null or not hair_x.has(k): continue
		var x: PackedFloat32Array = hair_x[k]
		var w: float = p[3] - p[2] + 1
		var ln: float = p[1] - p[0]
		var head_at := _slide(126.1, 134.0)      # it goes with her head as one, all the way down
		for s in range(-1, STRANDS.size()):
			var a: int = p[0]
			var off := 0.0
			for y in range(int(p[0]), int(p[1]) + 2):
				var u: float = minf(1.0, (y - p[0]) / ln)
				var f := u * (HAIR_N - 1)
				var i := mini(int(f), HAIR_N - 2)
				var o := lerpf(x[i], x[i + 1], f - i)
				if s >= 0:                      # below the ear the strands come apart: each is the lock a moment ago, and fans a little
					var part := smoothstep(0.35, 1.0, u)
					o += part * (_wind(k, u, STRANDS[s][2]) - _wind(k, u, 0.0)) * 0.9
				var out: float = o * -p[5]      # outward is free, across the face it stops short
				var lim := lerpf(0.0, 13.0, smoothstep(0.5, 0.95, u))      # never over the face; under the chin it may swing in
				if out < -lim: o = lim * p[5]
				o = round(o) + head_at
				if y <= int(p[1]) and o == off: continue
				if y > a:
					var x0 := 0.0 if s < 0 else roundf(w * STRANDS[s][0])
					var x1 := w if s < 0 else roundf(w * STRANDS[s][1])
					g.draw_texture_rect_region(t2, Rect2(tl + Vector2(p[2] + x0 + off, a), Vector2(x1 - x0, y - a)), Rect2(p[2] + x0, a, x1 - x0, y - a), Color(0.55, 0.55, 0.6) if s < 0 else Color.WHITE)
				a = y
				off = o

func _swaying() -> bool:
	return true      # dying too: her hair and cloth do not go stiff, and the hair stays in front of the broken face

func _sway_tick(dt: float) -> void:
	if not _swaying() or dt <= 0.0: return
	if sway_x > 1.0e8: sway_x = e.x
	var v: float = clampf((e.x - sway_x) / dt, -160.0, 160.0)
	sway_x = e.x
	sway_vx += (v - sway_vx) * minf(1.0, dt * 9.0)
	_hair_tick(dt)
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
		var tx: float = _slide((p[2] + p[3]) / 2.0, p[0])      # it hangs from its root, wherever the bank has taken that
		var ln: float = p[1] - p[0]
		var a: int = p[0]
		var off := 0.0
		for y in range(int(p[0]), int(p[1]) + 2):
			var u: float = (y - p[0]) / ln
			var o: float = round(clampf(u * u * (q[0] * 1.35 * (1.0 - u) + q[2] * u) + u * (1.0 - u) * q[0] * 0.6, -p[4] - 3.0, p[4] + 3.0))
			if y <= int(p[1]) and o == off: continue
			if y > a: g.draw_texture_rect_region(t2, Rect2(tl + Vector2(p[2] + off + tx, a), Vector2(w, y - a)), Rect2(p[2], a, w, y - a))
			a = y
			off = o
	_hair_draw(tl)

# Embers (Pat's note Dec 21 7:29 PM, approved 7:45 PM): a socket whose gun is gone is a churning molten pool that
# drips. Looks only: own dice, under the
# ship and every bullet, dim and short-lived so a drip never reads as a shot.
const EMBER_N := 8
const DRIP := [Color8(255, 214, 158), Color8(255, 164, 84), Color8(250, 112, 36), Color8(216, 68, 18), Color8(130, 30, 12)]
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
			var th := thr + (0.95 * maxf(0.0, push_s * (-1.0 if en[0] > 126.0 else 1.0) ) if phase == "fight" and die_t < 0.0 else 0.0)
			var r := (20.0 - i * 2.6) * (0.7 + 0.3 * th) + 3.0 * sin(clock * 11.0 + en[0] + i)
			if r > 1.0: g.glow(p - Vector2(0, i * 16.0 * th), r * 0.6, Color(0.75, 0.67, 1.0, 0.45 * (1.0 - i / 6.0) * (0.5 + th) * 0.6))
	# the hull
	g.foe_mod = g.hit_mod(e, true)      # phase 3, when the hull itself is the target: softer, it fills the screen
	_hull(Vector2.ZERO)
	g.foe_mod = Color.WHITE
	_seams(c)
	if _swaying(): _sway_draw(c)
	for k in ["TL", "BL", "TR", "BR", "AL", "AR"]:
		if lost.has(k): continue
		var o = by.get(k)
		var mod: Color = Color.WHITE if o == null or o.dead else g.hit_mod(o)
		if yaw.has(k) and g.tex.has("bio_os_%s_y3" % k):
			_solid("bio_os_%s_y%d" % [k, _yaw_frame(k)], k, c + Vector2(SOCK[k][0] - 121.0, SOCK[k][1] - 165.5), mod)
		elif kick.has(k) and kick[k] > 0.0:
			# the arm kicks back along its barrel (pivot to muzzle), whole pixels, then settles
			var ax := Vector2(ARM[k][2] - SOCK[k][0], ARM[k][3] - SOCK[k][1]).normalized()
			var off: Vector2 = (-ax * 3.0 * float(kick[k])).round()
			_lay("bio_b4_" + k, c + off, mod, arm_pose())
		else:
			if k.begins_with("A"): _lay("bio_b4_" + k, c, mod, arm_pose())      # the long arms swing: the muzzles stand far out in front
			else: _solid("bio_b4_" + k, k, c, mod)
	var gl := (1.3 + 0.5 * sin(clock * 4.0)) * 0.6
	_lay("bio_b4_glow", c, Color(1, 1, 1, minf(1.0, gl)))
	# a weakened part glows hot from inside; a lost part's socket is a churning molten pool
	for o in by.values():
		if o.dead: continue
		var f: float = o.hp / o.hp0
		if f < 0.6: g.glow(Vector2(o.x, o.y), (10.0 + 16.0 * (0.6 - f)) * 0.6, Color(1.0, 0.55, 0.2, 0.3 + 0.9 * (0.6 - f)))
	_ember_socks()
	if crack_t >= 0.0:
		var u := clampf(crack_t / CRACK, 0.0, 1.0)
		for i in crack_i:
			var w: float = 0.75 + 0.25 * sin(clock * 31.0 + i * 2.1)
			g.glow(at(CRACKS[i][0], CRACKS[i][1]), 9.0 + 13.0 * u, Color(1.0, 0.52, 0.16, 0.5 * w))
			g.glow(at(CRACKS[i][0], CRACKS[i][1]), 4.0 + 3.0 * u, Color(1.0, 0.92, 0.7, 0.75 * w))
	for q in bursts:      # the light a blast throws on her: white, then amber, gone in half a second
		var u: float = q[1] / 0.45
		var a := (1.0 - u) * (1.0 - u)
		_light(c + q[0], q[2] * (2.3 + 0.9 * u), Color(1.0, 0.46, 0.14, 0.6 * a))
		_light(c + q[0], q[2] * (1.35 - 0.5 * u), Color(1.0, 0.95, 0.82, 0.95 * a * a))
	var mo := at(MOUTH[0], MOUTH[1])
	# a pinpoint of light in the chin core, breathing with a quick shimmer; hotter in phase 3 (Pat's note Dec 21 8:15 PM)
	var li: float = (0.85 if ph == 3 else 0.62) + 0.15 * sin(clock * 3.0) + 0.05 * sin(clock * 23.0)
	g._spr("bio_os_pin_halo", mo, 1.0, Color(1, 1, 1, clampf(li, 0.0, 1.0)))
	g._spr("bio_os_pin", mo)
	# the critical moment: it flashes white faster and faster before it goes
	if die_t >= 2.2:
		var rate := 6.0 + 30.0 * (die_t - 2.2)
		if int(die_t * rate) % 2 == 0:      # what is left of her goes white, broken faces and all (the hull pictures have whole ones painted in)
			g.foe_mod = Color(2.0, 2.0, 2.0, 0.5)
			_hull(Vector2.ZERO)
			g.foe_mod = Color(1.4, 1.4, 1.4)      # the faces solid, or the whole ones painted on the hull show through
			_draw_faces(c)
			g.foe_mod = Color.WHITE
			_sway_draw(c)
	_tells()
	_draw_falls()

# the amber before it fires (game.gd tell): the arm cannon that opens phase 2. The four gun clusters and the side faces stay dark
# (Pat, Dec 22 5:07 PM)
func _tells() -> void:
	if ph != 2 or pend or die_t >= 0.0 or phase != "fight" or e.tt <= 0.0 or e.tt >= 1.0: return
	var k := "AL" if live("AL") else "AR"
	if live(k): g.tell(at(ARM[k][2], ARM[k][3]), smooth(1.0 - (1.0 - e.tt) / g.TELL_T), 17.0)

func _draw_falls() -> void:
	for q in falls:
		var n: int = posmod(int(round(q.fr * q.n / 8.0)), q.n)      # the cannons turn in 32 steps (tools/godot/ossuary_spin.py), the little guns in 8
		g._spr(q.key + str(n), Vector2(round(q.x), round(q.y)), 1.0, Color(1, 1, 1, minf(1.0, q.life / q.max * 3.0)))
