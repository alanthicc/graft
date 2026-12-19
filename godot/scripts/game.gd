extends Node2D
# High Orbit core loop, step 2 of the port plan (issue #14). Every number comes from docs/godot-port-spec.md,
# which was read from the HTML build (claude/s1-newlook). Units are game units: 360 x 640, one unit = one art
# pixel = two screen pixels. The whole node is scaled by 2, so everything below draws in game units.
#
# Run modes (user args after --):
#   (none)                 play with keyboard or pad
#   --bot [--seed=N] [--secs=S]   headless dodging bot, prints a summary line
#   --test                 rule fixtures, prints PASS/FAIL per rule

const W := 360.0
const H := 640.0
const PAN := 90.0                      # the field is 540 wide: 90 extra each side (11a5-pan.js)
const STEP := 1.0 / 120.0              # fixed simulation step; input is read every step

# The Hunter
const START := Vector2(180, 560)
const SPEED := 215.0
const FOCUS_K := 0.45
const RING_WEIGHT := 0.08              # speed x (1 - 0.08 per ring started)
const SHOT_EVERY := 0.07
const SHOT_SPEED := 1000.0
const RESPAWN := 1.6
const INVULN := 2.6
const ENTRY := 0.7
const LIVES := 3
const SHIP_PIVOT := Vector2(0.5, -7.5) # manifest px/py: sprite centre = position - pivot

# Shell and graze
const RING_N := [6, 12, 18]
const RING_R := [18.0, 27.0, 36.0]
const RING_SPIN := [0.5, 0.36, 0.24]
const GRAZE_R := 18.0
var graze_flash := 0.0                 # the graze ring flares as a bullet enters it (HTML grazeFlash)
const GRAFT_FLY := 0.26
const GRAFT_REACH := 0.4
const HOLD_ALL := 0.4                  # hold release this long to throw every plate
const OVERGROW_HOLD := 4.0
const PLATE_HIT_R := 4.0               # how close a red dart must come to a plate to break it

# Score helpers (bio values)
const CHAIN_TIME := 10.0
const CHAIN_MAX := 10
const STREAK_TIME := 1.1

# Enemy bullets
const BULLET_CAP := 900
const BULLET_LIFE := 12.0

# Colours. Reserved: pink = graftable, red = never grafts, cyan = player, gold = pickups, amber = enemy glow.
const C_BG := Color8(7, 6, 11)
const C_BONE := Color8(216, 203, 176)
const C_INK := Color8(12, 14, 18)
const C_WINE := Color8(122, 44, 66)
const C_CYAN := Color8(110, 236, 255)
const C_GOLD := Color8(255, 214, 102)
const C_HUD := Color8(220, 226, 236)
const C_AMBER := Color8(255, 170, 60)

class Shot:
	var x: float
	var y: float
	var vx: float
	var vy: float
	var r: float = 4.0
	var red: bool = false              # red darts never graft and break plates
	var look: int = 0                  # 0 seed, 1 rice, 2 orb, 3 thorn
	var life: float = BULLET_LIFE
	var ext: int = 0
	var dmin: float = 1e9              # closest distance to the heart so far (graze)
	var inside: bool = false
	var p0: float = 0.0
	var age: float = 0.0
	var acc: float = 0.0               # speeds up or brakes, held between mins and maxs
	var mins: float = 0.0
	var maxs: float = 420.0
	var hx = null                      # corkscrew: {ox, oy, a, d, sp, ph} (07e-patterns.js v54)
	var pop: float = -1.0              # bursts at this age through on_pop
	var on_pop: Callable
	var wv: float = 0.0                # weave: heading swings by cos(age * wf) * wv per second (ribbons)
	var wf: float = 0.0
	var go_t: float = 0.0              # bloom: at this age set off again on go_a, speeding up to go_max (clusters)
	var go_a: float = 0.0
	var go_acc: float = 0.0
	var go_max: float = 0.0
	var av: float = 0.0                # turn: heading turns av rad/s until age av_t (lattice, petals)
	var av_t: float = 99.0
	var sip_spd: float = 0.0               # LEECH siphon: the seed's own speed, its cap while it bends in

class Bolt:
	# one player shot (scripts/weapons.gd owns the six guns that fire these)
	var x: float
	var y: float
	var vx: float = 0.0
	var vy: float = -1000.0
	var dmg: float = 1.0
	var kind: String = "main"          # main, wing, lance, talon, spear, lock, shear, scythe, pearl, leech, leechmaw
	var life: float = 0.0              # lock darts and blades die when it runs out
	var max_life: float = 0.0
	var age: float = 0.0
	var dead: bool = false
	var pierce: bool = false           # the spear and the scythes cut through, once each (done)
	var done: Array = []
	var tg = null                      # a lock dart's target foe
	var spread: bool = false           # an open SEEKER dart (spreads) rather than a Focus one (piles on)
	var trail: Array = []              # a lock dart's last points, for the drawn trail
	var sd: float = 0.0
	var ph: float = 0.0
	var x0: float = 0.0
	var y0: float = 0.0
	var depth: int = 0                 # LEECH frenzy depth when fired
	var focus_flag: bool = false
	var braid: bool = false            # the LEECH centre helix
	var hot: bool = false
	var big: bool = false              # the PEARL heavy dart
	var charged: bool = false          # every sixth TALON spear
	var spk: float = 0.0               # the braid's spark timer

class Plate:
	var ring: int
	var slot: int
	var fly: float = GRAFT_FLY
	var fx: float
	var fy: float

class Shard:
	var x: float
	var y: float
	var vx: float
	var vy: float
	var t: float = 0.0
	var life: float = 2.6
	var dmg: float = 4.0

class Laser:
	# a beam from a point on its source: it warns (thin flicker), then burns for burn seconds. Pink beams graft
	# a plate off their edge every 0.48 s while you ride it; red beams graft nothing (Pat, Dec 12)
	var src
	var ox: float
	var oy: float
	var a: float
	var av: float = 0.0
	var warn: float = 1.0
	var burn: float = 1.9
	var w: float = 3.0
	var len: float = 760.0
	var red: bool = false
	var t: float = 0.0
	var sap_t: float = 0.1
	var skim: bool = false
	var skim_p: Vector2
	var dead: bool = false

class Part:
	var x: float
	var y: float
	var vx: float
	var vy: float
	var life: float
	var max: float
	var size: float
	var kind: String                   # fire, smoke, chip, spark, bloom, splat, spl, wst, ring
	var col: Color
	var ramp: Array = []               # a splash's own five-step colour ramp, hot to cool
	var ang: float = 0.0
	var big: bool = false
	var wait: float = 0.0              # held back this long before it starts (a staggered blast)
	var key: String = ""               # a drawn blast's frame key ("xp_x1_")
	var n: int = 0                     # its frame count
	var burn: bool = false             # a burning chunk trails smoke
	var sx: float = 0.0                # a leechmote's start, side and phase (weapons.gd)
	var sy: float = 0.0
	var sd: float = 0.0
	var ph: float = 0.0

class Foe:
	# one enemy; its motion and fire live in upd (a Callable(f, dt) built by stage.gd), its state in d
	var key: String                     # sprite, or the stem of a bank set (key + "0".."6")
	var banked: bool = false
	var bk: int = 0                     # bank frame -3..3
	var scale: float = 1.0
	var x: float
	var y: float
	var t: float = 0.0
	var tt: float = 0.0                 # firing clock (starts when a heavy reaches its hold)
	var hp: float
	var hp0: float
	var hold: float = INF
	var boxes: Array = []               # Vector3(dx, dy, r): hit circles
	var upd: Callable
	var d: Dictionary = {}
	var heavy: float = 0.0
	var form = null                     # shared formation dictionary for the wipe bonus
	var cache: bool = false
	var touch: bool = true
	var big: bool = false
	var pop_quiet: bool = false
	var draw_kind: String = ""
	var drw: Callable                   # draws the foe itself when set (stage.gd); "none" draw_kind = drawn by its parent
	var parent = null
	var invuln: bool = false            # shots stop on it but do no harm (a boss on its way in)
	var dying: bool = false             # a boss coming apart: on the field, past hurting
	var on_die: Callable                # called when its health runs out; may set dying and dead = false to stage a death
	var after_die: Callable             # called once it is dead, after the usual blast and score (a family's payoff)
	var hit_at: Callable                # (foe, x, y, dmg) before each hit lands: what you shoot is what breaks
	var thru: bool = false              # armour (the vault): main shots scratch it and fly on; only release shards hurt it
	var tag: String = ""                # a name the timeline gates look for ("warden")
	var svx: float = 0.0
	var value: int = 100
	var buds: int = -1                  # medals it sheds when shot down (-1: by kind, see damage())
	var bud_spd: float = 0.0            # how hard they burst out (0: the usual 110)
	var dead: bool = false
	var gone: bool = false

# --- state ---
var rng := RandomNumberGenerator.new()
var t := 0.0
var pos := START
var alive := true
var inv := 0.0
var respawn_t := 0.0
var enter_t := 0.0
var lives := LIVES
var focus := false
var hvk := 0.0                         # Focus pose 0..1
var bank := 0.0
var shell_k := 1.0
var hunter                             # the Hunter's details (hunter.gd)
# Muse's pieces (Dec 18, #14): each loads only when its file exists, so the game runs without them.
var story = null                       # scripts/story.gd: play(id), active(), tick(delta), draw(); the game holds still while active
var marks = null                       # scripts/marks.gd: add(get, delay), tick(dt), draw(), clear()
var story_on := true                   # --nostory turns the scenes off
var shot_t := 0.0
var pan := 0.0
var shots: Array[Shot] = []
var bolts: Array[Bolt] = []
var shards: Array[Shard] = []
var foes: Array[Foe] = []
var lasers: Array[Laser] = []
var rings := [[], [], []]
var ring_rot := [0.0, 0.0, 0.0]
var rel_held := false
var rel_held_t := 0.0
var rel_done := false
var full_t := 0.0
var score := 0
var chain := 0
var chain_t := 0.0
var streak := 0
var streak_t := 0.0
var heat := 0.0
var flash := 0.0
var shake := 0.0                       # only on a mid or end boss death and on player hits
var dim := 0.0                         # a boss darkens the background behind it
var victory := {}                      # the victory corkscrew after the end boss (start_victory)
var boss = null                        # the foe whose bar shows (d.name, d.bar 0..1)
var plate := {}                        # a boss's name plate on its way in: {t, dur, a, b, c}
var parts: Array[Part] = []
var cores: Array = []                  # graft cores dropped by vaults and core pods (pickup gold)
var medals: Array = []                 # star medals (buds in the HTML): the risky half of the score
var medal_lv := 0                      # catches in a row, 0..10: the next medal pays BUD_V[medal_lv]
var mrng := RandomNumberGenerator.new() # medals draw on their own dice so the stage's own stream stays as it was
var stage
var bg
var sfx
var menus                              # scripts/menus.gd: title and pause menus, options, top ten, name entry, the hangar
var weapons                            # scripts/weapons.gd: the six guns (SPREAD, TALON, SEEKER, SHEAR, PEARL, LEECH)
var run_best := 0
var notes                              # scripts/notes.gd: F9 freezes the game for a drawn, typed note (Pat, Dec 18)
var run_seed := 6                      # the best score of this run before a continue set it back to 0
var song_boss := false   # the end boss's song plays from its entrance through its death, until the tally
var stats := {"grafts": 0, "wipes": 0, "red_grazes": 0, "releases": 0, "plates_thrown": 0, "deaths": 0, "kills": 0,
	"broken": 0, "shots_peak": 0, "overgrowths": 0,
	"medals": 0, "medal_score": 0, "medal_best": 0}
var cap_shots := 0                     # enemy bullets refused at BULLET_CAP (HO-02 telemetry, printed by the bot)
var cap_parts := 0                     # effect pieces refused at PART_CAP

# input (filled from the keyboard and pad, or by the bot)
var in_move := Vector2.ZERO
var in_focus := false
var in_release := false

var mode := "play"
var autoplay := false                  # --autoplay: the bot flies a windowed run
var shot_path := ""                    # --shot=file.png --at=S: save one frame and quit
var shot_at := 12.0
var og_test := -1.0
var warn_sign = null                   # the boss WARNING sign (warn.gd)
var vic_test := -1.0
var warn_test := -1.0
var bolt_test := -1.0
var acc := 0.0
var stop_t := 0.0                      # hit stop left (real time): a release holds the game a beat
var slow_t := 0.0                      # seconds of slow motion left (real time)
var slow_k := 1.0                      # game speed while it lasts

# the stage clear: a tally that rolls up over the darkened stage (HTML drawClear, bio results)
const CLEAR_ROW_DT := 0.38
const CLEAR_T0 := 1.6
const BOSS_PAR := 75.0
var clear_t := -1.0
var clear_rows: Array = []            # [label, value text, bonus, paid]
var clear_score0 := 0

# ---------------------------------------------------------------- the victory corkscrew
# (HTML 12-flow.js updateVictory; Pat's notes, Dec 18: "missing the corkscrew and takeoff animation"). When the end
# boss falls the ship takes over: it lines up under the wreck, dives into the fireball, bursts out of the top, swings
# wide and comes back low in the middle, holds a beat, then corkscrews up through the roll frames and blasts off the
# top of the screen. The results come up once it is gone.
const V_LINE := 0.9
const V_DIVE := 1.35
const V_BURST := 2.0
const V_OUT := 0.45
const V_SWOOP := 1.2
const V_SETTLE := 0.6
const V_CORK := 2.4
const V_KICK := 0.62
const V_CLIMB := 150.0
const V_LOW := 640.0 - 104.0

func start_victory(bx: float, by: float, boss_t: float) -> void:
	for f in foes:
		if not f.dead and not f.gone and f.touch and f.value > 0 and not f.invuln:
			f.dead = true
			f.gone = true
			explode(f.x, f.y, 1.4 if f.big else 0.8)
	clear_shots()
	if not alive:
		alive = true
		pos = Vector2(bx, H + 30.0)
		respawn_t = 0.0
	inv = 0.0
	enter_t = 0.0
	victory = {"t": 0.0, "bx": bx, "by": by, "x0": pos.x, "y0": pos.y, "burst": false, "cork": false, "blast": false,
		"roll": 0.0, "vy": 0.0, "ft": boss_t, "done": false}

func victory_hidden() -> bool:
	return not victory.is_empty() and (victory.done or (victory.t >= V_DIVE and victory.t < V_BURST))

func _vfx(x: float, y: float, vx: float, vy: float, life: float, size: float, kind: String, col: Color = Color.WHITE) -> void:
	part(x, y, vx, vy, life, size, kind, col)

func _tick_victory(dt: float) -> void:
	var v := victory
	if v.done: return
	v.t += dt
	var r := fxr
	var ease := func(u: float) -> float: return 0.0 if u < 0.0 else (1.0 if u > 1.0 else 1.0 - pow(1.0 - u, 3.0))
	var px := pos.x
	if v.t < V_LINE:
		var u: float = ease.call(v.t / V_LINE)
		pos = Vector2(v.x0 + (v.bx - v.x0) * u, v.y0 + (v.by + 170.0 - v.y0) * u)
		v.roll = 0.0
	elif v.t < V_DIVE:
		var u: float = (v.t - V_LINE) / (V_DIVE - V_LINE)
		pos = Vector2(v.bx, v.by + 170.0 - 170.0 * u * u)
		if r.randf() < 0.7: _vfx(pos.x + r.randf_range(-3, 3), pos.y + 16, r.randf_range(-20, 20), r.randf_range(80, 160), 0.3, 2.0, "spark", Color8(0x9f, 0xe6, 0xff))
	elif v.t < V_BURST:
		pos = Vector2(v.bx, v.by)
		if r.randf() < 0.5: explode(v.bx + r.randf_range(-14, 14), v.by + r.randf_range(-14, 14), r.randf_range(0.6, 1.1))
	else:
		if not v.burst:
			v.burst = true
			explode(v.bx, v.by, 2.4)
			death_ring(v.bx, v.by)
			flash = maxf(flash, 0.35)
			shake = maxf(shake, 0.5)
			for i in 26:
				var a := r.randf() * TAU
				var s := r.randf_range(80, 260)
				_vfx(v.bx, v.by, cos(a) * s, sin(a) * s, r.randf_range(0.4, 0.8), 2.0, "spark", Color8(0xff, 0xd7, 0x9a) if i % 3 else Color8(0xea, 0xfc, 0xff))
		var u: float = v.t - V_BURST
		var CX := W / 2.0
		var side := -1.0 if v.bx < CX - 20.0 else 1.0
		var ox: float = v.bx + side * 14.0
		var oy: float = v.by - 84.0
		if u < V_OUT:
			var s: float = ease.call(u / V_OUT)
			pos = Vector2(v.bx + (ox - v.bx) * s, v.by + (oy - v.by) * s)
			bank = side * 0.4 * s
			if r.randf() < 0.6: _vfx(pos.x + r.randf_range(-4, 4), pos.y + 14, r.randf_range(-30, 30), r.randf_range(40, 120), 0.4, 2.0, "spark", Color8(0xff, 0xd7, 0x9a))
		elif u < V_OUT + V_SWOOP:
			# a wide arc out to the side and back down to the middle, low, banked hard into the turn
			var s := (u - V_OUT) / V_SWOOP
			var e := s * s * (3.0 - 2.0 * s)
			var q := 1.0 - e
			var mx := clampf(v.bx + side * 130.0, 40.0, W - 40.0)
			var my := (oy + V_LOW) / 2.0 - 30.0
			var n := Vector2(q * q * ox + 2.0 * q * e * mx + e * e * CX, q * q * oy + 2.0 * q * e * my + e * e * V_LOW)
			var vx := (n.x - pos.x) / maxf(dt, 0.001)
			pos = n
			bank += (clampf(vx / 160.0, -1.0, 1.0) - bank) * minf(1.0, dt * 10.0)
		elif u < V_OUT + V_SWOOP + V_SETTLE:
			var s := (u - V_OUT - V_SWOOP) / V_SETTLE
			pos = Vector2(CX, V_LOW + sin(s * PI) * 4.0)
			bank *= maxf(0.0, 1.0 - dt * 12.0)
		else:
			# the corkscrew: nose up, rolling about its own length, slow then fast, then the afterburner kicks
			var s := (u - V_OUT - V_SWOOP - V_SETTLE) / V_CORK
			var spin_up := minf(1.0, s / 0.15)
			bank = 0.0
			if not v.cork:
				v.cork = true
				flash = maxf(flash, 0.18)
				shake = maxf(shake, 0.55)
				sfx.play("sx_release", 1.0, 0.0, 0.7)
				for i in 22:
					var a := PI / 2.0 + r.randf_range(-0.9, 0.9)
					var sp := r.randf_range(60, 220)
					_vfx(pos.x + r.randf_range(-5, 5), pos.y + 20, cos(a) * sp * 1.4, sin(a) * sp, r.randf_range(0.35, 0.6), r.randf_range(5, 10), "fire")
				for i in 8:
					var sd := 1.0 if i % 2 else -1.0
					_vfx(pos.x + sd * r.randf_range(6, 12), pos.y + 26, sd * r.randf_range(90, 170), r.randf_range(10, 50), r.randf_range(0.9, 1.4), r.randf_range(9, 15), "smoke", SMOKE)
			if r.randf() < 0.9: _vfx(pos.x + r.randf_range(-3, 3), pos.y + 34, r.randf_range(-25, 25), r.randf_range(140, 260), r.randf_range(0.2, 0.35), 2.0, "spark", Color8(0x9f, 0xe6, 0xff) if r.randf() < 0.5 else Color8(0x3a, 0xa8, 0xff))
			if r.randf() < 0.3: _vfx(pos.x + r.randf_range(-4, 4), pos.y + 84, r.randf_range(-20, 20), r.randf_range(30, 90), r.randf_range(0.8, 1.2), r.randf_range(7, 12), "smoke", SMOKE)
			v.roll += TAU * (6.0 if v.blast else 3.0) * spin_up * dt / V_CORK
			pos.x = CX
			if s < V_KICK: pos.y = V_LOW - V_CLIMB * pow(s / V_KICK, 1.6)
			else:
				if not v.blast:
					v.blast = true
					v.vy = 260.0
					flash = maxf(flash, 0.16)
					shake = maxf(shake, 0.7)
					sfx.play("sx_big_enemy", 1.0, 0.0, 0.8)
					death_ring(pos.x, pos.y + 30.0)
					for i in 26:
						var a := PI / 2.0 + r.randf_range(-0.5, 0.5)
						var sp := r.randf_range(200, 480)
						_vfx(pos.x + r.randf_range(-4, 4), pos.y + 30, cos(a) * sp * 0.8, sin(a) * sp, r.randf_range(0.25, 0.5), 2.0, "spark", Color.WHITE if r.randf() < 0.5 else Color8(0x7f, 0xd8, 0xff))
				v.vy += 5200.0 * dt
				pos.y -= v.vy * dt
				for i in 3: _vfx(pos.x + r.randf_range(-10, 10), pos.y + r.randf_range(-10, 30), 0.0, r.randf_range(500, 900), r.randf_range(0.08, 0.16), 2.0, "spark", Color8(0xcf, 0xef, 0xff) if i else Color.WHITE)
		if v.t >= V_BURST + V_OUT + V_SWOOP + V_SETTLE + V_CORK or pos.y < -40.0:
			v.done = true
			stage_clear(v.ft)
	if dt > 0.0: hunter_vx = (pos.x - px) / dt
var hunter_vx := 0.0

func stage_clear(boss_t: float) -> void:
	if clear_t >= 0.0: return
	clear_t = 0.0
	stage.enabled = false
	audio_cue("stage_clear")
	clear_score0 = score
	var ships: int = maxi(lives, 0)
	var boss_bonus: int = int(maxf(0.0, BOSS_PAR - boss_t)) * 1000
	clear_rows = [
		["GRAFTS", str(stats.grafts), 0],
		["RED GRAZES", str(stats.red_grazes), 0],
		["PLATES THROWN", str(stats.plates_thrown), 0],
		["SHIPS LEFT", "%d x 10000" % ships, ships * 10000],
		["BOSS TIME", "%d:%02d" % [int(boss_t) / 60, int(boss_t) % 60], boss_bonus],
	]
	for r in clear_rows: r.append(false)
	if mode == "bot": print("HIGH ORBIT CLEAR t=%.1f boss=%.1f ships=%d" % [t, boss_t, ships])

func _tick_clear(dt: float) -> void:
	clear_t += dt
	inv = maxf(inv, 0.5)
	for i in clear_rows.size():
		var r: Array = clear_rows[i]
		if not r[3] and clear_t >= CLEAR_T0 + i * CLEAR_ROW_DT:
			r[3] = true
			score += r[2]
	if mode == "play" and clear_t > _clear_ready() and menus.view == "" and Input.is_action_just_pressed("release"):
		end_run(true)

func _clear_ready() -> float:
	return CLEAR_T0 + (clear_rows.size() + 2) * CLEAR_ROW_DT + 1.0

func _draw_clear() -> void:
	if clear_t < 1.0: return
	var font := ThemeDB.fallback_font
	draw_rect(Rect2(0, 0, W, H), Color(0.03, 0.04, 0.06, clampf(clear_t - 1.0, 0.0, 1.0) * 0.62))
	var a0 := clampf((clear_t - 1.0) / 0.4, 0.0, 1.0)
	draw_string(font, Vector2(1, 135), "SPIRE FALLEN", HORIZONTAL_ALIGNMENT_CENTER, W, 24, Color(C_WINE, a0))
	draw_string(font, Vector2(0, 134), "SPIRE FALLEN", HORIZONTAL_ALIGNMENT_CENTER, W, 24, Color(C_BONE, a0))
	draw_string(font, Vector2(0, 154), "HIGH ORBIT  ·  CLEAR", HORIZONTAL_ALIGNMENT_CENTER, W, 9, Color(C_HUD, a0 * 0.7))
	draw_rect(Rect2(W / 2.0 - 110, 164, 220, 1), Color(C_WINE, a0))
	var y := 196.0
	var rows: Array = clear_rows.duplicate()
	rows.append(["STAGE SCORE", "%d" % clear_score0, 0, true])
	rows.append(["TOTAL", "%d" % score, 0, true])
	for i in rows.size():
		var r: Array = rows[i]
		var u := clampf((clear_t - CLEAR_T0 - i * CLEAR_ROW_DT) / 0.15, 0.0, 1.0)
		if u <= 0.0: continue
		var big := i >= rows.size() - 2
		var sl := (1.0 - u) * 13.0
		var col := Color(1, 1, 1, u) if big else Color(C_HUD, u * 0.85)
		draw_string(font, Vector2(42 + sl, y), r[0], HORIZONTAL_ALIGNMENT_LEFT, -1, 11 if big else 10, col)
		draw_string(font, Vector2(42, y), r[1], HORIZONTAL_ALIGNMENT_RIGHT, 193, 12 if big else 10, Color(C_HUD, u))
		if r[2] > 0:
			# bonuses paid on this screen are the only gold figures
			draw_string(font, Vector2(42, y), "+%d" % r[2], HORIZONTAL_ALIGNMENT_RIGHT, 276, 9, Color(C_GOLD, u))
		y += 22.0 if i == rows.size() - 3 else 17.0
	if clear_t > _clear_ready():
		var pa := 0.75 + 0.25 * sin(t * 4.0)
		draw_string(font, Vector2(0, y + 40), "PRESS RELEASE TO PLAY AGAIN", HORIZONTAL_ALIGNMENT_CENTER, W, 9, Color(C_HUD, pa))

# game over: an arcade continue (9 s to press release; the score starts again from 0)
var over_t := -1.0
var continues := 0
var paused := false
var title_t := 0.0

# ---------------------------------------------------------------- title, pause, window

# the title waits for a press of release (or Start), over the planet with its song
func _tick_title(delta: float) -> void:
	title_t += delta
	bg.tick(delta)
	if menus.view == "hangar":
		menus.tick(delta)
		if menus.hangar_result == "fly":
			menus.hangar_result = ""
			mode = "play"
			story_cue("bio_s2")
			audio_cue("stage_start")
		elif menus.hangar_result == "back":
			menus.hangar_result = ""
			title_t = 0.6
		return
	if menus.tick(delta) or title_t < 0.6: return
	var pick: String = menus.menu_tick(menus.TITLE_ROWS)
	if Input.is_action_just_pressed("pause"): pick = "START"
	match pick:
		"START":
			menus.open_hangar()   # the weapon select sits between the title and the run
		"HIGH SCORES": menus.open_scores("title")
		"OPTIONS": menus.open_options("title")
		"QUIT": get_tree().quit()

func _draw_title() -> void:
	var font := ThemeDB.fallback_font
	var a := minf(1.0, title_t * 1.5)
	draw_rect(Rect2(0, 0, W, H), Color(0.02, 0.02, 0.04, 0.35))
	if menus.view != "": return
	draw_string(font, Vector2(1, 231), "HIGH ORBIT", HORIZONTAL_ALIGNMENT_CENTER, W, 32, Color(C_WINE, a))
	draw_string(font, Vector2(0, 230), "HIGH ORBIT", HORIZONTAL_ALIGNMENT_CENTER, W, 32, Color(C_BONE, a))
	draw_string(font, Vector2(0, 252), "GRAFT  ·  TEST STAGE", HORIZONTAL_ALIGNMENT_CENTER, W, 9, Color(C_HUD, a * 0.7))
	menus.draw_rows(menus.TITLE_ROWS, 336, a)
	var rows := ["MOVE   stick, d-pad, arrows or WASD", "FOCUS   shoulders or triggers, Shift", "RELEASE   pad A or X, keys X or K (hold: throw all)",
		"PAUSE   Start or Esc        FULL SCREEN   F11        LOOK   F2 or right stick", "NOTE FOR THE TEAM   F9: draw and type on a paused frame"]
	for i in rows.size():
		draw_string(font, Vector2(0, 470 + i * 16), rows[i], HORIZONTAL_ALIGNMENT_CENTER, W, 8, Color(C_HUD, a * 0.55))

func _draw_pause() -> void:
	var font := ThemeDB.fallback_font
	draw_rect(Rect2(0, 0, W, H), Color(0.02, 0.02, 0.04, 0.6))
	draw_string(font, Vector2(0, 270), "PAUSED", HORIZONTAL_ALIGNMENT_CENTER, W, 24, C_BONE)
	menus.draw_rows(menus.PAUSE_ROWS, 310, 1.0)
	draw_string(font, Vector2(0, 412), "START / ESC TO GO ON   ·   F9 NOTE   ·   Q TO QUIT", HORIZONTAL_ALIGNMENT_CENTER, W, 8, Color(C_HUD, 0.5))

# the note tool reads events first, ahead of its own text box, so Esc and the mouse reach it
func _input(ev: InputEvent) -> void:
	if notes != null and notes.active() and notes.input(ev): get_viewport().set_input_as_handled()

func _unhandled_input(ev: InputEvent) -> void:
	if ev is InputEventKey and menus != null and menus.key(ev): return
	if ev is InputEventKey and ev.pressed and not ev.echo and (ev.keycode == KEY_F11 or (ev.keycode == KEY_ENTER and ev.alt_pressed)):
		var fs := DisplayServer.window_get_mode() == DisplayServer.WINDOW_MODE_FULLSCREEN
		DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED if fs else DisplayServer.WINDOW_MODE_FULLSCREEN)

func _tick_over(delta: float) -> void:
	over_t += delta
	if over_t > 0.8 and Input.is_action_just_pressed("release"):
		over_t = -1.0
		audio_cue("resume")
		continues += 1
		lives = LIVES
		run_best = maxi(run_best, score)
		score = 0
		respawn_t = 0.0
	elif over_t > 9.8 and over_t < 50.0:
		over_t = 99.0   # the real game over: the game over song from here
		audio_cue("resume")
		audio_cue("game_over")
		sfx.music("gameover")
		end_run(false)

# the end of a run: a score for the top ten goes to name entry, then the top ten; anything else back to the title.
# With continues, the run's best score counts (a continue starts the score again from 0).
func end_run(cleared: bool) -> void:
	var s := maxi(run_best, score)
	if mode == "play" and menus.qualifies(s): menus.start_names(s, cleared)
	else: get_tree().reload_current_scene()

func _draw_over() -> void:
	var font := ThemeDB.fallback_font
	draw_rect(Rect2(0, 0, W, H), Color(0.03, 0.04, 0.06, minf(0.6, over_t)))
	draw_string(font, Vector2(0, 280), "GAME OVER", HORIZONTAL_ALIGNMENT_CENTER, W, 24, C_BONE)
	draw_string(font, Vector2(0, 306), "CONTINUE?  %d" % maxi(0, 9 - int(over_t)), HORIZONTAL_ALIGNMENT_CENTER, W, 12, C_HUD)
	var pa := 0.75 + 0.25 * sin(t * 4.0)
	draw_string(font, Vector2(0, 330), "PRESS RELEASE", HORIZONTAL_ALIGNMENT_CENTER, W, 9, Color(C_HUD, pa))

func slowmo(dur: float, k: float) -> void:
	slow_t = dur
	slow_k = k
var tex := {}
var dims := {}

func _ready() -> void:
	scale = Vector2(2, 2)
	for i in 3:
		rings[i].resize(RING_N[i])
		rings[i].fill(null)
	_bind_input()
	_load_art()
	stage = preload("res://scripts/stage.gd").new(self)
	bg = preload("res://scripts/bg.gd").new(self)
	hunter = preload("res://scripts/hunter.gd").new(self)
	if ResourceLoader.exists("res://scripts/story.gd"): story = load("res://scripts/story.gd").new(self)
	if ResourceLoader.exists("res://scripts/marks.gd"): marks = load("res://scripts/marks.gd").new(self)
	weapons = preload("res://scripts/weapons.gd").new(self)
	sfx = preload("res://scripts/sfx.gd").new()
	add_child(sfx)
	menus = preload("res://scripts/menus.gd").new(self)
	menus.setup_audio()
	story_on = menus.story
	notes = preload("res://scripts/notes.gd").new(self)
	glow_node = preload("res://scripts/glow.gd").new(self)
	add_child(glow_node)
	set_crt(menus.crt)
	warn_sign = preload("res://scripts/warn.gd").new(self)
	var args := OS.get_cmdline_user_args()
	var seed := 6
	var secs := 60.0
	for a in args:
		if a.begins_with("--seed="): seed = int(a.substr(7))
		elif a.begins_with("--secs="): secs = float(a.substr(7))
		elif a.begins_with("--shot="): shot_path = a.substr(7)
		elif a.begins_with("--at="): shot_at = float(a.substr(5))
		elif a.begins_with("--victory="): vic_test = float(a.substr(10))   # frame check: end the stage at this time
		elif a.begins_with("--warn="): warn_test = float(a.substr(7))   # frame check: show the Admiral's WARNING at this time
		elif a.begins_with("--bolts="): bolt_test = float(a.substr(8))   # frame check: a fan of the Admiral's red bolts
		elif a.begins_with("--og="): og_test = float(a.substr(5))   # frame check: fill the shell at this time, let it go 4.3 s later
		elif a == "--nostory": story_on = false
		elif a.begins_with("--look="): set_look(int(a.substr(7)))
		elif a == "--autoplay": autoplay = true
		elif a == "--crt": set_crt(true)   # test flag: the CRT filter on for a frame render
		elif a == "--motion=new": hunter.motion2 = true   # HO-04: the Hunter's motion v2 (hunter.gd)
		elif a.begins_with("--motionproof="):
			proof_out = a.substr(14)
			autoplay = true
		elif a.begins_with("--frames="):
			# test only (HO-07 boss review): --frames=from:to:every --framedir=DIR fast-forwards the bot and saves a frame
			# at each time (DIR/f_TTTT.png, game time in tenths)
			var r := a.substr(9).split(":")
			var x := float(r[0])
			while x <= float(r[1]) + 0.001:
				frame_at.append(x)
				x += float(r[2])
			autoplay = true
		elif a.begins_with("--framedir="): frame_dir = a.substr(11)
		elif a.begins_with("--gun="): weapons.set_idx(int(a.substr(6)))   # --gun=0..5: SPREAD TALON SEEKER SHEAR PEARL LEECH
	if ("--bot" in args or "--test" in args) and not Array(args).any(func(a): return a.begins_with("--gun=")):
		weapons.set_idx(0)   # the bot and the fixtures fly the default gun (SPREAD) unless told otherwise
	if shot_path != "": autoplay = true
	if "--title" in args or not autoplay and not ("--clear" in args) and not ("--test" in args) and not ("--bot" in args): mode = "title"
	if "--clear" in args: stage.later(0.5, func(): stage_clear(80.0))   # preview the clear screen
	for a in args:   # --menu=options|scores|names: a frame of a menu screen (with --title --shot)
		if a == "--menu=options": menus.open_options("title")
		elif a == "--menu=scores": menus.open_scores("title")
		elif a == "--menu=names": menus.start_names(123456, true)
		elif a == "--menu=hangar": menus.open_hangar()
	rng.seed = seed
	run_seed = seed
	mrng.seed = seed * 7919 + 1789
	if "--test" in args:
		mode = "test"
		_run_fixtures()
		get_tree().quit(1 if _fails > 0 else 0)   # a failing fixture fails the run (HO-01, #17)
	elif "--bot" in args:
		mode = "bot"
		var n := int(secs / STEP)
		var sim_us := 0
		var peak_parts := 0                  # effect particles at their busiest (HO-02: the Admiral's death)
		for i in n:
			_bot_input()
			var t0 := Time.get_ticks_usec()
			sim(STEP)
			sim_us += Time.get_ticks_usec() - t0
			peak_parts = maxi(peak_parts, parts.size())
		var us := float(sim_us) / n
		print("HIGH ORBIT BOT seed=%d secs=%.0f score=%d deaths=%d grafts=%d red_grazes=%d releases=%d thrown=%d kills=%d broken=%d peak_bullets=%d medals=%d/%d best=%d sim_step_us=%.1f peak_parts=%d cap_drops=%d/%d" % [
			seed, secs, score, stats.deaths, stats.grafts, stats.red_grazes, stats.releases, stats.plates_thrown,
			stats.kills, stats.broken, stats.shots_peak, stats.medals, stats.medal_score, stats.medal_best, us, peak_parts, cap_shots, cap_parts])
		print("HIGH ORBIT STAGE t=%.1f events=%d/%d section=%s skipped=%s" % [stage.stage_t, stage.ev_i, stage.events.size(), stage.section, stage.skipped])
		get_tree().quit()

# ---------------------------------------------------------------- input

func _bind_input() -> void:
	var keys := {
		"up": [KEY_UP, KEY_W], "down": [KEY_DOWN, KEY_S], "left": [KEY_LEFT, KEY_A], "right": [KEY_RIGHT, KEY_D],
		"focus": [KEY_SHIFT], "release": [KEY_X, KEY_K], "pause": [KEY_ESCAPE, KEY_P], "quit": [KEY_Q],
		"look": [KEY_F2], "back": [KEY_BACKSPACE], "note": [KEY_F9],
	}
	var pads := {"focus": [JOY_BUTTON_LEFT_SHOULDER, JOY_BUTTON_RIGHT_SHOULDER], "release": [JOY_BUTTON_A, JOY_BUTTON_X], "pause": [JOY_BUTTON_START], "quit": [JOY_BUTTON_BACK], "look": [JOY_BUTTON_RIGHT_STICK], "back": [JOY_BUTTON_B],
		"up": [JOY_BUTTON_DPAD_UP], "down": [JOY_BUTTON_DPAD_DOWN], "left": [JOY_BUTTON_DPAD_LEFT], "right": [JOY_BUTTON_DPAD_RIGHT]}
	for act in keys:
		if not InputMap.has_action(act): InputMap.add_action(act, 0.3)
		for k in keys[act]:
			var e := InputEventKey.new()
			e.physical_keycode = k
			InputMap.action_add_event(act, e)
		for b in pads.get(act, []):
			var j := InputEventJoypadButton.new()
			j.button_index = b
			InputMap.action_add_event(act, j)
	# the left stick and the triggers
	var axes := {"left": [JOY_AXIS_LEFT_X, -1.0], "right": [JOY_AXIS_LEFT_X, 1.0], "up": [JOY_AXIS_LEFT_Y, -1.0], "down": [JOY_AXIS_LEFT_Y, 1.0]}
	for act in axes:
		var m := InputEventJoypadMotion.new()
		m.axis = axes[act][0]
		m.axis_value = axes[act][1]
		InputMap.action_add_event(act, m)
	for ax in [JOY_AXIS_TRIGGER_LEFT, JOY_AXIS_TRIGGER_RIGHT]:
		var m2 := InputEventJoypadMotion.new()
		m2.axis = ax
		m2.axis_value = 1.0
		InputMap.action_add_event("focus", m2)

# HO-04 motion proof (test only, --motionproof=/path/prefix): no waves, the ship flies a set route (neutral, a hard
# left, a reversal right, a stop, Focus in while drifting, Focus out) one sim step per frame, and every second frame
# is cropped round the ship and saved as prefix_NNN.png. Run once with --motion=new and once without to compare.
var proof_out := ""
var frame_at: Array = []
var frame_dir := "/tmp"
var frame_busy := false
var proof_t := 0.0
var proof_n := 0
const PROOF_END := 3.2
func _proof_input() -> void:
	var p := proof_t
	in_release = false
	in_focus = p >= 1.9 and p < 2.6
	if p < 0.4: in_move = Vector2.ZERO
	elif p < 1.0: in_move = Vector2(-1, 0)
	elif p < 1.6: in_move = Vector2(1, 0)
	elif p < 1.9: in_move = Vector2.ZERO
	elif p < 2.6: in_move = Vector2(-0.45, 0)
	else: in_move = Vector2.ZERO
	proof_t += STEP

func _proof_frame() -> void:
	await RenderingServer.frame_post_draw
	var im := get_viewport().get_texture().get_image()
	var cx := int((pos.x - round(pan)) * 2.0)
	var cy := int(pos.y * 2.0)
	var r := Rect2i(clampi(cx - 110, 0, im.get_width() - 220), clampi(cy - 150, 0, im.get_height() - 260), 220, 260)
	im.get_region(r).save_png("%s_%03d.png" % [proof_out, proof_n])
	proof_n += 1

func _read_input() -> void:
	in_move = Input.get_vector("left", "right", "up", "down")
	in_focus = Input.is_action_pressed("focus")
	in_release = Input.is_action_pressed("release")

func _process(delta: float) -> void:
	if mode == "title":
		sfx.music("title")
		_tick_title(delta)
		queue_redraw()
		if shot_path != "" and title_t >= shot_at: _save_shot()
		return
	if mode != "play": return
	if notes.active():
		notes.tick(delta)
		return
	if menus.view != "" and not paused:
		menus.tick(delta)
		bg.tick(delta)
		queue_redraw()
		return
	if Input.is_action_just_pressed("note") and not paused and not autoplay:
		notes.open()
		return
	if Input.is_action_just_pressed("look"): set_look(look + 1)
	look_t = maxf(0.0, look_t - delta)
	# the stage song starts with the opening scene, not after it (Pat's notes, Dec 18)
	sfx.music("gameover" if over_t >= 50.0 else ("results" if clear_t >= 0.0 else ("boss" if song_boss else "bio")))
	if story != null and story.active():
		# a story scene: the game holds still; the scene reads its own presses (release = next line, pause = skip)
		story.tick(delta)
		queue_redraw()
		return
	if paused:
		if menus.tick(delta):
			queue_redraw()
			return
		var pick: String = menus.menu_tick(menus.PAUSE_ROWS)
		if Input.is_action_just_pressed("pause") or Input.is_action_just_pressed("back"): pick = "GO ON"
		elif Input.is_action_just_pressed("quit"): pick = "QUIT"
		match pick:
			"GO ON":
				paused = false
				audio_cue("resume")
			"OPTIONS": menus.open_options("pause")
			"TAKE A NOTE":
				paused = false
				notes.from_pause = true
				notes.open()
			"QUIT": get_tree().quit()
		queue_redraw()
		return
	if Input.is_action_just_pressed("pause") and over_t < 0.0 and clear_t < 0.0 and not autoplay:
		paused = true
		menus.row = 0
		audio_cue("pause")
		queue_redraw()
		return
	if over_t >= 0.0:
		_tick_over(delta)
		queue_redraw()
		return
	# slow motion: only on the final boss death (Pat, Dec 14)
	if slow_t > 0.0:
		slow_t = maxf(0.0, slow_t - delta)
		acc += minf(delta, 0.1) * slow_k
	elif stop_t > 0.0:
		stop_t = maxf(0.0, stop_t - delta)   # a release's hit stop: the game holds for a beat
	else: acc += minf(delta, 0.1)
	if proof_out != "":
		acc = STEP   # the proof runs exactly one sim step per drawn frame
		stage.hold_timeline = true
		guard_t = 9.0   # no blink (inv blinks the ship)
		if proof_t == 0.0:
			enter_t = 0.0
			pos = Vector2(W / 2.0, 470.0)
	if not frame_at.is_empty():
		if frame_busy: return
		var gap: float = frame_at[0] - t
		acc = clampf(gap, STEP, 3.0) if gap > STEP else STEP   # fast-forward between frames, one step onto each
	_tick_shocks(delta)
	while acc >= STEP:
		if proof_out != "":
			_proof_input()
			if proof_t > 0.2 and int(proof_t / STEP) % 2 == 0: _proof_frame()
			if proof_t >= PROOF_END: get_tree().quit()
		elif autoplay: _bot_input()
		else: _read_input()
		sim(STEP)
		acc -= STEP
		if bolt_test >= 0.0 and t >= bolt_test:
			bolt_test = -1.0
			for j in range(-3, 4):
				var bb = fire(W / 2.0 + j * 30.0, 80.0, aim(W / 2.0 + j * 30.0, 80.0), 120.0, true, 11)
				if bb != null: bb.r = 4.0
		if warn_test >= 0.0 and t >= warn_test:
			warn_test = -1.0
			plate = {"t": 0.0, "dur": 4.2, "a": "THE PALE ADMIRAL", "b": "GUARDIAN", "c": "THE FLAGSHIP GREW INTO THE SPIRE"}
		if vic_test >= 0.0 and t >= vic_test:
			vic_test = -1.0
			stage.over = true
			start_victory(W / 2.0, 120.0, t)
		if og_test >= 0.0 and t >= og_test and alive:
			if plate_count() < 36:
				for ri in 3:
					for si in RING_N[ri]:
						if rings[ri][si] == null:
							var q := Plate.new()
							q.ring = ri
							q.slot = si
							rings[ri][si] = q
			if full_t >= OVERGROW_HOLD + 0.3:
				release(true)
				og_test = -1.0
	queue_redraw()
	if not frame_at.is_empty() and t >= frame_at[0] - STEP * 0.5: _frame_save()
	if shot_path != "" and t >= shot_at: _save_shot()

func _frame_save() -> void:
	frame_busy = true
	var at: float = frame_at.pop_front()
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("%s/f_%04d.png" % [frame_dir, int(round(at * 10))])
	frame_busy = false
	if frame_at.is_empty(): get_tree().quit()

func _save_shot() -> void:
	var path := shot_path
	shot_path = ""
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(path)
	print("saved ", path)
	get_tree().quit()

# ---------------------------------------------------------------- simulation

func sim(dt: float) -> void:
	t += dt
	_tick_pan()
	stage.tick(dt)
	bg.tick(dt)
	if victory.is_empty(): _tick_player(dt)
	else: _tick_victory(dt)
	_tick_shell(dt)
	hunter.tick(dt)
	weapons.tick(dt)
	_tick_bolts(dt)
	_tick_foes(dt)
	_tick_lasers(dt)
	weapons.siphon(dt)
	_tick_shots(dt)
	_tick_shards(dt)
	_tick_parts(dt)
	_tick_og(dt)
	_tick_cores(dt)
	_tick_medals(dt)
	_tick_coins(dt)
	if marks != null: marks.tick(dt)
	_tick_score(dt)
	shake = maxf(0.0, shake - dt)
	if clear_t >= 0.0: _tick_clear(dt)
	if not plate.is_empty():
		plate.t += dt
		if plate.t > plate.dur: plate = {}
	if warn_sign != null: warn_sign.tick()
	heat = minf(1.0, heat + 0.002 * dt)
	flash = maxf(0.0, flash - dt * 2.5)
	stats.shots_peak = maxi(stats.shots_peak, shots.size())

func rings_started() -> int:
	var n := 0
	for i in 3:
		if ring_count(i) > 0: n += 1
	return n

func ring_count(i: int) -> int:
	var n := 0
	for g in rings[i]:
		if g != null: n += 1
	return n

# ---- hooks for Muse's story scenes, boss target marks and music dip (#14, Dec 18)
# story_cue: a scene by id ("bio_s2" at the start, "ossuary", "admiral" as each guardian arrives); bots and frames skip them
func story_cue(id: String) -> void:
	if story != null and story_on and not autoplay and shot_path == "": story.play(id)

# mark: a boss part for the target marks. get() returns {x, y, r, live, hit, ready, broke}, as bioMark in the HTML
func mark(get: Callable, delay: float = 0.0) -> void:
	if marks != null: marks.add(get, delay)

# mark_foe: the same for a part that is its own foe (Ossuary pods and arms, Admiral parts); ready() says when it can be hurt
func mark_foe(o, r: float, delay: float = 0.0, ready: Callable = Callable()) -> void:
	mark(func():
		var hurt: bool = not o.dead and not o.dying
		return {"x": o.x, "y": o.y, "r": r, "live": hurt, "hit": o.d.get("flash", 0.0) > 0.0,
			"ready": hurt and not o.invuln and (not ready.is_valid() or ready.call()), "broke": o.dead}, delay)

# audio_cue: "banner" (with its text), "death", "pause", "resume" for the music dip; quiet until sfx.gd has cue().
# Announcer events: "stage_start", "chain" (arg: the new chain, 10 = max), "chain_lost", "full_graft", "last_ship",
# "overgrowth_ready", "overgrowth", "warning" (arg: boss name), "stage_clear", "continue", "game_over"
func audio_cue(what: String, arg: String = "") -> void:
	if sfx != null and sfx.has_method("cue"): sfx.cue(what, arg)

func plate_count() -> int:
	return ring_count(0) + ring_count(1) + ring_count(2)

func chain_mult() -> float: return 1.0 + 0.5 * chain
func streak_mult() -> float: return 1.0 + minf(streak, 30) / 10.0
func heat_score() -> float: return 1.0 + 0.5 * heat

func add_score(base: float) -> void:
	score += int(round(base * heat_score()))

func _tick_player(dt: float) -> void:
	if not alive:
		respawn_t -= dt
		if respawn_t <= 0.0 and lives < 0 and mode == "play" and not autoplay:
			if over_t < 0.0:
				over_t = 0.0
				# the continue countdown: the stage song plays on, muffled (Pat's note Dec 18); the game over song
				# only comes with the real game over
				audio_cue("pause")
				audio_cue("continue")
			return
		if respawn_t <= 0.0:
			alive = true
			inv = INVULN
			enter_t = ENTRY
			pos = Vector2(START.x, 670)
		return
	inv = maxf(0.0, inv - dt)
	focus = in_focus
	hvk = move_toward(hvk, 1.0 if focus else 0.0, dt / 0.2)
	shell_k += ((0.74 if focus else 1.0) - shell_k) * minf(1.0, 10.0 * dt)
	if enter_t > 0.0:
		enter_t = maxf(0.0, enter_t - dt)
		var u := 1.0 - enter_t / ENTRY
		pos = Vector2(pos.x, lerpf(670.0, START.y, 1.0 - (1.0 - u) * (1.0 - u)))
		return
	var mv := in_move
	if mv.length() > 1.0: mv = mv.normalized()   # diagonal x 0.7071
	var sp: float = SPEED * (weapons.focus_k() if focus else 1.0) * (1.0 - RING_WEIGHT * rings_started())
	var vx := mv.x * sp
	pos += mv * sp * dt
	pos.x = clampf(pos.x, -PAN + 10.0, W + PAN - 10.0)
	pos.y = clampf(pos.y, 90.0, 626.0)
	bank += (clampf(vx / 150.0, -1.0, 1.0) - bank) * minf(1.0, 11.0 * dt)
	graze_flash = maxf(0.0, graze_flash - dt * 3.0)
	# the gun: the shared twin base shot plus the picked weapon's array (scripts/weapons.gd)
	shot_t = maxf(shot_t - dt, -SHOT_EVERY)
	if shot_t <= 0.0 and clear_t < 0.0:
		shot_t += SHOT_EVERY
		sfx.play("sx_gun", 0.2, 0.06, 1.0, 100)
		hunter.fired()
		weapons.fire()
	# release: a tap throws the outermost ring that has plates; holding 0.4 s throws them all
	if in_release and not rel_held:
		rel_held = true
		rel_held_t = 0.0
		rel_done = false
	elif in_release and rel_held:
		rel_held_t += dt
		if not rel_done and rel_held_t >= HOLD_ALL:
			rel_done = true
			release(true)
	elif not in_release and rel_held:
		if not rel_done: release(false)
		rel_held = false

func kill_player() -> void:
	if not alive or inv > 0.0 or guard_t > 0.0 or enter_t > 0.0 or not victory.is_empty(): return
	alive = false
	rumble(0.9, 1.0, 0.45)
	sfx.play("sx_ship_destroyed", 1.05, 0.0)   # the music dip on a death is Muse's audio_cue("death") below
	stats.deaths += 1
	lives -= 1
	respawn_t = RESPAWN
	hunter.rip()
	audio_cue("death")
	if chain > 0: audio_cue("chain_lost")          # announcer hooks (Pat's Dec 18 note: most voice lines missing)
	if lives == 0: audio_cue("last_ship")
	for i in 3: rings[i].fill(null)
	chain = 0
	chain_t = 0.0
	streak = 0
	streak_t = 0.0
	rel_held = false
	weapons.reset_run()
	# bullets clear only under a full white flash; heat never falls on a death
	shots.clear()
	flash = 1.0
	shake = maxf(shake, 0.35)

func slot_pos(ri: int, si: int) -> Vector2:
	var a: float = ring_rot[ri] + TAU * si / RING_N[ri]
	return pos + Vector2(cos(a), sin(a)) * RING_R[ri] * shell_k

func plate_pos(g: Plate) -> Vector2:
	var s := slot_pos(g.ring, g.slot)
	if g.fly <= 0.0: return s
	var u := 1.0 - g.fly / GRAFT_FLY
	if u < GRAFT_REACH: return Vector2(g.fx, g.fy)
	var v := (u - GRAFT_REACH) / (1.0 - GRAFT_REACH)
	var k := 1.0 - (1.0 - v) * (1.0 - v)
	return Vector2(g.fx, g.fy).lerp(s, k)

# the side you graze first grows first; inner ring first; slots alternate sides
func pick_slot(bx: float) -> Vector2i:
	var side := 1 if bx < pos.x else 0
	for ri in 3:
		for sd in [side, 1 - side]:
			for si in RING_N[ri]:
				if rings[ri][si] == null and si % 2 == sd: return Vector2i(ri, si)
	return Vector2i(-1, -1)

func add_plate(bx: float, by: float, frenzy: bool = true) -> bool:
	var p := pick_slot(bx)
	if p.x < 0: return false
	var g := Plate.new()
	g.ring = p.x
	g.slot = p.y
	g.fx = bx
	g.fy = by
	rings[p.x][p.y] = g
	sfx.play("sx_graft", 0.9, 0.03, pow(2.0, minf(streak, 7) / 12.0), 30)   # climbs the graze ladder, +7 semitones at most
	chain_t = CHAIN_TIME
	stats.grafts += 1
	if frenzy: weapons.on_graft(bx, by)   # a graft wakes LEECH (a core's gift of plates does not)
	add_score(40.0 * chain_mult() * streak_mult())
	bump_streak()
	return true

func break_plate(ri: int, si: int) -> void:
	rings[ri][si] = null
	sfx.play("sx_plate_break", 0.85, 0.06)
	stats.broken += 1
	heat = maxf(0.0, heat - 0.01)

func bump_streak() -> void:
	streak += 1
	streak_t = STREAK_TIME

func end_streak() -> void:
	if streak >= 8: add_score(100.0 * streak * chain_mult())
	streak = 0
	streak_t = 0.0

func release(all: bool) -> void:
	if not alive or enter_t > 0.0: return
	var list: Array[Plate] = []
	if all:
		for ri in 3:
			for g in rings[ri]:
				if g != null: list.append(g)
	else:
		for ri in [2, 1, 0]:
			for g in rings[ri]:
				if g != null: list.append(g)
			if list.size() > 0: break
	if list.is_empty(): return
	var n := list.size()
	var rk := n / 36.0
	sfx.play("sx_release", 0.6 + 0.45 * rk, 0.02, 1.05 - 0.1 * rk)
	if rk > 0.4: sfx.duck(0.6 - rk * 0.3, 0.4)
	var rel_mult := 1.0 + n / 6.0
	var og := all and n == 36 and full_t >= OVERGROW_HOLD
	if og: stats.overgrowths += 1
	# chain: +1 for every full ring thrown (bio)
	var counts := [0, 0, 0]
	for g in list: counts[g.ring] += 1
	var full := 0
	for ri in 3:
		if counts[ri] == RING_N[ri]: full += 1
	if full > 0:
		chain = mini(CHAIN_MAX, chain + full)
		if not (all and n == 36): audio_cue("chain", str(chain))   # "Chain three." / "Max chain!" (not over Overgrowth)
	chain_t = CHAIN_TIME
	var value := 0.0
	for g in list:
		value += 50.0 * (1.0 + 2.0 * minf(1.0, n / 36.0))
		var gp := plate_pos(g)
		var a := atan2(gp.y - pos.y, gp.x - pos.x)
		var s := Shard.new()
		s.x = gp.x
		s.y = gp.y
		s.vx = cos(a) * 200.0
		s.vy = sin(a) * 200.0 - 80.0
		s.dmg = 4.0 * rel_mult
		shards.append(s)
		rings[g.ring][g.slot] = null
	# close call: each enemy bullet inside the graze ring at the moment of release pays 100
	for b in shots:
		if Vector2(b.x, b.y).distance_squared_to(pos) < GRAZE_R * GRAZE_R: value += 100.0
	add_score(value * chain_mult())
	# the release wave (HTML 06-graft-shell.js, Pat's Dec 18 note: "a get off me move"): a halo bursts off the ship
	# and wipes every enemy bullet it passes over, R = 50 + 4N; a short moment you can't be hit; a soft flash at 6+
	var R := 50.0 + 4.0 * n
	_halo_sweep(pos.x, pos.y, R * 0.65 + 4.0)
	rel_waves.append({"a": 0.0, "R": R, "halo": n >= 6})
	guard_t = maxf(guard_t, 0.35)
	# as strong as the HTML (Pat's note Dec 18 6:19 PM: "very toned down"): the screen bends round a shockwave,
	# a gold blast disc under the ring, a glow left at its full reach, a shake and a hit stop that grow with the plates
	shock(pos.x, pos.y, 0.5 + n / 30.0, 0.5 + n / 60.0)
	rumble(0.35 + n * 0.02, 0.1 + n * 0.025, 0.14 + n * 0.008)
	shake = maxf(shake, 0.05 + n * 0.006)
	stop_t = maxf(stop_t, 0.03 + n * 0.003)
	if n >= 6: flash = maxf(flash, minf(0.28, 0.06 + n * 0.006))
	stats.releases += 1
	stats.plates_thrown += n
	if og: overgrowth(pos.x, pos.y)

# ---------------------------------------------------------------- Overgrowth (HTML 19b-overgrowth-fx.js, 06-graft-shell.js)
# Filling all 36 slots, holding them 4 s and letting the whole shell go is the game's biggest moment: the screen bleaches
# gold, three shockwaves roll out, a storm of seed petals blows to the edges, and every enemy bullet bursts into gold.
const OG_LIFE := 2.2
const OG_HUE := [Color8(0xff, 0xf2, 0xb0), Color8(0xff, 0xcf, 0x5a), Color8(0xff, 0xb3, 0x47), Color8(0xc8, 0xff, 0xb0)]
const OG_SPARK := [Color8(0xff, 0xf6, 0xc8), Color8(0xff, 0xd7, 0x6a), Color8(0xff, 0xb3, 0x47), Color8(0xb8, 0xff, 0xcf)]
var og_fx := {}
var og_ready := false
var og_ready_t := 0.0
var og_waves: Array = []               # {x, y, a, s, al}: gold rings rolling out

func og_wave(x: float, y: float, sc: float, al: float) -> void:
	og_waves.append({"x": x, "y": y, "a": 0.0, "s": sc, "al": al})
	shock(x, y, sc, al)

func overgrowth(x: float, y: float) -> void:
	og_ready = false
	var petals: Array = []
	for i in 64:
		petals.append({"a": i / 64.0 * TAU + fxr.randf_range(-0.05, 0.05), "v": fxr.randf_range(0.65, 1.15),
			"s": fxr.randf_range(2.4, 4.6), "hue": i % 4})
	og_fx = {"x": x, "y": y, "t": 0.0, "petals": petals}
	flash = maxf(flash, 0.45)
	shake = maxf(shake, 0.75)
	og_wave(x, y, 2.2, 0.9)
	stage.later(0.14, func():
		og_wave(x, y, 1.6, 0.8)
		shake = maxf(shake, 0.5))
	stage.later(0.32, func(): og_wave(x, y, 1.2, 0.7))
	for i in 70:
		var a := fxr.randf() * TAU
		var v := fxr.randf_range(120, 520)
		part(x, y, cos(a) * v, sin(a) * v, fxr.randf_range(0.5, 1.1), fxr.randf_range(1.6, 3.4), "spark", OG_SPARK[i % 4])
	# every enemy bullet bursts into gold under the flash
	for b in shots: spark(b.x, b.y, 2, Color8(0xff, 0xe4, 0x8a), 60.0)
	shots.clear()
	add_score(10000.0 * maxf(1.0, chain))
	sfx.play("sx_release", 1.0, 0.0, 0.82)
	sfx.play("bio_cancel", 0.9, 0.0, 0.9)
	sfx.duck(0.3, 1.2)
	audio_cue("overgrowth")

var rel_waves: Array = []
var rel_halos: Array = []              # the glow a big release leaves at its full reach
const C_REL := Color8(0xff, 0xd7, 0x9a)
var shocks: Array = []                 # screen-bending shockwaves {x, y, t, life, s} (HTML 00b-post.js wave())
var shock_rect: ColorRect

# Controller rumble (Pat picked it, Dec 18 8:19 PM; Options > RUMBLE): a hit on your ship, a release (stronger with
# more plates thrown), a big enemy and a boss going down. weak = the light motor, strong = the heavy one.
func rumble(weak: float, strong: float, secs: float) -> void:
	if menus == null or not menus.rumble: return
	for d in Input.get_connected_joypads():
		Input.start_joy_vibration(d, clampf(weak, 0.0, 1.0), clampf(strong, 0.0, 1.0), secs)

# CRT filter (Pat picked it, Dec 18 8:19 PM; Options > CRT, off by default): shaders/crt.gdshader over everything
var glow_node                          # scripts/glow.gd: the bullet glow
var crt_layer: CanvasLayer
func set_crt(on: bool) -> void:
	if on and crt_layer == null:
		crt_layer = CanvasLayer.new()
		crt_layer.layer = 50
		var r := ColorRect.new()
		r.size = Vector2(W * 2.0, H * 2.0)
		r.mouse_filter = Control.MOUSE_FILTER_IGNORE
		var m := ShaderMaterial.new()
		m.shader = load("res://shaders/crt.gdshader")
		r.material = m
		crt_layer.add_child(r)
		add_child(crt_layer)
	if crt_layer != null: crt_layer.visible = on

func shock(x: float, y: float, sc: float, life: float) -> void:
	if shocks.size() >= 8: shocks.pop_front()
	shocks.append({"x": x, "y": y, "t": 0.0, "life": life, "s": sc})

func _tick_shocks(delta: float) -> void:
	if shock_rect == null:
		shock_rect = ColorRect.new()
		shock_rect.size = Vector2(W, H)
		shock_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
		var sh := Shader.new()
		sh.code = """shader_type canvas_item;
uniform sampler2D screen_tex : hint_screen_texture, filter_nearest;
uniform vec4 wv[8];
uniform int nw;
uniform float aspect;
void fragment() {
	vec2 u = SCREEN_UV;
	for (int i = 0; i < 8; i++) {
		if (i >= nw) break;
		vec4 w = wv[i];
		vec2 d = u - w.xy; d.x *= aspect;
		float r = length(d);
		float q = (r - w.z) / 0.045;
		float f = exp(-q * q) * w.w;
		if (r > 0.0001) u -= vec2(d.x / aspect, d.y) / r * f * 0.022;
	}
	COLOR = texture(screen_tex, u);
}"""
		var m := ShaderMaterial.new()
		m.shader = sh
		shock_rect.material = m
		add_child(shock_rect)
	for w in shocks: w.t += delta
	shocks = shocks.filter(func(w): return w.t < w.life)
	shock_rect.visible = not shocks.is_empty()
	if not shock_rect.visible: return
	var wv := PackedVector4Array()
	for i in 8:
		if i < shocks.size():
			var w: Dictionary = shocks[i]
			var k: float = w.t / w.life
			wv.append(Vector4((w.x - round(pan)) / W, w.y / H, (14.0 + k * 150.0 * w.s) / H, w.s * pow(1.0 - k, 1.6)))
		else: wv.append(Vector4.ZERO)
	var mat: ShaderMaterial = shock_rect.material
	mat.set_shader_parameter("wv", wv)
	mat.set_shader_parameter("nw", shocks.size())
	mat.set_shader_parameter("aspect", W / H)

var guard_t := 0.0

func _halo_sweep(x: float, y: float, r: float) -> void:
	var keep: Array[Shot] = []
	for b in shots:
		if (b.x - x) * (b.x - x) + (b.y - y) * (b.y - y) < r * r:
			spark(b.x, b.y, 2, Color8(0xff, 0x80, 0x80) if b.red else Color8(0xff, 0xc4, 0xdc), 60.0)
		else: keep.append(b)
	shots = keep

func _tick_og(dt: float) -> void:
	guard_t = maxf(0.0, guard_t - dt)
	for w in rel_waves:
		w.a += dt
		if alive: _halo_sweep(pos.x, pos.y, w.R * (0.65 + 0.4 * minf(1.0, w.a / 0.4)) + 4.0)
	for w in rel_waves:
		if w.a >= 0.4 and w.halo: rel_halos.append({"a": 0.0, "R": w.R})
	rel_waves = rel_waves.filter(func(w): return w.a < 0.4)
	for h in rel_halos: h.a += dt
	rel_halos = rel_halos.filter(func(h): return h.a < 0.35)
	for w in og_waves: w.a += dt
	og_waves = og_waves.filter(func(w): return w.a < 0.9)
	if not og_fx.is_empty():
		og_fx.t += dt
		if og_fx.t >= OG_LIFE: og_fx = {}
	# hold all 36 for OVERGROW_HOLD and Overgrowth is ready: a gold ring rolls off the shell and a chime, once
	var now := alive and victory.is_empty() and plate_count() == 36 and full_t >= OVERGROW_HOLD
	if now and not og_ready:
		og_ready_t = 1.0
		og_wave(pos.x, pos.y, 0.8, 0.5)
		flash = maxf(flash, 0.12)
		sfx.play("bio_medal2", 0.7, 0.0, 1.25)
		stage.later(0.12, func(): sfx.play("bio_medal2", 0.6, 0.0, 1.6))
		audio_cue("overgrowth_ready")
	og_ready = now
	og_ready_t = maxf(0.0, og_ready_t - dt)

func _draw_og_under() -> void:
	# the release wave: the edge of what it is clearing
	for w in rel_waves:
		var k: float = 1.0 - w.a / 0.4          # 1 at the release, 0 at its full reach (the HTML's life fraction)
		var wr: float = w.R * (1.05 - k * 0.4)
		draw_circle(pos, wr, Color(C_REL, k * 0.2))
		draw_arc(pos, wr, 0.0, TAU, 72, Color(C_REL, k * 0.7), 2.0 + 4.0 * k)
	for h in rel_halos:
		draw_circle(pos, h.R * 1.05, Color(C_REL, 0.12 * (1.0 - h.a / 0.35)))
	# gold rings (drawn with the boss shockwaves, under the bullets)
	for w in og_waves:
		var k: float = w.a / 0.9
		var r: float = 20.0 + 260.0 * w.s * (1.0 - pow(1.0 - k, 2.4))
		draw_arc(Vector2(w.x, w.y), r, 0.0, TAU, 72, Color(Color8(0xff, 0xd7, 0x6a), w.al * (1.0 - k)), 2.0 + 8.0 * (1.0 - k))
	# Overgrowth ready: a gold ring round the shell that breathes while it holds, flaring as it arms
	if og_ready and alive:
		var br := 0.5 + 0.5 * sin(t * 6.0)
		var f := minf(1.0, og_ready_t)
		hunter._px_arc(round(pos.x), round(pos.y), 42.0 + 3.0 * br, 2, Color(Color8(0xff, 0xcf, 0x5a), 0.45 + 0.3 * br + 0.25 * f))
		if f > 0.0: glow(pos, 30.0 * f + 10.0, Color(Color8(0xff, 0xd7, 0x6a), 0.5 * f))

func _draw_og_over() -> void:
	# the core flare, the bright rings and the petal storm over the field (the gold wash goes on in screen space)
	var f := og_fx
	if f.is_empty(): return
	var tt: float = f.t
	var k := tt / OG_LIFE
	var ease := 1.0 - pow(1.0 - minf(1.0, tt / 0.9), 3.0)
	var cf := maxf(0.0, 1.0 - tt / 0.5)
	if cf > 0.0: glow(Vector2(f.x, f.y), 30.0 + 90.0 * (1.0 - cf), Color(Color8(0xff, 0xfb, 0xe8), cf))
	for j in 2:
		var tj := tt - j * 0.14
		if tj <= 0.0 or tj > 1.0: continue
		var r := 20.0 + 520.0 * (1.0 - pow(1.0 - tj, 2.4))
		var a := 1.0 - tj
		draw_arc(Vector2(f.x, f.y), r, 0.0, TAU, 96, Color(Color8(0xb8, 0xff, 0xcf) if j == 1 else Color8(0xff, 0xd7, 0x6a), a * 0.85), 3.0 + 10.0 * a)
	var pa := maxf(0.0, 1.0 - maxf(0.0, tt - 0.9) / 1.1)
	for p in f.petals:
		var r: float = 14.0 + 560.0 * ease * p.v
		var x: float = f.x + cos(p.a) * r
		var y: float = f.y + sin(p.a) * r + 40.0 * k * k
		if y < -20.0 or y > H + 20.0: continue
		# a petal: a chunky seed on the pixel grid (no free rotation)
		var sz: float = round(p.s)
		draw_rect(Rect2(round(x - sz / 2.0), round(y - sz / 2.0), sz, sz), Color(OG_HUE[p.hue], pa))

func _tick_shell(dt: float) -> void:
	for i in 3: ring_rot[i] = fmod(ring_rot[i] + RING_SPIN[i] * dt, TAU)
	for ri in 3:
		for g in rings[ri]:
			if g != null and g.fly > 0.0: g.fly = maxf(0.0, g.fly - dt)
	var pc := plate_count()
	if pc == 36 and full_t == 0.0 and alive: audio_cue("full_graft")
	full_t = full_t + dt if pc == 36 else 0.0

func _tick_score(dt: float) -> void:
	if streak_t > 0.0:
		streak_t -= dt
		if streak_t <= 0.0: end_streak()
	if chain > 0 and chain_t > 0.0:
		chain_t -= dt
		if chain_t <= 0.0:
			chain -= 1
			chain_t = CHAIN_TIME if chain > 0 else 0.0

func _tick_bolts(dt: float) -> void:
	weapons.tick_bolts(dt)

func damage(f: Foe, d: float) -> void:
	if f.invuln or f.dying: return
	f.hp -= d
	if f.hp <= 0.0 and not f.dead:
		f.dead = true
		if f.on_die.is_valid(): f.on_die.call(f)
		if not f.on_die.is_valid():
			# its blast grows with its health: popcorn pops small, an elite like the Warden goes up big
			# (bosses and their parts stage their own blasts in on_die). explode() plays the big blast's sound
			var k := clampf(0.55 + sqrt(f.hp0) * 0.12, 0.55, 2.4)
			explode(f.x, f.y, k)
			chips(f.x, f.y, int(3 + 5 * k), 110.0 + 60.0 * k)
			if k < 1.2: sfx.play("sx_small_kill", 0.85, 0.08, 1.0, 40)
			if k >= 2.0: sfx.duck(0.3, 1.1)
		stats.kills += 1
		var dist := Vector2(f.x, f.y).distance_to(pos)
		var pb: float = weapons.pb(dist)   # SHEAR's close kills pay more and reach further
		add_score(f.value * pb * chain_mult())
		if f.form != null:
			f.form.k += 1
			if f.form.k >= f.form.n:
				add_score(f.form.n * f.form.per * chain_mult())   # the whole formation fell: wipe bonus
				stats.wipes += 1
				drop_medals(f.x, f.y, mini(6, 2 + (int(f.form.n) >> 1)))   # and it pays its medals
		if f != boss:   # a boss sheds its 22 when it finally comes apart (its family file)
			var nb: int = f.buds
			if nb < 0:
				# formation popcorn drops none of its own (the wipe pays); a boss part 6, a heavy 4, a loner 1
				nb = 0 if f.form != null and not f.big else (6 if f.big and f.parent != null else (4 if f.big else 1))
			drop_medals(f.x, f.y, nb, f.bud_spd if f.bud_spd > 0.0 else 110.0)
		heat = minf(1.0, heat + 0.002)
		# point blank drops slow pink seeds to graft
		var drops := 3 if dist < 48.0 else (2 if dist < 80.0 else 0)
		for i in drops:
			var a := -PI / 2 + (i - (drops - 1) / 2.0) * 0.5
			fire(f.x, f.y, a + PI, 60.0, false, 0)
		if f.dead and f.after_die.is_valid(): f.after_die.call(f)

func _tick_shots(dt: float) -> void:
	var hr2 := 0.0
	var keep: Array[Shot] = []
	var hit_player := false
	var pops: Array[Shot] = []
	for b in shots:
		b.age += dt
		if b.hx != null:
			# the corkscrew: runs out along its heading while it twists round that line, the twist growing
			var h: Dictionary = b.hx
			h.d += h.sp * dt
			var amp: float = minf(13.0, h.d * 0.3)
			var o: float = sin(h.d / 15.0 + h.ph) * amp
			b.x = h.ox + cos(h.a) * h.d - sin(h.a) * o
			b.y = h.oy + sin(h.a) * h.d + cos(h.a) * o
		else:
			if b.acc != 0.0 or b.wv != 0.0 or b.go_t > 0.0 or b.av != 0.0:
				var sp := Vector2(b.vx, b.vy).length()
				var a := atan2(b.vy, b.vx) if sp > 0.01 else PI / 2.0
				if b.wv != 0.0: a += cos(b.age * b.wf) * b.wv * dt
				if b.av != 0.0 and b.age < b.av_t: a += b.av * dt
				if b.go_t > 0.0 and b.age >= b.go_t:
					b.go_t = 0.0
					a = b.go_a
					b.acc = b.go_acc
					b.mins = 0.0
					b.maxs = b.go_max
				sp = clampf(sp + b.acc * dt, b.mins, b.maxs)
				b.vx = cos(a) * sp
				b.vy = sin(a) * sp
			b.x += b.vx * dt
			b.y += b.vy * dt
		if b.pop > 0.0 and b.age >= b.pop:
			pops.append(b)
			continue
		b.life -= dt
		var inside_field := b.x > -PAN - 30.0 and b.x < W + PAN + 30.0 and b.y > -60.0 and b.y < H + 40.0
		if not inside_field: continue
		if b.life <= 0.0:
			if b.ext < 20 and (b.vx != 0.0 or b.vy != 0.0 or b.hx != null):
				b.ext += 1
				b.life += 2.0
			else: continue
		if not alive or enter_t > 0.0:
			keep.append(b)
			continue
		var dx := b.x - pos.x
		var dy := b.y - pos.y
		var d := sqrt(dx * dx + dy * dy)
		# heart contact is always lethal (Pat, Dec 17)
		if d < b.r * 0.55 + 1.6 and inv <= 0.0:
			hit_player = true
			keep.append(b)
			continue
		var used := false
		if b.red:
			if weapons.drone_hit(b): continue   # a flying PEARL drone takes the dart and loses a plate
			# a red dart breaks the first plate it touches
			for ri in 3:
				for si in RING_N[ri]:
					var g = rings[ri][si]
					if g == null or g.fly > 0.0: continue
					if slot_pos(ri, si).distance_to(Vector2(b.x, b.y)) < PLATE_HIT_R + b.r * 0.5:
						break_plate(ri, si)
						used = true
						break
				if used: break
			if used: continue
			if d < GRAZE_R:
				if not b.inside: graze_flash = 1.0
				b.inside = true
			elif b.inside:
				b.inside = false
				stats.red_grazes += 1
				sfx.play("sx_graze", 0.4, 0.03, pow(2.0, minf(streak, 7) / 12.0), 45)
				add_score(15.0 * chain_mult() * streak_mult())
				bump_streak()
		else:
			# a pink seed grafts at its closest pass inside the ring: the first step it moves 0.5 farther out
			if d < GRAZE_R and b.dmin >= GRAZE_R: graze_flash = 1.0
			if d < b.dmin: b.dmin = d
			elif b.dmin < GRAZE_R and d >= b.dmin + 0.5:
				if add_plate(b.x, b.y): continue
				add_score(10.0 * chain_mult() * streak_mult())   # shell full
				weapons.on_graft(b.x, b.y)
				b.dmin = 1e9
		keep.append(b)
	shots = keep
	for b in pops:
		if b.on_pop.is_valid(): b.on_pop.call(b)
	if hit_player: kill_player()

func _tick_shards(dt: float) -> void:
	var keep: Array[Shard] = []
	for s in shards:
		s.t += dt
		s.life -= dt
		if s.t < 0.12:
			var k := pow(0.9, dt * 60.0)
			s.vx *= k
			s.vy *= k
		else:
			var target: Foe = null
			var bd := 1e12
			for f in foes:
				if f.dead or f.gone or f.invuln or f.dying or f.y < -20.0: continue
				var dd := Vector2(f.x - s.x, f.y - s.y).length_squared()
				if dd < bd:
					bd = dd
					target = f
			var spd := minf(480.0, Vector2(s.vx, s.vy).length() + 900.0 * dt)
			var a := atan2(s.vy, s.vx)
			if target != null:
				var want := atan2(target.y - s.y, target.x - s.x)
				a += clampf(wrapf(want - a, -PI, PI), -10.0 * dt, 10.0 * dt)
			s.vx = cos(a) * spd
			s.vy = sin(a) * spd
		s.x += s.vx * dt
		s.y += s.vy * dt
		var hit := false
		for f in foes:
			if f.dead or f.gone: continue
			if hits(f, s.x, s.y, 3.0):
				if f.hit_at.is_valid(): f.hit_at.call(f, s.x, s.y, s.dmg)
				damage(f, s.dmg)
				splash(s.x, s.y, s.vx, s.vy, SPLASH_CYAN, true)
				hit = true
				break
		if not hit and s.life > 0.0 and s.y > -40.0 and s.y < H + 40.0: keep.append(s)
	shards = keep

# ---------------------------------------------------------------- enemy bullets

func fire(x: float, y: float, a: float, spd: float, red: bool, look: int = -1) -> Shot:
	# look: 0 seed, 1 rice, 2 orb, 3 thorn, 11 lance (red darts are thorns, or the Admiral's lance); -1 picks by speed
	if shots.size() >= BULLET_CAP:
		cap_shots += 1
		return null
	var b := Shot.new()
	var s := spd * (1.0 + 0.28 * heat)
	b.x = x
	b.y = y
	b.vx = cos(a) * s
	b.vy = sin(a) * s
	b.red = red
	b.p0 = rng.randf() * 8.0
	if red:
		b.r = 3.2
		b.look = 11 if look == 11 else 3   # 11: the Admiral's long red spear
	elif look >= 0:
		b.look = look
	else:
		b.look = 1 if spd >= 150.0 else (2 if spd <= 76.0 else 0)
	shots.append(b)
	return b

func clear_shots() -> void:
	# bullets clear only under a full white flash; each wiped bullet turns into a gold coin that hangs a moment,
	# then streams into the ship and pays by the chain (the HTML gold cancel). Player death uses shots.clear().
	var v := int(round(50.0 * chain_mult()))
	var i := 0
	for b in shots:
		if coins.size() >= COIN_CAP: break
		var a := fxr.randf() * TAU
		var sp := fxr.randf_range(20.0, 70.0)
		coins.append({"x": b.x, "y": b.y, "vx": cos(a) * sp, "vy": sin(a) * sp - 25.0, "t": 0.0,
			"hov": 0.45 + minf(0.5, i * 0.004) + fxr.randf_range(0.0, 0.12), "v": v, "ph": fxr.randf() * 6.0})
		i += 1
	if i > 0: sfx.play("bio_cancel", 0.8, 0.0)
	shots.clear()
	flash = maxf(flash, 1.0)

# ---------------------------------------------------------------- gold coins from wiped bullets
const COIN_CAP := 600
const COIN_COL := {"o": Color8(0x5a, 0x32, 0x08), "d": Color8(0xb8, 0x76, 0x1e), "g": Color8(0xe8, 0xb2, 0x4c),
	"l": Color8(0xff, 0xe4, 0x8a), "w": Color8(0xff, 0xf6, 0xdc)}
const COIN_FR := [
	["..ooo..", ".ollgo.", "olggggo", "olgddgo", "olggddo", ".oggdo.", "..ooo.."],
	[".ooo.", "ollgo", "olggo", "olgdo", "oggdo", "ogddo", ".ooo."],
	[".o.", "olo", "olo", "ogo", "ogo", "odo", ".o."],
	["o", "l", "g", "g", "g", "d", "o"]]
const COIN_SEQ := [0, 1, 2, 3, 2, 1]
var coins: Array = []
var coin_n := 0                        # coins paid in this pour: the tick climbs with it

func _tick_coins(dt: float) -> void:
	if coins.is_empty():
		coin_n = 0
		return
	var keep := []
	var tx := pos.x
	var ty := pos.y - 4.0
	for c in coins:
		c.t += dt
		if c.t < c.hov or not alive:
			c.vx *= 1.0 - dt * 5.0
			c.vy *= 1.0 - dt * 5.0
		else:
			var dx: float = tx - c.x
			var dy: float = ty - c.y
			var d := maxf(1.0, sqrt(dx * dx + dy * dy))
			if d < 12.0:
				add_score(c.v)
				coin_n += 1
				sfx.play("bio_coin", 0.45, 0.0, pow(2.0, minf(coin_n >> 3, 10) / 12.0), 35)
				continue
			var acc := 1500.0 + 2600.0 * minf(1.0, (c.t - c.hov) * 2.0)
			c.vx = (c.vx + dx / d * acc * dt) * (1.0 - dt * 4.0)
			c.vy = (c.vy + dy / d * acc * dt) * (1.0 - dt * 4.0)
		c.x += c.vx * dt
		c.y += c.vy * dt
		if c.t > 6.0: continue
		keep.append(c)
	coins = keep

func _draw_coins() -> void:
	for c in coins:
		var stream: bool = c.t >= c.hov
		var f: int = COIN_SEQ[int(floor(c.ph + c.t * (16.0 if stream else 7.0))) % COIN_SEQ.size()]
		var rows: Array = COIN_FR[f]
		var w: int = rows[0].length()
		var ox := roundf(c.x) - floorf(w / 2.0)
		var oy := roundf(c.y) - 3.0
		for yy in rows.size():
			var row: String = rows[yy]
			for xx in w:
				var ch := row[xx]
				if ch == ".": continue
				draw_rect(Rect2(ox + xx, oy + yy, 1, 1), COIN_COL[ch])
		if stream and f == 0:
			draw_rect(Rect2(ox + 2, oy + 1, 1, 1), COIN_COL["w"])

# ---------------------------------------------------------------- particles: blasts, smoke, chips, sparks
# Fire on the shared fire ramp (butter yellow, orange, ember red), kept clear of pickup gold and bullet pink, and
# drawn under the bullets so a bullet is always the brightest thing on screen.
const FIRE := [Color8(255, 204, 110), Color8(255, 154, 60), Color8(200, 70, 42)]
const SMOKE := Color8(58, 48, 54)
const BONE_CHIP := [Color8(216, 207, 192), Color8(168, 156, 138), Color8(110, 100, 88), Color8(122, 40, 52)]
const PART_CAP := 1400

# a sprite left behind for a moment, fading as it drifts (a pod's open husk after it bursts)
func husk(key: String, x: float, y: float, vx: float, vy: float, life: float) -> void:
	if parts.size() >= PART_CAP:
		cap_parts += 1
		return
	if not tex.has(key): return
	var q := Part.new()
	q.x = x; q.y = y; q.vx = vx; q.vy = vy; q.life = life; q.max = life; q.kind = "husk"; q.key = key
	parts.append(q)

func part(x: float, y: float, vx: float, vy: float, life: float, size: float, kind: String, col: Color) -> void:
	if parts.size() >= PART_CAP:
		cap_parts += 1
		return
	var q := Part.new()
	q.x = x; q.y = y; q.vx = vx; q.vy = vy; q.life = life; q.max = life; q.size = size; q.kind = kind; q.col = col
	parts.append(q)

# Hit splash (HTML 08b-heat.js shotSplash; Pat, Dec 12: "a splash of your firing weapon type", then "Generous"): every
# hit throws a splash of the shot's own energy back off what it struck, in its own colours: a flat splat along the
# surface, a hot flare in a soft halo, the hunter's impact star and ring, and droplets sprayed back toward the shooter
# and out along the surface, cooling down the ramp. Small and quick, drawn under the enemy bullets.
var fxr := RandomNumberGenerator.new()   # effects only, so a splash never moves the gameplay dice
const SPLASH_MINT := [Color8(244, 255, 250), Color8(125, 255, 200), Color8(92, 240, 176), Color8(47, 182, 124), Color8(19, 122, 85)]
const SPLASH_CYAN := [Color8(234, 252, 255), Color8(155, 233, 255), Color8(63, 210, 255), Color8(43, 214, 232), Color8(15, 111, 148)]

func splash(x: float, y: float, vx: float, vy: float, ramp: Array, big: bool) -> void:
	if parts.size() > 1000: return
	var sp := maxf(1.0, Vector2(vx, vy).length())
	var ux := vx / sp
	var uy := vy / sp
	var back := atan2(-uy, -ux)
	var m := (1.35 if big else 1.0) * 1.35
	var q := _part_r(x, y, 0.0, 0.0, 0.13, 8.0 * m, "splat", ramp)
	q.ang = back + PI / 2.0
	part(x - ux * 3.0, y - uy * 3.0, 0.0, 0.0, 0.14, 6.5 * m, "bloom", Color(ramp[2], 0.4))
	part(x - ux * 2.0, y - uy * 2.0, 0.0, 0.0, 0.1, 3.5 * m, "bloom", ramp[1])
	_part_r(x - ux * 2.0, y - uy * 2.0, 0.0, 0.0, 0.1, 9.0 if big else 7.0, "wst", ramp)
	var rq := _part_r(x, y, 0.0, 0.0, 0.14, 15.0 if big else 11.0, "ring", ramp)
	rq.col = Color(ramp[1], 0.75)
	var n := (13 if big else 10) + (1 if fxr.randf() < 0.5 else 0)
	for i in n:
		var side := i < 4
		var a := back + ((1.0 if i & 1 else -1.0) * fxr.randf_range(1.05, 1.5) if side else fxr.randf_range(-0.95, 0.95))
		var v := (fxr.randf_range(150, 240) if side else fxr.randf_range(200, 380)) * m
		var d := _part_r(x, y, cos(a) * v, sin(a) * v, fxr.randf_range(0.2, 0.36), 1.0, "spl", ramp)
		d.big = i % 3 == 0

func _part_r(x: float, y: float, vx: float, vy: float, life: float, size: float, kind: String, ramp: Array) -> Part:
	var q := Part.new()
	q.x = x; q.y = y; q.vx = vx; q.vy = vy; q.life = life; q.max = life; q.size = size; q.kind = kind
	q.col = ramp[0]; q.ramp = ramp
	if parts.size() < PART_CAP: parts.append(q)
	return q

func _dot(x: float, y: float, sz: float, col: Color) -> void:
	var h := floorf(sz / 2.0)
	draw_rect(Rect2(round(x) - h, round(y) - h, sz, sz), col)

# ---------------------------------------------------------------- the graft core
# (HTML 09c-caches.js) in every vault and in a core pod: it pops up, drifts down, and pulls toward the ship once
# it comes within 64 (94 once pulling). Catching it grafts up to 12 plates and scores 5000, or 10000 into a full
# shell. Uncaught, it falls off the bottom and is lost. Gold: pickup language.
const CORE_GIFT := 12
const CORE_PTS := 5000.0
const BUD_MAG := 54.0
const BUD_GET := 16.0
const BUD_FALL := 58.0
const CORE_GOLD := Color8(255, 224, 96)

func drop_core(x: float, y: float) -> void:
	cores.append({"x": x, "y": y, "vx": 0.0, "vy": -95.0, "t": 0.0, "pull": 0.0})

func _tick_cores(dt: float) -> void:
	var keep := []
	for c in cores:
		c.t += dt
		var dv := Vector2(pos.x - c.x, pos.y - c.y)
		var d := maxf(1.0, dv.length())
		if alive and d < BUD_MAG + 10.0 + (30.0 if c.pull > 0.0 else 0.0):
			c.pull = minf(1.0, c.pull + dt * 3.0)
			var acc: float = 700.0 * (0.4 + c.pull)
			c.vx += dv.x / d * acc * dt
			c.vy += dv.y / d * acc * dt
			c.vx *= 1.0 - dt * 3.0
			c.vy *= 1.0 - dt * 3.0
			if d < BUD_GET + 4.0:
				_catch_core(c)
				continue
		else:
			c.pull = 0.0
			c.vx += (sin(c.t * 1.7) * 10.0 - c.vx) * minf(1.0, dt * 2.0)
			c.vy += (BUD_FALL * 0.8 - c.vy) * minf(1.0, dt * 1.4)
		c.x = clampf(c.x + c.vx * dt, 8.0, W - 8.0)
		c.y += c.vy * dt
		if rng.randf() < dt * 14.0:
			part(c.x + rng.randf_range(-5, 5), c.y + rng.randf_range(-5, 5), 0.0, -14.0, 0.3, 1.0, "spark", CORE_GOLD)
		if c.y <= H + 14.0: keep.append(c)
	cores = keep

func _catch_core(c: Dictionary) -> void:
	var n := 0
	for i in CORE_GIFT:
		if not add_plate(c.x, c.y, false): break
		n += 1
	add_score((CORE_PTS + (0.0 if n > 0 else CORE_PTS)) * chain_mult())   # a full shell takes the core as score
	spark(c.x, c.y, 20, CORE_GOLD, 200.0)
	spark(pos.x, pos.y, 12, Color8(255, 215, 154), 160.0)
	flash = maxf(flash, 0.1)

func _draw_cores() -> void:
	for c in cores:
		var k := "st_core%d" % (int(c.t * 6.0) % 4)
		var p := Vector2(c.x, c.y)
		# white corner brackets breathe round it, like every pickup
		var pulse := 0.75 + 0.25 * sin(c.t * 7.0)
		var q := roundf(11.0 + 1.5 * pulse)
		var col := Color(1, 1, 1, 0.6 + 0.35 * pulse)
		for sx in [-1.0, 1.0]:
			for sy in [-1.0, 1.0]:
				var o := (p + Vector2(sx * q, sy * q)).round()
				draw_rect(Rect2(o.x - (3.0 if sx > 0 else 0.0), o.y, 4, 1), col)
				draw_rect(Rect2(o.x, o.y - (3.0 if sy > 0 else 0.0), 1, 4), col)
		_spr(k, p)
		_spr(k + "_glow", p, 1.0, Color(1, 1, 1, 0.45 + 0.3 * pulse))

# ---------------------------------------------------------------- star medals
# (HTML 08c-buds.js) Shot-down heavies, wiped formations, pods, the vault and the bosses shed star medals on ribbons
# that burst out, then drift down swaying. Fly within 54 and they pull in; each catch pays more than the last
# (BUD_V, 50 up to 2000, no chain multiplier); let one fall off the bottom and the climb starts over at 50. The metal
# is set when a medal drops: bronze, silver from the 5th catch in a row, gold from the 9th. Gold rims and white
# corner brackets: pickup language. No "MEDAL LOST" popup (no text during fights).
const BUD_V := [50, 100, 150, 200, 300, 400, 600, 800, 1000, 1500, 2000]
const MEDAL_FACE := [Color8(240, 138, 60), Color8(228, 237, 246), Color8(255, 204, 34)]
const MEDAL_SPIN := 16

func medal_tier(lv: int) -> int: return 2 if lv >= 8 else (1 if lv >= 4 else 0)

func drop_medals(x: float, y: float, n: int, spd: float = 110.0) -> void:
	for i in n:
		var a := mrng.randf_range(-PI * 0.95, -PI * 0.05)
		var s := mrng.randf_range(40.0, spd) if n > 1 else mrng.randf_range(10.0, 40.0)
		medals.append({"x": x + mrng.randf_range(-6, 6), "y": y + mrng.randf_range(-6, 6), "vx": cos(a) * s,
			"vy": sin(a) * s, "t": mrng.randf_range(0, 6), "r": mrng.randf_range(0, TAU), "pull": 0.0,
			"tier": medal_tier(medal_lv)})

func _tick_medals(dt: float) -> void:
	if medals.is_empty(): return
	var home := clear_t >= 0.0          # the stage is won: every medal left flies home
	var keep := []
	for b in medals:
		b.t += dt
		b.r += dt * 1.6
		var dv := Vector2(pos.x - b.x, pos.y - b.y)
		var d := maxf(1.0, dv.length())
		if home or (alive and d < BUD_MAG + (30.0 if b.pull > 0.0 else 0.0)):
			b.pull = minf(1.0, b.pull + dt * 3.0)
			var acc: float = (900.0 if home else 700.0) * (0.4 + b.pull)
			b.vx += dv.x / d * acc * dt
			b.vy += dv.y / d * acc * dt
			b.vx *= 1.0 - dt * 3.0
			b.vy *= 1.0 - dt * 3.0
			if d < BUD_GET and (alive or home):
				_catch_medal(b)
				continue
		else:
			b.pull = 0.0
			b.vx += (sin(b.t * 2.1) * 14.0 - b.vx) * minf(1.0, dt * 2.0)
			b.vy += (BUD_FALL - b.vy) * minf(1.0, dt * 1.6)
		b.x += b.vx * dt
		b.y += b.vy * dt
		if b.x < 6.0:
			b.x = 6.0
			b.vx = absf(b.vx)
		elif b.x > W - 6.0:
			b.x = W - 6.0
			b.vx = -absf(b.vx)
		if b.y > H + 10.0:
			medal_lv = 0                    # one lost: the climb starts over
			continue
		keep.append(b)
	medals = keep

func _catch_medal(b: Dictionary) -> void:
	var v: int = BUD_V[medal_lv]
	var s0 := score
	add_score(v)
	stats.medals += 1
	stats.medal_score += score - s0
	sfx.play("bio_medal%d" % b.tier, 0.95, 0.02, pow(2.0, minf(10, medal_lv) / 36.0), 40)
	for i in 5:
		var a := mrng.randf() * TAU
		part(b.x, b.y, cos(a) * 60.0, sin(a) * 60.0, 0.25, 1.0, "spark", MEDAL_FACE[b.tier])
	medal_lv = mini(BUD_V.size() - 1, medal_lv + 1)
	stats.medal_best = maxi(stats.medal_best, medal_lv)

func _draw_medals() -> void:
	var ink := Color8(12, 14, 18)
	for b in medals:
		var p := Vector2(b.x, b.y)
		# white corner brackets breathe round it over a dark rim, like the core: pickup language, not a bullet
		var pulse := 0.75 + 0.25 * sin(b.t * 7.0)
		var q := roundf(12.0 + 1.2 * pulse)
		var al := 0.55 + 0.35 * pulse
		for sx in [-1.0, 1.0]:
			for sy in [-1.0, 1.0]:
				var o := (p + Vector2(sx * q, sy * q)).round()
				draw_rect(Rect2(o.x - (3.0 if sx > 0 else 0.0) - 1.0, o.y - 1.0, 6, 3), Color(ink, al))
				draw_rect(Rect2(o.x - 1.0, o.y - (3.0 if sy > 0 else 0.0) - 1.0, 3, 6), Color(ink, al))
		for sx in [-1.0, 1.0]:
			for sy in [-1.0, 1.0]:
				var o := (p + Vector2(sx * q, sy * q)).round()
				draw_rect(Rect2(o.x - (3.0 if sx > 0 else 0.0), o.y, 4, 1), Color(1, 1, 1, al))
				draw_rect(Rect2(o.x, o.y - (3.0 if sy > 0 else 0.0), 1, 4), Color(1, 1, 1, al))
		var k := posmod(int(floor(b.r * 1.8 / TAU * MEDAL_SPIN)), MEDAL_SPIN)
		_spr("bm_%d_%d" % [b.tier, k], p)

func spark(x: float, y: float, n: int, col: Color, spd: float) -> void:
	for i in n:
		var a := fxr.randf() * TAU
		var v := fxr.randf_range(0.3, 1.0) * spd
		part(x, y, cos(a) * v, sin(a) * v, fxr.randf_range(0.2, 0.45), 1.0, "spark", col)

func smoke(x: float, y: float, col: Color = SMOKE) -> void:
	part(x + fxr.randf_range(-4, 4), y + fxr.randf_range(-4, 4), fxr.randf_range(-10, 10), fxr.randf_range(-35, -10), 0.9, fxr.randf_range(3, 7), "smoke", col)

func chips(x: float, y: float, n: int, spd: float) -> void:
	for i in n:
		var a := fxr.randf() * TAU
		var v := fxr.randf_range(0.4, 1.0) * spd
		part(x, y, cos(a) * v, sin(a) * v + 30.0, fxr.randf_range(0.45, 0.9), 2.0 if fxr.randf() < 0.35 else 1.0, "chip", BONE_CHIP[fxr.randi() % BONE_CHIP.size()])

# The blast: Gemini's round rendered fireball (Pat Dec 19, tools/art/fx/gemini_blast_cut.py: three sizes, 16 frames,
# eight turns and flips), smaller blasts popping round a big one, torn hull chunks flung out (some burning and trailing
# smoke), embers down the fire ramp and a few wine droplets. Frame times keep each size's run as long as the old splat's.
const BLAST := [["l", 16, 0.062], ["x", 16, 0.065], ["h", 16, 0.077]]
const EMBER := [Color8(0xff, 0xfe, 0xf8), Color8(0xff, 0xe2, 0xa8), Color8(0xff, 0xcc, 0x6e), Color8(0xff, 0xaa, 0x38), Color8(0xff, 0x8c, 0x26), Color8(0xfa, 0x6a, 0x1e)]
const DEBRIS := [Color8(0x34, 0x2a, 0x32), Color8(0x4a, 0x3e, 0x46), Color8(0x22, 0x1a, 0x20), Color8(0x62, 0x6d, 0x7b)]
const GOO := Color8(0x98, 0x1f, 0x31)
var rings_fx: Array = []               # boss death shockwaves: {x, y, a}

func blast_sprite(x: float, y: float, k: float, wait: float = 0.0) -> void:
	var b: Array = BLAST[0 if k < 0.8 else (1 if k < 1.5 else 2)]
	var key := "xp_%s%d_" % [b[0], fxr.randi() % 8]
	if not tex.has(key + "0") or parts.size() >= PART_CAP: return
	var q := Part.new()
	q.x = x; q.y = y; q.vx = fxr.randf_range(-4, 4); q.vy = 12.0; q.kind = "xp"; q.key = key; q.n = b[1]
	q.life = b[1] * b[2]; q.max = q.life; q.wait = wait
	parts.append(q)

func explode(x: float, y: float, k: float = 1.0) -> void:
	if k >= 3.0:
		sfx.play("sx_guardian_death", 1.05, 0.0, 1.0, 4000)
		sfx.duck(0.15, 2.8)
	elif k >= 1.2:
		sfx.play("sx_big_enemy", 1.0, 0.06, 1.0, 70)
	var rs := sqrt(k)
	if k >= 3.0: rumble(1.0, 1.0, 0.9)          # a boss going down
	elif k >= 1.2: rumble(0.3, 0.05, 0.12)      # a big enemy
	blast_sprite(x, y, k)
	if k >= 1.2:
		for i in (2 if k < 2.0 else 4):
			var a := fxr.randf() * TAU
			var d := fxr.randf_range(8, 16) * rs * 2.2
			blast_sprite(x + cos(a) * d, y + sin(a) * d, 0.7, 0.07 + i * fxr.randf_range(0.05, 0.1))
	for i in int(round(2 + 2.5 * k)):
		var a := fxr.randf() * TAU
		var v := fxr.randf_range(70, 230) * rs
		part(x, y, cos(a) * v, sin(a) * v, fxr.randf_range(0.5, 1.1), fxr.randf_range(1.2, 2.6) * rs, "debris", DEBRIS[fxr.randi() % 4])
		if not parts.is_empty() and parts[-1].kind == "debris": parts[-1].burn = fxr.randf() < 0.65
	for i in mini(18, int(round(6 * k))):
		var a := fxr.randf() * TAU
		var v := fxr.randf_range(60, 260) * k
		part(x, y, cos(a) * v, sin(a) * v, fxr.randf_range(0.25, 0.7), fxr.randf_range(1.2, 2.6) * rs, "ember", EMBER[fxr.randi() % 6])
	for i in int(round(1.5 * k)):
		var a := fxr.randf() * TAU
		var v := fxr.randf_range(30, 110) * k
		part(x, y, cos(a) * v, sin(a) * v, fxr.randf_range(0.5, 0.9), fxr.randf_range(2, 3.5) * rs, "goo", GOO)

func death_ring(x: float, y: float) -> void:
	# the shockwave of a boss's bloom: a hot white ring and a pink one behind it, racing out across the screen
	rings_fx.append({"x": x, "y": y, "a": 0.0})

func crit_sparks(x: float, y: float, dt: float) -> void:
	# a boss gone critical: sparks drawn into its core
	for i in 3:
		var a := fxr.randf() * TAU
		var r := fxr.randf_range(70, 140)
		part(x + cos(a) * r, y + sin(a) * r, -cos(a) * r * 3.2, -sin(a) * r * 3.2, 0.3, 1.0, "spark", Color8(0xff, 0xe6, 0xf2))

func _draw_rings() -> void:
	for R in rings_fx:
		var k: float = R.a / 0.7
		var r := 20.0 + 300.0 * (1.0 - (1.0 - k) * (1.0 - k))
		draw_arc(Vector2(R.x, R.y), r * 0.86, 0.0, TAU, 64, Color(Color8(0xff, 0x9a, 0xc0), 0.5 * (1.0 - k)), 10.0 * (1.0 - k) + 2.0)
		draw_arc(Vector2(R.x, R.y), r, 0.0, TAU, 64, Color(1, 1, 1, 0.9 * (1.0 - k)), 5.0 * (1.0 - k) + 1.0)

func _tick_parts(dt: float) -> void:
	for R in rings_fx: R.a += dt
	rings_fx = rings_fx.filter(func(R): return R.a < 0.7)
	var keep: Array[Part] = []
	var add: Array[Part] = []
	for q in parts:
		if q.wait > 0.0:
			q.wait -= dt
			keep.append(q)
			continue
		q.life -= dt
		if q.life <= 0.0: continue
		match q.kind:
			"smoke":
				q.vx *= pow(0.5, dt)
				q.vy *= pow(0.6, dt)
				q.size += dt * 4.0
			"chip": q.vy += 300.0 * dt
			"fire":
				q.vx *= pow(0.2, dt)
				q.vy = q.vy * pow(0.2, dt) - 20.0 * dt
			"spark": q.vy += 120.0 * dt
			"ember": q.vy += 60.0 * dt
			"goo": q.vy += 180.0 * dt
			"debris":
				q.vx *= pow(0.22, dt)
				q.vy *= pow(0.22, dt)
				if q.burn and q.life > q.max * 0.3 and fxr.randf() < 0.18:
					var m := Part.new()
					m.x = q.x; m.y = q.y; m.vx = fxr.randf_range(-8, 8); m.vy = fxr.randf_range(8, 20)
					m.life = fxr.randf_range(0.25, 0.45); m.max = 0.45; m.size = q.size * fxr.randf_range(0.7, 1.2); m.kind = "smoke"; m.col = SMOKE
					add.append(m)
			"spl":
				q.vx *= pow(0.02, dt)
				q.vy *= pow(0.02, dt)
			"leechmote":
				# a globe arcing from the grafted seed into a muzzle (weapons.gd on_graft)
				var u := 1.0 - q.life / q.max
				var tx := pos.x + q.sd * 9.0
				var ty := pos.y - 46.0
				q.x = lerpf(q.sx, tx, u) + sin(u * PI + q.ph) * 6.0 * (1.0 - u)
				q.y = lerpf(q.sy, ty, u * u)
		q.x += q.vx * dt
		q.y += q.vy * dt
		keep.append(q)
	if parts.size() < PART_CAP: keep.append_array(add)
	parts = keep

func _draw_parts() -> void:
	for q in parts:
		if q.wait > 0.0: continue
		var u := q.life / q.max
		var c := Vector2(round(q.x), round(q.y))
		match q.kind:
			"xp": _spr(q.key + str(mini(q.n - 1, int(floor((1.0 - u) * q.n)))), c)
			"husk": _spr(q.key, c, 1.0, Color(1, 1, 1, u * u))
			"debris":
				_dot(q.x, q.y, round(q.size), Color(q.col, minf(1.0, u * 3.0)))
				if q.burn and u > 0.35: _dot(q.x, q.y, maxf(1.0, round(q.size * 0.5)), EMBER[1] if u > 0.7 else EMBER[4])
			"ember": _dot(q.x, q.y, maxf(1.0, round(q.size)), Color(q.col, minf(1.0, u * 2.0)))
			"goo": draw_circle(c, maxf(1.0, round(q.size * 0.85)), Color(q.col, 0.7 * u))
			"smoke": draw_circle(c, round(q.size), Color(q.col, 0.5 * u))
			"bloom": draw_circle(c, q.size * (1.4 - 0.4 * u), Color(q.col, q.col.a * u))
			"fire":
				var col: Color = FIRE[0] if u > 0.66 else (FIRE[1] if u > 0.33 else FIRE[2])
				draw_circle(c, maxf(1.0, round(q.size * (0.5 + 0.5 * u))), Color(col, 0.85))
			"spl":   # a splash droplet with a one-step tail, cooling down its shot's ramp
				var a := 1.0 - u
				var r: Array = q.ramp
				var i := mini(r.size() - 2, int(floor(a * (r.size() - 1))))
				_dot(q.x - q.vx * 0.03, q.y - q.vy * 0.03, 1.0, r[mini(r.size() - 1, i + 2)])
				_dot(q.x - q.vx * 0.015, q.y - q.vy * 0.015, 1.0, r[i + 1])
				_dot(q.x, q.y, 2.0 if q.big and a < 0.7 else 1.0, r[i])
			"splat":   # the flat splat where the shot lands, opening out along the surface
				var a := 1.0 - u
				var r: Array = q.ramp
				var L := int(round(1.0 + q.size * sqrt(a)))
				var dv := Vector2(cos(q.ang), sin(q.ang))
				for j in range(-L, L + 1): _dot(q.x + dv.x * j, q.y + dv.y * j, 2.0 if absf(j) < L * 0.6 else 1.0, r[2 if a < 0.5 else 3])
				for j in range(-L + 1, L): _dot(q.x + dv.x * j, q.y + dv.y * j, 1.0, r[1 if a < 0.5 else 2])
				_dot(q.x, q.y, 3.0 if a < 0.5 else 2.0, r[0])
			"wst":   # the hunter's impact star: a cross in the ramp, a white heart, diagonal glints
				var r: Array = q.ramp
				var L := maxi(1, int(round(q.size * (0.45 + 0.55 * u))))
				var D := int(round(L * 0.45))
				for i in range(1, L + 1):
					for o in [Vector2(i, 0), Vector2(-i, 0), Vector2(0, i), Vector2(0, -i)]: _dot(q.x + o.x, q.y + o.y, 1.0, r[2 if u > 0.5 else 3])
				for i in range(1, int(ceil(L * 0.55)) + 1):
					for o in [Vector2(i, 0), Vector2(-i, 0), Vector2(0, i), Vector2(0, -i)]: _dot(q.x + o.x, q.y + o.y, 1.0, r[1 if u > 0.5 else 2])
				for i in range(1, D + 1):
					for o in [Vector2(i, i), Vector2(-i, i), Vector2(i, -i), Vector2(-i, -i)]: _dot(q.x + o.x, q.y + o.y, 1.0, r[1 if u > 0.5 else 2])
				_dot(q.x, q.y, 3.0 if u > 0.5 else 2.0, r[0])
			"ring": draw_arc(c, q.size * (1.0 - 0.7 * u), 0.0, TAU, 20, Color(q.col, q.col.a * u), 1.0)
			"leechmote":
				# pink fading to violet as it lands in the muzzle (never a pink player shot: it is the seed)
				var a := 1.0 - u
				glow(c, q.size * 0.5, Color(Color8(0xff, 0x69, 0xb4), 0.4 * u))
				glow(c, q.size * 0.5, Color(q.ramp[2], 0.5 * a))
			_: draw_rect(Rect2(c, Vector2(q.size, q.size)), Color(q.col, minf(1.0, u * 2.0)))

func aim(x: float, y: float) -> float:
	return atan2(pos.y - y, pos.x - x)

const LASER_EVERY := 0.48
const SAP_BAND := 13.0

func laser(src, ox: float, oy: float, a: float, av: float, warn: float, burn: float, w: float, red: bool) -> Laser:
	var h := Laser.new()
	h.src = src; h.ox = ox; h.oy = oy; h.a = a; h.av = av; h.warn = warn; h.burn = burn; h.w = w; h.red = red
	lasers.append(h)
	return h

func beam_ends(h: Laser) -> PackedVector2Array:
	var p0 := Vector2(h.src.x + h.ox, h.src.y + h.oy)
	return PackedVector2Array([p0, p0 + Vector2(cos(h.a), sin(h.a)) * h.len])

static func seg_near(p: Vector2, a: Vector2, b: Vector2) -> Vector2:
	var d := b - a
	var u := clampf((p - a).dot(d) / maxf(1.0, d.length_squared()), 0.0, 1.0)
	return a + d * u

func _tick_lasers(dt: float) -> void:
	var keep: Array[Laser] = []
	for h in lasers:
		h.t += dt
		h.skim = false
		if h.src.dead or h.src.gone: continue
		if h.t < h.warn:
			keep.append(h)
			continue
		if h.t >= h.warn + h.burn: continue
		h.a += h.av * dt
		var e := beam_ends(h)
		if alive and enter_t <= 0.0:
			var n := seg_near(pos, e[0], e[1])
			var d := pos.distance_to(n)
			if d < h.w + 1.5 and inv <= 0.0:
				kill_player()
			elif not h.red and d < h.w + SAP_BAND and n != e[0] and n != e[1]:
				# riding the pink edge: one plate off the beam every 0.48 s
				h.skim = true
				h.skim_p = n
				h.sap_t -= dt
				if h.sap_t <= 0.0:
					h.sap_t = LASER_EVERY
					if not add_plate(n.x, n.y):
						add_score(10.0 * chain_mult() * streak_mult())
						bump_streak()
		keep.append(h)
	lasers = keep

func cam_x() -> float:
	return pan

func _tick_pan() -> void:
	# the view slides up to 90 toward the side the ship flies to
	var want := clampf((pos.x - W / 2.0) / (W / 2.0), -1.0, 1.0) * PAN
	pan += (want - pan) * minf(1.0, 0.08 * 60.0 * STEP)

# ---------------------------------------------------------------- enemies (spawned and moved by stage.gd)

# factories for weapons.gd and the hangar (menus.gd), which cannot name the inner classes
func new_bolt() -> Bolt:
	return Bolt.new()

func new_plate(ri: int, si: int, fly: float = 0.0) -> Plate:
	var q := Plate.new()
	q.ring = ri
	q.slot = si
	q.fly = fly
	return q

func new_foe(key: String, x: float, y: float, hp: float, value: int) -> Foe:
	var f := Foe.new()
	f.key = key
	f.x = x
	f.y = y
	f.hp = hp
	f.hp0 = hp
	f.value = value
	foes.append(f)
	return f

func hits(f: Foe, x: float, y: float, pad: float) -> bool:
	for bx in f.boxes:
		var dx: float = x - (f.x + bx.x)
		var dy: float = y - (f.y + bx.y)
		var r: float = bx.z + pad
		if dx * dx + dy * dy < r * r: return true
	return false

func _tick_foes(dt: float) -> void:
	var keep: Array[Foe] = []
	for f in foes:
		if f.dead or f.gone: continue
		f.t += dt
		f.upd.call(f, dt)
		# body contact with the heart kills; supply pods are flown over
		if alive and inv <= 0.0 and enter_t <= 0.0 and f.touch and f.y > -20.0 and hits(f, pos.x, pos.y, 2.0): kill_player()
		if not f.gone: keep.append(f)
	foes = keep

# ---------------------------------------------------------------- bot (headless checks only)

func _danger(p: Vector2) -> float:
	var s := 0.0
	for b in shots:
		var q := Vector2(b.x + b.vx * 0.12, b.y + b.vy * 0.12)
		var d2 := p.distance_squared_to(q)
		var hr := b.r * 0.55 + 1.6 + 3.0
		if d2 < hr * hr: s += 1000.0
		elif d2 < 900.0: s += (30.0 if b.red else 4.0) / d2
		if b.vx * b.vx + b.vy * b.vy > 250.0 * 250.0:
			# a fast lance: look further down its line
			for la in [0.25, 0.4]:
				var q2 := Vector2(b.x + b.vx * la, b.y + b.vy * la)
				if p.distance_squared_to(q2) < (hr + 6.0) * (hr + 6.0): s += 600.0
	for h in lasers:
		var e := beam_ends(h)
		var dl := p.distance_to(seg_near(p, e[0], e[1]))
		if dl < h.w + 6.0: s += 800.0 if h.t > h.warn - 0.35 else 50.0
		if h.av != 0.0 and h.t > h.warn - 0.6:
			# a sweeping beam: also keep clear of where it will be a moment from now
			var a0 := h.a
			for la in [0.25, 0.5, 0.8, 1.2]:
				if h.t + la > h.warn + h.burn: break
				h.a = a0 + h.av * maxf(0.0, h.t + la - h.warn) - h.av * maxf(0.0, h.t - h.warn)
				var e3 := beam_ends(h)
				var d3 := p.distance_to(seg_near(p, e3[0], e3[1]))
				# graded, so the bot feels which way is out, not just that it is in
				if d3 < 45.0: s += (45.0 - d3) * 9.0 / (1.0 + la)
			h.a = a0
		elif not h.red and dl < h.w + SAP_BAND and h.t > h.warn: s -= 0.004
	for f in foes:
		if f.dead: continue
		var d := p.distance_to(Vector2(f.x, f.y))
		if f.touch and hits(f, p.x, p.y, 14.0): s += 500.0
	return s

func _bot_input() -> void:
	var best := Vector2.ZERO
	var best_f := false
	var bs := 1e18
	var home := Vector2(180.0 + sin(t * 0.3 + rng.seed) * 90.0, 540.0)
	# line up under the lowest hittable foe on screen, so boss fights measure like a player who aims
	var tgt: Foe = null
	for f in foes:
		if f.dead or f.dying or f.invuln or f.y < 0.0 or f.y > 480.0: continue
		if tgt == null or f.y > tgt.y: tgt = f
	if tgt != null: home.x = clampf(tgt.x + sin(t * 0.7) * 14.0, 20.0, 340.0)
	for fo in [false, true]:
		for dx in [-1, 0, 1]:
			for dy in [-1, 0, 1]:
				var mv := Vector2(dx, dy)
				if mv.length() > 1.0: mv = mv.normalized()
				var sp: float = SPEED * (weapons.focus_k() if fo else 1.0) * 0.12
				var p := pos + mv * sp
				var sc := _danger(p) + p.distance_to(home) * 0.0004
				# lean toward pink seeds to graze them
				for b in shots:
					if b.red: continue
					var d := p.distance_to(Vector2(b.x, b.y))
					if d > 8.0 and d < GRAZE_R: sc -= 0.002
				if sc < bs:
					bs = sc
					best = mv
					best_f = fo
	in_move = best
	in_focus = best_f
	var n := plate_count()
	in_release = (n >= 6 and foes.size() > 0) or (rel_held and rel_held_t < HOLD_ALL + 0.05 and n >= 30)

# ---------------------------------------------------------------- rule fixtures

var _fails := 0

func _check(name: String, ok: bool) -> void:
	print(("PASS " if ok else "FAIL ") + name)
	if not ok: _fails += 1

func _reset() -> void:
	shots.clear(); foes.clear(); bolts.clear(); shards.clear(); lasers.clear(); parts.clear(); cores.clear()
	medals.clear(); coins.clear(); coin_n = 0; medal_lv = 0; mrng.seed = 1789
	hunter.reset()
	if marks != null: marks.clear()
	dim = 0.0; shake = 0.0; boss = null; plate = {}
	for i in 3: rings[i].fill(null)
	pos = START; alive = true; inv = 0.0; enter_t = 0.0; lives = LIVES; score = 0; chain = 0; streak = 0
	heat = 0.0; shell_k = 1.0; stage.enabled = false
	og_fx = {}; og_waves.clear(); og_ready = false; full_t = 0.0; victory = {}; rel_waves.clear(); guard_t = 0.0
	rel_halos.clear(); shocks.clear(); stop_t = 0.0
	for k in stats: stats[k] = 0

# Two direct volleys of one gun at a plate count (vol 1 then 2, so both parities of the tier arrays fire),
# counted by kind with damage summed. No sim steps: this pins what a volley is, not where it lands.
func _gun_volleys(idx: int, plates: int, foc: bool) -> Dictionary:
	_reset()
	weapons.set_idx(idx)
	in_focus = foc
	focus = foc
	var left := plates
	for ri in 3:
		for si in RING_N[ri]:
			if left <= 0:
				break
			var q := Plate.new()
			q.ring = ri
			q.slot = si
			q.fly = 0.0
			rings[ri][si] = q
			left -= 1
	var out := {"tier": weapons.tier(), "plates": plate_count(), "big_n": 0, "pierce_n": 0, "sp_full": 0}
	for q in 10:
		if weapons.sp_full(q):
			out["sp_full"] = int(out["sp_full"]) + 1
	weapons.fire()
	weapons.fire()
	for b in bolts:
		out[b.kind + "_n"] = int(out.get(b.kind + "_n", 0)) + 1
		out[b.kind + "_dmg"] = float(out.get(b.kind + "_dmg", 0.0)) + b.dmg
		if b.big:
			out["big_n"] = int(out["big_n"]) + 1
		if b.pierce:
			out["pierce_n"] = int(out["pierce_n"]) + 1
	in_focus = false
	focus = false
	return out

func _run_fixtures() -> void:
	# 1. heart contact kills, with plates or without
	_reset()
	for i in 6: add_plate(pos.x - 30.0, pos.y)
	fire(pos.x, pos.y - 30.0, PI / 2, 60.0, false)
	fire(pos.x + 60.0, pos.y - 200.0, PI / 2, 10.0, false)
	for i in 120:
		sim(STEP)
		if stats.deaths > 0: break
	_check("pink seed on the heart is lethal with plates on", stats.deaths == 1 and plate_count() == 0)
	_check("a death clears every bullet under the flash", shots.is_empty() and flash > 0.0)
	# 2. a pink seed passing 10 away grafts once, at its closest pass
	_reset()
	fire(pos.x + 10.0, pos.y - 60.0, PI / 2, 100.0, false)
	for i in 120: sim(STEP)
	_check("a pink graze grafts one plate", stats.grafts == 1 and plate_count() == 1 and shots.is_empty())
	# 3. a pink seed passing outside the ring does nothing
	_reset()
	fire(pos.x + 22.0, pos.y - 60.0, PI / 2, 100.0, false)
	for i in 120: sim(STEP)
	_check("a pass outside the ring grafts nothing", stats.grafts == 0)
	# 4. a red dart graze pays when it leaves and never grafts
	_reset()
	fire(pos.x + 12.0, pos.y - 60.0, PI / 2, 100.0, true)
	for i in 160: sim(STEP)
	_check("a red graze pays and grafts nothing", stats.red_grazes == 1 and stats.grafts == 0 and score == 15)
	# 4b. the same near miss with plates on the far side of the heart: it still pays, grafts nothing, breaks nothing
	_reset()
	for si in RING_N[0]:
		if cos(ring_rot[0] + TAU * si / RING_N[0]) < -0.4:
			var q := Plate.new()
			q.ring = 0
			q.slot = si
			q.fly = 0.0
			rings[0][si] = q
	var held := plate_count()
	fire(pos.x + 12.0, pos.y - 30.0, PI / 2, 100.0, true)
	for i in 60: sim(STEP)
	_check("a red near miss with plates on pays and never grafts", held > 0 and stats.red_grazes == 1 and stats.grafts == 0 and stats.broken == 0 and plate_count() == held)
	# 5. a red dart breaks a plate it touches
	_reset()
	add_plate(pos.x - 30.0, pos.y)
	for i in 60: sim(STEP)
	var g: Plate = null
	for ri in 3:
		for x in rings[ri]:
			if x != null: g = x
	var sp := slot_pos(g.ring, g.slot)
	fire(sp.x, sp.y - 20.0, PI / 2, 100.0, true)
	for i in 30: sim(STEP)
	_check("a red dart breaks a plate", stats.broken == 1 and plate_count() == 0)
	# 6. a tap throws only the outer ring that has plates; holding throws them all
	_reset()
	for i in 10: add_plate(pos.x - 30.0, pos.y)   # 6 inner + 4 middle
	in_release = true; sim(STEP); in_release = false; sim(STEP)
	_check("a tap throws only the outermost ring", stats.plates_thrown == 4 and plate_count() == 6)
	_reset()
	for i in 10: add_plate(pos.x - 30.0, pos.y)
	in_release = true
	for i in int(0.45 / STEP): sim(STEP)
	in_release = false; sim(STEP)
	_check("holding 0.4 s throws every plate", stats.plates_thrown == 10 and plate_count() == 0)
	# 7. a full ring thrown adds one to the chain; release score follows the sheet
	_reset()
	for i in 6: add_plate(pos.x - 30.0, pos.y)
	var before := score
	in_release = true; sim(STEP); in_release = false; sim(STEP)
	var want := int(round(6 * 50.0 * (1.0 + 2.0 * 6.0 / 36.0) * 1.5))
	_check("a full inner ring raises the chain to 1", chain == 1)
	_check("release pays 50 x (1 + 2N/36) per plate x chain", score - before == want)
	# 9. a pink beam grafts off its edge and kills on its core; a red beam grafts nothing
	_reset()
	var src := new_foe("bio_lc_k", pos.x + 9.0, pos.y - 200.0, 99.0, 0)
	src.upd = func(f, dt): pass
	laser(src, 0.0, 0.0, PI / 2, 0.0, 0.0, 1.0, 3.0, false)
	for i in int(0.9 / STEP): sim(STEP)
	_check("riding a pink beam's edge grafts a plate every 0.48 s", plate_count() == 2 and stats.deaths == 0)
	_reset()
	src = new_foe("bio_lc_k", pos.x + 9.0, pos.y - 200.0, 99.0, 0)
	src.upd = func(f, dt): pass
	laser(src, 0.0, 0.0, PI / 2, 0.0, 0.0, 1.0, 3.0, true)
	for i in int(0.9 / STEP): sim(STEP)
	_check("a red beam grafts nothing", plate_count() == 0 and stats.deaths == 0)
	_reset()
	src = new_foe("bio_lc_k", pos.x + 3.0, pos.y - 200.0, 99.0, 0)
	src.upd = func(f, dt): pass
	laser(src, 0.0, 0.0, PI / 2, 0.0, 0.0, 1.0, 3.0, false)
	for i in 10: sim(STEP)
	_check("a beam's core is lethal", stats.deaths == 1)
	# 8. Focus slows to 0.45 and rings slow the ship
	_reset()
	in_move = Vector2(1, 0); in_focus = true
	var x0 := pos.x
	for i in 120: sim(STEP)
	_check("Focus speed is 215 x 0.45", absf((pos.x - x0) - 215.0 * 0.45) < 0.5)
	in_move = Vector2.ZERO; in_focus = false
	# 9. a full shell held 4 s arms Overgrowth; letting it all go wipes the bullets and pays 10000 x chain
	_reset()
	for ri in 3:
		for si in RING_N[ri]:
			var q := Plate.new()
			q.ring = ri
			q.slot = si
			rings[ri][si] = q
	for i in 6: fire(40.0 + i * 50.0, 60.0, PI / 2, 10.0, false)
	for i in int(OVERGROW_HOLD / STEP) + 2: sim(STEP)
	_check("a full shell held 4 s arms Overgrowth", og_ready)
	release(true)
	_check("Overgrowth wipes the bullets and pays 10000 x chain", shots.is_empty() and stats.overgrowths == 1 and score >= 30000 and not og_fx.is_empty())
	# 10. the six guns (weapons.gd): each signature array fires, and its Focus mode does its own thing
	var gun_foe = func(x: float, y: float):
		var f := new_foe("bio_lc_k", x, y, 999.0, 0)
		f.boxes = [Vector3(0, 0, 16)]
		f.upd = func(ff, dt): pass
		f.touch = false
		return f
	var kind_n = func(kind: String) -> int:
		var n := 0
		for b in bolts:
			if b.kind == kind: n += 1
		return n
	var fill = func(n: int) -> void:
		var left := n
		for ri in 3:
			for si in RING_N[ri]:
				if left <= 0: return
				var q := Plate.new()
				q.ring = ri
				q.slot = si
				q.fly = 0.0
				rings[ri][si] = q
				left -= 1
	_reset(); weapons.set_idx(0); fill.call(6)
	for i in 24: sim(STEP)
	_check("SPREAD grows wing guns at 6 plates", kind_n.call("wing") > 0 and kind_n.call("main") > 0)
	_reset(); weapons.set_idx(1); fill.call(6); in_focus = true
	var low = gun_foe.call(pos.x, pos.y - 120.0)
	var high = gun_foe.call(pos.x, pos.y - 200.0)
	for i in 120: sim(STEP)
	_check("TALON Focus spear pierces through to the foe behind", low.hp < 999.0 and high.hp < 999.0)
	in_focus = false
	_reset(); weapons.set_idx(2); fill.call(6)
	var side = gun_foe.call(pos.x + 90.0, pos.y - 220.0)
	for i in 180: sim(STEP)
	_check("SEEKER darts steer onto a foe off to the side", side.hp < 999.0)
	_reset(); weapons.set_idx(3); fill.call(6)
	var far = gun_foe.call(pos.x + 40.0, pos.y - 280.0)
	for i in 120: sim(STEP)
	_check("SHEAR blades die inside their short range", far.hp == 999.0)
	_reset(); weapons.set_idx(3); fill.call(6)
	var near = gun_foe.call(pos.x + 40.0, pos.y - 110.0)
	for i in 120: sim(STEP)
	_check("SHEAR blades cut a foe flown in close to", near.hp < 999.0)
	_reset(); weapons.set_idx(4); fill.call(36); in_focus = true
	var pearl_seen := 0
	for i in 150:
		sim(STEP)
		pearl_seen = maxi(pearl_seen, kind_n.call("pearl"))
	var drones := 0
	for q in 10:
		if weapons.sp_ready(q): drones += 1
	_check("PEARL Focus lifts every full plate as a firing drone", drones == 10 and pearl_seen > 0)
	in_focus = false
	_reset(); weapons.set_idx(5)
	for i in 24: sim(STEP)
	_check("LEECH between grafts is only the base shot", kind_n.call("leech") == 0 and kind_n.call("main") > 0)
	add_plate(pos.x - 30.0, pos.y)
	add_plate(pos.x - 30.0, pos.y)
	add_plate(pos.x - 30.0, pos.y)
	var leech_seen := 0
	for i in 60:
		sim(STEP)
		leech_seen = maxi(leech_seen, kind_n.call("leech") + kind_n.call("leechmaw"))
	_check("LEECH grafting wakes the frenzy to depth 3", weapons.leech_depth == 3 and leech_seen > 0)
	_reset(); weapons.set_idx(5); in_focus = true; inv = 99.0
	fire(pos.x + 42.0, pos.y - 80.0, PI / 2, 90.0, false)
	var seed_x := pos.x + 42.0
	for i in 180:
		sim(STEP)
		for b in shots: seed_x = minf(seed_x, b.x)
	_check("LEECH Focus siphon bends a pink seed in toward the heart", stats.grafts >= 1 or seed_x < pos.x + 30.0)
	in_focus = false
	# 10b. every gun at 18 and 30 plates (Claude #14 7858699819: the bot rarely holds that many, so the
	# tier-2/3 arrays need fixtures of their own). Two volleys each, counts and damage exact.
	var gv: Dictionary = _gun_volleys(0, 18, false)
	_check("SPREAD at 18 plates: tier 2, 6 wing bolts over two volleys, no lance",
		int(gv["tier"]) == 2 and int(gv.get("main_n", 0)) == 4 and int(gv.get("wing_n", 0)) == 6 and int(gv.get("lance_n", 0)) == 0)
	gv = _gun_volleys(0, 30, false)
	_check("SPREAD at 30 plates: tier 3 adds the 1.6 lance on the odd volley",
		int(gv["tier"]) == 3 and int(gv.get("wing_n", 0)) == 6 and int(gv.get("lance_n", 0)) == 1 and absf(float(gv.get("lance_dmg", 0.0)) - 1.6) < 0.001)
	gv = _gun_volleys(1, 18, false)
	_check("TALON at 18 plates: 6 talon bolts over two volleys, no lance",
		int(gv.get("talon_n", 0)) == 6 and int(gv.get("lance_n", 0)) == 0)
	gv = _gun_volleys(1, 30, false)
	_check("TALON at 30 plates: 6 talon bolts plus the lance",
		int(gv.get("talon_n", 0)) == 6 and int(gv.get("lance_n", 0)) == 1)
	gv = _gun_volleys(1, 18, true)
	_check("TALON Focus at 18 plates: two piercing spears carrying 1.0 then 2.0",
		int(gv.get("spear_n", 0)) == 2 and int(gv["pierce_n"]) == 2 and absf(float(gv.get("spear_dmg", 0.0)) - 3.0) < 0.001)
	gv = _gun_volleys(1, 30, true)
	_check("TALON Focus at 30 plates: spear damage 2.6 then 2.0",
		int(gv.get("spear_n", 0)) == 2 and absf(float(gv.get("spear_dmg", 0.0)) - 4.6) < 0.001)
	gv = _gun_volleys(2, 18, false)
	_check("SEEKER at 18 plates: 6 lock darts over two volleys",
		int(gv.get("lock_n", 0)) == 6 and absf(float(gv.get("lock_dmg", 0.0)) - 1.5) < 0.001)
	gv = _gun_volleys(2, 30, false)
	_check("SEEKER at 30 plates: the heavy centre dart makes 7",
		int(gv.get("lock_n", 0)) == 7 and absf(float(gv.get("lock_dmg", 0.0)) - 2.3) < 0.001)
	gv = _gun_volleys(3, 18, false)
	_check("SHEAR at 18 plates: 6 blades a volley carrying 1.0 then 2.0",
		int(gv.get("shear_n", 0)) == 12 and absf(float(gv.get("shear_dmg", 0.0)) - 3.0) < 0.001)
	gv = _gun_volleys(3, 30, false)
	_check("SHEAR at 30 plates: 6 blades a volley carrying 2.6 then 2.0",
		int(gv.get("shear_n", 0)) == 12 and absf(float(gv.get("shear_dmg", 0.0)) - 4.6) < 0.001)
	gv = _gun_volleys(3, 30, true)
	_check("SHEAR Focus at 30 plates: a piercing scythe pair a volley",
		int(gv.get("scythe_n", 0)) == 4 and int(gv["pierce_n"]) == 4 and absf(float(gv.get("scythe_dmg", 0.0)) - 6.9) < 0.001)
	gv = _gun_volleys(4, 18, false)
	_check("PEARL at 18 plates: 6 pearl darts, none big, 6 shell plates full",
		int(gv.get("pearl_n", 0)) == 6 and int(gv["big_n"]) == 0 and int(gv["sp_full"]) == 6 and weapons.SP_PLATE.size() == 36)
	gv = _gun_volleys(4, 30, false)
	_check("PEARL at 30 plates: the big dart joins, 8 shell plates full",
		int(gv.get("pearl_n", 0)) == 7 and int(gv["big_n"]) == 1 and int(gv["sp_full"]) == 8)
	gv = _gun_volleys(5, 18, false)
	_check("LEECH at 18 plates between grafts is still only the base shot",
		int(gv.get("main_n", 0)) == 4 and int(gv.get("leech_n", 0)) == 0 and int(gv.get("leechmaw_n", 0)) == 0)
	gv = _gun_volleys(5, 30, false)
	_check("LEECH at 30 plates between grafts is still only the base shot",
		int(gv.get("main_n", 0)) == 4 and int(gv.get("leech_n", 0)) == 0 and int(gv.get("leechmaw_n", 0)) == 0)
	_reset(); weapons.set_idx(5); in_focus = false; focus = false
	weapons.leech_depth = 3
	weapons.fire()
	weapons.fire()
	var leech_dmg := 0.0
	for b in bolts:
		if b.kind == "leech" or b.kind == "leechmaw":
			leech_dmg += b.dmg
	_check("LEECH depth-3 frenzy volley: 5 helix bolts and the maw, 12 damage in all",
		kind_n.call("leech") == 5 and kind_n.call("leechmaw") == 1 and absf(leech_dmg - 12.0) < 0.001)
	weapons.set_idx(0)
	print("FIXTURES %s (%d failed)" % ["OK" if _fails == 0 else "FAILED", _fails])

# ---------------------------------------------------------------- drawing

func _load_art() -> void:
	var f := FileAccess.open("res://art/manifest.json", FileAccess.READ)
	if f == null: return
	dims = JSON.parse_string(f.get_as_text())
	for k in dims:
		var p := "res://art/%s.png" % k
		if ResourceLoader.exists(p): tex[k] = load(p)
	_lit_build()
	material = ShaderMaterial.new()
	material.shader = load("res://shaders/lit_hull.gdshader")

# Lit hulls (Pat, Dec 18 6:39 PM, from the Kagura mockup: "i really like the bullet animation... batch that in").
# Every enemy sprite with a normal map (art/n/<key>.png, made by tools/godot/normal_maps.py --all) draws through a
# CanvasTexture that carries it; shaders/lit_hull.gdshader adds the light of nearby enemy bullets and blasts to those
# sprites only. No key light from the top left (Pat: "not sold on the lit from top left look").
const LIT_N := 24
var ltex := {}

func _lit_wrap(t: Texture2D, nm: Texture2D) -> CanvasTexture:
	var c := CanvasTexture.new()
	c.diffuse_texture = t
	c.normal_texture = nm
	c.specular_color = Color(0, 0, 0)
	c.specular_shininess = 0.0          # the shader's mark: light this sprite
	return c

func _lit_build() -> void:
	ltex.clear()
	for k in tex:
		var q := "res://art/n/%s.png" % k
		if ResourceLoader.exists(q): ltex[k] = _lit_wrap(tex[k], load(q))

func lt(k: String) -> Texture2D:
	# the sprite to draw for key k: its lit form when it has a normal map
	var c = ltex.get(k)
	return c if c != null else tex.get(k)

func lit_rig(t: Texture2D, nm_path: String) -> Texture2D:
	return _lit_wrap(t, load(nm_path)) if ResourceLoader.exists(nm_path) else t

func _lit_lights() -> void:
	# the lights of this frame: the youngest enemy bullets (they sit near what fired them) and every live blast
	var lp := PackedVector4Array()
	var lc := PackedVector4Array()
	var ox: float = -round(pan)
	for q in parts:
		if lp.size() >= 8: break
		if q.kind != "xp" or q.wait > 0.0 or q.max <= 0.0: continue
		var f: float = q.life / q.max
		var reach: float = 110.0 if q.key.begins_with("xp_h") else (80.0 if q.key.begins_with("xp_x") else 55.0)
		lp.append(Vector4(q.x + ox, q.y, reach, 3.2 * f))
		lc.append(Vector4(1.0, 0.70, 0.28, 1.0))
	var i := shots.size() - 1
	while i >= 0 and lp.size() < LIT_N:
		var b: Shot = shots[i]
		i -= 1
		if b.age > 0.6: continue
		lp.append(Vector4(b.x + ox, b.y, 52.0, 2.2 * (1.0 - b.age / 0.6 * 0.5)))
		lc.append(Vector4(1.0, 0.23, 0.18, 1.0) if b.red else Vector4(1.0, 0.31, 0.63, 1.0))
	var m := material as ShaderMaterial
	if m == null: return
	m.set_shader_parameter("n", lp.size())
	if lp.is_empty(): return
	while lp.size() < LIT_N:
		lp.append(Vector4.ZERO)
		lc.append(Vector4.ZERO)
	m.set_shader_parameter("lp", lp)
	m.set_shader_parameter("lc", lc)

# pixel looks (Pat, Dec 18: swap during play to pick one): Modern is the art as cut; Classic (2x chunky pixels) and
# New Arcade (shared colour steps) come from tools/godot/make_looks.py. Every sprite changes but bullets, explosions
# and the painted background; F2 (or the right stick click) cycles them, and the name shows in the corner briefly.
const LOOKS := ["MODERN", "CLASSIC", "NEW ARCADE"]
const LOOK_DIR := ["", "classic", "neo"]
var look := 0
var look_t := 0.0

func set_look(i: int) -> void:
	look = posmod(i, LOOKS.size())
	look_t = 1.5
	var d: String = LOOK_DIR[look]
	for k in dims:
		var p := "res://art/%s.png" % k
		var q := "res://art/look/%s/%s.png" % [d, k]
		if d != "" and ResourceLoader.exists(q): tex[k] = load(q)
		elif ResourceLoader.exists(p): tex[k] = load(p)
	_lit_build()
	if has_meta("kagura_rig"):
		var R: Dictionary = get_meta("kagura_rig")
		for k in R.tex:
			var q := "res://art/rig/look/%s/kagura_%s.png" % [d, k]
			R.tex[k] = lit_rig(load(q) if d != "" and ResourceLoader.exists(q) else load("res://art/rig/kagura_%s.png" % k), "res://art/rig/kagura_%s_n.png" % k)
	hunter.bakes.clear()

func _spr(k: String, c: Vector2, sc: float = 1.0, mod: Color = Color.WHITE) -> void:
	# a sprite drawn at its manifest size, top-left on a whole art pixel (rule: one pixel size, no free rotation)
	if not tex.has(k): return
	var d: Dictionary = dims[k]
	var w: float = round(d.w * sc)
	var h: float = round(d.h * sc)
	var tl := Vector2(round(c.x - w / 2.0 - d.get("px", 0.0)), round(c.y - h / 2.0 - d.get("py", 0.0)))
	draw_texture_rect(lt(k), Rect2(tl, Vector2(w, h)), false, mod)

func spr_flip(k: String, c: Vector2, sc: float = 1.0, mod: Color = Color.WHITE) -> void:
	# the same sprite mirrored left to right (a mirror is not a rotation: the pixel grid holds)
	if not tex.has(k): return
	var d: Dictionary = dims[k]
	var w: float = round(d.w * sc)
	var h: float = round(d.h * sc)
	var tl := Vector2(round(c.x - w / 2.0 + d.get("px", 0.0)), round(c.y - h / 2.0 - d.get("py", 0.0)))
	draw_texture_rect(flip_tex(k), Rect2(tl, Vector2(w, h)), false, mod)

# a mirrored copy of a sprite, made once per texture (a negative-width rect draws nothing in the Compatibility
# renderer, so the Admiral's right-hand parts and the sky's side copies never showed; Pat's notes, Dec 18)
var _flip_cache := {}
func flip_tex(k: String) -> Texture2D:
	var src = tex.get(k)
	if src == null: return null
	var c = _flip_cache.get(k)
	if c != null and c[0] == src: return c[1]
	var im: Image = src.get_image()
	im.flip_x()
	var ft: Texture2D = ImageTexture.create_from_image(im)
	var q := "res://art/n/%s.png" % k
	if ltex.has(k) and ResourceLoader.exists(q):
		# the mirrored normal map: flipped, and its left-right slope turned the other way
		var nm: Image = (load(q) as Texture2D).get_image()
		nm.flip_x()
		if nm.is_compressed(): nm.decompress()
		nm.convert(Image.FORMAT_RGBA8)
		for y in nm.get_height():
			for x in nm.get_width():
				var c0 := nm.get_pixel(x, y)
				nm.set_pixel(x, y, Color(1.0 - c0.r, c0.g, c0.b, c0.a))
		ft = _lit_wrap(ft, ImageTexture.create_from_image(nm))
	_flip_cache[k] = [src, ft]
	return ft

func spr_poly(k: String, c: Vector2, pts: Array, off: Vector2, mod: Color = Color.WHITE) -> void:
	# part of a sprite cut out along an art-space polygon and drawn moved by off (a hull piece shearing away)
	if not tex.has(k): return
	var d: Dictionary = dims[k]
	var tl := Vector2(round(c.x - d.w / 2.0), round(c.y - d.h / 2.0))
	var sp := PackedVector2Array()
	var uv := PackedVector2Array()
	for p in pts:
		sp.append(tl + Vector2(p[0], p[1]) + Vector2(round(off.x), round(off.y)))
		uv.append(Vector2(p[0] / d.w, p[1] / d.h))
	draw_colored_polygon(sp, mod, uv, lt(k))

func _spr_half(k: String, c: Vector2) -> void:
	# bullet sheet: pictures are made at screen resolution, so they draw at half their pixel size
	if not tex.has(k): return
	var d: Dictionary = dims[k]
	var w: float = d.w
	var h: float = d.h
	var tl := Vector2(round((c.x - w / 2.0) * 2.0) / 2.0, round((c.y - h / 2.0) * 2.0) / 2.0)
	draw_texture_rect(tex[k], Rect2(tl, Vector2(w, h)), false)

func _shot_key(b: Shot, ph: int) -> String:
	match b.look:
		3: return "pb_thorn%d_%d" % [_dir16(b.vx, b.vy), ph & 1]
		11: return "pb_lance%d_%d" % [_dir16(b.vx, b.vy), ph & 1]
		1: return "pb_rice%d_%d" % [_dir16(b.vx, b.vy) & 7, ph & 1]
		2: return "pb_orb_%d" % (ph & 3)
		10: return "pb_spore_%d" % (ph & 3)
	return "pb_seed_%d" % (ph & 3)

const INK_R := 2
const INK_C := Color8(6, 2, 10, 216)
var _ink_cache := {}

func _ink_half(k: String, c: Vector2) -> void:
	# a bullet's rim: its silhouette grown INK_R art pixels (a rounded step), in near-black, cached per sprite
	var it = _ink_cache.get(k)
	if it == null:
		if not tex.has(k): return
		var im: Image = tex[k].get_image()
		if im.is_compressed(): im.decompress()
		var w := im.get_width() / 2
		var h := im.get_height() / 2
		var r := INK_R
		var ow := w + 2 * r
		var oh := h + 2 * r
		var m := PackedByteArray()
		m.resize(ow * oh)
		for y in h:
			for x in w:
				if im.get_pixel(x * 2, y * 2).a <= 0.16: continue
				for dy in range(-r, r + 1):
					for dx in range(-r, r + 1):
						if dx * dx + dy * dy <= r * r + r: m[(y + r + dy) * ow + x + r + dx] = 1
		var o := Image.create(ow * 2, oh * 2, false, Image.FORMAT_RGBA8)
		for y in oh:
			for x in ow:
				if m[y * ow + x] == 1: o.fill_rect(Rect2i(x * 2, y * 2, 2, 2), INK_C)
		it = ImageTexture.create_from_image(o)
		_ink_cache[k] = it
	var w2: float = it.get_width() / 2.0
	var h2: float = it.get_height() / 2.0
	var tl := Vector2(round((c.x - w2 / 2.0) * 2.0) / 2.0, round((c.y - h2 / 2.0) * 2.0) / 2.0)
	draw_texture_rect(it, Rect2(tl, Vector2(w2, h2)), false)

var _glow_cache := {}

func _glow_t(R: int) -> Texture2D:
	# the HTML glowDot: a radial gradient (full at the centre, 0.42 at 0.45 of the radius, gone at the edge), stepped to
	# five alpha bands on the art-pixel grid; white, tinted when drawn
	var it = _glow_cache.get(R)
	if it != null: return it
	var im := Image.create(R * 2, R * 2, false, Image.FORMAT_RGBA8)
	for y in R * 2:
		for x in R * 2:
			var d := Vector2(x + 0.5 - R, y + 0.5 - R).length() / R
			var a := 0.0
			if d < 0.45: a = lerpf(1.0, 0.42, d / 0.45)
			elif d < 1.0: a = lerpf(0.42, 0.0, (d - 0.45) / 0.55)
			var q := 0.0
			for b in [0.14, 0.32, 0.58, 1.0]:
				if a >= b * 0.85: q = b
			im.set_pixel(x, y, Color(1, 1, 1, q))
	it = ImageTexture.create_from_image(im)
	_glow_cache[R] = it
	return it

func glow(c: Vector2, r: float, col: Color) -> void:
	# a soft dot of light that fades out in steps (Pat's note Dec 18: glows, not flat discs); enemy glow is amber and
	# never outshines a bullet
	var R := maxi(2, int(round(r * 1.5)))
	var tl := Vector2(round(c.x) - R, round(c.y) - R)
	draw_texture_rect(_glow_t(R), Rect2(tl, Vector2(R * 2, R * 2)), false, Color(col.lightened(0.22), col.a))

func _draw_laser(h: Laser) -> void:
	var e := beam_ends(h)
	var col := Color8(255, 61, 90) if h.red else Color8(255, 90, 210)
	if h.t < h.warn:
		var k := h.t / h.warn
		var on := int(t * (16.0 + 30.0 * k)) % 2
		draw_line(e[0], e[1], Color(col, 0.2 + 0.5 * k * on), 1.0)
		draw_circle(e[0], 2.0 + 3.0 * k, Color(col, 0.5 * k))
		return
	var u := (h.t - h.warn) / h.burn
	var swell := u / 0.15 if u < 0.15 else ((1.0 - u) / 0.2 if u > 0.8 else 1.0)
	draw_line(e[0], e[1], Color(col, 0.35 * swell), h.w * 2.6)
	draw_line(e[0], e[1], Color(col, 0.8 * swell), h.w * 1.3)
	draw_line(e[0], e[1], Color(1.0, 0.94, 0.98, swell), maxf(1.0, h.w * 0.5))
	draw_circle(e[0], 5.0, Color(col, 0.6 * swell))
	if h.skim:
		draw_circle(h.skim_p, 3.5, Color(col, 0.6 * swell))
		draw_rect(Rect2(round(h.skim_p.x) - 1, round(h.skim_p.y) - 1, 2, 2), Color(1.0, 0.96, 0.86, swell))

func _draw_warnings() -> void:
	# amber chevrons at the view edge where a line is about to enter; heavies get one at the top while they come in
	var cx: float = round(pan)
	for w in stage.warns:
		if int(w.t * 8.0) % 2 == 1: continue
		var x: float = cx + 6.0 if w.side < 0 else cx + W - 6.0
		var s: float = -w.side
		for k in 2:
			var xo: float = x + s * k * 6.0
			draw_polyline(PackedVector2Array([Vector2(xo - s * 3.0, w.y - 5.0), Vector2(xo, w.y), Vector2(xo - s * 3.0, w.y + 5.0)]), C_AMBER, 2.0)
	for f in foes:
		if f.heavy > 0.0 and f.y < 10.0 and f.t < 2.0 and int(t * 8.0) % 2 == 0:
			var x2 := clampf(f.x, cx + 8.0, cx + W - 8.0)
			draw_polyline(PackedVector2Array([Vector2(x2 - 5.0, 6.0), Vector2(x2, 11.0), Vector2(x2 + 5.0, 6.0)]), C_AMBER, 2.0)

func _dir16(vx: float, vy: float) -> int:
	return ((int(round(atan2(vy, vx) / (TAU / 16.0))) % 16) + 16) % 16

func _draw() -> void:
	if mode == "title":
		bg.draw(0.0)
		_draw_title()
		menus.draw()
		return
	bg.draw(pan)
	_lit_lights()
	# the view slides up to 90 toward the side the ship flies to
	var sk := Vector2.ZERO
	if shake > 0.0:
		var k := minf(1.0, shake) * 3.0
		sk = Vector2(round(sin(t * 91.0) * k), round(cos(t * 77.0) * k))
	draw_set_transform(Vector2(-round(pan), 0) + sk)
	if dim > 0.005: draw_rect(Rect2(-PAN, 0, W + 2 * PAN, H), Color8(6, 4, 10, int(255 * minf(1.0, dim))))
	for f in foes:
		if not f.cache: continue
		if f.drw.is_valid(): f.drw.call(f)   # caches sit under the enemies (the vault draws itself)
		else: _spr(("st_pod1" if f.hp < f.hp0 * 0.5 else "st_pod0"), Vector2(f.x, f.y), f.scale)
	for f in foes:
		if f.cache: continue
		var c3 := Vector2(f.x, f.y)
		if f.draw_kind == "none": continue
		elif f.drw.is_valid(): f.drw.call(f)
		elif f.banked: _spr(f.key + str(f.bk + 3), c3)
		else: _spr(f.key, c3)
	_draw_warnings()
	_draw_parts()
	hunter.draw_rags()
	_draw_rings()
	_draw_og_under()
	_draw_cores()
	_draw_medals()
	_draw_coins()
	weapons.draw_bolts()
	if marks != null: marks.draw()            # target marks sit with the player's shots, under enemy bullets
	if alive and not victory_hidden():
		# tendrils and plates (placeholder look: the graft display is still Pat's open call)
		for ri in 3:
			for si in RING_N[ri]:
				var g = rings[ri][si]
				if g == null or (g.fly <= 0.0 and hunter.ok()): continue
				var p := plate_pos(g)
				if g.fly > 0.0: draw_line(pos, p, C_WINE, 1.0)
				var q := Vector2(round(p.x), round(p.y))
				draw_colored_polygon(PackedVector2Array([q + Vector2(0, -3), q + Vector2(3, 0), q + Vector2(0, 3), q + Vector2(-3, 0)]), C_INK)
				draw_colored_polygon(PackedVector2Array([q + Vector2(0, -2), q + Vector2(2, 0), q + Vector2(0, 2), q + Vector2(-2, 0)]), C_BONE)
		var blink := inv > 0.0 and int(t * 20.0) % 2 == 0
		var drawn: bool = hunter.draw(blink)
		# the graze ring (Pat, Dec 9; back by his ask Dec 18): a faint circle at the graft radius around the heart,
		# flaring as a bullet enters it, so you can see where a seed gets caught
		if victory.is_empty(): hunter._px_arc(round(pos.x), round(pos.y), GRAZE_R, 1, Color8(0xb8, 0xff, 0xcf, int(255.0 * (0.3 + graze_flash * 0.55))))
		if not drawn and not blink:
			var c := pos - SHIP_PIVOT
			_spr("hv_fl%d" % (int(t * 20.0) % 2), c)
			_spr("hv_ship%d" % int(round(hvk * 3.0)), c)
		if focus:
			draw_circle(Vector2(round(pos.x), round(pos.y)), 2.0, C_CYAN)
		weapons.draw_muzzle(pos)
		weapons.draw_siphon()
	for s in shards:
		draw_rect(Rect2(round(s.x) - 1, round(s.y) - 1, 2, 2), C_GOLD)
	for h in lasers: _draw_laser(h)
	# enemy bullets last: always the brightest thing on screen
	# each shot's bold dark rim is its own shape grown two art pixels (the HTML ink rim, Pat's note Dec 18), drawn
	# for every shot before any shot body, so a rim never covers a neighbour
	var keys: Array = []
	keys.resize(shots.size())
	var i := 0
	for b in shots:
		keys[i] = _shot_key(b, int(t * 10.0 + b.p0))
		_ink_half(keys[i], Vector2(b.x, b.y))
		i += 1
	i = 0
	for b in shots:
		_spr_half(keys[i], Vector2(b.x, b.y))
		i += 1
	_draw_og_over()
	draw_set_transform(Vector2.ZERO)
	if not og_fx.is_empty():
		var kk: float = og_fx.t / OG_LIFE
		draw_rect(Rect2(0, 0, W, H), Color(Color8(0xff, 0xb3, 0x47), maxf(0.0, 0.35 * (1.0 - kk) * (0.8 + 0.2 * sin(og_fx.t * 18.0)))))
	# HUD
	var font := ThemeDB.fallback_font
	draw_string(font, Vector2(6, 14), "%d" % score, HORIZONTAL_ALIGNMENT_LEFT, -1, 10, C_HUD)
	draw_string(font, Vector2(6, 26), ("SHIPS %d   PLATES %d   CHAIN %d" % [maxi(lives, 0), plate_count(), chain]) + ("   CONT %d" % continues if continues > 0 else ""), HORIZONTAL_ALIGNMENT_LEFT, -1, 8, C_HUD)
	draw_rect(Rect2(W - 66, 8, 60, 4), Color8(40, 36, 48))
	draw_rect(Rect2(W - 66, 8, 60.0 * heat, 4), C_WINE)
	draw_string(font, Vector2(W - 66, 22), "INFECTION", HORIZONTAL_ALIGNMENT_LEFT, -1, 7, C_HUD)
	if look_t > 0.0: draw_string(font, Vector2(W - 66, 34), LOOKS[look], HORIZONTAL_ALIGNMENT_LEFT, -1, 7, Color(C_HUD, minf(1.0, look_t * 2.0)))
	if boss != null and not boss.gone and not (boss.dead and not boss.dying):
		# boss bar: health under the name
		draw_string(font, Vector2(70, 40), str(boss.d.get("name", "")), HORIZONTAL_ALIGNMENT_LEFT, -1, 8, C_HUD)
		draw_rect(Rect2(70, 44, 220, 3), Color8(40, 36, 48))
		draw_rect(Rect2(70, 44, round(220.0 * clampf(boss.d.get("bar", 0.0), 0.0, 1.0)), 3), C_WINE)
	if warn_sign != null and warn_sign.wants(plate): warn_sign.draw()
	elif not plate.is_empty():
		var u: float = plate.t / plate.dur
		var al := minf(1.0, minf(plate.t * 3.0, (1.0 - u) * 4.0))
		var col := Color(C_HUD, al)
		draw_string(font, Vector2(0, 250), plate.a, HORIZONTAL_ALIGNMENT_CENTER, W, 22, Color(C_BONE, al))
		draw_string(font, Vector2(0, 268), plate.b, HORIZONTAL_ALIGNMENT_CENTER, W, 9, col)
		draw_string(font, Vector2(0, 282), plate.c, HORIZONTAL_ALIGNMENT_CENTER, W, 8, col)
	if clear_t >= 0.0 and menus.view == "": _draw_clear()
	if over_t >= 0.0 and menus.view == "": _draw_over()
	if story != null and story.active(): story.draw()
	if paused: _draw_pause()
	if flash > 0.0:
		# Flashes SOFT in the options draws the white at half strength; what it clears is the same
		draw_rect(Rect2(0, 0, W, H), Color(1, 1, 1, minf(1.0, flash) * menus.flash_k()))
	menus.draw()
	notes.draw()
