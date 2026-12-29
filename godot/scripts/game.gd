extends Node2D
# High Orbit core loop, step 2 of the port plan (issue #14). Every number comes from docs/godot-port-spec.md,
# which was read from the HTML build (claude/s1-newlook). Units are game units: 360 x 640, one unit = one art
# pixel = two screen pixels. The whole node is scaled by 2, so everything below draws in game units.
#
# Run modes (user args after --):
#   (none)                 play with keyboard or pad
#   --bot [--seed=N] [--secs=S]   headless dodging bot, prints a summary line
#   --test                 rule fixtures, prints PASS/FAIL per rule
#   --god                  test only: the ship cannot die (boss length is tuned against no-death runs)

const W := 360.0
const H := 640.0
const PAN := 90.0                      # the field is 540 wide: 90 extra each side (11a5-pan.js)
const STEP := 1.0 / 120.0              # fixed simulation step; input is read every step

# The Hunter
const START := Vector2(180, 560)
const SPEED := 225.0
const RING_WEIGHT := 0.0               # plates no longer slow the ship (Pat note16 Dec 19: "Hunter feels sluggish")
const SHOT_EVERY := 0.07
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
const C_BONE := Color8(216, 203, 176)
const C_INK := Color8(12, 14, 18)
const C_WINE := Color8(122, 44, 66)
const C_CYAN := Color8(110, 236, 255)
const C_GOLD := Color8(255, 214, 102)
const C_HUD := Color8(220, 226, 236)
const C_BRONZE := Color8(176, 124, 72)      # Blackened Bronze (menus.gd): HUD rails, never pickup gold
const C_BRONZE_DK := Color8(96, 66, 40)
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
	var scr := -1.0                    # the scrape: last step of closeness it ground at, and the time to its next grain
	var scr_t := 0.0
	var burnt := false                 # a red has paid its close shave, or passed you while you could not be hurt
	var paid := false                  # Fever: a red pays its graze once (Muse, Dec 23: weaving in and out of one paid every time)
	var p0: float = 0.0
	var age: float = 0.0
	var acc: float = 0.0               # speeds up or brakes, held between mins and maxs
	var mins: float = 0.0
	var maxs: float = 420.0
	var pop: float = -1.0              # bursts at this age through on_pop
	var on_pop: Callable
	var go_t: float = 0.0              # bloom: at this age set off again on go_a, speeding up to go_max (clusters)
	var go_a: float = 0.0
	var go_acc: float = 0.0
	var go_max: float = 0.0
	var av: float = 0.0                # turn: heading turns av rad/s until age av_t (lattice, petals)
	var av_t: float = 99.0
	var wait := 0.0                    # Fever: seconds it still creeps out of the muzzle (FV.fair)
	# written strokes: live figures (Pat, Dec 22 10:09 AM: "the bullets feel static ... they dont have any life").
	# fig: the shape it belongs to, {x, y, rot, k}, moved as one by whoever wrote it; fr, fa its place in it
	var fig = null
	var fr := 0.0
	var fa := 0.0
	var ff := 0.0
	var wt := -1.0                     # brush weight 0..1; the pulse swells it (looks only)
	var seq := 0                       # place along the stroke
	var link = null                    # the touch before it: a wet line joins them until one is gone
	var seen := 0                      # last step it was alive
	var tag := ""                      # what a new stage calls it (scripts/courses)
	var face := NAN                    # written strokes: the way the ink runs, when that is not the way it flies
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
	var fk: bool = false               # Focus held when it was fired: its energy bolt keeps that size in flight
	var braid: bool = false            # the LEECH centre helix
	var rf: bool = false               # LEECH thread snapped free (hit, Focus let go, death): looks only
	var lk: float = 0.25               # LEECH: how much of its sideways speed a thread takes (its spread)
	var big: bool = false              # the PEARL heavy dart
	var charged: bool = false          # every sixth TALON spear
	var spk: float = 0.0               # the braid's spark timer
	var tr: int = 0                    # the gun tier when fired (looks only), so a shot keeps its shape in flight
	var hd: float = 0.0                # SEEKER hunter: where its head looks (it leads the body toward the prey)
	var eye_t: float = -9.0            # SEEKER hunter: when it last caught a new prey (the eye flares)
	var ptg = null                     # SEEKER hunter: the prey it had last frame
	var role: int = 0                  # SEEKER hunter: 0 the pair, 1 the flank pair (T2), 2 the alpha (T3)
	var lane: float = 0.0              # SEEKER hunt: its approach lane (-1 left .. 1 right) in a Focus pincer
	var chk: float = -9.0              # SEEKER hunt: it checks (brakes, looks) until this time, then lunges
	var lg: float = -9.0               # SEEKER hunt: when its lunge began
	var circ: float = 0.0              # SEEKER hunt: this hunter circles its prey before the bite (-1/1 the way round, 0 not)
	var orb_t0: float = -9.0           # SEEKER hunt: when its circle began
	var orb_phi: float = 0.0           # SEEKER hunt: where on the circle it began
	var nre: int = 0                   # SEEKER: times its prey died or went out of reach under it (miss evidence)
	var mind: float = 9999.0           # SEEKER: its closest approach to the prey it had (miss evidence)
	var tw: bool = false               # fired by TALON (its lance and spear take the new look; SPREAD's lance does not)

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
	var hv = null                       # the throw it belongs to (Harvest)
	var home := false                   # Fever: it killed, and is on its way back to you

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
	var vel := Vector2.ZERO              # how it is really moving, smoothed (its explosion carries on that way)
	var hit_t: float = -9.0             # game time of the last hit, for the white hit flash (Pat note16)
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
var back_t := -99.0                   # when the ship last came back from a death (the window test counts deaths soon after)
var mercy_t := 0.0                     # Fever: seconds since a comeback in which patterns offer ink and hold their red (FV.mercy)
var enter_t := 0.0
var lives := LIVES
var focus := false
var hvk := 0.0                         # Focus pose 0..1
var bank := 0.0
var shell_k := 1.0
var hunter_death                       # how it goes, in the gun's colours (hunter_death.gd)
var hunter                             # the Hunter's details (hunter.gd)
# Muse's pieces (Dec 18, #14): each loads only when its file exists, so the game runs without them.
var story = null                       # scripts/story.gd: play(id), active(), tick(delta), draw(); the game holds still while active
var marks = null                       # scripts/marks.gd: add(get, delay), tick(dt), draw(), clear()
var radio = null                       # scripts/radio.gd: the lines over the flight, and the two scenes on black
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
var heat_band := 0                     # infection thirds crossed (0..3, 3 = full): threshold beats, looks only (#17)
var heat_beat_t := 0.0                 # seconds left on the bar's beat swell/flash
var heat_beat_up := true               # true climbing a third, false dropping back under one
var flash := 0.0
var shake := 0.0                       # only on a mid or end boss death and on player hits
var dim := 0.0                         # a boss darkens the background behind it
var victory := {}                      # the victory corkscrew after the end boss (start_victory)
var boss = null                        # the foe whose bar shows (d.name, d.bar 0..1)
var plate := {}                        # a boss's name plate on its way in: {t, dur, a, b, c}
var vfx                                # scripts/vfx.gd: blasts, smoke, sparks, splashes (HO-09)
var parts: Array:
	get: return vfx.parts
var perf_at_start := false
# Pat's infection readability (Dec 21, looks only): a broken plate sends a small wine wisp into the INFECTION bar,
# so the one thing that lowers infection is seen doing it (Muse: only on a real break).
var wisps := []
const WISP_T := 0.6
var perf                               # scripts/perf.gd: the F10 frame-time readout (HO-02), watches only
var pickups                            # scripts/pickups.gd: coins, graft cores, star medals (HO-09)
var coins: Array:
	get: return pickups.coins
var cores: Array:
	get: return pickups.cores
var medals: Array:
	get: return pickups.medals
# named boss attacks with a no-hit bonus (web build 10i-boss-attacks.js, Dec 1; restored by note 23, agreed Dec 19):
# a boss script names the attack under way in boss.d.atk; its bonus starts at boss.d.atk_full and wears down to 40%
# over ATK_PAR seconds; a lost ship during it loses the bonus; a clean attack pays when the boss moves on.
const ATK_PAR := 45.0
const ATK_FLOOR := 0.4
var atk := {}        # {boss, name, t, full, hit, out}
var atk_done := {}   # {name, bonus, t}: NO HIT shown under the bar for a moment
var atk_log := []    # [name, clean, bonus] for the tally
var fire_hold := 0.0                    # seconds the enemies hold fire while the recovery phrase plays
var rec_t := -1.0                       # time into the recovery phrase, -1 when none
var rec_n := 0
var _rec_firing := false
var _rec_flared := false
var god := false                       # --god: test only, no deaths (tuning against no-death runs)
var shot_f: FileAccess = null           # --shottrace=PATH: test only, where every boss shot starts (hull px) and its angle; also marks them green
var shot_marks: Array = []              # [offset from the boss, angle, time]
var route_f: FileAccess = null          # --routedump=PATH: test only, every hazard each step of a named attack (tools/agent/route_probe.py)
var route_hits := {}                    # god mode: hits the bot would have taken, per named attack
var popups: Array = []                 # floating score numbers: [x, y, text, colour, age] (Muse review Dec 19: scoring illegible)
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
var hush_song := false   # no song at all: the near silence between the one desperate escape and the Admiral's first shot (heldBreath.gd)
var song_boss := false   # the end boss's song plays from its entrance through its death, until the tally
var stats := {"grafts": 0, "wipes": 0, "red_grazes": 0, "releases": 0, "plates_thrown": 0, "deaths": 0, "kills": 0,
	"broken": 0, "shots_peak": 0, "overgrowths": 0,
	"medals": 0, "medal_score": 0, "medal_best": 0,
	"chain_best": 0, "gold": 0, "forms": 0, "rel_best": 0}   # for the stage grade and tally (Pat Dec 21, from the HTML)
var cap_shots := 0                     # enemy bullets refused at BULLET_CAP (HO-02 telemetry, printed by the bot)
var cap_parts := 0                     # effect pieces refused at PART_CAP

# input (filled from the keyboard and pad, or by the bot)
var in_move := Vector2.ZERO
var in_focus := false
var in_release := false

var mode := "play"
var autoplay := false                  # --autoplay: the bot flies a windowed run
# web review build (ChatGPT's ask, Pat Dec 19): the page passes ?review=1&auto=1&go=SECTION; the bot fast-forwards to
# that stage section (or ADMIRAL) with the sound off, then the run carries on, flown by the bot or by the viewer. B
# toggles the autopilot.
var review := false
var review_auto := true
var jump := ""
var b_held := false
var camp := Vector2(-1, -1)            # test only (HO-03): --camp=x:y parks the ship there, no release
var shot_path := ""                    # --shot=file.png --at=S: save one frame and quit
var shot_at := 12.0
var og_test := -1.0
var fill_test := 36                     # frame check: --fill=N makes --og fill only N plates (no Overgrowth below 36)
var hold_focus := false                 # frame check: --holdfocus keeps Focus on
var focus_at := -1.0                    # frame check: --focusat=T holds Focus from T (off before)
var pin_fill := false                   # frame check: --pin holds the --og fill at exactly --fill plates (trims extras)
var warn_sign = null                   # the boss WARNING sign (warn.gd)
var vic_test := -1.0
var acc := 0.0
var stop_t := 0.0                      # hit stop left (real time): a release holds the game a beat
var slow_t := 0.0                      # seconds of slow motion left (real time)
var slow_k := 1.0                      # game speed while it lasts

# the stage clear: a tally that rolls up over the darkened stage (HTML drawClear, bio results)
const CLEAR_ROW_DT := 0.38
const CLEAR_T0 := 1.6
var clear_t := -1.0
var clear_rows: Array = []            # [label, value text, bonus, paid]
var clear_score0 := 0

# ---------------------------------------------------------------- the victory corkscrew
# (HTML 12-flow.js updateVictory; Pat's notes, Dec 18: "missing the corkscrew and takeoff animation"). When the end
# boss falls the ship takes over: it lines up under the wreck, dives into the fireball, bursts out of the top, swings
# wide and comes back low in the middle, holds a beat, then corkscrews up through the roll frames and blasts off the
# top of the screen. The results come up once it is gone.
const V_GLIDE := 1.6     # glide back to the middle while the wreck burns (note28)
const V_WRECK := 0.7     # the wreck's last blast, behind the ship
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
			vfx.dying = f
			explode(f.x, f.y, 1.4 if f.big else 0.8)
			vfx.dying = null
	clear_shots()
	if not alive:
		alive = true
		pos = Vector2(W / 2.0, H + 30.0)
		respawn_t = 0.0
	inv = 0.0
	enter_t = 0.0
	victory = {"t": 0.0, "bx": bx, "by": by, "x0": pos.x, "y0": pos.y, "burst": false, "cork": false, "blast": false,
		"roll": 0.0, "vy": 0.0, "ft": boss_t, "done": false}

# THE QUIET ENDING (Pat, Dec 25). The flagship's flash takes every sound with it but one heartbeat. The smoke thins, and the sky behind it is
# still full of them. He lets go of the last of the armour; one plate stays. Then he goes home. A press of release goes straight there.
# With the story on, the paintings after it (ending.gd) show what is still out there, so the sky stays empty here and he leaves sooner
var quiet_end := false                 # the Admiral's fall turns it on (startCrown.gd)
const QUIET := 14.6
const QUIET_FILM := 5.4
func ending_film() -> bool: return quiet_end and story_on and course_id == "" and craft_n == 0 and mode == "play" and not autoplay
func _quiet_end(v: Dictionary, dt: float) -> void:
	var q: float = v.t - V_GLIDE
	v["q"] = q
	pos = Vector2(W / 2.0 + sin(q * 0.5) * 6.0, V_LOW + sin(q * 0.9) * 5.0)
	bank = lerpf(bank, cos(q * 0.5) * 0.12, minf(1.0, dt * 3.0))
	var stay := QUIET_FILM if ending_film() else QUIET
	if q > stay - 1.6 and not v.has("shed"):
		v["shed"] = true
		_shed()
	var press: bool = mode == "play" and not autoplay and Input.is_action_just_pressed("release") and q > 0.5
	if q >= stay or press:
		if not v.has("shed"): _shed()
		v["home"] = q
		radio.cut()

func _shed() -> void:
	var kept := false
	for ri in 3:
		for si in RING_N[ri]:
			var p = rings[ri][si]
			if p == null: continue
			if not kept and ri == 0:
				kept = true
				continue
			var at := plate_pos(p)
			var out := (at - pos).normalized()
			chips(at.x, at.y, 1, 60.0)
			_vfx(at.x, at.y, out.x * 40.0, out.y * 40.0 + 30.0, 1.6, 3.0, "spark", C_BONE)
			rings[ri][si] = null
	if not kept:                         # he always has one left on him
		var p := Plate.new()
		p.ring = 0
		p.slot = 2
		p.fly = 0.0
		rings[0][2] = p
	sfx.play("bio_snap", 0.6, 0.0, 0.7)

# the rest of the fleet, far off behind the smoke: dark hulls and their small lights, row behind row
func _draw_fleet() -> void:
	if victory.is_empty() or not victory.has("q") or ending_film(): return
	var k := smoothstep(4.6, 8.6, float(victory.q)) * (1.0 if not victory.has("home") else 1.0 - smoothstep(1.5, 3.0, victory.t - V_GLIDE - victory.home))
	if k <= 0.0: return
	for i in 19:
		var row := i / 4
		var u := fposmod(sin(i * 12.9898) * 43758.5453, 1.0)      # each has its own place, the same every time
		var w := fposmod(sin(i * 78.233) * 12543.123, 1.0)
		var x := -30.0 + (i % 4) * 128.0 + (64.0 if row % 2 else 0.0) + (u - 0.5) * 44.0 + sin(t * 0.25 + i) * 3.0
		var y := 34.0 + row * 72.0 + (w - 0.5) * 40.0 + sin(t * 0.4 + i * 2.1) * 2.0
		var out := clampf(k * 2.4 - w * 1.4, 0.0, 1.0)      # one here, one there, then the whole sky
		if out <= 0.0: continue
		var near := 0.13 + 0.13 * u
		_spr("bio_dv_k3", Vector2(x, y), 1.0, Color(near * 1.1, near * 0.85, near, 0.92 * out))
		glow(Vector2(x, y + 8.0), 5.0, Color(C_AMBER, 0.6 * out * (0.8 + 0.2 * sin(t * 1.7 + i * 1.3))))

func victory_hidden() -> bool:
	return not victory.is_empty() and victory.done

func _vfx(x: float, y: float, vx: float, vy: float, life: float, size: float, kind: String, col: Color = Color.WHITE) -> void:
	part(x, y, vx, vy, life, size, kind, col)

func _tick_victory(dt: float) -> void:
	var v := victory
	if v.done: return
	v.t += dt
	hvk = move_toward(hvk, 0.0, dt / 0.2)      # the wings open again for the way home
	var r := fxr
	var px := pos.x
	# Pat note28 (Dec 19): the ship no longer dives into the fireball and vanishes. While the wreck burns it glides
	# back to the middle, low, banking into the move, and the wreck's last blast goes off behind it; then it holds
	# and corkscrews away as before.
	var CX := W / 2.0
	if not v.burst and v.t >= V_WRECK:
		v.burst = true
		explode(v.bx, v.by, 2.4)
		death_ring(v.bx, v.by)
		flash = maxf(flash, 0.35)
		shake = maxf(shake, 0.5)
		for i in 26:
			var a := r.randf() * TAU
			var s := r.randf_range(80, 260)
			_vfx(v.bx, v.by, cos(a) * s, sin(a) * s, r.randf_range(0.4, 0.8), 2.0, "spark", Color8(0xff, 0xd7, 0x9a) if i % 3 else Color8(0xea, 0xfc, 0xff))
	if v.t < V_GLIDE:
		var s: float = v.t / V_GLIDE
		var e := s * s * (3.0 - 2.0 * s)
		var n := Vector2(lerpf(v.x0, CX, e), lerpf(v.y0, V_LOW, e))
		var vx := (n.x - pos.x) / maxf(dt, 0.001)
		pos = n
		bank += (clampf(vx / 160.0, -1.0, 1.0) - bank) * minf(1.0, dt * 10.0)
	elif quiet_end and not v.has("home"):
		_quiet_end(v, dt)
	else:
		var u: float = v.t - float(v.get("home", 0.0)) - V_GLIDE + V_OUT + V_SWOOP
		if u < V_OUT + V_SWOOP + V_SETTLE:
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
		if v.t >= float(v.get("home", 0.0)) + V_GLIDE + V_SETTLE + V_CORK or pos.y < -40.0:
			v.done = true
			radio.heart = false
			hush_song = false
			var after := func(): if not _next_leg(): stage_clear(v.ft)
			if ending_film(): radio.scene("ending", after)
			else: after.call()
	if dt > 0.0: hunter_vx = (pos.x - px) / dt
var hunter_vx := 0.0

func stage_clear(boss_t: float) -> void:
	if clear_t >= 0.0: return
	clear_t = 0.0
	stage.enabled = false
	audio_cue("stage_clear")
	clear_score0 = score
	var ships: int = maxi(lives, 0)
	var boss_bonus: int = 0   # the time bonus is paid at the kill now (consensus B3); the row shows what it paid
	clear_rows = [
		["GRAFTS", str(stats.grafts), 0],
		["BEST CHAIN", str(stats.chain_best if not fever_on else int(stats.get("clear_best", 0))), 0],
		["RED GRAZES", str(stats.red_grazes), 0],
		["PLATES THROWN", str(stats.plates_thrown), 0],
		["BIGGEST RELEASE", str(stats.rel_best), 0],
		["GOLD", str(stats.gold), 0],
		["SQUADRONS WIPED", "%d / %d" % [stats.wipes, stats.forms], 0],
		["SHIPS LEFT", "%d x %d" % [ships, int(FV.ships_pay)], ships * int(FV.ships_pay)],
		["NO HIT ATTACKS", _atk_tally(), 0],
	]
	if FV.dare > 0.0: clear_rows.append(["DARES CASHED", "%d   BEST x%.1f" % [int(stats.get("dares", 0)), float(stats.get("dare_best", 0.0))], 0])      # how far you let it climb
	clear_rows += [
		["BOSS TIME", "%d:%02d   +%d" % [int(boss_t) / 60, int(boss_t) % 60, last_boss_bonus], boss_bonus],
	]
	for r in clear_rows: r.append(false)
	_grade_stage()
	var tp: Array = menus.top if menus != null else []
	clear_best = score >= run_best and (tp.is_empty() or score > int(tp[0].s))   # after a continue the run's best may be the earlier score
	if mode == "bot": print("HIGH ORBIT CLEAR t=%.1f boss=%.1f ships=%d grade=%s pts=%s" % [t, boss_t, ships, clear_grade, str(clear_pts)])
	if mode == "bot": print("HIGH ORBIT ATTACKS %s" % str(atk_log))
	if mode == "bot" and harvest_on: print("HIGH ORBIT FEVER bands (alive s, deaths) %s shaves %d, throws (plates, sick, kills, bullets, paid) %s" % [str(fv_band), int(stats.get("shaves", 0)), str(hv_log)])
	if mode == "bot" and god: print("HIGH ORBIT WOULD-HIT %s" % str(route_hits))

func _atk_tally() -> String:
	var c := 0
	var pts := 0
	for l in atk_log:
		if l[1]:
			c += 1
			pts += l[2]
	return "%d of %d   +%d" % [c, atk_log.size(), pts]

func _tick_clear(dt: float) -> void:
	clear_t += dt
	inv = maxf(inv, 0.5)
	for i in clear_rows.size():
		var r: Array = clear_rows[i]
		if not r[3] and clear_t >= CLEAR_T0 + i * CLEAR_ROW_DT:
			r[3] = true
			score += r[2]
			_ec("s_clear_rows", r[2])
	if not clear_stamped and clear_grade != "" and clear_t >= _stamp_t():
		clear_stamped = true   # the grade lands like a stamp, with its call
		if sfx != null: sfx.play("bio_snap_big", 0.8, 0.0, 0.8, 0)
		audio_cue("grade", clear_grade)
	if mode == "play" and clear_t > _clear_ready() and menus.view == "" and Input.is_action_just_pressed("release"):
		end_run(true)

func _clear_ready() -> float:
	return _stamp_t() + 1.2

# the grade (HTML gradeStage): grafts taken, the best chain and ships lost, out of 100; S 90, A 75, B 60, C 40
var clear_grade := ""
var clear_pts := [0, 0, 0]
var clear_best := false
var clear_stamped := false
const GRADE_COL := {"S": Color8(0xff, 0xd7, 0x6a), "A": Color8(0xb8, 0xff, 0xcf), "B": Color8(0x9f, 0xe6, 0xff), "C": Color8(0xcd, 0xd3, 0xda), "D": Color8(196, 74, 100)}

func _grade_stage() -> void:
	clear_pts = [mini(35, roundi(stats.grafts / 8.0)), mini(30, stats.chain_best * 3 if not fever_on else int(stats.get("clear_best", 0)) / 10), maxi(0, 35 - stats.deaths * 12)]
	var tot: int = clear_pts[0] + clear_pts[1] + clear_pts[2]
	clear_grade = "S" if tot >= 90 else ("A" if tot >= 75 else ("B" if tot >= 60 else ("C" if tot >= 40 else "D")))
	clear_stamped = false

func _stamp_t() -> float:
	return CLEAR_T0 + (clear_rows.size() + 2) * CLEAR_ROW_DT + 0.3

func _draw_clear() -> void:
	if clear_t < 1.0: return
	var font := ThemeDB.fallback_font
	draw_rect(Rect2(0, 0, W, H), Color(0.03, 0.04, 0.06, clampf(clear_t - 1.0, 0.0, 1.0) * 0.62))
	var a0 := clampf((clear_t - 1.0) / 0.4, 0.0, 1.0)
	draw_string(font, Vector2(1, 135), ("SPIRE FALLEN" if stage.course == null else str(stage.course.name)), HORIZONTAL_ALIGNMENT_CENTER, W, 24, Color(C_WINE, a0))
	draw_string(font, Vector2(0, 134), ("SPIRE FALLEN" if stage.course == null else str(stage.course.name)), HORIZONTAL_ALIGNMENT_CENTER, W, 24, Color(C_BONE, a0))
	draw_string(font, Vector2(0, 154), ("HIGH ORBIT  ·  CLEAR" if stage.course == null else "CLEAR"), HORIZONTAL_ALIGNMENT_CENTER, W, 9, Color(C_HUD, a0 * 0.7))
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
	if clear_best and clear_t >= CLEAR_T0 + (rows.size() - 1) * CLEAR_ROW_DT:
		draw_string(font, Vector2(42, y - 17.0), "BEST", HORIZONTAL_ALIGNMENT_RIGHT, 276, 9, Color(C_GOLD, 0.9))
	if clear_grade != "" and clear_t >= _stamp_t():
		# big, then settles, with a ring flaring out behind it (HTML drawClear stamp)
		var gu := clampf((clear_t - _stamp_t()) / 0.22, 0.0, 1.0)
		var rk := clampf((clear_t - _stamp_t()) / 0.6, 0.0, 1.0)
		var gc: Color = GRADE_COL[clear_grade]
		var gy := y + 34.0
		draw_string(font, Vector2(W / 2.0 - 90, gy - 4), "GRADE", HORIZONTAL_ALIGNMENT_RIGHT, 60, 9, Color(C_HUD, 0.8))
		draw_arc(Vector2(W / 2.0 + 4, gy - 12), 14.0 + 26.0 * rk, 0.0, TAU, 48, Color(gc, (1.0 - rk) * 0.7), 2.0)
		var fs := int(roundf(32.0 * (1.0 + (1.0 - gu) * 1.6)))
		draw_string(font, Vector2(W / 2.0 - 40, gy + fs * 0.22), clear_grade, HORIZONTAL_ALIGNMENT_CENTER, 88, fs, Color(gc, gu))
		draw_string(font, Vector2(W / 2.0 + 50, gy - 4), "%d / 100" % (clear_pts[0] + clear_pts[1] + clear_pts[2]), HORIZONTAL_ALIGNMENT_LEFT, -1, 8, Color(C_HUD, gu * 0.7))
		y += 46.0
	if clear_t > _clear_ready():
		var pa := 0.75 + 0.25 * sin(t * 4.0)
		draw_string(font, Vector2(0, y + 40), "PRESS RELEASE", HORIZONTAL_ALIGNMENT_CENTER, W, 9, Color(C_HUD, pa))

# game over: an arcade continue (9 s to press release; the score starts again from 0)
var over_t := -1.0
var continues := 0
var paused := false
var title_t := 0.0

# ---------------------------------------------------------------- title, pause, window

# RETRY on the pause menu: the scene reloads and flies at once, same stage, same gun, without the hangar or the opening scene
static var again := false

func _fly(opening: bool) -> void:
	mode = "play"
	fever_on = true               # the showpiece turns it off for itself
	harvest_on = true
	menus.use_table()
	menus.bounties.reset_run()   # a new run; a continue is the same run, so it keeps what it has seen
	if course_id == "":
		if craft_n == 0 and opening: radio.scene("open", func(): audio_cue("stage_start"))
		else: audio_cue("stage_start")

# the title waits for a press of release (or Start), over the planet with its song
func _tick_title(delta: float) -> void:
	if again:
		again = false
		_fly(false)
		return
	title_t += delta
	bg.tick(delta)
	if menus.view == "hangar":
		menus.tick(delta)
		if menus.hangar_result == "fly":
			menus.hangar_result = ""
			_fly(true)
		elif menus.hangar_result == "back":
			menus.hangar_result = ""
			title_t = 0.6
		return
	if menus.tick(delta) or title_t < 0.6: return
	# on STAGE, left and right pick one crafted encounter of it: 0 is the whole stage
	if menus.TITLE_ROWS[clampi(menus.row, 0, menus.TITLE_ROWS.size() - 1)] == "STAGE" and not tour:
		var way: int = int(menus._act("right")) - int(menus._act("left"))
		if way != 0: craft_n = posmod(craft_n + way, _crafts().size() + 1)
	var pick: String = menus.menu_tick(menus.TITLE_ROWS)
	if Input.is_action_just_pressed("pause"): pick = "START"
	match pick:
		"STAGE":                           # which stage START flies: High Orbit, or the bones of a new one
			var ids: Array = ["tour", ""] + stage.COURSES.keys()
			var next: String = ids[(ids.find("tour" if tour else course_id) + 1) % ids.size()]
			craft_n = 0
			tour = next == "tour"
			course_id = "" if tour else next
			menus.use_table()
		"START":
			menus.open_hangar()   # the weapon select sits between the title and the run
		"SHOWPIECE":
			mode = "play"
			start_show()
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
	menus.draw_rows(menus.TITLE_ROWS, 336, a)
	_look_name(a)
	var rows := ["MOVE   stick, d-pad, arrows or WASD", "FOCUS   shoulders or triggers, Shift", "RELEASE   pad A or X, keys X or K (hold: throw all)",
		"PAUSE   Start or Esc        FULL SCREEN   F11        LOOK   F2 or right stick"]
	for i in rows.size():
		draw_string(font, Vector2(0, 470 + i * 16), rows[i], HORIZONTAL_ALIGNMENT_CENTER, W, 8, Color(C_HUD, a * 0.55))

func _draw_pause() -> void:
	var font := ThemeDB.fallback_font
	draw_rect(Rect2(0, 0, W, H), Color(0.02, 0.02, 0.04, 0.6))
	draw_string(font, Vector2(0, 270), "PAUSED", HORIZONTAL_ALIGNMENT_CENTER, W, 24, C_BONE)
	menus.draw_rows(menus.PAUSE_ROWS, 310, 1.0)
	draw_string(font, Vector2(0, 444), "START / ESC TO GO ON   ·   F9 NOTE   ·   Q TO QUIT", HORIZONTAL_ALIGNMENT_CENTER, W, 8, Color(C_HUD, 0.5))

func _unhandled_input(ev: InputEvent) -> void:
	if ev is InputEventKey and menus != null and menus.key(ev): return

	if slice and ev is InputEventKey and ev.pressed and not ev.echo and ev.keycode == KEY_F6 and sfx != null:      # test copy: old and new kill sounds
		sfx.boom_on = not sfx.boom_on
		popup(140.0, 300.0, "NEW SOUNDS" if sfx.boom_on else "OLD SOUNDS", C_BONE)
		return
	if ev is InputEventKey and ev.pressed and not ev.echo and ev.keycode == KEY_F10 and perf != null:
		perf.toggle()   # HO-02 frame-time readout (scripts/perf.gd): looks only
		return
	if ev is InputEventKey and ev.pressed and not ev.echo and (ev.keycode == KEY_F11 or (ev.keycode == KEY_ENTER and ev.alt_pressed)):
		var fs := DisplayServer.window_get_mode() == DisplayServer.WINDOW_MODE_FULLSCREEN
		DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED if fs else DisplayServer.WINDOW_MODE_FULLSCREEN)

# alt-tab, a click outside the window or a controller that drops out pauses a live run instead of killing the ship
# (continuity queue C3). It resumes only by the player's own press
func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_FOCUS_OUT or what == NOTIFICATION_WM_WINDOW_FOCUS_OUT: _auto_pause()

# in a browser, Esc leaves full screen without reaching the game, so a picture that gets smaller pauses the run
var _win_h := 0
func _window_shrank() -> void:
	var h := get_window().size.y
	if h < _win_h: _auto_pause()
	_win_h = h

func _auto_pause() -> void:
	if mode != "play" or autoplay or paused or over_t >= 0.0 or clear_t >= 0.0 or not victory.is_empty(): return
	if menus == null or menus.view != "" or (notes != null and notes.active()) or (story != null and story.active()) or radio.on(): return
	paused = true
	menus.row = 0
	audio_cue("pause")
	queue_redraw()

func _tick_over(delta: float) -> void:
	over_t += delta
	# up and down pick; nothing counts in the first moment, so the last presses of the fight choose nothing
	var pick: String = menus.menu_tick(menus.OVER_ROWS) if over_t > 0.8 and over_t < 9.8 else ""
	if pick == "FLY AGAIN":
		over_t = -1.0
		audio_cue("resume")
		continues += 1
		lives = LIVES
		if fever_on:      # gold still in the air belongs to the run that earned it
			for c in coins: score += int(c.v)
			coins.clear()
		run_best = maxi(run_best, score)
		score = 0
		respawn_t = 0.0
	elif pick == "LET IT END" or over_t > 9.8 and over_t < 50.0:
		over_t = 99.0   # the real game over: the game over song from here
		audio_cue("resume")
		audio_cue("game_over")
		sfx.music("gameover")
		end_run(false)

# the end of a run: a score for the top ten goes to name entry, then the top ten; anything else back to the title.
# With continues, the run's best score counts (a continue starts the score again from 0).
# does this run's score belong in a top ten? Not a bot's, not the showpiece's, not a short test copy's half stage
func counts() -> bool:
	return mode == "play" and not autoplay and show == null and not slice and craft_n == 0

func end_run(cleared: bool) -> void:
	var s := maxi(run_best, score)
	if counts() and menus.qualifies(s): menus.start_names(s, cleared)
	else: get_tree().reload_current_scene()

func _draw_over() -> void:
	var font := ThemeDB.fallback_font
	draw_rect(Rect2(0, 0, W, H), Color(0.03, 0.04, 0.06, minf(0.6, over_t)))
	draw_string(font, Vector2(0, 280), "GAME OVER", HORIZONTAL_ALIGNMENT_CENTER, W, 24, C_BONE)
	draw_string(font, Vector2(0, 306), "CONTINUE?  %d" % maxi(0, 9 - int(over_t)), HORIZONTAL_ALIGNMENT_CENTER, W, 12, C_HUD)
	if over_t > 0.8 and over_t < 50.0: menus.draw_rows(menus.OVER_ROWS, 336, 1.0)

# the beat a heavy hit holds the game for, on its white frame. The HTML version's own numbers (IMPACT, 08-impacts): lost in the port, back
# Dec 22. No shake with it: that stays with the mid and end boss deaths and hits on you (Pat, Dec 13 and 14). Two heavies falling
# together hold once. Not the Warden or the Admiral: both are being replaced.
const HOLD := {"big": 0.07, "part": 0.09, "phase": 0.16, "boss": 0.32, "hunter": 0.07}
var hold_at := -100000
func hold(kind: String) -> void:
	if show != null: return
	var now := Time.get_ticks_msec()
	if (kind == "big" or kind == "part") and now - hold_at < 350: return
	hold_at = now
	stop_t = maxf(stop_t, HOLD[kind])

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
	Input.joy_connection_changed.connect(func(_dev, on): if not on: _auto_pause())
	if OS.has_feature("preview"):
		_win_h = get_window().size.y
		get_window().size_changed.connect(_window_shrank)
	_load_art()
	if tour: course_id = TOUR[0]           # back on the title after a run of all five
	stage = preload("res://scripts/stage.gd").new(self)
	bg = preload("res://scripts/bg.gd").new(self)
	areas = preload("res://scripts/areas.gd").new(self)
	blasts = preload("res://scripts/blasts.gd").new(self)
	hunter = preload("res://scripts/hunter.gd").new(self)
	if hunter.ok() and not OS.get_cmdline_user_args().has("--oldship"):
		hunter.graft = preload("res://scripts/hunter_graft.gd").new(self)
		add_child(hunter.graft)
	hunter_death = preload("res://scripts/hunter_death.gd").new(self)
	if ResourceLoader.exists("res://scripts/story.gd"): story = load("res://scripts/story.gd").new(self)
	if ResourceLoader.exists("res://scripts/marks.gd"): marks = load("res://scripts/marks.gd").new(self)
	radio = preload("res://scripts/radio.gd").new(self)
	weapons = preload("res://scripts/weapons.gd").new(self)
	hud = preload("res://scripts/hud.gd").new(self)
	front = preload("res://scripts/front.gd").new(self)
	perf = preload("res://scripts/perf.gd").new(self)
	hollow = preload("res://scripts/fx/leech_hollow_fx.gd").new()
	add_child(hollow)
	vfx = preload("res://scripts/vfx.gd").new(self)
	energy = preload("res://scripts/energy.gd").new(self)
	scrape = preload("res://scripts/scrape.gd").new(self)
	pickups = preload("res://scripts/pickups.gd").new(self)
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
	# THE ECONOMY (Pat, Dec 28 8:08 PM: "Fold in all the test fixes"): the Dare rules are the game now. The rule fixtures (--test) still
	# start from the old numbers so they can check both arms; --oldecon plays the economy as it was before Dec 28
	if not ("--test" in args or "--oldecon" in args): _fv_preset("dare")
	for a in args:
		if a.begins_with("--seed="): seed = int(a.substr(7))
		elif a.begins_with("--secs="): secs = float(a.substr(7))
		elif a.begins_with("--shot="): shot_path = a.substr(7)
		elif a.begins_with("--at="): shot_at = float(a.substr(5))
		elif a.begins_with("--victory="): vic_test = float(a.substr(10))   # frame check: end the stage at this time
		elif a.begins_with("--og="): og_test = float(a.substr(5))
		elif a.begins_with("--fill="): fill_test = int(a.substr(7))
		elif a.begins_with("--mercy="): FV.mercy = float(a.substr(8))      # TEST: the respawn window's length (Pat, Dec 28: test 3, 4 and 6 s)
		elif a.begins_with("--focusat="): focus_at = float(a.split("=")[1])
		elif a == "--pin": pin_fill = true
		elif a == "--holdfocus": hold_focus = true   # frame check: fill the shell at this time, let it go 4.3 s later
		elif a == "--nostory": story_on = false
		elif a.begins_with("--look="): set_look(int(a.substr(7)))
		elif a == "--autoplay": autoplay = true
		elif a == "--crt": set_crt(true)   # test flag: the CRT filter on for a frame render
		elif a.begins_with("--frames="):
			# test only (HO-07 boss review): --frames=from:to:every --framedir=DIR fast-forwards the bot and saves a frame
			# at each time (DIR/f_TTTT.png, game time in tenths)
			if "," in a or not ":" in a:   # or a list of times: --frames=62,187,205.5 (or one: --frames=62)
				for v in a.substr(9).split(","): frame_at.append(float(v))
			else:
				var r := a.substr(9).split(":")
				var x := float(r[0])
				while x <= float(r[1]) + 0.001:
					frame_at.append(x)
					x += float(r[2])
			autoplay = true
		elif a.begins_with("--framedir="): frame_dir = a.substr(11)
		elif a == "--god": god = true
		elif a == "--perf": perf_at_start = true   # frame check: the F10 readout on from the start
		elif a.begins_with("--shottrace="): shot_f = FileAccess.open(a.substr(12), FileAccess.WRITE)
		elif a.begins_with("--routedump="): route_f = FileAccess.open(a.substr(12), FileAccess.WRITE)
		elif a == "--oldhud": old_hud = true
		elif a == "--widehud": hud.wide = true
		elif a == "--oldmenus": front = null
		elif a.begins_with("--pilot"): pilot = preload("res://scripts/pilot.gd").new(self, float(a.substr(8)) if a.begins_with("--pilot=") else 0.75)
		elif a.begins_with("--fv="):
			for kv in a.substr(5).split(","):
				if kv.get_slice(":", 0) == "preset": _fv_preset(kv.get_slice(":", 1))      # first, so what follows it can still change one
				else: FV[kv.get_slice(":", 0)] = float(kv.get_slice(":", 1))
		elif a == "--fever":   # the default now; kept so older test commands still run
			fever_on = true
			harvest_on = true
		elif a == "--botclose": bot_close = true
		elif a == "--botpark": bot_park = true
		elif a == "--tour": tour = true
		elif a.begins_with("--craft="): craft_n = int(a.substr(8))
		elif a.begins_with("--course="): course_id = a.substr(9)      # --course=lantern|swallow|heart: a new stage's bones
		elif a.begins_with("--gun="): weapons.set_idx(int(a.substr(6)))   # --gun=0..5: SPREAD TALON SEEKER SHEAR PEARL LEECH
		elif a.begins_with("--camp="):
			var cp := a.substr(7).split(":")
			camp = Vector2(float(cp[0]), float(cp[1]))
	if perf_at_start and perf != null: perf.toggle()
	if ("--bot" in args or "--test" in args) and not Array(args).any(func(a): return a.begins_with("--gun=")):
		weapons.set_idx(0)   # the bot and the fixtures fly the default gun (SPREAD) unless told otherwise
	if shot_path != "": autoplay = true
	if OS.has_feature("web"): _review_args()
	if "--title" in args or not autoplay and not ("--clear" in args) and not ("--test" in args) and not ("--bot" in args): mode = "title"
	if "--clear" in args: stage.later(0.5, func(): stage_clear(80.0))   # preview the clear screen
	if review: mode = "play"
	for a in args:   # --menu=options|scores|names: a frame of a menu screen (with --title --shot)
		if a == "--menu=options": menus.open_options("title")
		elif a == "--menu=scores": menus.open_scores("title")
		elif a == "--menu=names": menus.start_names(123456, true)
		elif a == "--menu=hangar": menus.open_hangar()
		elif a == "--menu=bounties": menus.open_bounties("title")
	rng.seed = seed
	run_seed = seed
	mrng.seed = seed * 7919 + 1789
	if "--show" in args: start_show()
	for a in args:
		if a.begins_with("--scene="):
			mode = "play"
			radio.scene(a.substr(8), func(): get_tree().quit())
	if "--test" in args:
		mode = "test"
		fever_on = false      # the base rules are checked first; FEVER's own checks switch it on
		harvest_on = false
		_run_fixtures()
		get_tree().quit(1 if _fails > 0 else 0)   # a failing fixture fails the run (HO-01, #17)
	elif "--bot" in args:
		mode = "bot"
		if "--econ" in args: econ = {"added": 0, "ships_t": [], "throws": [], "score_t": [], "alt_t": [], "deaths_t": [], "marks": []}      # TEST ONLY, see _ec
		var n := int(secs / STEP)
		var sim_us := 0
		var peak_parts := 0                  # effect particles at their busiest (HO-02: the Admiral's death)
		for i in n:
			if camp.y >= 0.0:
				in_move = Vector2.ZERO; in_focus = false; in_release = false
				if alive and enter_t <= 0.0: pos = camp
			else: _bot_input()
			var t0 := Time.get_ticks_usec()
			sim(STEP)
			sim_us += Time.get_ticks_usec() - t0
			if econ != null and tour and clear_t > 2.0: break      # TEST ONLY: the tour is over, stop the clock
			peak_parts = maxi(peak_parts, parts.size())
			if pulse and i % 120 == 0:            # --pulse: the stage's rhythm, one line a second (tools/agent/pulse.py draws it)
				var near := 0
				for b in shots: if Vector2(b.x, b.y).distance_to(pos) < 110.0: near += 1
				print("PULSE %.0f st=%.1f shots=%d near=%d foes=%d plates=%d heat=%.2f boss=%s deaths=%d" % [t, stage.stage_t, shots.size(), near,
					foes.filter(func(f): return not f.dead and not f.gone and not f.cache and f.y > -30.0).size(), plate_count(), heat, "-" if boss == null else str(boss.d.get("name", "?")).replace(" ", "_"), stats.deaths])
		var us := float(sim_us) / maxf(1.0, float(n))
		if econ != null: print("ECON " + JSON.stringify(_econ_report()))
		if fever_on: print("MERCY window=%.1f one=%d quick_deaths=%d" % [float(FV.mercy), int(FV.get("one_mercy", 0.0)), int(stats.get("quick_deaths", 0))])
		if fever_on: print("ONE RULE best_clear=%d best_clear_pay=%d share=%.0f%% ships_won=%d" % [int(stats.get("clear_best", 0)), int(stats.get("clear_pay", 0)), 100.0 * int(stats.get("clear_pay", 0)) / maxf(1.0, score), extra_i])
		print("HIGH ORBIT BOT seed=%d secs=%.0f score=%d deaths=%d grafts=%d red_grazes=%d releases=%d thrown=%d kills=%d broken=%d peak_bullets=%d medals=%d/%d best=%d sim_step_us=%.1f peak_parts=%d cap_drops=%d/%d" % [
			seed, secs, score, stats.deaths, stats.grafts, stats.red_grazes, stats.releases, stats.plates_thrown,
			stats.kills, stats.broken, stats.shots_peak, stats.medals, stats.medal_score, stats.medal_best, us, peak_parts, cap_shots, cap_parts])
		print("HIGH ORBIT STAGE t=%.1f events=%d/%d section=%s skipped=%s" % [stage.stage_t, stage.ev_i, stage.events.size(), stage.section, stage.skipped])
		if not blasts.missing.is_empty(): print("HIGH ORBIT BLASTS missing=%s" % ",".join(blasts.missing.keys()))      # docs/explosions.md
		if pilot != null: print(pilot.report())
		if weapons.seek_n > 0:
			print("HIGH ORBIT SEEK fired=%d hit=%d miss=%d hit_dmg=%.1f mean_flight=%.3f" % [weapons.seek_n, weapons.seek_hit, weapons.seek_miss, weapons.seek_dmg, weapons.seek_flight / maxf(1.0, weapons.seek_hit)])
			print("HIGH ORBIT SEEKMISS %s" % str(weapons.miss_why))
		if camp.y >= 0.0: print("HIGH ORBIT CAMP x=%.0f y=%.0f secs=%.0f deaths=%d grafts=%d broken=%d plates=%d" % [camp.x, camp.y, secs, stats.deaths, stats.grafts, stats.broken, plate_count()])
		get_tree().quit()

# TEST ONLY (--econ): the run's economy in one JSON object. s_* are score by source; other = whatever add_score paid outside them
func _econ_report() -> Dictionary:
	_econ_leg(leg)      # the leg it ended in (cleared or not)
	if not _eb.is_empty():      # a fight still going when the run stopped
		if not ("bosses" in econ): econ["bosses"] = []
		econ.bosses.append({"name": _eb.name, "len": snappedf(t - _eb.t0, 0.1), "clock": _eb.clock, "ot": snappedf(maxf(0.0, t - _eb.t0 - _eb.clock) if _eb.clock > 0.0 else 0.0, 0.1),
			"bar": snappedf(_eb.bar, 0.001), "dare": snappedf(_eb.dare, 0.01), "os": int(_eb.os), "cf": int(_eb.cf), "deaths": stats.deaths - _eb.dn, "won": false,
			"leg": _eb.leg, "pts": int(score - _eb.s0), "full": snappedf(_eb.full, 0.1), "cut": true})
		_eb = {}
	var e: Dictionary = econ
	var r := {"seed": run_seed, "gun": weapons.idx, "score": score, "cleared": clear_t >= 0.0, "t": snappedf(t, 0.1), "deaths": stats.deaths,
		"ships_won": extra_i, "ships_t": e.ships_t, "strain": strain, "score_t": e.score_t, "alt_t": e.alt_t, "deaths_t": e.deaths_t, "marks": e.marks, "bosses": e.get("bosses", []), "legs": e.get("legs", []), "over": e.get("over", {}), "leg": leg}
	var src := {}
	var tagged := 0.0
	for k in e.keys():
		if str(k).begins_with("s_"):
			src[str(k).substr(2)] = int(e[k])
			if k != "s_clear_rows": tagged += e[k]
	src["other"] = int(e.added - tagged)
	r["src"] = src
	r["src_sum"] = int(e.added + e.get("s_clear_rows", 0.0))
	for k in e.keys():
		if not str(k).begins_with("s_") and not k in ["added", "ships_t", "throws", "score_t", "alt_t", "deaths_t", "marks", "bosses", "legs", "over"]: r[k] = snappedf(e[k], 0.001)
	var th := []
	for h in e.throws:
		th.append({"t": h.t, "n": h.plates, "h": snappedf(h.h, 0.001), "m": snappedf(h.sick, 0.01), "all": h.all, "og": h.og,
			"cl": int(h.get("cl", 0)), "k": h.n, "b": h.wiped, "home": (-1 if int(h.get("home", 0)) >= 1 << 20 else int(h.get("home", 0))), "pay": int(h.paid), "d": snappedf(float(h.get("dare", 0.0)), 0.01)})
	r["throws"] = th
	r["n_throws"] = th.size()
	return r

# ---------------------------------------------------------------- input

func _bind_input() -> void:
	var keys := {
		"up": [KEY_UP, KEY_W], "down": [KEY_DOWN, KEY_S], "left": [KEY_LEFT, KEY_A], "right": [KEY_RIGHT, KEY_D],
		"focus": [KEY_SHIFT], "release": [KEY_X, KEY_K], "pause": [KEY_ESCAPE, KEY_P], "quit": [KEY_Q],
		"look": [KEY_F2], "back": [KEY_BACKSPACE],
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

var frame_at: Array = []                 # test only (--frames, HO-07): game times to save a frame at
var frame_dir := "/tmp"
var pulse := OS.get_cmdline_user_args().has("--pulse")
var frame_ms := OS.get_cmdline_user_args().has("--framems")      # name them by the millisecond, for clips
var frame_busy := false

func _read_input() -> void:
	in_move = Input.get_vector("left", "right", "up", "down")
	in_focus = Input.is_action_pressed("focus")
	in_release = Input.is_action_pressed("release")

func _look_tick(delta: float) -> void:
	if not look_kept:      # the look you left it on (Pat liked one he had to dig for, Dec 23)
		look_kept = true
		if not autoplay and menus.look != look and mode != "bot": set_look(menus.look)
	if Input.is_action_just_pressed("look"):
		set_look(look + 1)
		menus.look = look      # kept whenever you press it, also while the SHOWPIECE plays
		menus.save()
	look_t = maxf(0.0, look_t - delta)

func _process(delta: float) -> void:
	if ova_layer != null and ova_layer.visible: ova_mat.set_shader_parameter("tick", floorf(fposmod(t, 60.0) * 12.0))      # grain on twos
	if perf != null: perf.sample(delta)
	if hud != null: hud.step(delta)
	if front != null: front.step(delta)
	_hollow_step(delta)
	if mode == "title":
		sfx.music("title")
		_look_tick(delta)
		_tick_title(delta)
		queue_redraw()
		if shot_path != "" and title_t >= shot_at: _save_shot()
		return
	if mode != "play": return
	if notes.active(): return
	if menus.view != "" and not paused:
		menus.tick(delta)
		bg.tick(delta)
		queue_redraw()
		return
	_look_tick(delta)
	# the stage song starts with the opening scene, not after it (Pat's notes, Dec 18)
	sfx.music("gameover" if over_t >= 50.0 else ("" if hush_song and over_t < 0.0 and clear_t < 0.0 else "results" if clear_t >= 0.0 else ("boss" if song_boss else ("show" if show != null else "bio"))))
	if radio.on():
		radio.tick_scene(delta)
		if not frame_at.is_empty() and radio.on() and not frame_busy: _scene_frame()
		queue_redraw()
		return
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
		elif Input.is_action_just_pressed("quit") and not menus.PREVIEW: pick = "QUIT"
		match pick:
			"GO ON":
				paused = false
				audio_cue("resume")
			"OPTIONS": menus.open_options("pause")
			"TAKE A NOTE":
				paused = false
				notes.from_pause = true
				notes.open()
			"RETRY":
				# the run is dropped without a score, as MAIN MENU does
				audio_cue("resume")
				again = show == null
				get_tree().reload_current_scene()
			"MAIN MENU":
				# leaves the run without a score: a reload starts on the title screen
				audio_cue("resume")
				get_tree().reload_current_scene()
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
	if not frame_at.is_empty():
		if frame_busy: return
		var gap: float = frame_at[0] - t
		acc = clampf(gap, STEP, 3.0) if gap > STEP else STEP   # fast-forward between frames, one step onto each
	if review: _review_tick()
	_tick_shocks(delta)
	while acc >= STEP:
		if autoplay or jump != "": _bot_input()
		else: _read_input()
		if camp.y >= 0.0 and autoplay:   # frame check: --camp also parks the ship in a rendered run (pan extremes)
			in_move = Vector2.ZERO; in_focus = false; in_release = false
			if alive and enter_t <= 0.0: pos = camp
		sim(STEP)
		acc -= STEP
		if jump != "" and _jump_hit():
			_jump_done()
			acc = 0.0
			break
		if vic_test >= 0.0 and t >= vic_test:
			vic_test = -1.0
			stage.over = true
			start_victory(W / 2.0, 120.0, t)
		if og_test >= 0.0 and t >= og_test and alive:
			if plate_count() < fill_test:
				for ri in 3:
					for si in RING_N[ri]:
						if rings[ri][si] == null and plate_count() < fill_test:
							var q := Plate.new()
							q.ring = ri
							q.slot = si
							q.fly = 0.0   # seated at once (a test fill has no catch point to fly from)
							rings[ri][si] = q
			if pin_fill:
				for ri in [2, 1, 0]:
					for si in RING_N[ri]:
						if rings[ri][si] != null and plate_count() > fill_test:
							rings[ri][si] = null
			if full_t >= OVERGROW_HOLD + 0.3:
				release(true)
				og_test = -1.0
	queue_redraw()
	if not frame_at.is_empty() and t >= frame_at[0] - STEP * 0.5: _frame_save()
	if shot_path != "" and t >= shot_at: _save_shot()

# ---------------------------------------------------------------- web review build
func _review_args() -> void:
	var q = JavaScriptBridge.eval("window.location.search", true)
	if typeof(q) != TYPE_STRING: return
	var p := {}
	for kv in String(q).trim_prefix("?").split("&", false):
		var pair: PackedStringArray = kv.split("=", true, 1)
		p[pair[0]] = pair[1].uri_decode() if pair.size() > 1 else "1"
	if p.get("review", "") != "1": return
	review = true
	story_on = false
	review_auto = p.get("auto", "1") != "0"
	autoplay = review_auto
	jump = String(p.get("go", "")).to_upper()
	if p.has("gun"): weapons.set_idx(int(p.gun))
	if p.has("look"): set_look(int(p.look))

func _jump_hit() -> bool:
	if stage.over or t > 600.0: return true
	if jump == "ADMIRAL": return not plate.is_empty() and plate.a == "THE PALE ADMIRAL"
	if jump == "OSSUARY": return boss != null and str(boss.d.get("name", "")).to_upper().contains("OSSUARY")
	return stage.section == jump

func _jump_done() -> void:
	jump = ""
	autoplay = review_auto
	AudioServer.set_bus_mute(0, false)

func _review_tick() -> void:
	if jump != "":
		acc = 2.0   # fast-forward: two seconds of the bot's flight a frame, the sound off
		AudioServer.set_bus_mute(0, true)
	var b := Input.is_physical_key_pressed(KEY_B)
	if b and not b_held:
		review_auto = not review_auto
		if jump == "": autoplay = review_auto
	b_held = b

func _draw_review() -> void:
	var font := ThemeDB.fallback_font
	var txt := "FAST-FORWARD TO %s" % jump if jump != "" else ("AUTOPILOT ON  (B: fly yourself)" if autoplay else "AUTOPILOT OFF  (B: autopilot)")
	draw_string(font, Vector2(0, H - 8), txt, HORIZONTAL_ALIGNMENT_CENTER, W, 8, Color(C_HUD, 0.8))

# test only: --scene=open|hangar with --frames and --framedir films a scene by itself, 30 pictures a second
var scene_n := 0
func _scene_frame() -> void:
	frame_busy = true
	await RenderingServer.frame_post_draw
	_shot_view().get_texture().get_image().save_png("%s/s_%06d.png" % [frame_dir, scene_n])
	scene_n += 1
	frame_busy = false

func _frame_save() -> void:
	frame_busy = true
	var at: float = frame_at.pop_front()
	await RenderingServer.frame_post_draw
	_shot_view().get_texture().get_image().save_png(("%s/f_%06d.png" % [frame_dir, int(round(at * 1000))]) if frame_ms else ("%s/f_%04d.png" % [frame_dir, int(round(at * 10))]))
	print("frame t=%.1f stage_t=%.1f geo=%.1f" % [t, stage.stage_t if stage != null else -1.0, bg.geo_t if bg != null else -1.0])
	frame_busy = false
	if frame_at.is_empty(): get_tree().quit()

# --window: test frames show the whole window, side panels and all, not only the playfield
func _shot_view() -> Viewport:
	return get_tree().root if "--window" in OS.get_cmdline_user_args() else get_viewport()

func _save_shot() -> void:
	var path := shot_path
	shot_path = ""
	await RenderingServer.frame_post_draw
	_shot_view().get_texture().get_image().save_png(path)
	print("saved ", path, " t=%.1f stage_t=%.1f geo=%.1f" % [t, stage.stage_t if stage != null else -1.0, bg.geo_t if bg != null else -1.0])
	get_tree().quit()

# ---------------------------------------------------------------- simulation

func sim(dt: float) -> void:
	t += dt
	_tick_pan()
	if show != null: show.tick(dt)
	stage.tick(dt)
	bg.tick(dt)
	if victory.is_empty(): _tick_player(dt)
	else: _tick_victory(dt)
	_tick_shell(dt)
	hunter.tick(dt)
	if hunter.graft != null: hunter.graft.tick(dt)
	hunter_death.tick(dt)
	weapons.tick(dt)
	_tick_bolts(dt)
	_tick_foes(dt)
	if menus != null and menus.bounties != null: menus.bounties.poll(self)   # Muse's bounties (Pat Dec 21)
	_tick_lasers(dt)
	weapons.siphon(dt)
	_tick_hang(dt)
	radio.tick(dt)
	_tick_shots(dt * shot_speed())
	if route_f != null: _route_dump()
	_tick_shards(dt)
	_tick_parts(dt)
	energy.tick(dt)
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
	if not fever_on: heat = minf(1.0, heat + 0.002 * dt)
	else: _fever_tick(dt)
	heat_beat_t = maxf(0.0, heat_beat_t - dt)
	var band := mini(3, int(heat * 3.0))
	var _whole: bool = fever_on and FV.get("whole_steps", 0.0) > 0.0
	if _whole: band = whole_step()      # Pat, Dec 28: the thud follows the whole numbers, and only on the way down (the ring marks the way up)
	if band != heat_band and _whole:
		if band < heat_band and heat_band - band == 1 and not radio.heart:
			heat_beat_up = false; heat_beat_t = 0.4
			sfx.play("tl_thud", 0.32, 0.02, 0.5, 400)
		heat_band = band
	if band != heat_band:
		# a multi-band drop is a run reset, not a cleanse: sync silently, no beat
		if band > heat_band or heat_band - band == 1:
			heat_beat_up = band > heat_band
			heat_beat_t = 0.4
			# low heartbeat thump climbing, softer and lower dropping back; wine, never a reserved colour
			if not radio.heart: sfx.play("tl_thud", 0.55 if heat_beat_up else 0.32, 0.02, 0.62 if heat_beat_up else 0.5, 400)
		heat_band = band
	for w in wisps: w.t += dt
	wisps = wisps.filter(func(w): return w.t < WISP_T)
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
	if econ != null and what == "warning": econ.marks.append([snappedf(t, 0.1), arg])      # TEST ONLY: when each boss comes
	if sfx != null and sfx.has_method("cue"): sfx.cue(what, arg)

func plate_count() -> int:
	return ring_count(0) + ring_count(1) + ring_count(2)

func chain_mult() -> float: return 1.0 + 0.5 * chain if not fever_on else 1.0
func streak_mult() -> float: return 1.0 + minf(streak, 30) / 10.0

# THE SCORE (Pat, Dec 23 10:41 PM: simplify it, and how to explain it; Dec 24 2:50 PM, after flying both: "we're going with what we
# have now"). One rule: the more you clear in one
# go, the more each one pays. The first bullet a throw wipes pays 10, the next 20, up to 3,000 each; an enemy counts as one too and pays its own
# worth too; Fever multiplies all of it. Overgrowth has no jackpot: it clears the whole screen, so it is the big one. Nothing else in a
# throw pays (no plates, bank, streak, crowd, formation), and Chain is simply how many things the throw has set off
const ONE_STEP := 10.0
const ONE_CAP := 300
const ONE_KILL := 1
var one_hv = null                      # the newest throw

func _big_clear(n: int, hv: Dictionary) -> int:
	var a: int = int(hv.get("cl", 0))
	hv["cl"] = a + n
	var cap: int = int(FV.one_cap)      # ONE_CAP unless a trial lowers it
	var lo := mini(a, cap)
	var hi := mini(a + n, cap)
	var units: float = (hi * (hi + 1) - lo * (lo + 1)) * 0.5 + float(n - (hi - lo)) * cap
	if is_same(hv, one_hv):                  # the HUD's Chain belongs to the newest throw; a late plate from an older one keeps its own count
		chain = a + n
		chain_t = CHAIN_TIME
	stats["clear_best"] = maxi(int(stats.get("clear_best", 0)), a + n)
	var got := add_score(ONE_STEP * units * hv.sick)
	_ec("s_throw", got)
	if float(hv.get("dare", 0.0)) > 0.0: _ec("dare_pay", got * hv.dare / hv.sick)
	hv["one_paid"] = int(hv.get("one_paid", 0)) + got
	stats["clear_pay"] = maxi(int(stats.get("clear_pay", 0)), int(hv.one_paid))
	return got
func heat_score() -> float: return 1.0 if fever_on else 1.0 + 0.5 * heat

func add_score(base: float) -> int:
	var v := int(round(base * heat_score()))
	score += v
	if econ != null: econ.added += v
	while extra_i < _extra_n() and score >= _extra_at(extra_i) and show == null:
		if FV.ext_now > 0.0:      # ext_now: the ship is yours now, whatever comes next (a quiet stretch, the next stage, the end); its cue queues
			extra_i += 1
			lives += 1
			ext_cues += 1
			if econ != null: econ.ships_t.append(snappedf(t, 0.1))
			continue
		if FV.ext_gap > 0.0:      # one ship at a time: a throw that crosses two lines gives the second a few seconds later
			if t < extra_last + FV.ext_gap: break
			extra_last = t
		extra_i += 1
		lives += 1
		ship_t = 2.4
		audio_cue("extra_ship")
		if econ != null: econ.ships_t.append(snappedf(t, 0.1))
	if ext_cues > 0: _ext_cue()
	return v

# ext_now: a ship already credited is announced (SHIPS lights, the announcer says it), one at a time, ext_gap apart
var ext_cues := 0
func _ext_cue() -> void:
	if ext_cues <= 0 or t < extra_last + FV.ext_gap: return
	extra_last = t
	ext_cues -= 1
	ship_t = 2.4
	audio_cue("extra_ship")

# TEST ONLY (--econ, bot runs): counters for the score economy, printed as one ECON line at the end. Each hook is one line at an
# existing scoring or Fever site and only counts; nothing here changes play. null = off
var econ = null
func _ec(k: String, v: float = 1.0) -> void:
	if econ != null: econ[k] = econ.get(k, 0.0) + v

# extra ships at 1, 3 and 6 million and no more after (Pat, Dec 4; lost in the Godot port, back Dec 22 11:09 AM). The
# announcer says it and SHIPS lights up on the HUD; no card over the fight
const EXTRA_AT := [1000000, 3000000, 6000000]      # what FV ext1..ext3 hold unless a trial changes them
func _extra_at(i: int) -> float: return float(FV.get("ext%d" % (i + 1), EXTRA_AT[i] if i < EXTRA_AT.size() else 0.0))
# how many ships can be won: the three, and ext4..ext6 when a trial sets them (0 = none, so the game with no flags has its three)
func _extra_n() -> int:
	var n := EXTRA_AT.size()
	while n < 6 and float(FV.get("ext%d" % (n + 1), 0.0)) > 0.0: n += 1
	return n
var extra_i := 0
var extra_last := -99.0                # ext_gap: when the last ship was won
var ship_t := 0.0

# a paid number that floats up off what paid it (heavies, wipes, medals), so the score reads as you earn it
const POP_LIFE := 0.8

# FEVER (Pat, Dec 23 8:42 PM: "change Infection to Fever going forward ... Your fever grows during the heat of battle"). It is the bar, the
# risk and the reward, and it is the game: the trial of that name, Harvest and Infection are all this one thing now. In the code it is `heat`.
#   up      every graft 2.5%, a close shave twice that. Not with time, not with kills
#   down    every plate thrown cures 2.5%. Each Overgrowth leaves a step behind for the run (strain), a death takes a step and a half back
#   pays    a throw is worth x1 clean to x6 at full, most of it near the top; it reaches up to 25% farther; its killers can come home as plates
#   costs   bullets up to 28% faster, more red at the edges of some drawings, the storms a step thicker for every step of strain
#   a crowd killed by one throw pays x1, 1.25, 1.5, 1.75, then x2 (this was Harvest); every bullet its wave wipes pays too
#   a full shell eats no more pink; a ring throw spares red; only Overgrowth clears everything
# the numbers in one place, so a test run can change one: --fv=cure:0.025,top:4 (tests only)
var FV := {"graft": 0.025,             # sickness per graft (a laser's edge too)
	"shave": 0.025,                      # on top, for a close shave
	"shave_n": 2,                        # plates a close shave gives
	"red": 0.05,                          # a RED shaved close (Pat, Dec 26: "i want to implement the red bullet grazing"): the Fever of a pink close shave, and no plates
	"cure": 0.025,                       # per plate thrown: a full shell cures just what filling it cost
	"top": 6.0,                          # what a throw pays at full sickness
	"pow": 2.0,                          # 1 = a straight line, 2 = most of it near the top
	"speed": 0.28,                       # how much faster bullets get at full sickness
	"big": 0.25,                         # how much farther a throw clears at full sickness (ChatGPT: +50% is 2.25 times the area)
	"echo_at": 0.2,                      # how sick before the fleet answers: past it the edges of a fan come red, past two thirds more of it (stage.gd sour)
	"skip": 0.35,                        # the most one throw may take from an Ossuary phase or part, so it is fought and not skipped
	"back": 0.35,                         # A GOOD THROW PAYS YOU BACK: the most of a throw's plates that return, at full sickness (half as sick, half as many). 0 = none
	"tempo": 1.2,                        # how much quicker the Ossuary goes round its attacks
	"gold": 3.0,                         # one wiped bullet in this many shows a coin (all are paid)
	"medal_pay": 770.0,                 # what one banked medal pays (times the sick throw's worth, as the medal did)
	"adm_hp": 1.15,                      # his hull and heart, times this. 1.35 was tried (v22): 4 s longer and no more dangerous
	"fair": 0.45,                        # s: a bullet that would reach you sooner than this leaves the muzzle slowly first, and cannot hit until it goes
	"mercy": 6.0,                        # s after a comeback: ink to ride, no red from the patterns that can choose. 0 = off
	# PINK AND RED (Pat, Dec 23, after flying the storm: "It was easy to just graft the entire pattern and just use the Ring or
	# Overgrowth attack when i was about to be struck by a Red. All of that may need rethinking"): a full shell eats no more pink, it pays
	# for the graze and the bullet flies on; a ring clears pink and red cuts through it, only Overgrowth takes both
	"cut": 3.0,                          # plates one red bullet takes
	"reach0": 26.0,                      # px: the graft ring of an empty shell (18 outside Fever) ...
	"reach1": 14.0,                      # ... and of a full one: quick to refill after a throw, and the last plates are earned up close (Pat's adaptive ring, Dec 23)
	"big_look": 2.0,                     # the big slow bullets' look, see _big_px
	"reach": 7.0,                        # px the ring opens while riding
	# THE ECONOMY TRIAL (Muse's audit, Dec 27): switches only, all off, so the game is today's until one is turned on from the
	# command line. --fv=preset:econ1 turns on the set the audit ranks first (see _fv_preset)
	"per_plate": 0.0,                    # 1 = Fever is gained per plate really added, not per bullet: no plate, no sickness, and the cure the same
	"plate_heat": 0.0278,                # with per_plate: sickness per plate gained or lost (36 of them = the whole bar)
	"core_heat": 1.0,                    # with per_plate: the share of that a graft core's plates bring (1 full, 0.5 half, 0 none). Pat's call
	"passive_cap": 0.0,                  # > 0: a gun kill pays at most this times, and banked medals too (in place of 3). A throw keeps all of it
	"ext1": 1000000.0,                   # the score that wins each extra ship (see EXTRA_AT)
	"ext2": 3000000.0,
	"ext3": 6000000.0,
	"ext4": 0.0,                         # > 0: a fourth, fifth and sixth ship at these scores (0 = none: today's three)
	"ext5": 0.0,
	"ext6": 0.0,
	"red_scale": 0.0,                    # 1 = a red cuts max(2, ceil(plates / 8)) in place of FV.cut, so it costs a share of what you carry
	"boss_mult": 0.0,                    # 1 = a boss's time bonus and a clean attack's bonus are paid times the Fever of the moment
	# THE DARE (economy swarm, designer A, Dec 27; off unless --fv=preset:dare or dare:1). Hold a FULL shell and the Fever's
	# worth climbs past x6 while the storm is on; any throw cashes it, a red that cuts you or a death loses it
	"dare": 0.0,                         # 1 = on
	"dare_rate": 1.0,                    # x added per second held full in a thick storm (0.5 was tried: under what throwing at once pays)
	"dare_storm": 60.0,                  # bullets on screen for the whole rate; thinner storms climb slower, an empty screen not at all
	"dare_max": 6.0,                     # the most it adds: x6 becomes x12 after 6 s
	"dare_red": 0.5,                     # a red shaved close on a full shell adds this at once
	"dare_cut": 1.0,                     # a red that cuts your plates knocks this off it (a whole step); a death takes all of it
	# THE DARE, the rest of the package (refiner, Dec 28; all off unless preset:dare): what has to agree with it
	"dare_all": 0.0,                     # 1 = every point pays times the Fever of the moment, Dare and all: a kill's medals at its kill's worth
	#                                      (no x1 for a gun kill, no x3 cap), a boss's time bonus at the worth of the blow that killed it,
	#                                      a clean attack, a core and the Warden's clock at the worth of the moment
	"no_floor": 0.0,                     # 1 = strain floors no Fever (it still writes the storms thicker): Fever is the shell and nothing else
	"ships_pay": 10000.0,                # what each ship left pays on the tally
	# THE DARE, finished (finisher, Dec 28; all off unless preset:dare): the review's findings
	"dare_near": 0.0,                    # > 0: the climb counts only bullets within this many px of the heart (dare_storm of them = full rate)
	"dare_drain": 0.0,                   # x a second the Dare loses while the shell is short of full (0 = it waits)
	"dare_speed": 0.0,                   # enemy bullets this much faster per step of Dare (0.02 = +2% a step, +12% at the top)
	"boss_clock": 0.0,                   # 1 = once a timed boss's clock (the gold line) has run out, nothing pays more than x1 until it dies
	"one_cap": 300.0,                    # the chain's top: the Nth bullet of a throw pays 10 N, up to this N, then the same (ONE_CAP)
	"ext_gap": 0.0,                      # > 0: one extra ship at a time, the next no sooner than this many s later
	# THE DARE, step 2 of the team's plan (fixer, Dec 28; all off unless preset:dare): the inconsistencies the reviews found
	"red_noheat": 0.0,                   # 1 = a red shaved close brings no Fever: Fever is the shell and nothing else. It keeps its look, its
	#                                      sound and, on a full shell, its Dare step (dare_red)
	"ext_now": 0.0,                      # 1 = every ship earned is yours the moment you cross its line; only its cue waits ext_gap behind the last
	"dare_threat": 0.0,                  # 1 = the Dare counts only a real threat: a bullet that is moving and whose line, from dare_thr_back s
	#                                      ago to dare_thr_t s on, passes within dare_thr_r px of the heart (parked, suspended and
	#                                      outward-flying bullets, and lanes beside a safe pocket, count nothing)
	"dare_thr_r": 44.0,                  # px: the outer ring (36) and a bullet's width
	"dare_thr_t": 1.0,                   # s ahead
	"dare_thr_back": 0.3,                # s behind: one that has just gone by still counts
	"dare_thr_v": 30.0,                  # px/s on screen (the tide's clock included): slower is parked
	"dare_thr_storm": 12.0,              # threats for the whole rate (in place of dare_storm while dare_threat is on)
	"boss_clock_all": 0.0,               # 1 = every boss of the five stages has a clock and a gold line (BOSS_TIME_ALL), not only the two
	"hollow_full": 0.0,                  # 1 = HOLLOW's siphon rests on a full shell, which eats no pink: pulling it in only aims it at the heart
	#                                      (a bug in today's game too; on by default is Pat's call)
	# THE DARE, step 3 (A/B tester, Dec 28): the tour baseline's numbers, and ChatGPT's P1 release-only Dare as one switch
	"tour_clocks": 0.0,                  # 1 = every clocked boss takes the tour baseline's clock (BOSS_TIME_TOUR) in place of its own
	"dare_release": 0.0,                 # 1 = the Dare's premium pays only on a throw (or Overgrowth) and its own kills, at the worth it was
	#                                      let go with; gun kills, medals, cores, the Warden's clock and boss bonuses pay the base Fever (to x6)
	"stall": 0.0}                        # TEST ONLY (a boss staller): > 0 divides every hit on a boss and its parts by this
var fv_band := [[0.0, 0], [0.0, 0], [0.0, 0]]      # seconds alive and deaths in each third of the bar, for the bot's report
const SHAVE_R := 9.0
const RED_SHAVE := 5.2                 # px from dying: a red this near pays (a small one 9 px from the heart, as SHAVE_R)
const FEVER_RUN := [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]
var fever_on := true                  # the game. False only for the base fixtures and the showpiece
var fv_q := 0                          # notes still to play in the payout's run
var fv_step := 0
var fv_t := 0.0
var fv_pulse := 0.0
var shaving := false

# 0, 1 or 2: which third of the bar. An enemy asks at the start of a stroke, never in the middle of one
# THE FEVER TAKES HOLD (Pat, Dec 23: "growing as something progresses and the stakes start escalating"). Each Overgrowth leaves a
# step of it behind for the rest of the run, a big ring a quarter step. A step keeps the bar from emptying (STRAIN_K of it), so every
# throw pays more, and every storm is written a step thicker. A death takes a step and a half away
const STRAIN_MAX := 6.0
const STRAIN_K := 0.07
var strain := 0.0
func strain_add(q: float) -> void:
	if fever_on and FV.get("no_strain", 0.0) <= 0.0: strain = clampf(strain + q, 0.0, STRAIN_MAX)      # Pat, Dec 28: "Only the Fever number" makes it harder
func heat_floor() -> float: return floorf(strain) * STRAIN_K if fever_on and FV.no_floor <= 0.0 else 0.0

func fever_band() -> int:
	if fever_on and FV.get("whole_steps", 0.0) > 0.0: return clampi(whole_step() - 1, 0, 2)      # Pat, Dec 28 "Tie them all": red edges from x2, both from x3
	return 0 if not fever_on or heat < FV.echo_at else (1 if heat < 0.66 else 2)
# the whole number on screen, x1 to x6 (the Dare's x7 to x12 has its own steps): the one ladder every Fever step follows (Pat, Dec 28)
func whole_step() -> int: return clampi(int(floorf(fever_base() + 0.0001)), 1, 6)

func fever_mult() -> float:
	if FV.boss_clock > 0.0 and overtime(): return 1.0      # the boss's clock has run out: nothing pays more than x1 until it dies
	return 1.0 + (FV.top - 1.0) * pow(heat, FV.pow) + dare
# the Fever without the Dare (to x6): with dare_release, what every ordinary payment is worth
func fever_base() -> float:
	if FV.boss_clock > 0.0 and overtime(): return 1.0
	return 1.0 + (FV.top - 1.0) * pow(heat, FV.pow)
# what an ordinary payment (no throw landing) is worth now, and what the other arm of the release A/B would pay (TEST ONLY: alt)
func _ord_m(alt: bool = false) -> float: return _passive(fever_base() if (FV.dare_release > 0.0) != alt else fever_mult())
# TEST ONLY (--econ): each timed boss's fight against its gold clock, one entry in ECON "bosses": length, seconds past the
# clock, the bar left and the Dare held when it ran out, score made past it and what that would have paid at the Fever of
# the moment (cf; the Dare it held is not counted), deaths in the fight. Changes nothing in play
var _eb := {}
func _econ_boss() -> void:
	var nm := str(boss.d.get("name", "")) if boss != null else ""
	var lim: Array = _clock_of(nm)
	if boss != null and not (boss.dead or boss.dying) and (_eb.is_empty() or _eb.b != boss):      # every boss; clock 0 = no gold clock
		_eb = {"b": boss, "name": nm, "clock": lim[0] if not lim.is_empty() else 0.0, "t0": _boss_t0, "os": 0.0, "cf": 0.0, "bar": -1.0, "dare": 0.0, "dn": stats.deaths, "s": score, "s0": score, "hit": t,
			"leg": leg, "full": 0.0}
	if _eb.is_empty(): return
	var b = _eb.b
	var ds: float = score - _eb.s
	_eb.s = score
	if alive and plate_count() == 36: _eb.full += STEP
	var past: bool = _eb.clock > 0.0 and t - _eb.t0 >= _eb.clock
	if past:
		if _eb.bar < 0.0:
			_eb.bar = float(b.d.get("bar", 0.0)); _eb.dare = dare
		_eb.os += ds
		_eb.cf += ds * _passive(1.0 + (FV.top - 1.0) * pow(heat, FV.pow))
	if b.dead or b.dying or boss != b:
		if not ("bosses" in econ): econ["bosses"] = []
		econ.bosses.append({"name": _eb.name, "len": snappedf(t - _eb.t0, 0.1), "clock": _eb.clock, "ot": snappedf(maxf(0.0, t - _eb.t0 - _eb.clock) if _eb.clock > 0.0 else 0.0, 0.1),
			"bar": snappedf(_eb.bar, 0.001), "dare": snappedf(_eb.dare, 0.01), "os": int(_eb.os), "cf": int(_eb.cf), "deaths": stats.deaths - _eb.dn, "won": b.dead or b.dying,
			"leg": _eb.leg, "pts": int(score - _eb.s0), "full": snappedf(_eb.full, 0.1)})
		_eb = {}

# boss_clock: a timed boss is up, alive, and the gold line under its bar has run out
func overtime() -> bool:
	if boss == null or boss.dead or boss.dying: return false
	var lim := _boss_lim()
	return not lim.is_empty() and t - _boss_t0 >= lim[0]

# dare_speed: what each step of the Dare adds to every enemy bullet's speed (0.0 unless the switch is on)
func dare_spd() -> float: return FV.dare_speed * dare

# THE DARE: what holding a full shell adds to the Fever's worth (0 unless FV.dare). It climbs only while the shell is full and the
# storm is on, rings a step at each whole x, and waits (not climbing) while the shell is short. The next throw spends it; a red that
# cuts you knocks a step off; a death loses all of it
var dare := 0.0
func _dare_tick(dt: float) -> void:
	if FV.dare <= 0.0: return
	if not alive:
		if dare > 0.0: _ec("dare_lost", dare); _ec("dare_lost_n")
		dare = 0.0
		return
	if FV.boss_clock > 0.0 and overtime():      # past the boss's clock the Dare is gone and climbs no more
		if dare > 0.0: _ec("dare_clock", dare); _ec("dare_clock_n")
		dare = 0.0
		return
	if plate_count() < 36:
		if FV.dare_drain > 0.0 and dare > 0.0:      # short of full it bleeds: a quick refill keeps most of it, a messy one loses it
			var dq := minf(dare, FV.dare_drain * dt)
			dare -= dq
			_ec("dare_drained", dq)
		return
	if FV.get("dare_graze", 0.0) > 0.0: return      # the climb comes from grazing (see the full-shell graze), not from what is near
	var cnt := float(shots.size())
	if FV.dare_near > 0.0:      # only what is close counts: dance in the storm, don't wait it out at the bottom
		var r2: float = FV.dare_near * FV.dare_near
		var thr: bool = FV.dare_threat > 0.0
		var k := shot_speed()
		var cn := 0.0
		cnt = 0.0
		for b in shots:
			if (b.x - pos.x) * (b.x - pos.x) + (b.y - pos.y) * (b.y - pos.y) < r2:
				cn += 1.0
				if not thr or _threat(b, k): cnt += 1.0
				if econ != null and (b.vx * b.vx + b.vy * b.vy) * k * k < 2500.0: _ec("dare_slow_n", dt)      # TEST ONLY: near bullets under 50 px/s
		_ec("dare_near_n", cnt * dt)
		if thr and econ != null:      # TEST ONLY: what the old count gave in the same frames, and the threat count against other storms
			_ec("dare_near_all_n", cn * dt); _ec("dare_thick_all", minf(1.0, cn / FV.dare_storm) * dt)
			for sv in [6, 7, 8, 9, 10, 12]: _ec("dare_thick_%d" % sv, minf(1.0, cnt / sv) * dt)
	var thick := minf(1.0, cnt / (FV.dare_thr_storm if FV.dare_threat > 0.0 and FV.dare_near > 0.0 else FV.dare_storm))
	_dare_add(FV.dare_rate * thick * dt)
	_ec("t_dare", dt); _ec("dare_thick", thick * dt); _ec("dare_screen_n", shots.size() * dt)

# dare_threat: a bullet near the heart is a threat only if it moves (on screen: the tide's clock and a muzzle's creep included) and its
# line from dare_thr_back s ago to dare_thr_t s on passes within dare_thr_r px of the heart. A crowd parked by the tide, a lantern's
# splits flying out, a lane beside a safe pocket: none of it counts
func _threat(b, k: float) -> bool:
	var m := k * (0.15 if b.wait > 0.0 and b.fig == null else 1.0)
	var vx: float = b.vx * m
	var vy: float = b.vy * m
	var v2 := vx * vx + vy * vy
	if v2 < FV.dare_thr_v * FV.dare_thr_v: return false
	var rx: float = b.x - pos.x
	var ry: float = b.y - pos.y
	var tc := clampf(-(rx * vx + ry * vy) / v2, -minf(FV.dare_thr_back, b.age), FV.dare_thr_t)      # never back past where it was fired
	var cx := rx + vx * tc
	var cy := ry + vy * tc
	return cx * cx + cy * cy < FV.dare_thr_r * FV.dare_thr_r

func _dare_add(q: float) -> void:
	var was := floorf(dare)
	dare = minf(FV.dare_max, dare + q)
	if econ != null: econ["dare_peak"] = maxf(float(econ.get("dare_peak", 0.0)), dare)
	if floorf(dare) > was:      # a step: the cue's two notes, a step higher each x (a placeholder sound until Dec 29)
		var base: float = pow(2.0, minf(floorf(dare), 3.0) * 2.0 / 12.0) * (1.0 + 0.06 * maxf(0.0, floorf(dare) - 3.0))      # a whole tone a step to x9, then a semitone: under 2.0 at the top
		sfx.play("bio_medal0", 0.5, 0.0, base)
		stage.later(0.09, func(): sfx.play("bio_medal0", 0.65, 0.0, base * 1.5))
		rumble(0.3, 0.15, 0.05)


# a red that cuts you knocks FV.dare_cut off the Dare, with the step's own two notes falling (placeholder until Dec 29)
func _dare_cut() -> void:
	if dare <= 0.0 or FV.dare_cut <= 0.0: return      # "the number waits" (Dec 28): a cut breaks plates and nothing else, so no falling notes
	_ec("dare_cut", minf(dare, FV.dare_cut)); _ec("dare_cut_n")
	var dn: float = pow(2.0, minf(floorf(dare), 3.0) * 2.0 / 12.0)
	sfx.play("bio_medal0", 0.6, 0.0, dn * 1.5)
	stage.later(0.09, func(): sfx.play("bio_medal0", 0.5, 0.0, dn * 0.75))
	dare = maxf(0.0, dare - FV.dare_cut)


# the payout counts up over the ship from the moment you let go, while the plates are still landing. It used to appear when the last one
# was spent, a second and a half after the thrill
var fv_live: Array = []
func _fever_tally() -> void:
	for h in fv_live:
		if h.wiped < 6 and h.n < 2 and h.plates < 6 and h.paid < 500: continue
		h["shown"] = lerpf(float(h.get("shown", 0.0)), float(h.paid), 0.16) if h.left > 0 else float(h.paid)
		var txt := ("x%.1f  +%d" % [h.sick, int(h.shown)]) if h.sick >= 1.5 else "+%d" % int(h.shown)
		# it stands while it counts, then goes: it used to hang on for two seconds over the lane you were dodging in
		var grew: bool = int(h.paid) - int(h.get("seen", 0)) > maxi(500, int(h.paid) / 50)
		if grew: h["seen"] = int(h.paid); h["quiet"] = 0.0
		else: h["quiet"] = float(h.get("quiet", 0.0)) + STEP
		if h.has("pop") and h.quiet > 0.9:
			if grew: h.erase("pop")
			else: continue
		if not h.has("pop"):
			popup(clampf(pos.x - 40.0, 0.0, W - 80.0), clampf(pos.y - 84.0, 60.0, H - 60.0), txt, C_GOLD)
			popups[-1].append(8)
			h["pop"] = popups[-1]
		h.pop[2] = txt
		if fever_on:      # how many this throw has cleared, in big figures over the score it made
			h["shown_n"] = lerpf(float(h.get("shown_n", 0.0)), float(h.get("cl", 0)), 0.16) if h.left > 0 else float(h.get("cl", 0))
			if h.pop.size() == 6: h.pop.append(0)
			h.pop[6] = roundi(h.shown_n)
		if h.quiet < 0.3: h.pop[4] = -0.3
		h.pop[5] = 16 if h.paid >= 100000 else (12 if h.paid >= 20000 else 8)
	fv_live = fv_live.filter(func(h): return h.left > 0)

# "your next throw just got better": two quick notes when the shell in hand crosses a step of the chain (ChatGPT's cue). Once a step, and
# never again until you throw, so hovering on the line says nothing. A placeholder sound until Dec 29
var cue_n := 0
func _fever_cue() -> void:
	var n := plate_count()
	var k := 0
	var whole: bool = FV.get("whole_steps", 0.0) > 0.0
	if whole: k = whole_step() - 1      # Pat, Dec 28 "Tie them all": a ring at each whole number, x2 to x6
	else:
		for th in [0.2, 0.5, 0.85]: if heat >= th - 0.001: k += 1
		k = mini(k, n / 6)
	if n == 0 or not alive: cue_n = 0
	if k <= cue_n: return
	cue_n = k
	# one ladder of pitch: x2 low up to x6 at 1.0, then the Dare's x7 to x12 carry on above it (_dare_add)
	var base: float = pow(2.0, float(k - 5) * 2.0 / 12.0) if whole else [1.0, 1.26, 1.5][k - 1]
	sfx.play("bio_medal0", 0.55, 0.0, base)
	stage.later(0.09, func(): sfx.play("bio_medal0", 0.7, 0.0, base * 1.5))
	rumble(0.5, 0.2, 0.05)

func _fever_tick(dt: float) -> void:
	_fever_tally()
	_fever_cue()
	if econ != null: _econ_boss()      # TEST ONLY: each timed boss against its clock (before the Dare is spent at the clock)
	_dare_tick(dt)
	if FV.has("hold"): heat = FV.hold      # pictures only
	if FV.has("shell_hold") and alive and enter_t <= 0.0:      # pictures only (the x12 readability still): the shell kept full and, with dare_hold, the Dare at that
		while plate_count() < 36 and add_plate(pos.x, pos.y, false): pass
		heat = 1.0
		if FV.has("dare_hold") and FV.dare > 0.0: dare = FV.dare_hold
	if alive: fv_band[mini(2, int(heat * 3.0))][0] += dt
	if econ != null and int(t / 10.0) >= econ.score_t.size():      # TEST ONLY: the score every 10 s, and the release A/B's other arm's
		econ.score_t.append(score); econ.alt_t.append(score + int(econ.get("alt_d", 0.0)))
	if econ != null and alive: _ec("t_alive", dt); _ec("t_heat90", dt if heat >= 0.9 else 0.0); _ec("t_full", dt if plate_count() == 36 else 0.0); _ec("heat_dt", heat * dt)
	fv_t -= dt
	if fv_q > 0 and fv_t <= 0.0:
		sfx.play("sx_graft", 0.75, 0.0, pow(2.0, FEVER_RUN[mini(fv_step, FEVER_RUN.size() - 1)] / 12.0))
		fv_step += 1
		fv_q -= 1
		fv_t = 0.055
	elif fv_q == 0 and fv_t < -0.6: fv_step = 0
	# the pulse under it: from the first third up, quicker the sicker
	if heat < 0.33 or not alive or radio.heart or not victory.is_empty(): fv_pulse = 0.0      # the ending has a heart of its own: never two (Pat, Dec 26)
	else:
		fv_pulse += dt / lerpf(1.15, 0.5, (heat - 0.33) / 0.67)
		if fv_pulse >= 1.0:
			fv_pulse = 0.0
			# felt, not heard (Pat, Dec 26: the sound was too loud): a small pulse, and only while nothing else is shaking your hands
			if Time.get_ticks_msec() / 1000.0 >= rum_end:
				rumble(0.0, lerpf(0.10, 0.26, (heat - 0.33) / 0.67), 0.09)
				rum_k = 0.0                 # and anything else, however light, takes over from it

# plates: how many this graft really added (0 on a full shell). Only the per_plate trial reads it
func _fever_graft(bx: float, by: float, close: bool, took: bool = true, plates: int = 1) -> void:
	_graft_heat(plates, close)
	if not close: return
	stats["shaves"] = int(stats.get("shaves", 0)) + 1
	# it has to feel like another thing altogether (Pat, Dec 22 8:10 PM: "Couldnt tell the difference between a close shave or a
	# regular one"): a blade's ring in place of one more graft note, and a hard short knock in the hands
	if took:      # only for a plate you really take (Pat, Dec 24 12:03 PM)
		sfx.play("sx_armor_deflect", 0.85, 0.0, 1.45 + 0.04 * minf(streak, 10), 30)
		rumble(0.8, 0.45, 0.09)
	if KILLLOG: print("SHAVE %.3f" % t)
	shv.append([atan2(by - pos.y, bx - pos.x), t])

# every bit of sickness a graft brings comes through here, so the trial below is one switch. Today a seed, a laser's edge and a plate
# that comes home each bring FV.graft whatever they gave (a close shave FV.shave more), and a core brings none. per_plate prices it by
# the plate instead, as the cure already is: a full shell is then the whole bar however it was filled, and a graze on a full shell or
# an edge that adds nothing brings nothing (Muse's audit, Dec 27: those two were free sickness)
func _graft_heat(plates: int, close: bool = false, core: bool = false) -> void:
	if FV.per_plate > 0.0: heat = minf(1.0, heat + FV.plate_heat * plates * (FV.core_heat if core else 1.0))
	elif not core: heat = minf(1.0, heat + FV.graft + (FV.shave if close else 0.0))

# what each plate thrown or broken cures: the same rate it was bought at
func _cure_rate() -> float: return FV.plate_heat if FV.per_plate > 0.0 else FV.cure

# what a gun kill pays times, and the most a banked medal does: holding a sick shell pays, but the throw is where the money is
func _passive(m: float) -> float: return minf(FV.passive_cap, m) if FV.passive_cap > 0.0 else m
func _medal_cap() -> float: return FV.passive_cap if FV.passive_cap > 0.0 else 3.0

# the plates a red takes: FV.cut, or with red_scale a share of the shell, so it is never half of a small one or a scratch on a full one
func _red_cut() -> int: return maxi(2, ceili(plate_count() / 8.0)) if FV.red_scale > 0.0 else int(FV.cut)

# a boss's own bonuses, times the Fever you are carrying when they are paid (boss_mult trial), so they are not lost beside a sick throw
func _boss_pay(v: int) -> int:
	if FV.dare_all > 0.0 and fever_on: return int(round(v * fv_pay()))
	return int(round(v * fever_mult())) if FV.boss_mult > 0.0 and fever_on else v
# dare_all: what a payment made now is worth times. While a throw's plates are landing it is that throw's worth; otherwise the Fever
# (and Dare) you carry. 1 when the switch is off, so every caller is today's game
func fv_pay() -> float:
	if FV.dare_all <= 0.0 or not fever_on: return 1.0
	if FV.dare_release > 0.0: return _hv.bm if _hv != null else _ord_m()      # dare_release: a throw's medals at its base worth
	return _hv.sick if _hv != null else _passive(fever_mult())
# TEST ONLY (--econ): what fv_pay() would be in the other arm of the release A/B (dare_release flipped), for the shadow count alt_d
func fv_alt() -> float:
	if FV.dare_all <= 0.0 or not fever_on: return 1.0
	if FV.dare_release > 0.0: return _hv.sick if _hv != null else _ord_m(true)
	return _hv.bm if _hv != null else _ord_m(true)
func _alt_ec(v: float, m: float, ma: float) -> void:      # TEST ONLY: a payment of v at worth m would have been v / m * ma in the other arm
	if econ != null and m > 0.0: _ec("alt_d", v / m * ma - v)
var boss_kill_m := -1.0                # dare_all: the worth of the blow that killed the boss, for its time bonus
var boss_kill_alt := -1.0              # TEST ONLY: the same in the release A/B's other arm

# --fv=preset:NAME, for trying a set of switches at once
func _fv_preset(nm: String) -> void:
	if nm == "econ1":      # Muse's ranked list (Dec 27): per plate, passive x2, ships at 2, 6 and 12 million, red by share, bosses by Fever
		for kv in [["per_plate", 1.0], ["plate_heat", 0.0278], ["core_heat", 1.0], ["passive_cap", 2.0], ["ext1", 2000000.0],
				["ext2", 6000000.0], ["ext3", 12000000.0], ["red_scale", 1.0], ["boss_mult", 1.0]]:
			FV[kv[0]] = kv[1]
	elif nm == "dare":      # THE DARE (designer A): Fever by the plate (a full shell is the whole bar, a graze that adds none adds nothing), then the climb
		# and the rest of the package (refiner, Dec 28): every point at the Fever of the moment, no strain floor, ships for the Dare's scores
		for kv in [["per_plate", 1.0], ["plate_heat", 1.0 / 36.0], ["core_heat", 1.0], ["dare", 1.0], ["dare_all", 1.0], ["no_floor", 1.0],
				["ext1", 2000000.0], ["ext2", 10000000.0], ["ext3", 25000000.0], ["ships_pay", 100000.0],
				# and finished (finisher, Dec 28): the review's findings
				["dare_speed", 0.02], ["boss_clock", 1.0], ["ext_gap", 3.0], ["dare_near", 80.0], ["dare_storm", 12.0], ["dare_cut", 2.0],
				["dare_drain", 1.0], ["one_cap", 200.0],
				# and step 2 of the plan (fixer, Dec 28): each inconsistency the reviews found, one switch each
				["red_noheat", 1.0], ["ext_now", 1.0], ["dare_threat", 1.0], ["boss_clock_all", 1.0], ["hollow_full", 1.0],
				["dare_thr_storm", 7.0],      # 7 threats climb as fast as 12 of the old near count did in live High Orbit fire (fixer-logs)
				# and step 3 (A/B tester, Dec 28): the tour baseline's clocks and six ships
				["tour_clocks", 1.0], ["ext4", 50000000.0], ["ext5", 100000000.0], ["ext6", 200000000.0],
				# step 4 (Dec 28): dare_release stays off, so the number you see is what everything pays (Pat: the Fever just climbs, MAX at the top)
				["dare_release", 0.0],
				# Pat, Dec 28 3:40 PM: the hidden medal points go ("remove it... get this thing lean"): a kill pays its own worth and no more
				["medal_pay", 0.0],
				# Pat's four rules for High Orbit (Dec 28): one plate one step (per_plate, core_heat, red_noheat above); everything pays the
				# number on screen (dare_all above); only the Fever number makes it harder; no secret bonuses
				["no_strain", 1.0], ["pb_shear_only", 1.0], ["no_warden_fast", 1.0], ["flash_coin_pay", 0.0],
				# Pat, Dec 28 4:04-4:05 PM: the climb past x6 comes from grazing ("add the climb"); the storms by the Fever they start at
				["dare_graze", 1.0], ["storm_fever", 1.0],
				# after the High Orbit tests (Dec 28, econ/fix-test.md): "the number waits". A red cut breaks plates and nothing else; past x6 the
				# number holds until you graze the shell full again, then climbs on (holder 1.39x the thrower, two rules fewer). Ships for High Orbit
				["dare_cut", 0.0], ["dare_drain", 0.0], ["ext1", 5000000.0], ["ext2", 20000000.0], ["ext3", 30000000.0],
				["ext4", 0.0], ["ext5", 0.0], ["ext6", 0.0],
				# the cleanup pass (Dec 28, econ/cleanup-pass.md), each following Pat's four rules: cores are their plates (no hidden points),
				# a beam edge on a full shell climbs like a graze, one close-shave value for either colour, one red price for every gun,
				# a full-shell graze counts for the grade
				["core_climb", 1.0], ["dare_red", 2.0 / 6.0], ["one_red_price", 0.0], ["graze_counts", 1.0],      # one_red_price off (Dec 29 test: PEARL holder 25M -> 10M; a red already breaks every plate it touches, and a drone is one plate)
				["whole_steps", 1.0], ["one_mercy", 1.0], ["pay_tiers", 1.0],
				["mercy", 3.0],
				["ship_ui", 2.0]]:      # Pat, Dec 29 "Think I like 2 for now": "next at 5M" beside the word Ships      # Pat, Dec 29: "Lets try 3" (the blink and the reds' hold both 3 s); tune higher if play shows it      # Pat, Dec 28 "Tie them all": the ring, the thud, the red edges and the Hand follow the whole numbers
			FV[kv[0]] = kv[1]
	else: push_warning("no --fv preset called " + nm)

# a red shaved close, once for each bullet, as it starts to leave: Fever and nothing else. No plate, no blade's ring: it burns
func _red_shave(b) -> void:
	b.burnt = true
	if FV.red_noheat <= 0.0:      # red_noheat: Fever stays the shell; the shave keeps its look, its sound and its Dare step
		_ec("heat_red", minf(1.0, heat + FV.red) - heat)
		heat = minf(1.0, heat + FV.red)
	if FV.dare > 0.0 and plate_count() == 36: _dare_add(FV.dare_red); _ec("dare_red")
	stats["red_shaves"] = int(stats.get("red_shaves", 0)) + 1
	scrape.brand(b)
	rumble(0.3, 0.4, 0.14)             # a soft, longer shove, where pink is a hard short knock
	if KILLLOG: print("REDSHAVE %.3f" % t)

var KILLLOG := OS.get_cmdline_user_args().has("--killlog")
var shv: Array = []                    # close shaves being drawn: [angle, when]
const SHV_T := 0.24
# a pale crescent where the bullet passed (team's pick)
func _draw_shaves() -> void:
	shv = shv.filter(func(q): return t - q[1] < SHV_T and t >= q[1])
	for q in shv:
		var u: float = (t - q[1]) / SHV_T
		var al := 1.0 - u * u
		var c := Color.WHITE.lerp(Color8(0x9f, 0xe6, 0xff), minf(1.0, u * 2.2)) * Color(1, 1, 1, 0.7 if menus != null and menus.soft_flash else 1.0)
		# short, only where the bullet crossed, in the ship's own pale cyan (Muse and ChatGPT: the first one smiled under the whole ship)
		var r := 19.0 + 9.0 * sqrt(u)
		for i in 49:
			var k := (i - 24) / 24.0
			var th := (1.0 - k * k) * 6.0 * (1.0 - 0.7 * u)
			var a: float = q[0] + k * 0.62
			for z in int(ceil(th)):
				var p := pos + Vector2(cos(a), sin(a)) * (r - z)
				draw_rect(Rect2(p.round(), Vector2.ONE), Color(c, al * (1.0 if z < 3 else 0.7)))

# what a throw wipes turns to gold and flies to you: the scarier the wall, the richer the pour (Danmaku Unlimited's lesson; the game's
# own coins, which a throw never used). At most 60 in the air a throw; past that they are worth more, not more of them
func _fever_coin(b, hv: Dictionary) -> void:
	hv["coin_seen"] = int(hv.get("coin_seen", 0)) + 1
	if (hv.coin_seen - 1) % int(FV.gold) != 0: return      # one bullet in three shows its gold: sixty coins hid the plates coming home
	if int(hv.get("coins", 0)) >= 60 or coins.size() >= COIN_CAP: return
	hv["coins"] = int(hv.get("coins", 0)) + 1
	var a := atan2(b.y - pos.y, b.x - pos.x)
	coins.append({"x": b.x, "y": b.y, "vx": cos(a) * 70.0, "vy": sin(a) * 70.0 - 20.0, "t": 0.0,
		"hov": 0.28 + minf(0.45, hv.coins * 0.008) + fxr.randf_range(0.0, 0.08), "v": 0, "ph": fxr.randf() * 6.0})

func _fever_wiped(n: int, hv: Dictionary) -> void:
	if n == 0: return
	hv.wiped += n
	hv.wipe += n
	hv.paid += _big_clear(n, hv)      # paid now, so what the tally says is what you have; the coins are the show (Muse)

const HARVEST_CAP := 16
const HARVEST_CHAIN := 3
var harvest_on := true                 # kills by one throw pay more each; fixed at the start of a run
var _hv = null                         # the throw whose plate is landing now
var hv_log: Array = []                 # kills@time per throw, for the bot's report

func _hv_new(full: int) -> Dictionary:
	return {"n": 0, "paid": 0, "x": pos.x, "y": pos.y, "full": full, "left": 0, "sick": fever_mult() if fever_on else 1.0, "bm": fever_base() if fever_on else 1.0, "dare": dare, "wiped": 0, "plates": 0, "h": heat, "base": 0.0, "wipe": 0.0, "k16": 0.0, "k8": 0.0, "k4": 0.0}

func _hv_kill(f: Foe, paid: int) -> void:
	if fever_on: paid += _big_clear(ONE_KILL, _hv)
	_hv.n += 1
	_hv.paid += paid
	_hv.x = f.x
	_hv.y = f.y
	if fever_on: fv_q = mini(FEVER_RUN.size(), fv_q + 1)
	elif _hv.n >= 2: sfx.play("sx_graft", 0.8, 0.0, pow(2.0, minf(_hv.n, 9) * 2.0 / 12.0), 30)   # each kill a step higher
	if _hv.n >= HARVEST_CHAIN and _hv.full > 0:
		_chain_up(_hv.full, true)
		_hv.full = 0
		chain_t = CHAIN_TIME

func _hv_mult(f: Foe) -> float:
	if fever_on: return _ord_m() if _hv == null else _hv.sick
	if _hv == null: return 1.0
	if f == boss: return minf(2.0, _hv.sick)      # saving a sick shell for the last hit was worth more than the whole fight
	if boss != null and f.parent != null: return _hv.sick
	return float(mini(HARVEST_CAP, 1 << mini(_hv.n, 8))) * _hv.sick

# a throw's last plate is spent: one gold number says what it brought in
func _hv_done(h: Dictionary) -> void:
	hv_log.append(("%d@%.1f" % [h.n, t]) if not fever_on else "%dp x%.1f %dk %db +%d@%.1f" % [h.plates, h.sick, h.n, h.wiped, h.paid, t])
	if fever_on:
		if mode == "bot": print("FV %.2f %.3f %d %.0f %.1f %.0f %.0f %.0f %d %d" % [t, h.h, h.plates, h.base, h.wipe, h.k16, h.k8, h.k4, h.n, h.paid])
		if FV.get("pay_tiers", 0.0) > 0.0: _payoff(h); return
		if h.n >= 2 or h.wiped >= 6 or h.plates >= 6:
			var got: int = h.wiped + h.n * 3
			if got >= 20: sfx.play("bio_medal2", 0.6 if got < 45 else 0.85, 0.0, 1.0 if got < 45 else 0.75)      # it lands, at two sizes
		return
	if h.n >= 2:
		popup(clampf(h.x - 40.0, 0.0, W - 80.0), clampf(h.y - 26.0, 60.0, H - 60.0), "HARVEST %d  +%d" % [h.n, h.paid], C_GOLD)
		popups[-1][4] = -0.5   # holds a moment longer than a kill's number

# THE PAYOFF (Dec 28, the step after Pat's "fold in"): a throw ends with sound and light in step with what it paid, and no text. Four sizes by
# the points it brought in (the holder's typical throw is about 1M, a typical player's about 200k). Gold, never pink or red; no full-screen
# flash (that is the bullet-clear's), no shake (bosses only)
const PAY_TIER := [250000, 1000000, 4000000]
func _payoff(h: Dictionary) -> void:
	var p: int = int(h.paid)
	var tier := 0
	for lim in PAY_TIER: if p >= lim: tier += 1
	var x := clampf(float(h.x), 20.0, W - 20.0)
	var y := clampf(float(h.y), 40.0, H - 40.0)
	if tier == 0:
		if h.n >= 2 or h.wiped >= 6: sfx.play("bio_medal2", 0.5, 0.0, 1.0)      # it landed
		return
	spark(x, y, [14, 26, 44][tier - 1], C_GOLD, [140.0, 200.0, 280.0][tier - 1])
	vfx.pay_ring(x, y, [70.0, 130.0, 220.0][tier - 1], [3.0, 5.0, 8.0][tier - 1])
	sfx.play("bio_medal2", [0.65, 0.8, 0.95][tier - 1], 0.0, [1.0, 0.85, 0.7][tier - 1])      # a bigger pay rings lower and fuller
	if tier >= 2:
		stage.later(0.08, func(): sfx.play("bio_coin", 0.6, 0.0, 1.0))
		rumble(0.4, 0.3, 0.12)
	if tier >= 3:      # the jackpot: a second ring, a falling run of coins and the low surge
		vfx.pay_ring(x, y, 320.0, 5.0, 0.15)
		sfx.play("tl_surge", 0.7, 0.0, 1.0)
		for i in 5: stage.later(0.12 + 0.07 * i, func(): sfx.play("bio_coin", 0.5, 0.0, 1.0 + 0.08 * i))
		rumble(0.8, 0.6, 0.25)
		hud.score_k = 1.0      # the score itself punches, as it already does for a big jump
	_ec("payoff_%d" % tier)

func _chain_up(full: int, call_it: bool) -> void:
	if fever_on: return
	chain = mini(CHAIN_MAX, chain + full)
	stats.chain_best = maxi(stats.chain_best, chain)
	if call_it: audio_cue("chain", str(chain))   # "Chain three." / "Max chain!" (not over Overgrowth)

func popup(x: float, y: float, txt: String, col: Color) -> void:
	if popups.size() > 40:
		var old := 0
		while old < popups.size() - 1 and popups[old].size() > 5: old += 1      # never the payout that is still counting
		popups.remove_at(old)
	popups.append([x, y, txt, col, 0.0])

func _draw_popups() -> void:
	var font := ThemeDB.fallback_font
	for q in popups:
		var u: float = maxf(0.0, q[4]) / POP_LIFE
		var a := minf(1.0, (1.0 - u) * 3.0)
		var p := Vector2(round(q[0]), round(q[1] - 18.0 * u))
		if q.size() > 5:      # Fever: what a throw brought in, big, over the ship (the blind panel: "the payoff is a tiny number")
			var fs: int = q[5]
			var w := 220
			var o := Vector2(clampf(p.x + 40.0 - w / 2.0, pan + 4.0 - w / 2.0 + (40.0 if q.size() < 7 else 72.0), pan + W - w / 2.0 - (44.0 if q.size() < 7 else 76.0)), p.y).round()
			if not old_hud:
				hud.pop(o + Vector2(w / 2.0, 0.0), q[2], fs, Color(q[3], a))
				if q.size() > 6 and int(q[6]) >= 10: hud.pop(o + Vector2(w / 2.0, -fs - 3.0), str(q[6]), 16 + mini(24, int(q[6]) / 14), Color(C_BONE, a))
				continue
			for d in [Vector2(-1, 0), Vector2(1, 0), Vector2(0, -1), Vector2(0, 1), Vector2(1, 2)]:
				draw_string(font, o + d, q[2], HORIZONTAL_ALIGNMENT_CENTER, w, fs, Color(INK_C, a))
			draw_string(font, o, q[2], HORIZONTAL_ALIGNMENT_CENTER, w, fs, Color(q[3], a))
			if q.size() > 6 and int(q[6]) >= 10:
				var ns := 16 + mini(24, int(q[6]) / 14)
				var no := o + Vector2(0, -fs - 1)
				for d in [Vector2(-1, 0), Vector2(1, 0), Vector2(0, -1), Vector2(0, 1), Vector2(1, 2)]:
					draw_string(font, no + d, str(q[6]), HORIZONTAL_ALIGNMENT_CENTER, w, ns, Color(INK_C, a))
				draw_string(font, no, str(q[6]), HORIZONTAL_ALIGNMENT_CENTER, w, ns, Color(C_BONE, a))
			continue
		if not old_hud:
			hud.pop(p + Vector2(40, 0), q[2], 9, Color(q[3], a))
			continue
		draw_string(font, p + Vector2(1, 1), q[2], HORIZONTAL_ALIGNMENT_CENTER, 80, 8, Color(INK_C, a))
		draw_string(font, p, q[2], HORIZONTAL_ALIGNMENT_CENTER, 80, 8, Color(q[3], a))

func _tick_player(dt: float) -> void:
	if not alive:
		respawn_t -= dt
		if respawn_t <= 0.0 and lives < 0 and mode == "play" and not autoplay:
			if over_t < 0.0:
				over_t = 0.0
				menus.row = 0
				# the continue countdown: the stage song plays on, muffled (Pat's note Dec 18); the game over song
				# only comes with the real game over
				audio_cue("pause")
				audio_cue("continue")
			return
		if respawn_t <= 0.0:
			# a death mid-boss: the boss's next volley is replaced by one recovery phrase (consensus A3/B4, Dec 19)
			if boss != null and not boss.dead and not boss.dying and mode != "title":
				fire_hold = 2.8
				lasers.clear()   # a beam left over from before the death must not outlast the respawn's safety (Muse's B4 read)
				rec_t = 0.0
				rec_n = 0
				_rec_flared = false
			alive = true
			inv = INVULN
			# one window (Dec 28): with the Dare rules the blink lasts as long as the reds hold off, so what you see is the whole rule
			if fever_on and FV.get("one_mercy", 0.0) > 0.0: inv = maxf(INVULN, float(FV.mercy))
			enter_t = ENTRY
			pos = Vector2(START.x, 670)
			back_t = t
			if fever_on: mercy_t = FV.mercy
		return
	inv = maxf(0.0, inv - dt)
	mercy_t = maxf(0.0, mercy_t - dt)
	focus = in_focus or hold_focus
	if focus_at >= 0.0: focus = t >= focus_at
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
	if god:
		if not atk.is_empty() and alive and inv <= 0.0 and enter_t <= 0.0:
			route_hits[atk.name] = int(route_hits.get(atk.name, 0)) + 1
		return
	if not alive or inv > 0.0 or guard_t > 0.0 or enter_t > 0.0 or not victory.is_empty(): return
	if pilot != null: shots_at_death = shots.duplicate()
	alive = false
	rumble(0.9, 1.0, 0.45)
	sfx.play("sx_ship_destroyed", 1.05, 0.0)   # the music dip on a death is Muse's audio_cue("death") below
	stats.deaths += 1
	if t - back_t < 10.0 + float(FV.mercy): stats["quick_deaths"] = int(stats.get("quick_deaths", 0)) + 1      # TEST: died again soon after coming back
	if econ != null: econ.deaths_t.append(snappedf(t, 0.1))      # TEST ONLY
	lives -= 1
	if econ != null and lives < 0 and not ("over" in econ): econ["over"] = {"t": snappedf(t, 0.1), "leg": leg, "score": score}      # TEST ONLY: where an arcade game over would come
	if not atk.is_empty() and not atk.hit:
		atk.hit = true
		atk.out = 0.0
	respawn_t = RESPAWN
	hunter.rip()
	audio_cue("death")
	radio.cut()
	if chain > 0 and not fever_on: audio_cue("chain_lost")          # announcer hooks (Pat's Dec 18 note: most voice lines missing)
	if lives == 0: audio_cue("last_ship")
	for i in 3: rings[i].fill(null)
	chain = 0
	chain_t = 0.0
	streak = 0
	streak_t = 0.0
	rel_held = false
	weapons.reset_run()
	# bullets clear only under a full white flash; heat never falls on a death (in Fever the sickness dies with the ship)
	if fever_on:
		fv_band[mini(2, int(heat * 3.0))][1] += 1
		for sh in shards: if sh.hv != null: sh.hv["home"] = 1 << 20      # plates still out there belong to the ship that died
		strain_add(-1.5)
		lasers.clear()      # no beam waits for the next ship
		heat = heat_floor()
		buzz_bank = 0.0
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
	var step := minf(streak, 7) if not fever_on else (float(streak) if streak < 7 else minf(19.0, 7.0 + (streak - 7) * 0.5))   # Fever climbs on
	if not shaving: sfx.play("sx_graft", 0.9, 0.03, pow(2.0, step / 12.0), 30)   # climbs the graze ladder, +7 semitones at most
	graft_feel(bx, by)
	if not fever_on and threads.size() < 24: threads.append([Vector2(bx, by), p.x, p.y, 0.0])
	chain_t = CHAIN_TIME
	stats.grafts += 1
	if frenzy: weapons.on_graft(bx, by)   # a graft wakes LEECH (a core's gift of plates does not)
	if not fever_on: add_score(40.0 * chain_mult() * streak_mult())
	bump_streak()
	return true

# the catch you can feel (Pat note19 Dec 19: "Grafting currently has no feel"): a pink pop where the seed is
# caught, a flare on the graze ring, a tick of rumble that climbs with the streak; the plate snaps into its
# slot with a bone-white spark when it lands (see _tick_shell)
const GRAFT_PINK := [Color8(0xff, 0xf2, 0xfa), Color8(0xff, 0xb8, 0xdc), Color8(0xff, 0x6e, 0xc0), Color8(0xd8, 0x3c, 0x9a), Color8(0x7a, 0x1c, 0x5c)]
# buzzing at full graft (ported from HTML 06g-buzz.js): 60 points, 60 more each buzz in a row up to 600, the row
# lapses 1.5 s after the last one; every buzz also banks its points into the next release
const BUZZ_GAP := 1.5
const BUZZ_STEP := 60.0
const BUZZ_CAP := 600.0
var buzz_n := 0
var buzz_t := 0.0
var buzz_bank := 0.0
func buzz(bx: float, by: float) -> void:
	buzz_n += 1
	buzz_t = BUZZ_GAP
	var v: float = minf(BUZZ_CAP, BUZZ_STEP * buzz_n)
	bump_streak()
	if not fever_on:
		add_score(v * chain_mult() * streak_mult())
		buzz_bank += v
	if fever_on:      # and it banks nothing: buzz_bank stays 0 in Fever
		# a full shell takes nothing, so nothing here may sound or look like taking: one soft flat brush, no climb, no gold into the ship
		# (Pat, Dec 24 12:03 PM: "the sound should stop registering as absorbing if im no longer absorbing")
		sfx.play("sx_graze", 0.22, 0.0, 0.7, 70)
		return
	sfx.play("sx_graze", 0.45, 0.02, pow(2.0, minf(buzz_n, 10) / 12.0), 40)
	if parts.size() < 900:
		spark(bx, by, 3, Color8(0xff, 0xd2, 0x7a), 70.0)
		part(bx, by, (pos.x - bx) * 6.0, (pos.y - by) * 6.0, 0.16, 3.2, "bloom", Color8(0xff, 0xe3, 0xa0))
	graze_flash = 1.0

func graft_feel(bx: float, by: float) -> void:
	graze_flash = 1.0
	if parts.size() < 900:
		part(bx, by, 0.0, 0.0, 0.16, 9.0, "bloom", Color(GRAFT_PINK[2], 0.55))
		part(bx, by, 0.0, 0.0, 0.1, 4.0, "bloom", GRAFT_PINK[0])
		var rq = _part_r(bx, by, 0.0, 0.0, 0.18, 13.0, "ring", GRAFT_PINK)
		rq.col = Color(GRAFT_PINK[1], 0.8)
		spark(bx, by, 5, GRAFT_PINK[1], 120.0)
	var n := minf(streak, 7)
	rumble(0.22 + n * 0.04, 0.05 + n * 0.02, 0.06)

func _plate_snap(p: Vector2, ri: int = -1) -> void:
	energy.seat(p, ri)

func _draw_wisps() -> void:
	# each wisp curves from its plate up into the bar's end; a short trail of whole art pixels in deep wine
	var to := Vector2(W - 66 + 60.0 * heat, 10)
	if not old_hud: to = Vector2(W + 6.0, 112.0) if hud.wide else Vector2(210.0 + 137.0 * heat, 47.0)   # off to the panel, or the meter's end
	for w in wisps:
		var p0: Vector2 = w.p
		var c1 := Vector2(lerpf(p0.x, to.x, 0.25) + w.s, minf(p0.y, to.y) + (p0.y - to.y) * 0.25)
		for j in 4:
			var u: float = clampf(w.t / WISP_T - j * 0.06, 0.0, 1.0)
			var e := 1.0 - pow(1.0 - u, 2.2)
			var q := p0.lerp(c1, e).lerp(c1.lerp(to, e), e)
			var sz := 3.0 if j == 0 else 2.0
			var a := (1.0 - j * 0.22) * minf(1.0, w.t * 12.0) * (1.0 - smoothstep(0.85, 1.0, u))
			draw_rect(Rect2(q.round() - Vector2(sz, sz) / 2.0, Vector2(sz, sz)), Color(C_WINE.lightened(0.12 if j == 0 else 0.0), a))
		if old_hud and w.t > WISP_T * 0.85:   # it lands: the bar end glints once in wine
			draw_rect(Rect2(to.x - 2, 7, 3, 6), Color(C_WINE.lightened(0.25), 1.0 - (w.t - WISP_T * 0.85) / (WISP_T * 0.15)))

# the blade goes on through: the plates nearest the first go with it
func _cut(b: Shot, n: int) -> void:
	for k in n:
		var bd := 1e9
		var bi := Vector2i(-1, -1)
		for ri in 3:
			for si in RING_N[ri]:
				if rings[ri][si] == null: continue
				var d := slot_pos(ri, si).distance_squared_to(Vector2(b.x, b.y))
				if d < bd:
					bd = d
					bi = Vector2i(ri, si)
		if bi.x < 0: return
		break_plate(bi.x, bi.y)

func break_plate(ri: int, si: int) -> void:
	if hunter.graft != null: hunter.graft.struck(slot_pos(ri, si) - pos)
	rings[ri][si] = null
	sfx.play("sx_plate_break", 0.85, 0.06)
	stats.broken += 1
	if fever_on:      # sickness is what you carry: a plate lost takes its share with it, or a broken shell would stay sick for nothing
		heat = maxf(minf(heat, heat_floor()), heat - _cure_rate())
		return
	heat = maxf(0.0, heat - 0.01)
	wisps.append({"p": slot_pos(ri, si), "t": 0.0, "s": (30.0 if si % 2 == 0 else -30.0)})

# riding a stroke (Pat, Dec 22: "Grafting is the point of the game but im not happy with how it feels"): once the ink is
# running into you the reach opens from 18 to 25 px, so you can stay on a bend instead of picking at dots, and each graft
# is drawn: the bullet runs down a thread into its slot.
var threads: Array = []                # [from, slot ring, slot, age]
const THREAD_T := 0.16

func ride() -> float:
	return clampf((streak - 2) / 8.0, 0.0, 1.0) if streak_t > 0.0 else 0.0

func graze_r() -> float:
	return (GRAZE_R if not fever_on else lerpf(FV.reach0, FV.reach1, plate_count() / 36.0)) + (7.0 if not fever_on else float(FV.reach)) * ride()

func _draw_threads(dt: float) -> void:
	for q in threads: q[3] += dt
	threads = threads.filter(func(q): return q[3] < THREAD_T)
	for q in threads:
		var u: float = q[3] / THREAD_T
		var to: Vector2 = slot_pos(q[1], q[2]) if q[1] >= 0 else pos
		var mid: Vector2 = q[0].lerp(to, 0.5) + (to - q[0]).orthogonal() * 0.35
		for j in 7:
			var k := clampf(u * 1.35 - j * 0.055, 0.0, 1.0)
			var p: Vector2 = q[0].lerp(mid, k).lerp(mid.lerp(to, k), k)
			var z := 3.0 if j == 0 else (2.0 if j < 3 else 1.0)
			draw_rect(Rect2((p - Vector2(z, z) / 2.0).round(), Vector2(z, z)), Color(GRAFT_PINK[0] if j < 2 else GRAFT_PINK[1], 1.0 - j * 0.12))

func bump_streak() -> void:
	streak += 1
	streak_t = STREAK_TIME

func end_streak() -> void:
	if streak >= 8 and not fever_on: add_score(100.0 * streak * chain_mult())
	streak = 0
	streak_t = 0.0

func release(all: bool) -> void:
	if not alive or enter_t > 0.0: return
	if FV.has("shell_hold"): return      # pictures only: the held shell is never thrown
	if hang_t > 0.0 and plate_count() > 0: hang_end(true)     # your throw is the drop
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
	if hunter.graft != null: hunter.graft.cast_off(n)
	cue_n = 0
	var rk := n / 36.0
	sfx.play("sx_release", 0.6 + 0.45 * rk, 0.02, 1.05 - 0.1 * rk)
	if fever_on and n >= 6: sfx.play("bio_snap_big", 0.35 + 0.45 * rk, 0.0, 0.85 - 0.2 * rk)      # the hit itself, on the instant; the swell is its tail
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
	if fever_on:      # the chain is climbed by nerve, not by rings: a throw at 20% sick adds one, at 50% two, at 85% three
		full = 0
		for th in [0.2, 0.5, 0.85]: if heat >= th - 0.001: full += 1
		full = mini(full, n / 6)      # nerve and plates both: tapping one plate off a sick shell climbed it for free
	if full > 0:
		if not harvest_on or fever_on or boss != null: _chain_up(full, not (all and n == 36))
	var hv = _hv_new(0 if boss != null or fever_on else full) if harvest_on else null
	if fever_on:
		one_hv = hv
		chain = 0
		if dare > 0.0:      # the throw took it: spent, not lost
			_ec("dare_banked", dare); _ec("dare_banked_n")
			if dare >= 1.0: stats["dares"] = int(stats.get("dares", 0)) + 1
			stats["dare_best"] = maxf(float(stats.get("dare_best", 0.0)), hv.sick if hv != null else fever_mult())
			dare = 0.0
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
		if hv != null:
			s.hv = hv
			hv.left += 1
		shards.append(s)
		rings[g.ring][g.slot] = null
	# close call: each enemy bullet inside the graze ring at the moment of release pays 100
	for b in shots:
		if fever_on: break                   # there the wipe pays for them
		if Vector2(b.x, b.y).distance_squared_to(pos) < GRAZE_R * GRAZE_R: value += 100.0
	value += buzz_bank   # buzzes banked at full graft (HTML v40). Always 0 in Fever: buzz() returns before it banks
	buzz_bank = 0.0
	buzz_n = 0
	if fever_on:
		hv.plates = n
		hv.base = value * chain_mult()      # never paid in Fever (the one rule pays the throw); kept only for the bot's FV line
		if og: strain_add(1.0)
		elif n >= 18: strain_add(0.25)
		_ec("heat_cure", heat - maxf(heat_floor(), heat - _cure_rate() * n)); _ec("cure_lost", maxf(0.0, _cure_rate() * n - (heat - heat_floor())))
		heat = maxf(heat_floor(), heat - _cure_rate() * n)
		fv_step = 0
	else: add_score(value * chain_mult())
	# the release wave (HTML 06-graft-shell.js, Pat's Dec 18 note: "a get off me move"): a halo bursts off the ship
	# and wipes every enemy bullet it passes over, R = 50 + 4N; a short moment you can't be hit; a soft flash at 6+
	var R := 50.0 + 4.0 * n
	if fever_on: R *= 1.0 + FV.big * hv.h      # clearing the room is the thrill, so the sick throw clears more of it (Pat, Dec 22 8:10 PM)
	if stage != null and stage.course != null: stage.course.on_throw(n, og, hv)
	_halo_sweep(pos.x, pos.y, R * 0.65 + 4.0, hv)
	if fever_on: fv_live.append(hv)
	if econ != null and hv != null: econ.throws.append(hv); hv["t"] = snappedf(t, 0.1); hv["og"] = og; hv["all"] = all
	if hv != null: hv.left += 1            # the wave counts as one more plate, so its last bullets are in the payout
	rel_waves.append({"a": 0.0, "R": R, "halo": n >= 6, "hv": hv})
	guard_t = maxf(guard_t, 0.35 if not fever_on else (0.1 + 0.25 * minf(1.0, n / 12.0) if og else 0.12))      # one plate is not a whole shield
	# as strong as the HTML (Pat's note Dec 18 6:19 PM: "very toned down"): the screen bends round a shockwave,
	# a gold blast disc under the ring, a glow left at its full reach, a shake and a hit stop that grow with the plates
	shock(pos.x, pos.y, 0.5 + n / 30.0, 0.5 + n / 60.0)
	rumble(0.35 + n * 0.02, 0.1 + n * 0.025, 0.14 + n * 0.008)
	if not fever_on: shake = maxf(shake, 0.05 + n * 0.006)      # house rule: the screen shakes for boss deaths and hits on you, nothing else
	stop_t = maxf(stop_t, (0.03 + n * 0.003) if not fever_on else minf(0.12, (0.03 + n * 0.0015) * (1.0 + 0.5 * hv.h)))      # a sick throw lands heavier: the same freeze, up to half as long again
	if n >= 6: flash = maxf(flash, minf(0.28, 0.06 + n * 0.006))
	stats.releases += 1
	stats.plates_thrown += n
	stats.rel_best = maxi(stats.rel_best, n)
	stats["rel_last"] = n
	if og:
		if fever_on:
			lasers.clear()      # it clears everything
			for b in shots:
				_fever_coin(b, hv)
				if stage != null and stage.course != null: stage.course.on_wiped(b, hv)
			_fever_wiped(shots.size(), hv)
		var jackpot: int = overgrowth(pos.x, pos.y)
		if fever_on: hv.paid += jackpot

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

func overgrowth(x: float, y: float) -> int:
	og_ready = false
	var petals: Array = []
	for i in 64:
		petals.append({"a": i / 64.0 * TAU + fxr.randf_range(-0.05, 0.05), "v": fxr.randf_range(0.65, 1.15),
			"s": fxr.randf_range(2.4, 4.6), "hue": i % 4})
	og_fx = {"x": x, "y": y, "t": 0.0, "petals": petals}
	flash = maxf(flash, 0.45)
	if not fever_on: shake = maxf(shake, 0.75)
	og_wave(x, y, 2.2, 0.9)
	stage.later(0.14, func():
		og_wave(x, y, 1.6, 0.8)
		if not fever_on: shake = maxf(shake, 0.5))
	stage.later(0.32, func(): og_wave(x, y, 1.2, 0.7))
	for i in 70:
		var a := fxr.randf() * TAU
		var v := fxr.randf_range(120, 520)
		part(x, y, cos(a) * v, sin(a) * v, fxr.randf_range(0.5, 1.1), fxr.randf_range(1.6, 3.4), "spark", OG_SPARK[i % 4])
	# every enemy bullet bursts into gold under the flash
	for b in shots: spark(b.x, b.y, 2, Color8(0xff, 0xe4, 0x8a), 60.0)
	shots.clear()
	var paid: int = 0 if fever_on else add_score(10000.0 * maxf(1.0, chain))      # the whole screen is its own reward: see _big_clear
	sfx.play("sx_release", 1.0, 0.0, 0.82)
	sfx.play("bio_cancel", 0.9, 0.0, 0.9)
	sfx.duck(0.3, 1.2)
	audio_cue("overgrowth")
	return paid

var rel_waves: Array = []
var rel_halos: Array = []              # the glow a big release leaves at its full reach
var shocks: Array = []                 # screen-bending shockwaves {x, y, t, life, s} (HTML 00b-post.js wave())
var shock_rect: ColorRect

# Controller rumble (Pat picked it, Dec 18 8:19 PM; Options > RUMBLE): a hit on your ship, a release (stronger with
# more plates thrown), a big enemy and a boss going down. weak = the light motor, strong = the heavy one.
var rum_k := 0.0                       # Fever: what is shaking now, and until when; a weaker shake never cuts off a stronger one
var rum_end := 0.0
func rumble(weak: float, strong: float, secs: float) -> void:
	if fever_on:
		var k := weak * 0.5 + strong
		var now := Time.get_ticks_msec() / 1000.0
		if now < rum_end and k < rum_k: return
		rum_k = k
		rum_end = now + secs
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

func _halo_sweep(x: float, y: float, r: float, hv = null) -> void:
	var keep: Array[Shot] = []
	for b in shots:
		if (b.x - x) * (b.x - x) + (b.y - y) * (b.y - y) < r * r and not (b.red and fever_on and hv != null):
			spark(b.x, b.y, 2, Color8(0xff, 0x80, 0x80) if b.red else Color8(0xff, 0xc4, 0xdc), 60.0)
			if fever_on and hv != null: _fever_coin(b, hv)
			if stage != null and stage.course != null: stage.course.on_wiped(b, hv)
		else: keep.append(b)
	stats["wiped"] = int(stats.get("wiped", 0)) + shots.size() - keep.size()
	if fever_on and hv != null: _fever_wiped(shots.size() - keep.size(), hv)
	shots = keep

func _tick_og(dt: float) -> void:
	guard_t = maxf(0.0, guard_t - dt)
	for w in rel_waves:
		w.a += dt
		if alive: _halo_sweep(pos.x, pos.y, w.R * (0.65 + 0.4 * minf(1.0, w.a / 0.4)) + 4.0, w.get("hv"))
	for w in rel_waves:
		if w.a >= 0.4 and w.get("hv") != null:
			w.hv.left -= 1
			if w.hv.left == 0: _hv_done(w.hv)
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
		og_ready_t = 1.0   # the gold ring that rolled off here is now the hull's threshold beat (Pat note73, hunter.gd)
		flash = maxf(flash, 0.12)
		sfx.play("bio_medal2", 0.7, 0.0, 1.25)
		stage.later(0.12, func(): sfx.play("bio_medal2", 0.6, 0.0, 1.6))
		audio_cue("overgrowth_ready")
	og_ready = now
	og_ready_t = maxf(0.0, og_ready_t - dt)

func _draw_og_over() -> void:
	# the petal storm over the field (the flare and the rings are light, draw_release_light; the gold wash goes on in screen space)
	var f := og_fx
	if f.is_empty(): return
	var tt: float = f.t
	var k := tt / OG_LIFE
	var ease := 1.0 - pow(1.0 - minf(1.0, tt / 0.9), 3.0)
	var pa := maxf(0.0, 1.0 - maxf(0.0, tt - 0.9) / 1.1)
	for p in f.petals:
		var r: float = 14.0 + 560.0 * ease * p.v
		var x: float = f.x + cos(p.a) * r
		var y: float = f.y + sin(p.a) * r + 40.0 * k * k
		if y < -20.0 or y > H + 20.0: continue
		# a petal: a chunky seed on the pixel grid (no free rotation)
		var sz: float = round(p.s)
		draw_rect(Rect2(round(x - sz / 2.0), round(y - sz / 2.0), sz, sz), Color(OG_HUE[p.hue], pa))
		if sz >= 3.0: draw_rect(Rect2(round(x) - 1, round(y) - 1, 2, 2), Color(1.0, 0.97, 0.9, pa * maxf(0.0, 1.0 - k * 1.5)))

func _tick_shell(dt: float) -> void:
	for i in 3: ring_rot[i] = fmod(ring_rot[i] + RING_SPIN[i] * dt, TAU)
	for ri in 3:
		for g in rings[ri]:
			if g != null and g.fly > 0.0:
				g.fly = maxf(0.0, g.fly - dt)
				if g.fly <= 0.0 and alive: _plate_snap(slot_pos(g.ring, g.slot), ri)
	var pc := plate_count()
	if pc == 36 and full_t == 0.0 and alive: audio_cue("full_graft")
	full_t = full_t + dt if pc == 36 else 0.0

# Soft time bonus (consensus A2/B3, Dec 19): each boss carries a time bonus that drains to zero by its limit and
# is paid the moment it is beaten; the ordinary kill reward never changes, and the fight goes on past the limit.
# Shown as the thin gold line under the boss bar (Pat, Dec 1).
const BOSS_TIME := {"OSSUARY": [70.0, 50000], "THE PALE ADMIRAL": [120.0, 120000]}
var _boss_seen = null
var _boss_t0 := 0.0
var _boss_paid := false
var last_boss_bonus := 0
# boss_clock_all: the other four stages' bosses get a clock and a gold line too. PROVISIONAL lengths (fixer, Dec 28, before the tour
# baseline): the longest fight in 9 holder tours (SPREAD, PEARL, HOLLOW; no SHEAR yet) and about a quarter more, as the Ossuary's 70 s
# is to its fights (KAGURA 58-77 s, SWALLOW 66-73, EBB 67-71, SECOND HEART 39-63). The bonus at the Admiral's 1,000 a second
const BOSS_TIME_ALL := {"KAGURA": [95.0, 95000], "SWALLOW": [90.0, 90000], "EBB": [90.0, 90000], "SECOND HEART": [80.0, 80000]}
# tour_clocks: the tour baseline's clocks (tour measurer, Dec 28: every honest fight but one inside them, the stallers still bounded),
# the bonus at 1,000 a clock-second as the Admiral's. Only a boss that already has a clock takes one
const BOSS_TIME_TOUR := {"OSSUARY": [90.0, 90000], "THE PALE ADMIRAL": [165.0, 165000], "KAGURA": [90.0, 90000], "SWALLOW": [90.0, 90000],
	"EBB": [90.0, 90000], "SECOND HEART": [75.0, 75000]}
func _boss_lim() -> Array:
	if boss == null: return []
	return _clock_of(str(boss.d.get("name", "")))
func _clock_of(nm: String) -> Array:
	var lim: Array = BOSS_TIME[nm] if BOSS_TIME.has(nm) else (BOSS_TIME_ALL.get(nm, []) if FV.boss_clock_all > 0.0 else [])
	if FV.tour_clocks > 0.0 and not lim.is_empty() and BOSS_TIME_TOUR.has(nm): return BOSS_TIME_TOUR[nm]
	return lim
func boss_bonus_now() -> int:
	if boss == null: return 0
	var lim := _boss_lim()
	if lim.is_empty(): return 0
	return int(round(lim[1] * maxf(0.0, 1.0 - (t - _boss_t0) / lim[0]) / 100.0)) * 100
func boss_bonus_frac() -> float:
	if boss == null: return 0.0
	var lim := _boss_lim()
	if lim.is_empty(): return 0.0
	return maxf(0.0, 1.0 - (t - _boss_t0) / lim[0])

# The recovery phrase (consensus A3/B4): after a death mid-boss the boss holds its next volley, its heart flares with
# the graft chime, and it sends two slow streams of pink seeds aimed to pass either side of the respawned ship, inside
# the graze ring and clear of the heart. Stay in the lane and graft about a dozen plates back (gun level 1 or 2);
# no auto-collect, no extra invulnerability, never more than the death cost.
const REC_N := 6
func _tick_recovery(dt: float) -> void:
	fire_hold = maxf(0.0, fire_hold - dt)
	if rec_t < 0.0: return
	if boss == null or boss.dead or boss.dying or not alive:
		rec_t = -1.0
		return
	rec_t += dt
	if rec_t >= 0.0 and rec_n == 0 and not _rec_flared:
		_rec_flared = true
		part(boss.x, boss.y, 0.0, 0.0, 0.45, 30.0, "bloom", Color(GRAFT_PINK[2], 0.55))
		part(boss.x, boss.y, 0.0, 0.0, 0.3, 14.0, "bloom", Color(GRAFT_PINK[0], 0.8))
		sfx.play("sx_graft", 0.9, 0.0, 0.75, 30)
	if rec_t >= 0.1 + rec_n * 0.08 and rec_n < REC_N:
		# aimed either side of the respawn point and fast enough to land inside the respawn's own invulnerability
		# (2.6 s), so the phrase can only give plates, never take the ship it is meant to help
		_rec_firing = true
		for sd in [-1.0, 1.0]:
			var tx: float = START.x + sd * 12.0
			fire(boss.x, boss.y, atan2(START.y - boss.y, tx - boss.x), 260.0, false, 0)
		_rec_firing = false
		rec_n += 1
		if rec_n >= REC_N: rec_t = -1.0

func _tick_score(dt: float) -> void:
	_tick_recovery(dt)
	if ext_cues > 0: _ext_cue()
	if boss != _boss_seen:
		# bot runs print each boss's fight length (consensus B1/B2 tuning, Dec 19)
		if _boss_seen != null and (autoplay or mode == "bot" or god):
			print("HIGH ORBIT BOSS %s %.1f s" % [str(_boss_seen.d.get("name", "?")), t - _boss_t0])
		_boss_seen = boss
		boss_kill_m = -1.0; boss_kill_alt = -1.0
		if econ != null and boss != null: econ.marks.append([snappedf(t, 0.1), "boss " + str(boss.d.get("name", "?"))])      # TEST ONLY
		_boss_t0 = t
		_boss_paid = false
	if boss != null and not _boss_paid and (boss.dead or boss.dying):
		_boss_paid = true
		var tb := _boss_pay(boss_bonus_now()) if FV.dare_all <= 0.0 else int(round(boss_bonus_now() * (boss_kill_m if boss_kill_m > 0.0 else fv_pay())))
		last_boss_bonus = tb
		if tb > 0:
			var tbv := add_score(tb)
			_ec("s_boss_time", tbv)
			if econ != null and FV.dare_all > 0.0 and fever_on: _alt_ec(tbv, boss_kill_m if boss_kill_m > 0.0 else fv_pay(), boss_kill_alt if boss_kill_alt > 0.0 else fv_alt())
			popup(boss.x - 40.0, boss.y + 20.0, "TIME BONUS " + str(tb), C_GOLD)
	_tick_atk(dt)
	for q in popups: q[4] += dt
	popups = popups.filter(func(q): return q[4] < POP_LIFE)
	if streak_t > 0.0:
		streak_t -= dt
		if streak_t <= 0.0: end_streak()
	if buzz_t > 0.0:
		buzz_t -= dt
		if buzz_t <= 0.0: buzz_n = 0
	if chain > 0 and chain_t > 0.0 and not fever_on:      # under the one rule nothing runs out: the count stands until the next throw (Pat, Dec 24 12:06 PM)
		chain_t -= dt
		if chain_t <= 0.0:
			chain -= 1
			chain_t = CHAIN_TIME if chain > 0 else 0.0

func atk_bonus(a: Dictionary) -> int:
	return int(round(a.full * (1.0 - (1.0 - ATK_FLOOR) * clampf(a.t / ATK_PAR, 0.0, 1.0)) / 100.0) * 100)

func _tick_atk(dt: float) -> void:
	var live: bool = boss != null and not boss.dead and not boss.dying
	var nm: String = str(boss.d.get("atk", "")) if live else ""
	if not atk.is_empty() and (nm != atk.name or boss != atk.boss): _atk_close()
	if atk.is_empty() and nm != "":
		atk = {"boss": boss, "name": nm, "t": 0.0, "full": float(boss.d.get("atk_full", 20000)), "hit": false, "out": 0.0}
	if not atk_done.is_empty():
		atk_done.t += dt
		if atk_done.t > 1.8: atk_done = {}
	if not atk.is_empty():
		atk.t += dt
		if atk.hit: atk.out += dt

func _atk_close() -> void:
	var a := atk
	atk = {}
	var clean: bool = not a.hit and a.t > 2.0
	var b := atk_bonus(a) if clean else 0
	if clean:
		b = add_score(_boss_pay(b))
		if econ != null and FV.dare_all > 0.0 and fever_on: _alt_ec(b, fv_pay(), fv_alt())      # TEST ONLY
		_ec("s_boss_attack", b)
		atk_done = {"name": a.name, "bonus": b, "t": 0.0}
		sfx.play("bio_medal2", 0.8, 0.0, 1.0, 120)
	atk_log.append([a.name, clean, b])

# a thin dark keyline all round the HUD letters: the one-sided shadow alone lost them on the pale Admiral (#17)
const HUD_KEY_W := 3
var hud                         # scripts/hud.gd: the display (Pat, Dec 23)
var front = null                # scripts/front.gd: pause, continue, stage clear and story talk over the whole window; --oldmenus = before
var old_hud := false            # --oldhud = the display before it

# a soft dark smudge behind each HUD label, stepped like the glows: over the hulls, under every enemy bullet
func _hud_backs() -> void:
	var f := ThemeDB.fallback_font
	draw_set_transform(Vector2.ZERO)
	_hud_back(6, 14, f.get_string_size(str(score), HORIZONTAL_ALIGNMENT_LEFT, -1, 10).x, 9)
	_hud_back(6, 26, 110.0, 7)
	for y in ([22, 32] if fever_on else [22, 32, 42]): _hud_back(W - 66, y, 58.0 if y == 22 else 42.0, 6)
	if boss != null and not boss.gone and not (boss.dead and not boss.dying):
		_hud_back(70, 40, f.get_string_size(str(boss.d.get("name", "")), HORIZONTAL_ALIGNMENT_LEFT, -1, 8).x, 7)
	var nm: String = str(atk_done.name) if not atk_done.is_empty() else (str(atk.name) if not atk.is_empty() and boss != null and not boss.dead else "")
	if nm != "":
		if not atk_done.is_empty(): nm = "NO HIT  " + nm
		_hud_back(70, 58, f.get_string_size(nm, HORIZONTAL_ALIGNMENT_LEFT, -1, 7).x, 6)
		var w := 44.0 if atk_done.is_empty() and atk.hit else 24.0
		_hud_back(290 - w, 58, w, 6)
	draw_set_transform(Vector2(-round(pan), 0) + draw_sk)

func _hud_back(x: float, base: float, w: float, h: float) -> void:
	for g in [4, 3, 2, 1]: draw_rect(Rect2(x - g, base - h - g + 1, w + g * 2, h + g * 2 - 1), Color(0.02, 0.02, 0.04, 0.24))

func _atk_txt(font: Font, p: Vector2, txt: String, al: int, w: float, size: int, col: Color) -> void:
	# a dark drop shadow so the quiet row still reads over a pale hull (web build's atkText)
	draw_string(font, p + Vector2(1, 1), txt, al, w, size, Color(0.02, 0.03, 0.05, col.a * 0.9))
	draw_string_outline(font, p, txt, al, w, size, HUD_KEY_W, Color(0.02, 0.03, 0.05, minf(1.0, col.a * 1.4)))
	draw_string(font, p, txt, al, w, size, col)

func _hud_txt(font: Font, p: Vector2, txt: String, size: int, col: Color) -> void:
	# HUD text with the same dark drop shadow as the attack row, so bone/white reads over a pale hull
	draw_string(font, p + Vector2(1, 1), txt, HORIZONTAL_ALIGNMENT_LEFT, -1, size, Color(0.02, 0.03, 0.05, col.a * 0.9))
	draw_string_outline(font, p, txt, HORIZONTAL_ALIGNMENT_LEFT, -1, size, HUD_KEY_W, Color(0.02, 0.03, 0.05, minf(1.0, col.a * 1.4)))
	draw_string(font, p, txt, HORIZONTAL_ALIGNMENT_LEFT, -1, size, col)

func _hud_rails() -> void:
	# Blackened Bronze corner rails behind the two HUD clusters (Dec 19 director review): contrast
	# inside the approved menu language, not a flat backing box. Hairlines only; the frame stays open.
	var dk := Color(C_BRONZE_DK, 0.85)
	var br := Color(C_BRONZE, 0.9)
	# top-left: score / ships / plates / chain
	draw_rect(Rect2(2, 2, 150, 1), dk)
	draw_rect(Rect2(2, 2, 1, 28), dk)
	draw_rect(Rect2(2, 2, 14, 2), br)
	draw_rect(Rect2(2, 2, 2, 10), br)
	# top-right: infection / gun / medal
	draw_rect(Rect2(W - 70, 2, 68, 1), dk)
	draw_rect(Rect2(W - 3, 2, 1, 44), dk)
	draw_rect(Rect2(W - 16, 2, 14, 2), br)
	draw_rect(Rect2(W - 4, 2, 2, 10), br)

# the display before Dec 23 (--oldhud)
func _draw_old_hud() -> void:
	var font := ThemeDB.fallback_font
	_hud_rails()
	_hud_txt(font, Vector2(6, 14), "%d" % score, 10, C_HUD)
	_hud_txt(font, Vector2(6, 26), ("SHIPS %d   PLATES %d   CHAIN %d" % [maxi(lives, 0), plate_count(), chain]) + ("   CONT %d" % continues if continues > 0 else ""), 8, C_HUD)
	if ship_t > 0.0:                       # the new ship: SHIPS n glows and settles
		_hud_txt(font, Vector2(6, 26), "SHIPS %d" % maxi(lives, 0), 8, C_HUD.lerp(Color8(0xb8, 0xff, 0xcf), clampf(ship_t, 0.0, 1.0) * (0.65 + 0.35 * sin(ship_t * 14.0))))
	# the state that pays (Muse review Dec 19): gun level from the plates, and what the next medal is worth
	# threshold beat (#17, Pat looks-only): crossing a third swells and brightens the wine bar for 0.4 s;
	# dropping back under one is cooler and softer. No words, no white/gold, stays below pink brightness.
	var beat := sin(PI * (1.0 - heat_beat_t / 0.4)) if heat_beat_t > 0.0 else 0.0
	var swell := (3.0 if heat_beat_up else 1.5) * beat
	var bar_col := C_WINE.lerp(Color8(196, 74, 100) if heat_beat_up else Color8(96, 84, 104), beat)
	draw_rect(Rect2(W - 66, 8 - swell * 0.5, 60, 4 + swell), Color8(40, 36, 48))
	draw_rect(Rect2(W - 66, 8 - swell * 0.5, 60.0 * heat, 4 + swell), bar_col)
	for k in [1, 2]: draw_rect(Rect2(W - 66 + 20 * k, 7 - swell * 0.5, 1, 6 + swell), Color(C_HUD, 0.6 + 0.4 * beat))   # thirds, so the climb reads
	_hud_txt(font, Vector2(W - 66, 22), "FEVER  x%.1f" % (fever_mult() if fever_on else heat_score()), 7, C_HUD)
	_draw_wisps()
	_hud_txt(font, Vector2(W - 66, 32), "GUN LV %d" % weapons.tier(), 7, Color(C_HUD, 0.8))
	if not fever_on: _hud_txt(font, Vector2(W - 66, 42), "MEDAL %d" % pickups.BUD_V[medal_lv], 7, Color(C_GOLD, 0.8))
	_look_name(1.0)
	if boss != null and not boss.gone and not boss.d.get("bare", false) and not (boss.dead and not boss.dying):
		# boss bar: health under the name
		_hud_txt(font, Vector2(70, 40), str(boss.d.get("name", "")), 8, C_HUD)
		draw_rect(Rect2(69, 43, 222, 7 if boss_bonus_frac() > 0.0 else 5), Color(0.02, 0.03, 0.05, 0.9))
		draw_rect(Rect2(70, 44, 220, 3), Color8(40, 36, 48))
		draw_rect(Rect2(70, 44, round(220.0 * clampf(boss.d.get("bar", 0.0), 0.0, 1.0)), 3), C_WINE)
		var bf := boss_bonus_frac()
		if bf > 0.0: draw_rect(Rect2(70, 48, round(220.0 * bf), 1), Color(C_GOLD, 0.85))
	_draw_atk()

func _draw_atk() -> void:
	if boss != null and boss.d.get("bare", false): return
	var font := ThemeDB.fallback_font
	var y := 58.0
	if not atk_done.is_empty():
		var d := atk_done
		var al := clampf(minf(d.t * 8.0, (1.8 - d.t) * 4.0), 0.0, 1.0)
		var hot: bool = d.t < 0.3 and int(d.t * 20.0) % 2 == 0
		var col := Color(Color(1.0, 0.96, 0.85) if hot else C_GOLD, al)
		_atk_txt(font, Vector2(70, y), "NO HIT  " + str(d.name), HORIZONTAL_ALIGNMENT_LEFT, -1, 7, col)
		_atk_txt(font, Vector2(70, y), "+" + str(d.bonus), HORIZONTAL_ALIGNMENT_RIGHT, 220, 8, col)
		return
	if atk.is_empty() or boss == null or boss.dead: return
	var flick: bool = atk.t < 0.6 and int(atk.t * 20.0) % 2 == 1
	var nc := Color(C_HUD, 0.75) if atk.hit else (Color(1.0, 0.96, 0.85) if flick else Color(C_GOLD, 0.9))
	_atk_txt(font, Vector2(70, y), str(atk.name), HORIZONTAL_ALIGNMENT_LEFT, -1, 7, nc)
	if atk.hit:
		var w := font.get_string_size(str(atk.name), HORIZONTAL_ALIGNMENT_LEFT, -1, 7).x
		if not (atk.out < 1.2 and int(atk.out * 8.0) % 2 == 1):
			_atk_txt(font, Vector2(70, y), "BONUS LOST", HORIZONTAL_ALIGNMENT_RIGHT, 220, 7, Color(1.0, 0.56, 0.6, 0.9))
	else:
		_atk_txt(font, Vector2(70, y), str(atk_bonus(atk)), HORIZONTAL_ALIGNMENT_RIGHT, 220, 7, Color(1.0, 0.91, 0.66, 0.85))

func _tick_bolts(dt: float) -> void:
	weapons.tick_bolts(dt)

func damage(f: Foe, d: float) -> void:
	if f.invuln or f.dying: return
	if FV.stall > 0.0 and boss != null and (f == boss or f.parent != null): d /= FV.stall      # TEST ONLY: a player who drags a boss out
	f.hp -= d
	if t - f.hit_t >= HIT_GAP: f.hit_t = t      # steady fire blinks it; it never stays lit
	if f.hp <= 0.0 and not f.dead:
		f.dead = true
		if f.on_die.is_valid(): f.on_die.call(f)
		if not f.on_die.is_valid():
			# its blast grows with its health: popcorn pops small, an elite like the Warden goes up big
			# (bosses and their parts stage their own blasts in on_die). explode() plays the big blast's sound
			var k := clampf(0.55 + sqrt(f.hp0) * 0.12, 0.55, 2.4)
			vfx.dying = f
			explode(f.x, f.y, k)
			vfx.dying = null
			if not blasts.on or blasts.skips(f): chips(f.x, f.y, int(3 + 5 * k), 110.0 + 60.0 * k)
			if k < 1.2 and (blasts.skips(f) or not blasts.sounds()): sfx.play("sx_small_kill", 0.85, 0.08, 1.0, 40)
		stats.kills += 1
		if f.big and not f.cache and f != boss and not blasts.skips(f) and not blasts.builds(f): hold("part" if f.parent != null else "big")
		if show != null: show.killed(f)
		var dist := Vector2(f.x, f.y).distance_to(pos)
		var pb: float = weapons.pb(dist)   # SHEAR's close kills pay more and reach further
		var paid := add_score(f.value * pb * chain_mult() * _hv_mult(f))
		_ec("s_kill_throw" if _hv != null else "s_kill_gun", paid)
		if econ != null and fever_on and _hv == null: _alt_ec(paid, _ord_m(), _ord_m(true))      # TEST ONLY: the release A/B's other arm
		var bk: float = minf(_medal_cap(), _hv.sick) if fever_on and _hv != null else 1.0      # a gun kill's medals bank at x1
		var bka := -1.0                                        # TEST ONLY: the same medals' worth in the release A/B's other arm
		if FV.dare_all > 0.0 and fever_on: bk = fv_pay(); bka = fv_alt()      # dare_all: a kill's medals at the kill's own worth
		if f == boss: boss_kill_m = fv_pay(); boss_kill_alt = fv_alt()
		if _hv != null:
			var plain: float = paid / _hv_mult(f)
			var part_of: bool = f == boss or (boss != null and f.parent != null)
			for c in [16, 8, 4]: _hv["k%d" % c] += plain * (1.0 if part_of else float(mini(c, 1 << mini(_hv.n, 8))))
			_hv_kill(f, paid)
		else:
			var full: int = paid + (int(FV.medal_pay) * _buds_of(f) if fever_on and f != boss else 0)
			if f.big or f == boss or paid >= 500:
				# Fever: a pack shot down together is one number that grows, not a pile of them
				if fever_on and kill_pop != null and popups.has(kill_pop) and t - kill_at < 0.35 and Vector2(f.x, f.y).distance_to(kill_p) < 70.0:
					kill_sum += full
					kill_pop[2] = str(kill_sum)
					kill_pop[4] = 0.0
				else:
					popup(f.x - 40.0, f.y - 6.0, str(full), C_GOLD if full > paid else C_BONE)
					kill_pop = popups[-1]
					kill_sum = full
				kill_at = t
				kill_p = Vector2(f.x, f.y)
		if f.form != null:
			f.form.k += 1
			if f.form.k >= f.form.n:
				var wp := add_score(f.form.n * f.form.per * chain_mult()) if not fever_on else 0   # the whole formation fell: wipe bonus
				stats.wipes += 1
				var wn := mini(6, 2 + (int(f.form.n) >> 1))
				if fever_on and _hv != null: _hv.paid += wp      # the throw's number counts the wipe it made
				if fever_on: wp += pickups.bank_medals(wn, bk, bka)
				else: drop_medals(f.x, f.y, wn)   # and it pays its medals
				if not fever_on: popup(f.x - 40.0, f.y - 16.0, "WIPE " + str(wp), C_GOLD)
		if f != boss:   # a boss sheds its 22 when it finally comes apart (its family file)
			var nb := _buds_of(f)
			if fever_on: pickups.bank_medals(nb, bk, bka)
			else: drop_medals(f.x, f.y, nb, f.bud_spd if f.bud_spd > 0.0 else 110.0)
		if not fever_on: heat = minf(1.0, heat + 0.002)
		# point blank drops slow pink seeds to graft
		var drops := 3 if dist < 48.0 else (2 if dist < 80.0 else 0)
		for i in drops:
			var a := -PI / 2 + (i - (drops - 1) / 2.0) * 0.5
			fire(f.x, f.y, a + PI, 60.0, false, 0)
		if f.dead and f.after_die.is_valid(): f.after_die.call(f)

var kill_pop = null
var kill_sum := 0
var kill_at := -9.0
var kill_p := Vector2.ZERO

# how many medals a kill is worth (a boss sheds its own when it comes apart)
func _buds_of(f: Foe) -> int:
	if (show != null and not f.big) or f.d.get("nodrop", false): return 0      # the showpiece keeps its screen clean
	if f.buds >= 0: return f.buds
	# formation popcorn drops none of its own (the wipe pays); a boss part 6, a heavy 4, a loner 1
	return 0 if f.form != null and not f.big else (6 if f.big and f.parent != null else (4 if f.big else 1))

var sim_n := 0
func _tick_shots(dt: float) -> void:
	sim_n += 1
	var keep: Array[Shot] = []
	var hit_player := false
	var pops: Array[Shot] = []
	# most of a storm is plain bullets flying straight, far from the ship: they only move (Pat, Dec 23: "getting some slowdown").
	# FAR is past the reach of every ring, plate and hull; PEARL's drones meet red darts anywhere, so with them red goes the long way
	var px: float = pos.x
	var py: float = pos.y
	var pearl: bool = weapons.idx == 4
	for b in shots:
		if b.fig == null and b.wait <= 0.0 and b.acc == 0.0 and b.life > dt and b.go_t <= 0.0 and b.av == 0.0 and b.pop <= 0.0 and not (b.red and pearl):
			var nx: float = b.x + b.vx * dt
			var ny: float = b.y + b.vy * dt
			var ddx: float = nx - px
			var ddy: float = ny - py
			if ddx * ddx + ddy * ddy > 8100.0 and not b.inside and (b.dmin > 1e8 or fever_on):
				b.age += dt
				b.x = nx
				b.y = ny
				b.life -= dt
				if nx > -PAN - 30.0 and nx < W + PAN + 30.0 and ny > -60.0 and ny < H + 40.0: keep.append(b)
				continue
		if b.wait > 0.0 and b.fig == null:
			b.wait -= dt
			b.x += b.vx * dt * 0.15
			b.y += b.vy * dt * 0.15
			keep.append(b)
			continue
		b.age += dt
		if b.fig != null:
			var F: Dictionary = b.fig
			if F.at != sim_n:                  # the first of its bullets moves the whole figure
				F.at = sim_n
				F.step.call(F, dt)
			var nx: float = F.x + cos(b.fa + F.rot) * b.fr * F.k
			var ny: float = F.y + sin(b.fa + F.rot) * b.fr * F.k
			if dt > 0.00001:
				b.vx = (nx - b.x) / dt
				b.vy = (ny - b.y) / dt
			b.x = nx
			b.y = ny
			b.face = b.ff + F.rot
		else:
			if b.acc != 0.0 or b.go_t > 0.0 or b.av != 0.0:
				var sp := Vector2(b.vx, b.vy).length()
				var a := atan2(b.vy, b.vx) if sp > 0.01 else PI / 2.0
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
			if b.ext < 20 and (b.vx != 0.0 or b.vy != 0.0):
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
			if weapons.drone_hit(b):   # a flying PEARL drone takes the dart and loses a plate
				if FV.get("one_red_price", 0.0) > 0.0: _cut(b, 2)      # cleanup (Dec 28): a red costs every gun the same 3 plates
				if FV.dare > 0.0: _dare_cut()      # and with the Dare that red costs its step too, as any other cut does
				continue
			# a red dart breaks the first plate it touches
			for ri in (3 if d < 90.0 else 0):
				for si in RING_N[ri]:
					var g = rings[ri][si]
					if g == null or g.fly > 0.0: continue
					if slot_pos(ri, si).distance_to(Vector2(b.x, b.y)) < PLATE_HIT_R + b.r * 0.5:
						var cut_n := _red_cut()      # counted on the shell it hit, before the first plate goes
						var _pc := plate_count()
						break_plate(ri, si)
						if fever_on: _cut(b, cut_n - 1)
						_dare_cut()
						_ec("red_cuts"); _ec("red_cut_plates", _pc - plate_count())
						used = true
						break
				if used: break
			if used: continue
			if d < graze_r():
				if not b.inside and not fever_on: graze_flash = 1.0
				b.inside = true
				if fever_on:
					scrape.red(b, d, dt)
					var near: float = d - (b.r * 0.55 + 1.6)      # to the kill, so a big red is shaved at its rim
					if near < RED_SHAVE and inv > 0.0: b.burnt = true      # no pay for what could not have hurt you
					if d < b.dmin: b.dmin = d
					elif not b.burnt and d >= b.dmin + 0.5 and b.dmin - (b.r * 0.55 + 1.6) < RED_SHAVE: _red_shave(b)
			elif b.inside:
				b.inside = false
				if fever_on and b.paid:
					keep.append(b)
					continue
				b.paid = true
				stats.red_grazes += 1
				if not fever_on: sfx.play("sx_graze", 0.4, 0.03, pow(2.0, minf(streak, 7) / 12.0), 45)      # in Fever red has its own sound, see scrape.gd
				if not fever_on: add_score(15.0 * chain_mult() * streak_mult())
				bump_streak()
		else:
			# a pink seed grafts at its closest pass inside the ring: the first step it moves 0.5 farther out
			# the ring you see is the ring that catches: it opens while you ride a stroke (until Dec 22 6:45 PM only the drawing did)
			var gr := graze_r()
			if b.inside:                  # a sated shell has had its graze from this one
				keep.append(b)
				continue
			if d < gr and b.dmin >= gr: graze_flash = 1.0
			if fever_on and d < gr and plate_count() < 36: scrape.bullet(b, d, dt)
			if d < b.dmin: b.dmin = d
			elif b.dmin < gr and d >= b.dmin + 0.5 and (not fever_on or d < gr + 20.0):      # Fever: the ring opens after a throw, and must not reach back for what already went by
				var close: bool = fever_on and b.dmin < SHAVE_R
				shaving = close                    # a close shave is its own ring and knock, not a graft with something on top
				var _pc := plate_count()
				if add_plate(b.x, b.y):
					if stage != null and stage.course != null: stage.course.on_graft(b)
					if fever_on:
						var got := 1
						if close and FV.shave_n > 1 and add_plate(b.x, b.y, false): got += 1
						if b.look in [40, 41]:      # Pat's idea, Dec 23: a big bullet grafts 2 plates, a giant 3
							for z in b.look - 39:
								if add_plate(b.x, b.y, false): got += 1
						var _h0 := heat
						_fever_graft(b.x, b.y, close, true, got)
						if econ != null: _ec("grafts"); _ec("shaves", 1.0 if close else 0.0); _ec("big40", 1.0 if b.look == 40 else 0.0); _ec("giant41", 1.0 if b.look == 41 else 0.0); _ec("graft_plates", plate_count() - _pc); _ec("heat_graft", heat - _h0)
					shaving = false
					continue
				shaving = false
				var _h1 := heat
				if fever_on: _fever_graft(b.x, b.y, b.dmin < SHAVE_R, false, 0)
				# Pat, Dec 28 2:58 PM "write that down for the next test": past x6 the number climbs by grazing. A graze on a full shell is a
				# plate's worth of the Dare (a close shave two), so grazing a second shell's worth takes x6 to x12. The bullet flies on
				if fever_on and FV.dare > 0.0 and FV.get("dare_graze", 0.0) > 0.0 and plate_count() >= 36:
					_dare_add((2.0 if b.dmin < SHAVE_R else 1.0) * FV.dare_max / 36.0); _ec("dare_grazes")
					if FV.get("graze_counts", 0.0) > 0.0: stats.grafts += 1      # cleanup (Dec 28): a graze is a graft for the grade, full or not
				if econ != null: _ec("full_grazes"); _ec("heat_leak", heat - _h1); _ec("heat_leak_graze", heat - _h1)
				# a full shell still drinks the seed (HTML 06g-buzz.js, Pat Dec 2 / Dec 20 note55): it's gone, a gold
				# glint streaks into the heart, and it pays a buzz that climbs 60 a time up to 600 while you keep at it
				weapons.on_graft(b.x, b.y)
				buzz(b.x, b.y)
				if fever_on:
					b.inside = true
					keep.append(b)
				continue
		keep.append(b)
	for b in keep: b.seen = sim_n
	shots = keep
	for b in pops:
		if b.on_pop.is_valid(): b.on_pop.call(b)
	if hit_player:
		death_by = "shot"
		kill_player()

# test only (--routedump): one line per step while a named attack runs, every lethal circle and beam with its kill
# radius as the collision code above measures it (bullet r*0.55+1.6, beam 0.65w+1.6, touching foe box r+2), so a
# reachability check outside the game can ask whether any path at the ship's real speeds survives it
func _route_dump() -> void:
	if atk.is_empty() or not alive: return
	var o := PackedStringArray(["T %.4f %s|%.1f %.1f|%d" % [t, atk.name, pos.x, pos.y, 1 if focus else 0]])
	for b in shots:
		o.append("b %.1f %.1f %.2f" % [b.x, b.y, b.r * 0.55 + 1.6])
	for h in lasers:
		if h.t < h.warn or h.t >= h.warn + h.burn or h.src.dead or h.src.gone: continue
		var e := beam_ends(h)
		o.append("l %.1f %.1f %.1f %.1f %.2f" % [e[0].x, e[0].y, e[1].x, e[1].y, h.w * 0.65 + 1.6])
	for f in foes:
		if f.dead or not f.touch or f.y <= -20.0: continue
		for bx in f.boxes:
			o.append("f %.1f %.1f %.1f" % [f.x + bx.x, f.y + bx.y, bx.z + 2.0])
	route_f.store_line(" ;".join(o))

# PLATES COME HOME (Dec 22: two of the overnight panel, working apart, asked for the same thing). A plate that kills turns round and
# snaps back on, with its sickness and its note, so a throw into a crowd leaves you armed and riding on, and a throw into nothing leaves
# you bare. Only from a sick throw, at most a share of it; a big thing broken sends more. The empty 11 s after a throw were the hangover
# how many more of a throw's plates may still return: a share of what was thrown, the sicker the more
func _back_room(hv) -> int:
	return int(hv.plates * FV.back * hv.h + 0.0001) - int(hv.get("home", 0))      # rounded down: one tapped plate must never pay for itself

func _send_home(s: Shard, f: Foe) -> void:
	if s.hv == null: return
	var room: int = _back_room(s.hv)
	var n: int = mini(room, 1 if not f.big else 3)
	if n <= 0: return
	var a0 := atan2(s.vy, s.vx)
	s.hv["home"] = int(s.hv.get("home", 0)) + n
	for i in n:
		var b := s if i == 0 else Shard.new()
		b.x = s.x
		b.y = s.y
		b.home = true
		b.t = -0.05 * i
		b.life = 6.0
		var a: float = a0 + (i - (n - 1) / 2.0) * 0.9
		b.vx = cos(a) * 190.0
		b.vy = sin(a) * 190.0
		if i > 0: homing.append(b)
	if s.hv != null:
		s.hv.left -= 1
		if s.hv.left == 0: _hv_done(s.hv)
	s.hv = null

var homing: Array[Shard] = []
func _plate_home(s: Shard, dt: float) -> bool:
	if not alive or not victory.is_empty(): return false
	if s.t < 0.0: return true      # the second and third of a bunch set off a beat behind the first
	var dx := pos.x - s.x
	var dy := pos.y - s.y
	var d := maxf(1.0, sqrt(dx * dx + dy * dy))
	if s.t > 0.12:
		var acc := 1100.0 + 2600.0 * minf(1.0, s.t * 1.4)
		s.vx = (s.vx + dx / d * acc * dt) * (1.0 - dt * 4.0)
		s.vy = (s.vy + dy / d * acc * dt) * (1.0 - dt * 4.0)
	s.x += s.vx * dt
	s.y += s.vy * dt
	if d > 20.0: return s.life > 0.0
	if add_plate(s.x, s.y, false):
		var _hh := heat
		_graft_heat(1)
		_ec("home_plates"); _ec("heat_home", heat - _hh)
		stats["came_home"] = int(stats.get("came_home", 0)) + 1
	else: buzz(s.x, s.y)      # no slot left: worth what any graft on a full shell is
	return false

func _tick_shards(dt: float) -> void:
	var keep: Array[Shard] = []
	for s in shards:
		s.t += dt
		s.life -= dt
		if s.home:
			if _plate_home(s, dt): keep.append(s)
			continue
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
				_hv = s.hv
				if f.hit_at.is_valid(): f.hit_at.call(f, s.x, s.y, s.dmg)
				var dm: float = s.dmg
				if fever_on and boss != null and (boss.d.get("name", "") in ["OSSUARY", "THE PALE ADMIRAL"] or stage.course != null) and (f == boss or f.parent != null) and s.hv != null:
					var took: Dictionary = s.hv.get_or_add("took", {})
					dm = clampf(FV.skip * f.hp0 - float(took.get(f, 0.0)), 0.0, dm)
					took[f] = float(took.get(f, 0.0)) + dm
					if dm <= 0.0:      # the rest ring off its armour, seen and heard; they still clear the room
						sfx.play("sx_armor_deflect", 0.5, 0.05, 0.9, 60)
						spark(s.x, s.y, 5, C_BONE, 150.0)
				var stood: bool = not f.dying      # a boss does not die, it starts to come apart: that plate comes home too
				damage(f, dm)
				_hv = null
				splash(s.x, s.y, s.vx, s.vy, SPLASH_CYAN, true)
				hit = true
				if fever_on and (f.dead or (stood and f.dying)): _send_home(s, f)
				break
		if s.home: keep.append(s)
		elif not hit and s.life > 0.0 and s.y > -40.0 and s.y < H + 40.0: keep.append(s)
		elif s.hv != null:
			s.hv.left -= 1
			if s.hv.left == 0: _hv_done(s.hv)
	keep.append_array(homing)
	homing.clear()
	shards = keep

# ---------------------------------------------------------------- enemy bullets

func fire(x: float, y: float, a: float, spd: float, red: bool, look: int = -1) -> Shot:
	# look: 0 seed, 1 rice, 2 orb, 3 thorn, 11 lance (red darts are thorns, or the Admiral's lance); -1 picks by speed
	if shots.size() >= BULLET_CAP:
		cap_shots += 1
		return null
	if tide_k < 0.2: return null           # nothing is fired into a turned tide
	if fire_hold > 0.0 and not _rec_firing: return null   # the boss's next volley is the recovery phrase instead (B4)
	var b := Shot.new()
	var s := spd * (1.0 + (0.28 if not fever_on else float(FV.speed)) * heat + dare_spd())
	b.x = x
	b.y = y
	b.vx = cos(a) * s
	b.vy = sin(a) * s
	b.red = red and not (fever_on and FV.get("one_mercy", 0.0) > 0.0 and mercy_t > 0.0)      # one window: no red is fired while you blink
	if shot_f != null and boss != null:
		var bo := Vector2(x - boss.x, y - boss.y)
		var dbg: Callable = boss.d.get("dbg", Callable())
		shot_f.store_line("%.3f,%s,%.1f,%.1f,%.1f,%.0f,%d,%.1f,%.1f,%s" % [t, str(boss.d.get("name", "")), bo.x, bo.y, rad_to_deg(wrapf(a - PI / 2.0, -PI, PI)), spd, int(red), pos.x - x, pos.y - y, dbg.call() if dbg.is_valid() else ""])
		shot_marks.append([bo, a, t])
	elif shot_f != null:   # no boss up: a Split Shell's own shots, in its 130 x 98 art px
		for f in foes:
			if f.key == "bio_r5" and f.d.has("brk") and absf(x - f.x) < 90.0 and absf(y - f.y) < 60.0:
				shot_f.store_line("%.3f,SHELL%d,%.1f,%.1f,%.1f,%.0f,%d,%.2f,%.0f,%s%s" % [t, f.get_instance_id() % 100000, x - f.x + 65.0, y - f.y + 49.0, rad_to_deg(wrapf(a - PI / 2.0, -PI, PI)), spd, int(red), f.tt, round(f.d.get("op", 0.0) * 18.0), "l" if f.d.brk.L else "L", "r" if f.d.brk.R else "R"])
				break
	b.p0 = rng.randf() * 8.0
	b.seen = sim_n + 1
	if red:
		b.r = 3.2
		b.look = look if look in [11, 30] else 3   # 11: the Admiral's long red spear
	elif look >= 0:
		b.look = look
	else:
		b.look = 1 if spd >= 150.0 else (2 if spd <= 76.0 else 0)
	if fever_on and alive and s > 1.0:
		# one volley shares one wait, so a fan or a spear fired at point blank keeps its shape
		var q := Vector2(x, y)
		if pb_n != sim_n or q.distance_squared_to(pb_p) > 1600.0:
			pb_n = sim_n
			pb_p = q
			pb_w = clampf(FV.fair - maxf(0.0, q.distance_to(pos) - 6.0) / s, 0.0, FV.fair)
		b.wait = pb_w
	shots.append(b)
	return b

var pb_n := -1
var pb_p := Vector2.ZERO
var pb_w := 0.0

func clear_shots() -> void:
	# bullets clear only under a full white flash; each wiped bullet turns into a gold coin that hangs a moment,
	# then streams into the ship and pays by the chain (the HTML gold cancel). Player death uses shots.clear().
	var v := int(round(50.0 * chain_mult())) if FV.get("flash_coin_pay", 1.0) > 0.0 else 0      # Pat, Dec 28: flash coins are for show, as a throw's are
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

# ---------------------------------------------------------------- pickups (scripts/pickups.gd, HO-09)
const COIN_CAP := 600
func drop_core(x: float, y: float) -> void: pickups.drop_core(x, y)
func drop_medals(x: float, y: float, n: int, spd: float = 110.0) -> void: pickups.drop_medals(x, y, n, spd)
func medal_tier(lv: int) -> int: return pickups.medal_tier(lv)
func _tick_coins(dt: float) -> void: pickups._tick_coins(dt)
func _draw_coins() -> void: pickups._draw_coins()
func _tick_cores(dt: float) -> void: pickups._tick_cores(dt)
func _draw_cores() -> void: pickups._draw_cores()
func _tick_medals(dt: float) -> void: pickups._tick_medals(dt)
func _draw_medals() -> void: pickups._draw_medals()


var fxr := RandomNumberGenerator.new()   # effects only, so a splash never moves the gameplay dice
const SPLASH_CYAN := [Color8(234, 252, 255), Color8(155, 233, 255), Color8(63, 210, 255), Color8(43, 214, 232), Color8(15, 111, 148)]

# ---------------------------------------------------------------- effects (scripts/vfx.gd, HO-09)
# one-line forwards so every caller keeps its old name
const SMOKE := Color8(58, 48, 54)        # also vfx.gd SMOKE (the ship's own exhaust smoke uses it here)
func husk(key: String, x: float, y: float, vx: float, vy: float, life: float) -> void: vfx.husk(key, x, y, vx, vy, life)
func part(x: float, y: float, vx: float, vy: float, life: float, size: float, kind: String, col: Color) -> void: vfx.part(x, y, vx, vy, life, size, kind, col)
func splash(x: float, y: float, vx: float, vy: float, ramp: Array, big: bool) -> void:
	vfx.splash(x, y, vx, vy, ramp, big)
	# note 24 light proof: where your shots land, they light the hull for a moment in the shot's own colour
	if menus.hit_light and hit_lights.size() < 12: hit_lights.append([x, y, t, ramp[1], big])
func _part_r(x: float, y: float, vx: float, vy: float, life: float, size: float, kind: String, ramp: Array): return vfx._part_r(x, y, vx, vy, life, size, kind, ramp)
func spark(x: float, y: float, n: int, col: Color, spd: float) -> void: vfx.spark(x, y, n, col, spd)
func smoke(x: float, y: float, col: Color = SMOKE) -> void: vfx.smoke(x, y, col)
func chips(x: float, y: float, n: int, spd: float) -> void: vfx.chips(x, y, n, spd)
func blast_sprite(x: float, y: float, k: float, wait: float = 0.0) -> void: vfx.blast_sprite(x, y, k, wait)
func explode(x: float, y: float, k: float = 1.0) -> void: vfx.explode(x, y, k)
func death_ring(x: float, y: float) -> void: vfx.death_ring(x, y)
func crit_sparks(x: float, y: float, dt: float) -> void: vfx.crit_sparks(x, y, dt)
func _tick_parts(dt: float) -> void:
	vfx._tick_parts(dt)
	if blasts != null: blasts.tick(dt)
func _draw_parts() -> void: vfx._draw_parts()
func _draw_rings() -> void: vfx._draw_rings()

func _dot(x: float, y: float, sz: float, col: Color) -> void:
	var h := floorf(sz / 2.0)
	draw_rect(Rect2(round(x) - h, round(y) - h, sz, sz), col)

func aim(x: float, y: float) -> float:
	return atan2(pos.y - y, pos.x - x)

const LASER_EVERY := 0.48
const SAP_BAND := 13.0

func laser(src, ox: float, oy: float, a: float, av: float, warn: float, burn: float, w: float, red: bool) -> Laser:
	var h := Laser.new()
	h.src = src; h.ox = ox; h.oy = oy; h.a = a; h.av = av; h.warn = warn; h.burn = burn; h.w = w; h.red = red
	if fire_hold > 0.0 and not _rec_firing: return h   # beams hold fire through the recovery phrase too, like fire()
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
			# a beam kills at its bright band plus the heart's pad (0.65w + 1.6, like bullets' r*0.55 + 1.6), not at
			# w + 1.5, which sat outside even its faint glow (Pat's note Dec 19 17:27: hit "well within the middle")
			if d < h.w * 0.65 + 1.6 and inv <= 0.0:
				death_by = "beam"
				kill_player()
			elif not h.red and d < h.w + SAP_BAND and n != e[0] and n != e[1]:
				# riding the pink edge: one plate off the beam every 0.48 s
				h.skim = true
				h.skim_p = n
				if fever_on and plate_count() < 36:
					var burn_r: float = h.w * 0.65 + 1.6
					scrape.beam(n, Vector2.from_angle(h.a), clampf(1.0 - (d - burn_r) / (h.w + SAP_BAND - burn_r), 0.0, 1.0), dt)
				h.sap_t -= dt
				if h.sap_t <= 0.0:
					h.sap_t = LASER_EVERY
					var _h2 := heat
					if fever_on and FV.per_plate == 0.0: _fever_graft(n.x, n.y, false)      # today: the edge is paid before it is known to give a plate
					var took := add_plate(n.x, n.y)
					if took and fever_on and FV.per_plate > 0.0: _fever_graft(n.x, n.y, false, true, 1)
					if econ != null: _ec("laser_plates" if took else "laser_full"); _ec("heat_laser" if took else "heat_leak", heat - _h2); _ec("heat_leak_laser", 0.0 if took else heat - _h2)
					if not took and fever_on and FV.dare > 0.0 and FV.get("dare_graze", 0.0) > 0.0 and FV.get("core_climb", 0.0) > 0.0 and plate_count() >= 36:
						_dare_add(FV.dare_max / 36.0)      # cleanup (Dec 28): a pink beam's edge on a full shell climbs as a graze does
					if not took:
						if not fever_on: add_score(10.0 * chain_mult() * streak_mult())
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
	var b := Bolt.new()
	b.fk = focus
	return b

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
	if pulse: print("FOE t=%.1f key=%s hp=%.0f in=%s" % [t, key, hp, String(stage.section).replace(" ", "_") if stage != null else "-"])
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
		var was := Vector2(f.x, f.y)
		f.upd.call(f, dt)
		var went := Vector2(f.x, f.y) - was
		if dt > 0.0 and went.length() < 600.0 * dt: f.vel = f.vel.lerp(went / dt, 0.35)      # a jump into place is not speed
		# body contact with the heart kills; supply pods are flown over
		if alive and inv <= 0.0 and enter_t <= 0.0 and f.touch and f.y > -20.0 and hits(f, pos.x, pos.y, 2.0):
			death_by = "hull_" + f.key
			kill_player()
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

# the hang (Pat, Dec 22 8:06 AM: "I like how the bullets paused ... and hung in the air", 8:09: at rarer moments): enemy
# fire slows almost to a stop while the song pulls back. Placed by hand on a big moment of the fight, never on the song's
# clock. Any throw ends it at once and brings the song back with it; left alone it lets go by itself. Pays nothing.
var hang_t := 0.0
var hang_k := 1.0
const HANG_SLOW := 0.06

var tide_k := 1.0                      # a new stage's clock for the bullets: below 0 they slide back the way they came (courses/ebb.gd)
func shot_speed() -> float:
	return show.shot_k if show != null else hang_k * tide_k

# the white hit flash (Pat note16) is on every enemy, on the part that was hit (Pat, Dec 22 1:14 PM). Ships with parts
# (Split Shell, Gunship, Ossuary) set foe_mod part by part. Not the Warden or the Admiral: both are being replaced
const HIT_GAP := 0.15                  # from one flash to the next: two frames lit, then a rest at its own colours (Pat, Dec 22 2:57 PM)
var foe_mod := Color.WHITE
var white_k := Color.WHITE            # an enemy dying white-hot is drawn through this (blasts.gd)
var blasts = null                     # the random explosions
var slice := FileAccess.file_exists("res://data/slice.txt")      # a short test build: the run ends with the Ossuary
func hit_mod(f, soft: bool = false) -> Color:
	if white_k != Color.WHITE: return Color.WHITE
	if f == null or t - f.hit_t >= 0.035: return Color.WHITE
	return Color(1.28, 1.26, 1.24) if soft else Color(1.7, 1.65, 1.6)

var hang_cb: Callable                 # the encounter that owns this hang hears how it ended (thrown or let go)

var hang_step: Callable               # what the air does while it hangs: called every step with the seconds since it began
var hang_len := 0.0

func hang(secs: float, done: Callable = Callable(), step: Callable = Callable()) -> void:
	if show != null or not alive:
		if done.is_valid(): done.call(false)
		return
	hang_t = secs
	hang_len = secs
	hang_cb = done
	hang_step = step
	if mode == "bot": print("HIGH ORBIT HANG t=%.1f shots=%d plates=%d" % [t, shots.size(), plate_count()])

func hang_end(thrown: bool) -> void:
	hang_t = 0.0
	if thrown: hang_k = 1.0
	if thrown and sfx != null: sfx.drop()
	var cb := hang_cb
	hang_cb = Callable()
	hang_step = Callable()
	if cb.is_valid(): cb.call(thrown)

func _tick_hang(dt: float) -> void:
	if hang_t > 0.0:
		hang_t -= dt
		if hang_step.is_valid(): hang_step.call(hang_len - hang_t, dt)
		if hang_t <= 0.0 or not alive: hang_end(false)
	hang_k = move_toward(hang_k, HANG_SLOW if hang_t > 0.0 else 1.0, dt * 3.5)

var areas = null                       # colour and light by area (scripts/areas.gd)
var show = null                        # the showpiece (scripts/showpiece.gd): SHOWPIECE on the title, or --show
func start_show() -> void:
	show = preload("res://scripts/showpiece.gd").new(self)
	show.start()

var death_by := ""
var shots_at_death: Array = []         # for the playtest diary
var pilot = null                       # --pilot[=skill]: flies like a person (scripts/pilot.gd); null = the check bot
func _bot_input() -> void:
	if pilot != null:
		pilot.drive(STEP)
		return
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
	if bot_close and tgt != null: home.y = clampf(tgt.y + 115.0, 200.0, 600.0)   # test: sit in sword reach
	if bot_park: home = Vector2(180.0, 560.0)   # test: parked at the bottom centre, never aiming (SEEKER camping check)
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

# THE ECONOMY TRIAL's switches (Muse's audit, Dec 27), each shown doing what it says, then all put back as they were
func _econ_trial() -> void:
	var fv0 := FV.duplicate()
	var ph: float = FV.plate_heat
	var shell := func(n: int, h: float) -> void:
		_reset()
		for i in n: add_plate(pos.x - 30.0, pos.y)
		for i in 60: sim(STEP)
		heat = h
	# per_plate: a full shell's graze brings nothing (today it brings a graft's worth), an edge graft one plate's worth, a close shave two
	var full := []
	for on in [0.0, 1.0]:
		FV.per_plate = on
		shell.call(36, 0.3)
		fire(pos.x + 12.0, pos.y - 60.0, PI / 2.0, 200.0, false, 0)
		for i in 80: sim(STEP)
		full.append(snappedf(heat - 0.3, 0.0001))
	_check("trial per_plate: a graze on a full shell makes no one sicker (%s)" % [full], full[0] == snappedf(FV.graft, 0.0001) and full[1] == 0.0)
	var heats := []
	for off in [12.0, 7.0]:
		_reset(); fire(pos.x + off, pos.y - 60.0, PI / 2.0, 200.0, false, 0)
		for i in 80: sim(STEP)
		heats.append([snappedf(heat, 0.0001), plate_count()])
	_check("trial per_plate: sickness by the plate, an edge graft one, a close shave two (%s)" % [heats],
		heats == [[snappedf(ph, 0.0001), 1], [snappedf(2.0 * ph, 0.0001), 2]])
	shell.call(10, 0.5); release(true)
	_check("trial per_plate: a throw cures at the same rate", absf(heat - (0.5 - 10.0 * ph)) < 0.0001)
	var cores := []
	for k in [1.0, 0.5, 0.0]:
		FV.core_heat = k
		_reset(); pickups._catch_core({"x": pos.x, "y": pos.y - 20.0})
		cores.append([plate_count(), snappedf(heat, 0.0001)])
	_check("trial core_heat: a core's 12 plates bring all, half or none of their sickness (%s)" % [cores],
		cores == [[12, snappedf(12.0 * ph, 0.0001)], [12, snappedf(6.0 * ph, 0.0001)], [12, 0.0]])
	FV = fv0.duplicate()
	_reset(); pickups._catch_core({"x": pos.x, "y": pos.y - 20.0})
	_check("trial off: a core brings no sickness, as today", plate_count() == 12 and heat == 0.0)
	# passive_cap: at full Fever a gun kill pays x2 and a medal banks x2; a throw's kill keeps all six
	_reset(); heat = 1.0; _hv = null
	var m0 := [_hv_mult(null), _medal_cap()]
	FV.passive_cap = 2.0
	var m1 := [_hv_mult(null), _medal_cap()]
	_hv = _hv_new(0); var m2 := _hv_mult(null); _hv = null
	_check("trial passive_cap: gun kills and medals x2 at most, a throw x6 (%s %s %.1f)" % [m0, m1, m2], m0 == [FV.top, 3.0] and m1 == [2.0, 2.0] and m2 == FV.top)
	# extends: the first ship at 2 million in place of 1
	FV.ext1 = 2000000.0
	_reset(); var l0 := lives
	add_score(1500000.0); var l1 := lives
	add_score(600000.0)
	_check("trial ext1: no ship at 1.5 million, one at 2.1", l1 == l0 and lives == l0 + 1)
	# red_scale: a red into a full shell takes 5, into 12 plates 2 (today 3 either way), and the sickness of each
	var reds := []
	for on in [0.0, 1.0]:
		FV.red_scale = on
		for n in [36, 12]:
			shell.call(n, 0.6)
			var g: Plate = null
			for x in rings[2 if n == 36 else 0]:
				if x != null: g = x
			var sp := slot_pos(g.ring, g.slot)
			inv = 9.0      # so a red that slips past the plate to the heart cannot pay a shave into the count
			fire(sp.x, sp.y - 20.0, PI / 2, 100.0, true)
			for i in 90: sim(STEP)
			reds.append([n - plate_count(), snappedf(0.6 - heat, 0.0001), alive])
	_check("trial red_scale: a red takes 5 from a full shell and 2 from twelve, today 3 (%s)" % [reds],
		reds == [[3, snappedf(3.0 * FV.cure, 0.0001), true], [3, snappedf(3.0 * FV.cure, 0.0001), true], [5, snappedf(5.0 * FV.cure, 0.0001), true], [2, snappedf(2.0 * FV.cure, 0.0001), true]])
	# boss_mult: a 20,000 bonus is 20,000 today, 120,000 at full Fever with the switch
	_reset(); heat = 1.0
	var b0 := _boss_pay(20000)
	FV.boss_mult = 1.0
	_check("trial boss_mult: a boss bonus times the Fever of the moment (%d, %d)" % [b0, _boss_pay(20000)], b0 == 20000 and _boss_pay(20000) == 120000)
	# the preset turns them all on
	# THE DARE: a full shell in a thick storm climbs dare_rate a second, a storm half as thick half as fast, an empty screen not at all;
	# the throw is paid with it and spends it; a cut loses it; switched off it never moves
	var dr := []
	shell.call(36, 1.0); _dare_tick(2.0); dr.append(dare)
	FV = fv0.duplicate(); _fv_preset("dare"); FV.dare_graze = 0.0; FV.dare_near = 0.0; FV.dare_drain = 0.0      # designer A's core; the finished rules have their own check below
	shell.call(36, 1.0); _dare_tick(2.0); dr.append(dare)
	for i in int(FV.dare_storm): fire(20.0 + i * 5.0, 120.0, -PI / 2.0, 1.0, false, 0)
	_dare_tick(2.0); dr.append(dare)
	shots.resize(int(FV.dare_storm) / 2); _dare_tick(2.0); dr.append(dare)
	var fm := fever_mult()
	release(true)
	var spent := [snappedf(one_hv.sick, 0.001), dare]
	shell.call(36, 1.0)
	for i in int(FV.dare_storm): fire(20.0 + i * 5.0, 120.0, -PI / 2.0, 1.0, false, 0)
	_dare_tick(30.0); dr.append(dare)
	shots.clear(); var g2: Plate = rings[2][0]; var sp2 := slot_pos(2, 0); inv = 9.0
	fire(sp2.x, sp2.y - 20.0, PI / 2, 100.0, true)
	for i in 90: sim(STEP)
	dr.append(dare)
	for i in int(FV.dare_storm): fire(20.0 + i * 5.0, 120.0, -PI / 2.0, 1.0, false, 0)
	_dare_tick(2.0); dr.append(dare)      # short of full it waits
	inv = 0.0; guard_t = 0.0; kill_player(); _dare_tick(STEP); dr.append(dare)
	_check("trial dare: none off or with no storm, 2 s then 2 s half as thick, x thrown and spent, capped, a cut a step, waits short, a death all (%s %.2f %s)" % [dr, fm, spent],
		dr == [0.0, 0.0, 2.0 * FV.dare_rate, 3.0 * FV.dare_rate, FV.dare_max, FV.dare_max - FV.dare_cut, FV.dare_max - FV.dare_cut, 0.0] and absf(fm - (FV.top + 3.0 * FV.dare_rate)) < 0.001 and spent == [snappedf(FV.top + 3.0 * FV.dare_rate, 0.001), 0.0])
	FV = fv0.duplicate(); _fv_preset("dare")
	_check("trial preset dare: Fever by the plate, a whole bar for a whole shell", FV.per_plate == 1.0 and absf(FV.plate_heat * 36.0 - 1.0) < 0.0001 and FV.dare == 1.0)
	# the rest of the package: no strain floor, and every point at the Fever of the moment (a payment, a boss's bonus, medals)
	FV = fv0.duplicate(); _reset(); strain = 3.0; heat = 1.0; dare = 2.0; _hv = null
	var fl0 := heat_floor(); var p0 := fv_pay(); var bp0 := _boss_pay(10000)
	_fv_preset("dare"); FV.dare_release = 0.0; var fl1 := heat_floor(); var p1 := fv_pay(); var bp1 := _boss_pay(10000)
	var s0 := score; pickups.drop_medals(100.0, 100.0, 2); var md := score - s0
	_check("trial dare package: no strain floor (%.2f, %.2f), paid at the Fever of the moment (%.1f, %.1f, %d, %d, medals %d), ships at %d/%d/%d" % [fl0, fl1, p0, p1, bp0, bp1, md, FV.ext1, FV.ext2, FV.ext3],
		absf(fl0 - 3.0 * STRAIN_K) < 0.001 and fl1 == 0.0 and p0 == 1.0 and absf(p1 - 8.0) < 0.001 and bp0 == 10000 and bp1 == 80000 and md == int(2 * FV.medal_pay * 8.0) and FV.ext1 == 5000000.0 and FV.ext3 == 30000000.0)
	# THE DARE finished (finisher, Dec 28): the climb counts only what is near, short of full it drains, each step speeds the fire,
	# the chain's top is a switch, and two lines crossed at once give one ship, the next 3 s on
	FV = fv0.duplicate(); _fv_preset("dare"); FV.dare_graze = 0.0; FV.ext1 = 2000000.0; FV.ext2 = 10000000.0; FV.dare_cut = 2.0; FV.dare_drain = 1.0; FV.dare_near = 80.0; FV.dare_storm = 16.0; FV.dare_drain = 1.0; FV.one_cap = 200.0
	FV.dare_threat = 0.0; FV.ext_now = 0.0      # the near count and the gap as the finisher left them; step 2's own checks are in _dare3_fixtures
	var fin := []
	shell.call(36, 1.0); dare = 0.0
	for i in 8: fire(pos.x - 20.0 + i * 5.0, pos.y - 40.0, -PI / 2.0, 1.0, false, 0)      # 8 near: half the rate
	for i in 40: fire(20.0 + i * 5.0, 60.0, -PI / 2.0, 1.0, false, 0)                     # 40 far: nothing
	_dare_tick(1.0); fin.append(snappedf(dare, 0.001))
	shots.clear(); for i in 40: fire(20.0 + i * 5.0, 60.0, -PI / 2.0, 1.0, false, 0)
	_dare_tick(1.0); fin.append(snappedf(dare, 0.001))
	dare = 6.0; var sp := fire(100.0, 100.0, PI / 2.0, 100.0, false, 0); fin.append(snappedf(Vector2(sp.vx, sp.vy).length(), 0.01))
	dare = 3.0; break_plate(2, 0); _dare_tick(1.0); fin.append(snappedf(dare, 0.001))
	var hv := _hv_new(36); hv.sick = 1.0; var u := _big_clear(250, hv); fin.append(u)
	score = 0; extra_i = 0; extra_last = -99.0; var lv0 := lives; add_score(11000000.0); fin.append(lives - lv0)
	t += 3.5; add_score(1.0); fin.append(lives - lv0)
	dare = 3.0; if hud != null: fin.append([hud._gilt(8), hud._gilt(9), hud._dare_k()])      # the HUD: no gold plates since Pat's Dec 28 call (dare_gold off)
	else: fin.append("no hud")
	dare = 0.0
	_check("trial dare finished: near counts, far not (%s), +2%% a step, drains short of full, chain top 200, one ship at a time" % [fin],
		fin == [0.5, 0.5, snappedf(100.0 * (1.0 + FV.speed + 0.12), 0.01), 2.0, int(10.0 * (200 * 201 / 2 + 50 * 200)), 1, 2, [0.0, 0.0, 0.5]])
	_reset()
	_dare3_fixtures(fv0)
	_reset()
	FV = fv0.duplicate(); _fv_preset("econ1")
	_check("trial preset econ1 turns on every switch", FV.per_plate == 1.0 and FV.passive_cap == 2.0 and FV.ext3 == 12000000.0 and FV.red_scale == 1.0 and FV.boss_mult == 1.0)
	FV = fv0
	_reset()

# THE DARE, step 2 of the plan (fixer, Dec 28): one regression check for each inconsistency the reviews found, each with its switch off
# (today's or the finisher's behaviour) and on
func _dare3_fixtures(fv0: Dictionary) -> void:
	var full := func() -> void:
		for i in 36 - plate_count(): add_plate(pos.x - 30.0, pos.y)
		for i in 60: sim(STEP)
	var one := 1.0 / 36.0
	# 1. red_noheat: ten red shaves on 18 plates. Off they bring 10 x FV.red of Fever with no plate; on, none. On a full shell each still
	# adds its Dare step. Then Fever stays the shell (plates / 36) through a graft, a core, a red cut, a throw and its plates home, a death
	var rs := []
	for on in [0.0, 1.0]:
		FV = fv0.duplicate(); _fv_preset("dare"); FV.red_noheat = on
		_reset(); for i in 18: add_plate(pos.x - 30.0, pos.y)
		for i in 60: sim(STEP)
		heat = 18.0 * one
		for i in 10: var rb := fire(pos.x + 60.0, pos.y, 0.0, 100.0, true); _red_shave(rb); shots.erase(rb)
		rs.append(snappedf(heat * 36.0, 0.01))
		full.call(); heat = 1.0; dare = 0.0
		for i in 2: var rb2 := fire(pos.x + 60.0, pos.y, 0.0, 100.0, true); _red_shave(rb2); shots.erase(rb2)
		rs.append([snappedf(heat, 0.001), snappedf(dare, 0.01)])
	_check("dare3 red_noheat: ten red shaves on 18 plates give %s plates' Fever off, %s on; on a full shell (Fever, Dare) %s off, %s on" % [rs[0], rs[2], rs[1], rs[3]],
		rs[0] == snappedf(minf(36.0, 18.0 + 10.0 * FV.red * 36.0), 0.01) and rs[2] == 18.0 and rs[1] == [1.0, snappedf(2.0 * FV.dare_red, 0.01)] and rs[3] == [1.0, snappedf(2.0 * FV.dare_red, 0.01)])
	FV = fv0.duplicate(); _fv_preset("dare")
	_reset(); inv = 9.0
	var lg := []
	var tied := func(what: String) -> void: lg.append([what, plate_count(), snappedf(heat * 36.0, 0.01)])
	fire(pos.x + 12.0, pos.y - 60.0, PI / 2.0, 200.0, false, 0)
	for i in 80: sim(STEP)
	tied.call("graft")
	var rb3 := fire(pos.x + 60.0, pos.y, 0.0, 100.0, true); _red_shave(rb3); shots.erase(rb3); tied.call("red shave")
	pickups._catch_core({"x": pos.x, "y": pos.y - 20.0}); tied.call("core")
	var g3: Plate = null
	for ri in 3:
		for x in rings[ri]: if x != null and g3 == null: g3 = x
	var sp3 := slot_pos(g3.ring, g3.slot)
	fire(sp3.x, sp3.y - 20.0, PI / 2, 100.0, true)
	for i in 90: sim(STEP)
	tied.call("red cut")
	release(false)
	for i in 240: sim(STEP)
	tied.call("throw")
	inv = 0.0; guard_t = 0.0; kill_player(); tied.call("death")
	_check("dare3 red_noheat: Fever stays the shell (plates, Fever x36) %s" % [lg], lg.all(func(q): return absf(q[1] - q[2]) < 0.02) and lg.size() == 6)
	# 2. ext_now: one throw over 2M and 10M. With the gap alone the second ship waits on a score 3 s later, and the run ends without it;
	# with ext_now both are yours at once, through a stage change and on the tally, and only the second cue waits 3 s
	var sh := []
	for on in [0.0, 1.0]:
		FV = fv0.duplicate(); _fv_preset("dare"); FV.ext_now = on; FV.ext1 = 2000000.0; FV.ext2 = 10000000.0      # the thresholds this check was written for
		_reset(); t = 100.0; var l0 := lives
		add_score(11000000.0); var a := lives - l0; var cue0 := ship_t > 0.0
		ship_t = 0.0; t += 1.0; _tick_score(STEP); var cue1 := ship_t > 0.0
		t += 2.5; _tick_score(STEP); var cue2 := ship_t > 0.0
		# a stage change (ALL FIVE's next leg), then the run's end
		var keep := [stage, course_id, tour, leg, clear_t]
		tour = true; leg = 0; _next_leg(); var b := lives - l0
		stage = keep[0]; course_id = keep[1]; tour = keep[2]; leg = keep[3]
		stage_clear(80.0); var row: Array = clear_rows.filter(func(r): return r[0] == "SHIPS LEFT")[0]
		clear_t = keep[4]
		sh.append([a, cue0, cue1, cue2, b, row[2]])
	_check("dare3 ext_now: two lines crossed by one throw (ships, cue now, cue at 1 s, cue at 3.5 s, after a stage change, tally pay) off %s, on %s" % [sh[0], sh[1]],
		sh[0] == [1, true, false, false, 1, (LIVES + 1) * int(FV.ships_pay)] and sh[1] == [2, true, false, true, 2, (LIVES + 2) * int(FV.ships_pay)])
	# 3. dare_threat: 20 bullets within 80 px of a full shell, for 1 s each way: a crowd parked by the tide (aimed, tide still), a
	# lantern's 20 splits from 60 px above (only those flying your way count), lanes either side of a safe pocket; and a live crowd
	# aimed in. Off every one climbs a whole step
	var th := []
	for on in [0.0, 1.0]:
		FV = fv0.duplicate(); _fv_preset("dare"); FV.dare_graze = 0.0; FV.dare_threat = on
		var row2 := []
		for kind in ["parked", "splits", "lanes", "live"]:
			_reset(); full.call(); heat = 1.0; dare = 0.0; tide_k = 1.0
			for i in 20:
				var a2 := TAU * i / 20.0
				var b2: Shot = null
				if kind == "parked" or kind == "live": b2 = fire(pos.x + cos(a2) * 70.0, pos.y + sin(a2) * 70.0, a2 + PI, 150.0, false, 0)
				elif kind == "splits": b2 = fire(pos.x, pos.y - 60.0, a2, 150.0, false, 0)      # a lantern bursts 60 px above: only what flies at you counts
				else: b2 = fire(pos.x + (-60.0 if i % 2 == 0 else 60.0), pos.y - 40.0 + i * 4.0, PI / 2.0, 150.0, false, 0)
				b2.wait = 0.0
			if kind == "parked": tide_k = 0.0
			_dare_tick(1.0); row2.append(snappedf(dare, 0.01))
			tide_k = 1.0
		th.append(row2)
	_check("dare3 dare_threat: steps in 1 s (parked, splits, lanes, live) off %s, on %s" % [th[0], th[1]],
		th[0] == [1.0, 1.0, 1.0, 1.0] and th[1][0] == 0.0 and th[1][1] > 0.0 and th[1][1] < 0.75 and th[1][2] == 0.0 and th[1][3] == 1.0)
	# 4. boss_clock_all: each of the other four stages' bosses has a clock (overtime past it, x1, a gold line) only with the switch;
	# and a throw made at x10 before the clock pays x10 for what it clears after it
	var bk := []
	for on in [0.0, 1.0]:
		FV = fv0.duplicate(); _fv_preset("dare"); FV.boss_clock_all = on
		var row3 := []
		for nm in BOSS_TIME_ALL:
			_reset(); full.call(); heat = 1.0; dare = 0.0
			var bf = new_foe("bio_b4", 180.0, 140.0, 999.0, 0)
			bf.upd = func(f, dt): pass
			bf.d = {"name": nm, "bar": 1.0}
			boss = bf; _boss_seen = bf; _boss_t0 = t
			var lim: float = _clock_of(nm)[0] if not _clock_of(nm).is_empty() else BOSS_TIME_ALL[nm][0]
			t = _boss_t0 + lim - 1.0; var before := [overtime(), boss_bonus_frac() > 0.0]
			t = _boss_t0 + lim + 1.0
			row3.append([before, overtime(), snappedf(fever_mult(), 0.01)])
		bk.append(row3)
	var ok4: bool = bk[0].all(func(q): return q == [[false, false], false, FV.top]) and bk[1].all(func(q): return q == [[false, true], true, 1.0])
	FV = fv0.duplicate(); _fv_preset("dare")
	_reset(); full.call(); heat = 1.0; dare = 4.0
	var bf2 = new_foe("bio_b4", 180.0, 140.0, 999.0, 0)
	bf2.upd = func(f, dt): pass
	bf2.d = {"name": "KAGURA", "bar": 1.0}
	boss = bf2; _boss_seen = bf2; _boss_t0 = t
	var hv4 := _hv_new(36)
	t = _boss_t0 + _clock_of("KAGURA")[0] + 2.0
	var s4 := score; var paid4 := _big_clear(10, hv4); _hv = hv4; var km := _hv_mult(null); _hv = null
	_check("dare3 boss_clock_all: KAGURA, SWALLOW, EBB, SECOND HEART timed only with it (%s / %s); a throw at x%.0f before the clock pays x%.1f after it (%d, now x%.1f)" % [bk[0], bk[1], hv4.sick, km, paid4, fever_mult()],
		ok4 and absf(hv4.sick - (FV.top + 4.0)) < 0.001 and absf(km - hv4.sick) < 0.001 and paid4 == int(round(ONE_STEP * 55.0 * hv4.sick)) and score - s4 == paid4 and fever_mult() == 1.0)
	boss = null; _boss_seen = null
	# 5. hollow_full: in Focus on a full shell the siphon bends a pink seed toward the heart off, and leaves it be on
	var hl := []
	for on in [0.0, 1.0]:
		FV = fv0.duplicate(); _fv_preset("dare"); FV.hollow_full = on
		_reset(); full.call(); weapons.set_idx(5); focus = true; in_focus = true
		var sd := fire(pos.x + 35.0, pos.y - 10.0, PI / 2.0, 60.0, false, 0); sd.wait = 0.0
		var vx0 := sd.vx
		weapons.siphon(0.1)
		hl.append(snappedf(sd.vx - vx0, 0.1))
	focus = false; in_focus = false; weapons.set_idx(0)
	_check("dare3 hollow_full: the siphon's pull on a full shell, px/s sideways toward the heart, off %.1f, on %.1f" % [hl[0], hl[1]], hl[0] < -1.0 and hl[1] == 0.0)
	# step 3 (A/B tester): six ships and the tour clocks only with the preset; dare_release pays the Dare only on a throw
	FV = fv0.duplicate(); var n0 := _extra_n(); var c0 := _clock_of("THE PALE ADMIRAL")
	_fv_preset("dare"); var n1 := _extra_n(); var c1 := [_clock_of("OSSUARY")[0], _clock_of("THE PALE ADMIRAL")[0], _clock_of("KAGURA")[0], _clock_of("SECOND HEART")[0]]
	_reset(); score = 0; extra_i = 0; extra_last = -99.0; var lv := lives; add_score(250000000.0); var won := lives - lv
	var dr := []
	# Pat, Dec 28 4:04 PM "add the climb": on a full shell a graze is a plate's worth of the Dare, a close shave two; nothing near climbs by itself
	FV = fv0.duplicate(); _fv_preset("dare"); _reset(); _hv = null
	while plate_count() < 36 and add_plate(pos.x, pos.y, false): pass
	dare = 0.0
	for i in 20: fire(pos.x - 20.0 + i * 2.0, pos.y - 40.0, -PI / 2.0, 1.0, false, 0)
	_dare_tick(2.0); var gz := [snappedf(dare, 0.001)]
	shots.clear(); var gb := fire(pos.x + 12.0, pos.y, PI / 2.0, 1.0, false, 0); gb.dmin = 12.0; gb.inside = false
	var d0 := dare; _dare_add((2.0 if gb.dmin < SHAVE_R else 1.0) * FV.dare_max / 36.0); gz.append(snappedf(dare - d0, 0.001))
	_dare_add(FV.dare_max * 2.0); gz.append(dare)
	shots.clear(); dare = 0.0
	_check("trial dare graze: nothing near climbs (%s), a graze a plate's worth, capped at the top" % [gz], gz == [0.0, snappedf(FV.dare_max / 36.0, 0.001), FV.dare_max])
	for on in [0.0, 1.0]:
		FV = fv0.duplicate(); _fv_preset("dare"); FV.dare_release = on
		_reset(); full.call(); heat = 1.0; dare = 4.0; _hv = null
		var g0 := _hv_mult(null); var p0 := fv_pay(); var a0 := fv_alt()
		var h := _hv_new(36); _hv = h; var g1 := _hv_mult(null); var p1 := fv_pay(); _hv = null
		dr.append([g0, p0, a0, g1, p1, h.sick])
	dare = 0.0
	_check("dare4 ships %d -> %d (250M wins %d), clocks %s -> %s; dare_release off/on: gun, pay, alt, throw kill, throw medal, throw %s" % [n0, n1, won, c0, c1, dr],
		n0 == 3 and n1 == 3 and won == 3 and c0[0] == 120.0 and c1 == [90.0, 165.0, 90.0, 75.0]
		and dr[0] == [FV.top + 4.0, FV.top + 4.0, FV.top, FV.top + 4.0, FV.top + 4.0, FV.top + 4.0]
		and dr[1] == [FV.top, FV.top, FV.top + 4.0, FV.top + 4.0, FV.top, FV.top + 4.0])
	FV = fv0.duplicate()

func _check(name: String, ok: bool) -> void:
	print(("PASS " if ok else "FAIL ") + name)
	if not ok: _fails += 1

func _reset() -> void:
	mercy_t = 0.0; kill_pop = null; kill_at = -9.0
	shots.clear(); foes.clear(); bolts.clear(); shards.clear(); lasers.clear(); parts.clear(); cores.clear()
	if blasts != null: blasts.clear()
	medals.clear(); coins.clear(); pickups.coin_n = 0; medal_lv = 0; mrng.seed = 1789; popups.clear(); fire_hold = 0.0; atk = {}; atk_done = {}; atk_log = []; rec_t = -1.0; _boss_seen = null; _boss_paid = false; last_boss_bonus = 0
	hunter.reset()
	hunter_death.clear()
	if marks != null: marks.clear()
	dim = 0.0; shake = 0.0; boss = null; plate = {}
	for i in 3: rings[i].fill(null)
	pos = START; alive = true; inv = 0.0; enter_t = 0.0; lives = LIVES; score = 0; extra_i = 0; extra_last = -99.0; ext_cues = 0; chain = 0; streak = 0
	heat = 0.0; strain = 0.0; dare = 0.0; fv_live.clear(); cue_n = 0; homing.clear(); stage.sour_n = 0; shell_k = 1.0; stage.enabled = false
	og_fx = {}; og_waves.clear(); og_ready = false; full_t = 0.0; victory = {}; rel_waves.clear(); guard_t = 0.0
	rel_halos.clear(); shocks.clear(); stop_t = 0.0
	buzz_n = 0; buzz_t = 0.0; buzz_bank = 0.0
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
	weapons.sword_budget = 0.0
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
	out["sword_dmg"] = weapons.sword_budget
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
	_reset()
	src = new_foe("bio_lc_k", pos.x + 4.0, pos.y - 200.0, 99.0, 0)
	src.upd = func(f, dt): pass
	laser(src, 0.0, 0.0, PI / 2, 0.0, 0.0, 1.0, 3.0, false)
	for i in 10: sim(STEP)
	_check("a beam kills at its bright band, not its glow (4 px off a w 3 beam lives)", stats.deaths == 0)
	_reset()
	add_score(999999.0); var few := lives
	add_score(10.0); var one := lives
	add_score(6000000.0); var all := lives
	add_score(9000000.0)
	_check("extra ships at 1, 3 and 6 million and no more", few == LIVES and one == LIVES + 1 and all == LIVES + 3 and lives == all)
	# riding a stroke: a seed that passes 22 px away is caught once the ink is running, and missed when it isn't
	var got := []
	for run_on in [0, 12]:
		_reset(); stage.enabled = false
		streak = run_on; streak_t = 9.0 if run_on > 0 else 0.0
		var was_n: int = stats.grafts
		fire(pos.x + 22.0, pos.y - 60.0, PI / 2.0, 200.0, false, 0)
		for i in 80: sim(STEP)
		got.append(int(stats.grafts) - was_n)
	_check("riding a stroke really catches wider, 25 px, not just the drawn ring", got == [0, 1])
	# FEVER, the trial: a graft makes you sick, a laser's edge too, a close shave more, a throw cures by its plates, death clears it
	var fvw := [fever_on, harvest_on]
	# RED GRAZING (Pat, Dec 26): a red shaved close pays Fever once and grafts nothing; a wide one, or one met while you cannot be hurt, pays none
	for c in [[8.0, 0.0, true], [14.0, 0.0, false], [8.0, 9.0, false]]:
		_reset()
		fever_on = true; heat = 0.0; strain = 0.0; inv = c[1]
		fire(pos.x + c[0], pos.y - 60.0, PI / 2, 100.0, true)
		for i in 120: sim(STEP)
		_check("a red %.0f px off%s %s" % [c[0], " while safe" if c[1] > 0.0 else "", "pays Fever once" if c[2] else "pays none"],
			absf(heat - (float(FV.red) if c[2] else 0.0)) < 0.0001 and stats.grafts == 0 and alive)
	fever_on = false
	_reset()
	fever_on = true; harvest_on = true
	var heats := []
	for off in [12.0, 7.0]:
		_reset(); fire(pos.x + off, pos.y - 60.0, PI / 2.0, 200.0, false, 0)
		for i in 80: sim(STEP)
		heats.append([snappedf(heat, 0.001), plate_count()])
	_check("Fever: an edge graft is one plate, a close shave two and more sickness", heats == [[FV.graft, 1], [snappedf(FV.graft + FV.shave, 0.001), 2]])
	_reset(); src = new_foe("bio_lc_k", pos.x + 9.0, pos.y - 200.0, 99.0, 0)
	src.upd = func(f, dt): pass
	laser(src, 0.0, 0.0, PI / 2, 0.0, 0.0, 1.0, 3.0, false)
	for i in 20: sim(STEP)
	_check("Fever: grafting a laser's edge makes you sick too", plate_count() >= 1 and heat > 0.0)
	_reset(); for i in 10: add_plate(pos.x - 30.0, pos.y)
	heat = 0.5; for i in 60: sim(STEP)
	var h0 := heat; release(true)
	_check("Fever: a throw cures by the plates thrown, time alone changes nothing", absf(h0 - 0.5) < 0.001 and absf(heat - (0.5 - 10.0 * FV.cure)) < 0.001)
	_reset(); heat = 0.7; inv = 0.0; guard_t = 0.0; kill_player()
	_check("Fever: a death is a clean ship", heat == 0.0)
	heat = 1.0; stage.sour_n = 0; var reds := []
	for v in 4: reds.append([0, 1, 2].filter(func(j): return stage.sour(j, 3)).size())
	heat = 0.1; var clean := [0, 1, 2].filter(func(j): return stage.sour(j, 3)).size()
	# a throw is paid for what it clears the moment it clears it, the wiped bullets come home as show gold, a lost plate takes its sickness along
	_reset(); for i in 24: add_plate(pos.x - 30.0, pos.y)
	heat = 0.6; chain = 0
	for i in 12: fire(pos.x + 30.0 + i * 2.0, pos.y - 40.0, -PI / 2.0, 1.0, false, 0)
	var sc := score; release(true); var up := chain; var gold := coins.size(); var paid12 := score - sc
	for i in 240: sim(STEP)
	_check("Fever: twelve wiped bullets make a Chain of 12, paid at once, and come home as gold (%d, chain %d, +%d)" % [gold, up, paid12], up == 12 and gold == 4 and coins.is_empty() and paid12 == roundi(780.0 * 2.8))
	# what the tally says is what the score got, for two throws in the air at once and a full shell into empty space
	_reset(); for i in 24: add_plate(pos.x - 30.0, pos.y)
	heat = 0.6; streak = 0; streak_t = 0.0; var s1 := score
	for i in 30: fire(pos.x + 26.0 + i, pos.y - 30.0, -PI / 2.0, 1.0, false, 0)
	release(false); var ha: Dictionary = fv_live[-1]
	for i in 6: sim(STEP)
	for i in 30: fire(pos.x - 26.0 - i, pos.y - 30.0, -PI / 2.0, 1.0, false, 0)
	release(true); var hb: Dictionary = fv_live[-1]
	for i in 400: sim(STEP)
	_check("Fever: two throws at once pay exactly what their tallies say (%d + %d = %d)" % [ha.paid, hb.paid, score - s1], ha.paid + hb.paid == score - s1 and fv_live.is_empty())
	_reset(); for i in 18: add_plate(pos.x - 30.0, pos.y)
	release(true); sim(STEP)
	_check("Fever: a big throw always shows its payout, even into nothing", popups.any(func(q): return q.size() > 5))
	_reset(); for i in 20: add_plate(pos.x - 30.0, pos.y)
	heat = 0.5; chain = 0; release(false)
	_check("Fever: a two-plate tap into nothing is a Chain of 0", chain == 0)
	# one rule: 3 cleared pay 10+20+30; 100 at once pay as much as 60 and 40 in a row by one throw; past 300 each pays 3,000
	_reset(); heat = 0.0
	var hq := _hv_new(0); var q0 := score; one_hv = hq
	var a3 := _big_clear(3, hq); var a60 := _big_clear(57, hq) + _big_clear(40, hq)
	_big_clear(300, hq)
	_check("One rule: 3 pay 60, 100 pay 50,500, 400 pay 751,500 (%d %d %d)" % [a3, a3 + a60, score - q0], a3 == 60 and a3 + a60 == 50500 and score - q0 == 751500 and chain == 400)
	# ChatGPT's two safeguards (Dec 24): every bullet is credited once, near wave and Overgrowth together; and the HUD's count stays the
	# newest throw's when an older throw's plate lands late
	_reset(); for i in 36: add_plate(pos.x - 30.0, pos.y)
	og_ready = true; full_t = OVERGROW_HOLD + 1.0
	for i in 100:
		var ob := Shot.new()
		ob.x = pos.x + (20.0 if i < 40 else 150.0); ob.y = pos.y - (10.0 if i < 40 else 380.0); ob.red = i % 10 == 0
		shots.append(ob)
	var o0 := score
	release(true)
	var oh = one_hv
	_check("One rule: 100 bullets under an Overgrowth count 100 and pay once (%d, %d of %d)" % [int(oh.get("cl", 0)), score - o0, roundi(50500 * oh.sick)], int(oh.get("cl", 0)) == 100 and shots.is_empty() and absi(score - o0 - roundi(50500 * oh.sick)) <= 4)
	var h2 := _hv_new(0)
	one_hv = h2; chain = 0
	_big_clear(7, h2); _big_clear(5, oh)
	_check("One rule: a late plate adds to its own throw, not to the newest one's Chain (%d, %d, %d)" % [chain, int(h2.cl), int(oh.cl)], chain == 7 and int(h2.cl) == 7 and int(oh.cl) == 105)
	shards.clear(); rel_waves.clear(); one_hv = null
	chain = 0
	# plates come home
	var home_n := []
	for sick in [0.0, 0.8]:
		_reset(); for i in 24: add_plate(pos.x - 30.0, pos.y)
		heat = sick
		for i in 9:
			var hf = new_foe("bio_dv_k", 60.0 + i * 30.0, 180.0, 2.0, 100)
			hf.upd = func(_e, _dt): pass
			hf.boxes = [Vector3(0, 0, 16)]
		release(true); var h1 := heat
		for i in 500: sim(STEP)
		home_n.append([plate_count(), fv_live.size()])
	# pink and red (Dec 23): a full shell eats no more, a ring leaves red flying, Overgrowth does not, a blade takes three plates
	var pr := []
	_reset(); for i in 36: add_plate(pos.x - 30.0, pos.y)
	fire(pos.x + 12.0, pos.y - 60.0, PI / 2.0, 200.0, false, 0)
	for i in 80: sim(STEP)
	pr.append(shots.size())
	for og in [false, true]:
		_reset(); for i in 36: add_plate(pos.x - 30.0, pos.y)
		full_t = OVERGROW_HOLD + 1.0 if og else 0.0
		fire(pos.x, pos.y - 90.0, -PI / 2.0, 1.0, true); fire(pos.x + 9.0, pos.y - 90.0, -PI / 2.0, 1.0, false, 0)
		release(true); for i in 60: sim(STEP)
		pr.append(shots.size())
	_reset(); for i in 36: add_plate(pos.x - 30.0, pos.y)
	fire(pos.x + 14.0, pos.y - 90.0, PI / 2.0, 160.0, true)
	for i in 160: sim(STEP)
	pr.append(36 - plate_count())
	_check("Fever: a full shell is sated, a ring spares red, Overgrowth takes all, a blade takes three (%s)" % [pr], pr == [1, 1, 0, 3])
	# no medals: the same points at once, nothing on the screen
	_reset(); var paid0: float = score
	drop_medals(180.0, 200.0, 4)
	_check("Fever: a kill pays its medals at once and drops none", medals.is_empty() and int(score - paid0) == int(4 * FV.medal_pay))
	# and each event credits once: a formation wiped by a sick throw, a boss part, a boss coming apart (its 22 never took the sick bonus)
	var close_n := []
	for far in [30.0, 200.0]:
		_reset(); fire(pos.x, pos.y - far, PI / 2.0, 260.0, true)
		var hit_at := -1.0
		for i in 120:
			sim(STEP)
			if not alive and hit_at < 0.0: hit_at = i * STEP
		close_n.append(snappedf(hit_at, 0.05))
	_check("Fever: a dart fired in your face takes 0.4 s or more to hurt, one from afar is as it was (%s)" % [close_n], close_n[0] >= 0.4 and close_n[0] < 0.7 and close_n[1] > 0.6 and close_n[1] < 0.85)
	var ev := []
	for kind in ["wipe", "part", "boss"]:
		_reset(); heat = 1.0; _hv = _hv_new(0) if kind != "boss" else null
		var k3: float = minf(3.0, _hv.sick) if _hv != null else 1.0
		var s2: int = int(score)
		var m2: int = stats.medal_score
		var units := 22
		if kind == "boss": drop_medals(180.0, 200.0, 22, 170.0)
		elif kind == "wipe":
			var fm := {"k": 0, "n": 4, "per": 100}
			for i in 4:
				var pf := new_foe("bio_seed", 120.0 + i * 30.0, 150.0, 1.0, 100)
				pf.form = fm; damage(pf, 5.0)
			units = 4
		else:
			var hull := new_foe("bio_seed", 180.0, 120.0, 50.0, 100)
			var part := new_foe("bio_seed", 180.0, 150.0, 1.0, 100)
			part.big = true; part.parent = hull; damage(part, 5.0)
			units = 6
		var whole: bool = _hv == null or int(_hv.paid) == int(score) - s2      # the throw's number is all of the score, once
		ev.append([kind, int(stats.medal_score) - m2 == int(FV.medal_pay * units * k3), whole, medals.is_empty()])
		_hv = null
	_reset()
	_check("Fever: a sick wipe, a boss part and a boss each bank once, and the throw's number is the whole of it (%s)" % [ev], ev.all(func(e): return e[1] and e[2] and e[3]))
	# a tapped plate never pays for itself, and a dead ship's plates stay lost
	_reset(); add_plate(pos.x - 30.0, pos.y); heat = 1.0
	for i in 8: fire(pos.x - 16.0 + i * 4.0, pos.y - 45.0, -PI / 2.0, 1.0, false, 0)
	release(true); for i in 200: sim(STEP)
	var tap := plate_count()
	_reset(); for i in 24: add_plate(pos.x - 30.0, pos.y)
	heat = 1.0; release(true); var dead_hv = shards[0].hv
	for i in 40: sim(STEP)
	guard_t = 0.0; inv = 0.0; kill_player()
	_check("Fever: one tapped plate pays nothing back, and a death takes the plates still flying (%d, %d)" % [tap, _back_room(dead_hv)], tap == 0 and not alive and _back_room(dead_hv) <= 0)
	_check("Fever: plates that kill come home from a sick throw, never from a clean one (%s)" % [home_n], home_n[0][0] == 0 and home_n[1][0] >= 4 and home_n[1][0] <= 10 and home_n[1][1] == 0)
	_reset(); for i in 6: add_plate(pos.x - 30.0, pos.y)
	heat = 0.15; for i in 40: sim(STEP)
	break_plate(0, 0)
	_check("Fever: a lost plate takes its sickness along", absf(heat - (0.15 - FV.cure)) < 0.001)
	_reset(); add_plate(pos.x - 30.0, pos.y); guard_t = 0.0; release(false)
	_check("Fever: one plate is not a whole shield", guard_t < 0.13)
	_reset()
	_check("Fever: a clean ship meets no soured fans, a very sick one never more than half of them doubled", clean == 0 and reds.count(2) == 2 and reds.count(1) == 2)
	_econ_trial()
	_reset(); fever_on = fvw[0]; harvest_on = fvw[1]
	# a continue starts the score again but never pays the same ship twice, and what isn't a real run stays out of the tables
	_reset()
	add_score(1000000.0); over_t = 1.0; score = 0; lives = LIVES; over_t = -1.0
	add_score(1000000.0); var again := lives
	add_score(2000000.0)
	_check("a continue doesn't pay the 1 million ship again, 3 million still pays", again == LIVES and lives == LIVES + 1)
	_reset()
	var was := [mode, autoplay, show, slice]
	mode = "play"; autoplay = false; show = null; slice = false; var real: bool = counts() and menus.bounties.live(self)
	slice = true; var short_no: bool = not counts(); slice = false
	show = preload("res://scripts/showpiece.gd").new(self); var show_no: bool = not counts() and not menus.bounties.live(self); show = null
	autoplay = true; var bot_no: bool = not counts() and not menus.bounties.live(self)
	mode = was[0]; autoplay = was[1]; show = was[2]; slice = was[3]
	_check("only a real run reaches the top tens and bounties, not the showpiece, a bot or a short test copy", real and short_no and show_no and bot_no)
	# B4: a death mid-boss holds the boss's fire and sends the recovery phrase; a ship that stays in its lane grafts
	# plates back, and nothing in the phrase hits the heart
	_reset()
	var bf = new_foe("bio_b4", 180.0, 140.0, 999.0, 0)
	bf.upd = func(f, dt): pass
	bf.d = {"name": "TEST BOSS"}
	boss = bf
	kill_player()
	for i in int(7.0 / STEP): sim(STEP)   # respawn 1.6 s, entry, the phrase, seeds in flight
	_check("a death mid-boss: the recovery phrase grafts plates back to a ship that holds its lane", plate_count() >= 6 and stats.deaths == 1)
	boss = null
	# 8. Focus slows to the gun's focus_k; plates no longer slow the ship (Pat note16 Dec 19)
	_reset()
	in_move = Vector2(1, 0); in_focus = true
	var x0 := pos.x
	for i in 120: sim(STEP)
	_check("Focus speed is SPEED x focus_k", absf((pos.x - x0) - SPEED * weapons.focus_k()) < 0.5)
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
	# 9b. buzzing at full graft (HTML 06g-buzz.js, restored Dec 20 after Pat's note55): a full shell drinks the seed and
	# pays a climbing buzz; with one slot free the same pass grafts instead; the row caps at 600, lapses after 1.5 s,
	# and its bank is paid into the next release and cleared
	_reset()
	for ri in 3:
		for si in RING_N[ri]:
			var q := Plate.new()
			q.ring = ri
			q.slot = si
			rings[ri][si] = q
	inv = 9.0
	fire(pos.x + 10.0, pos.y - 70.0, PI / 2, 140.0, false)
	for i in int(1.2 / STEP): sim(STEP)
	_check("a full shell drinks a grazed seed and pays a buzz", shots.is_empty() and buzz_n == 1 and absf(buzz_bank - 60.0) < 0.01 and plate_count() == 36)
	rings[2][0] = null
	fire(pos.x + 10.0, pos.y - 70.0, PI / 2, 140.0, false)
	for i in int(1.2 / STEP): sim(STEP)
	_check("with one slot free the same pass grafts, no buzz", plate_count() == 36 and stats.grafts == 1 and absf(buzz_bank - 60.0) < 0.01)
	buzz_n = 0; buzz_bank = 0.0
	for i in 12: buzz(pos.x, pos.y - 20.0)
	_check("the buzz row climbs 60 a time and caps at 600", buzz_n == 12 and absf(buzz_bank - 4500.0) < 0.01)
	for i in int((BUZZ_GAP + 0.2) / STEP): sim(STEP)
	_check("the buzz row lapses 1.5 s after the last one", buzz_n == 0 and absf(buzz_bank - 4500.0) < 0.01)
	var s0 := score
	release(false)
	_check("a release pays the buzz bank and clears it", buzz_bank == 0.0 and score - s0 >= 4500)
	inv = 0.0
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
	# SEEKER coverage evidence (Muse/ChatGPT, #17): eight still prey spread over the upper screen, the ship parked under
	# them; when each first gets bitten, and how the open hunters' claims spread over them 0.3 s in. Reported, not checked.
	for cv in [[6, false], [18, false], [30, false], [30, true]]:
		_reset(); weapons.set_idx(2); fill.call(int(cv[0])); in_focus = bool(cv[1]); focus = bool(cv[1])
		var prey := []
		for k in 8: prey.append(gun_foe.call(30.0 + 300.0 * k / 7.0, 90.0 + (k % 3) * 110.0))
		var first := {}
		var claims := []
		for i in 360:
			sim(STEP)
			for k in 8:
				if not first.has(k) and prey[k].hp < 999.0: first[k] = (i + 1) * STEP
			if i == 35:
				var m: Dictionary = weapons._lock_claims()
				for k in 8: claims.append(int(m.get(prey[k], 0)))
		var ts := []
		for k in 8: ts.append("%.2f" % float(first.get(k, -1.0)))
		print("HIGH ORBIT SEEKCOV tier=%d focus=%s first_bite=%s covered=%d/8 claims@0.3s=%s" % [weapons.tier(), str(cv[1]), ", ".join(ts), first.size(), str(claims)])
	in_focus = false; focus = false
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
	_check("SEEKER at 18 plates: 8 hunters over two volleys (4 a volley), 1.5 in all",
		int(gv.get("lock_n", 0)) == 8 and absf(float(gv.get("lock_dmg", 0.0)) - 1.5) < 0.001)
	gv = _gun_volleys(2, 30, false)
	_check("SEEKER at 30 plates: 12 hunters over two volleys (6 a volley, two alphas), 2.3 in all",
		int(gv.get("lock_n", 0)) == 12 and absf(float(gv.get("lock_dmg", 0.0)) - 2.3) < 0.001)
	gv = _gun_volleys(3, 18, false)
	_check("SHEAR at 18 plates: 6 blades a volley carrying 1.0 then 2.0",
		int(gv.get("shear_n", 0)) == 12 and absf(float(gv.get("shear_dmg", 0.0)) - 3.0) < 0.001)
	gv = _gun_volleys(3, 30, false)
	_check("SHEAR at 30 plates: 6 blades a volley carrying 2.6 then 2.0",
		int(gv.get("shear_n", 0)) == 12 and absf(float(gv.get("shear_dmg", 0.0)) - 4.6) < 0.001)
	gv = _gun_volleys(3, 30, true)
	# the sword (Dec 20): no bolts; a foe in reach takes the old pair's whole share each volley
	_check("SHEAR Focus at 30 plates: the sword carries the scythe pair's 6.9 x1.4 (9.66) over two volleys",
		int(gv.get("scythe_n", 0)) == 0 and absf(float(gv["sword_dmg"]) - 6.9 * 1.4) < 0.001)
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
	# 10c. HO-03 (#17): the rest of the plate ladder, 0/6/36, so every gun is pinned at every tier
	# boundary (0/6/18/30/36). Same two-volley counts; arithmetic re-derived from weapons.gd.
	var gun_names := ["SPREAD", "TALON", "SEEKER", "SHEAR", "PEARL", "LEECH"]
	for gi in 6:
		gv = _gun_volleys(gi, 0, false)
		var sig := 0
		for kind in ["wing", "talon", "lance", "spear", "lock", "shear", "scythe", "pearl", "leech", "leechmaw"]:
			sig += int(gv.get(kind + "_n", 0))
		_check("%s at 0 plates is only the twin base shot" % gun_names[gi],
			int(gv["tier"]) == 0 and int(gv["plates"]) == 0 and int(gv.get("main_n", 0)) == 4 and sig == 0)
	gv = _gun_volleys(0, 6, false)
	_check("SPREAD at 6 plates: tier 1, 4 wing bolts over two volleys, no lance",
		int(gv["tier"]) == 1 and int(gv.get("wing_n", 0)) == 4 and int(gv.get("lance_n", 0)) == 0)
	gv = _gun_volleys(1, 6, false)
	_check("TALON at 6 plates: 4 talon bolts carrying 2.0 in all",
		int(gv.get("talon_n", 0)) == 4 and absf(float(gv.get("talon_dmg", 0.0)) - 2.0) < 0.001)
	gv = _gun_volleys(1, 6, true)
	_check("TALON Focus at 6 plates: two piercing spears carrying 1.0 each",
		int(gv.get("spear_n", 0)) == 2 and int(gv["pierce_n"]) == 2 and absf(float(gv.get("spear_dmg", 0.0)) - 2.0) < 0.001)
	gv = _gun_volleys(2, 6, false)
	_check("SEEKER at 6 plates: 4 lock darts carrying 1.0 in all",
		int(gv.get("lock_n", 0)) == 4 and absf(float(gv.get("lock_dmg", 0.0)) - 1.0) < 0.001)
	gv = _gun_volleys(2, 6, true)
	_check("SEEKER Focus at 6 plates: 4 lock darts at the Focus rate, 1.2 in all",
		int(gv.get("lock_n", 0)) == 4 and absf(float(gv.get("lock_dmg", 0.0)) - 1.2) < 0.001)
	gv = _gun_volleys(3, 6, false)
	_check("SHEAR at 6 plates: 5 blades a volley carrying 1.0 a volley",
		int(gv.get("shear_n", 0)) == 10 and absf(float(gv.get("shear_dmg", 0.0)) - 2.0) < 0.001)
	gv = _gun_volleys(3, 6, true)
	_check("SHEAR Focus at 6 plates: the sword carries 3.0 x1.15 (3.45) over two volleys",
		int(gv.get("scythe_n", 0)) == 0 and absf(float(gv["sword_dmg"]) - 3.0 * 1.15) < 0.001)
	gv = _gun_volleys(4, 6, false)
	_check("PEARL at 6 plates: 4 pearl darts, none big, 2 shell plates full",
		int(gv.get("pearl_n", 0)) == 4 and int(gv["big_n"]) == 0 and int(gv["sp_full"]) == 2)
	gv = _gun_volleys(5, 6, false)
	_check("LEECH at 6 plates between grafts is still only the base shot",
		int(gv.get("main_n", 0)) == 4 and int(gv.get("leech_n", 0)) == 0 and int(gv.get("leechmaw_n", 0)) == 0)
	gv = _gun_volleys(0, 36, false)
	_check("SPREAD at 36 plates: full shell, tier 3, 6 wing bolts and the lance",
		int(gv["tier"]) == 3 and int(gv["plates"]) == 36 and int(gv.get("wing_n", 0)) == 6 and int(gv.get("lance_n", 0)) == 1)
	gv = _gun_volleys(1, 36, false)
	_check("TALON at 36 plates: 6 talon bolts plus the lance",
		int(gv.get("talon_n", 0)) == 6 and int(gv.get("lance_n", 0)) == 1)
	gv = _gun_volleys(2, 36, false)
	_check("SEEKER at 36 plates: 12 hunters carrying 2.3 in all",
		int(gv.get("lock_n", 0)) == 12 and absf(float(gv.get("lock_dmg", 0.0)) - 2.3) < 0.001)
	gv = _gun_volleys(2, 36, true)
	_check("SEEKER Focus at 36 plates: 12 hunters at the Focus rate, 2.76 in all",
		int(gv.get("lock_n", 0)) == 12 and absf(float(gv.get("lock_dmg", 0.0)) - 2.76) < 0.001)
	gv = _gun_volleys(3, 36, false)
	_check("SHEAR at 36 plates: 6 blades a volley carrying 2.6 then 2.0",
		int(gv.get("shear_n", 0)) == 12 and absf(float(gv.get("shear_dmg", 0.0)) - 4.6) < 0.001)
	gv = _gun_volleys(4, 36, false)
	_check("PEARL at 36 plates: 7 pearl darts, the big one among them, all 10 shell plates full",
		int(gv.get("pearl_n", 0)) == 7 and int(gv["big_n"]) == 1 and int(gv["sp_full"]) == 10)
	gv = _gun_volleys(5, 36, false)
	_check("LEECH at 36 plates between grafts is still only the base shot",
		int(gv.get("main_n", 0)) == 4 and int(gv.get("leech_n", 0)) == 0 and int(gv.get("leechmaw_n", 0)) == 0)
	weapons.set_idx(0)
	preload("res://scripts/bounty_fixtures.gd").run(self, Callable(self, "_check"))
	preload("res://scripts/shell_fixtures.gd").run(self, Callable(self, "_check"))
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
var scrape                    # scripts/scrape.gd: bullets grinding along the graze ring
var energy                    # scripts/energy.gd: the energy overhaul (Pat Dec 19 18:23 "Make it normal")
var hollow = null             # LEECH The Hollow (Pat's pick Dec 20 21:00 CST, ChatGPT c70566f): a pocket of black space with stars behind the Hunter in Focus, and the Hollow shots
var hollow_pulse := 0.0
var hollow_was := false
var bot_park := false    # test: --botpark, the bot holds the bottom centre (it still dodges; with --god it never moves)
var bot_close := false   # test: --botclose, the bot sits about 115 px under its target (in sword reach)
var draw_sk := Vector2.ZERO   # this frame's shake offset, for pieces that draw with their own transform
var hit_lights: Array = []    # [x, y, t, colour, big]: the last few hits of your shots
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
	hit_lights = hit_lights.filter(func(h): return t - h[2] < 0.14)
	for h in hit_lights:
		if lp.size() >= 14: break
		var f2: float = 1.0 - (t - h[2]) / 0.14
		var hc: Color = h[3]
		lp.append(Vector4(h[0] + ox, h[1], 60.0 if h[4] else 46.0, 2.8 * f2))
		lc.append(Vector4(hc.r, hc.g, hc.b, 1.0))
	var i := shots.size() - 1
	while i >= 0 and lp.size() < LIT_N:
		var b: Shot = shots[i]
		i -= 1
		if b.age > 0.6: continue
		lp.append(Vector4(b.x + ox, b.y, 52.0, 2.2 * (1.0 - b.age / 0.6 * 0.5)))
		lc.append(Vector4(1.0, 0.23, 0.18, 0.0) if b.red else Vector4(1.0, 0.31, 0.63, 0.0))   # w 0: capped in the shader
	var m := material as ShaderMaterial
	if m == null: return
	m.set_shader_parameter("n", lp.size())
	# enemy bullet light on hulls is capped, so pale hulls never blow out to bullet pink
	m.set_shader_parameter("shot_cap", 0.30)
	m.set_shader_parameter("ceil_v", 0.86)
	m.set_shader_parameter("steps", 14.0)   # capped light left only one step: a hard-edged pink patch
	if lp.is_empty(): return
	while lp.size() < LIT_N:
		lp.append(Vector4.ZERO)
		lc.append(Vector4.ZERO)
	m.set_shader_parameter("lp", lp)
	m.set_shader_parameter("lc", lc)

# pixel looks (Pat, Dec 18: swap during play to pick one): Modern is the art as cut; Classic (2x chunky pixels) and
# Neo Arcade (shared colour steps) come from tools/godot/make_looks.py. Every sprite changes but bullets, explosions
# and the painted background; F2 (or the right stick click) cycles them, and the name shows in the corner briefly.
# OVA and OVA TAPE (Pat, Dec 23) are the Modern art under a filter, shaders/ova.gdshader
const LOOKS := ["MODERN", "CLASSIC", "NEO ARCADE", "WORN TAPE", "COLD WORN TAPE"]      # OVA, OVA TAPE and COLD TAPE are out (Pat, Dec 26)
const LOOK_WAS := {"OVA": 0, "OVA TAPE": 3, "COLD TAPE": 4}      # whoever was left on one of those
const LOOK_CRT := [3, 4]              # the ones on the old television
const LOOK_DIR := ["", "classic", "neo", "", ""]
var ova_layer: CanvasLayer
var ova_mat: ShaderMaterial
func set_ova(on: bool, tape: float) -> void:
	if on and ova_layer == null:
		ova_layer = CanvasLayer.new()
		ova_layer.layer = 40                  # under the CRT, so the two can be worn together
		var r := ColorRect.new()
		r.size = Vector2(W * 2.0, H * 2.0)
		r.mouse_filter = Control.MOUSE_FILTER_IGNORE
		ova_mat = ShaderMaterial.new()
		ova_mat.shader = load("res://shaders/ova.gdshader")
		r.material = ova_mat
		ova_layer.add_child(r)
		add_child(ova_layer)
	if ova_layer != null:
		ova_layer.visible = on
		ova_mat.set_shader_parameter("tape", tape)
var look := 0
var look_kept := false
var look_t := 0.0
static var course_id := ""             # which new stage to fly; "" is High Orbit
# ALL FIVE: every stage in one run, one after the other (Pat, Dec 24: make use of tonight). Ships, plates, Fever and score go with you; the
# ship corkscrews out of one sky and climbs into the next. One tally, after the last
static var tour := false
static var craft_n := 0                # 1 to 5: fly one crafted encounter of the stage by itself
const TOUR := ["", "lantern", "swallow", "ebb", "heart"]
var leg := 0
var leg_t := 9.0                       # since this leg began: the picture comes up out of black
func _crafts() -> Array:
	return load("res://scripts/courses/%s.gd" % ("high" if course_id == "" else course_id)).new().crafted()
# one encounter flown by itself comes straight round again with three fresh ships, until you leave from the pause menu
func _again() -> void:
	shots.clear(); foes.clear(); lasers.clear()
	for i in 3: rings[i].fill(null)
	heat = 0.0; lives = LIVES; score = 0; leg_t = 0.0
	tide_k = 1.0                         # Ebb may have left the tide standing still
	stage = preload("res://scripts/stage.gd").new(self)
	boss = null; song_boss = false; hush_song = false
	enter_t = ENTRY
	pos = Vector2(W / 2.0, H + 30.0)
# TEST ONLY (--econ, the tour baseline): every counter as a leg ends, so each stage can be read on its own. Changes nothing in play
func _econ_leg(i: int) -> void:
	if econ == null: return
	if not ("legs" in econ): econ["legs"] = []
	if econ.legs.size() > i: return
	var c := {}
	for k in econ.keys():
		if typeof(econ[k]) == TYPE_FLOAT or typeof(econ[k]) == TYPE_INT: c[k] = snappedf(float(econ[k]), 0.001)
	econ.legs.append({"leg": i, "course": TOUR[i] if tour else course_id, "t": snappedf(t, 0.1), "score": score, "deaths": stats.deaths, "lives": lives, "ships_won": extra_i,
		"cleared": i < leg or clear_t >= 0.0, "c": c})
func _next_leg() -> bool:
	if not tour or leg >= TOUR.size() - 1: return false
	leg += 1
	leg_t = 0.0
	if mode == "bot": print("TOUR leg %d ends t=%.1f score=%d deaths=%d ships=%d" % [leg, t, score, stats.deaths, lives])
	if mode == "bot" and econ != null:      # TEST ONLY: the Dare's counts so far, so each stage's share can be read off the differences
		var q := {}
		for k in ["t_full", "t_dare", "dare_thick", "dare_thick_all", "dare_near_n", "dare_near_all_n", "dare_banked", "dare_banked_n", "dare_clock_n"]: q[k] = snappedf(float(econ.get(k, 0.0)), 0.01)
		print("ECONLEG %d %s" % [leg, JSON.stringify(q)])
	_econ_leg(leg - 1)      # TEST ONLY (--econ)
	course_id = TOUR[leg]
	tide_k = 1.0                         # Ebb may have left the tide standing still
	shots.clear(); foes.clear(); lasers.clear(); parts.clear(); popups.clear()
	stage = preload("res://scripts/stage.gd").new(self)
	boss = null; song_boss = false; hush_song = false; quiet_end = false; radio.cut(); plate = {}; victory = {}; bg.ecl_on = false; bg.wreck = {}; bg.tr_t = -1.0
	_boss_seen = null; _boss_paid = false
	enter_t = ENTRY
	pos = Vector2(W / 2.0, H + 30.0)
	return true
# the filter's name, top right for a moment after you switch (Pat, Dec 24 12:43 PM: it was small and at the bottom)
func _look_name(a: float) -> void:
	if look_t <= 0.0: return
	var k := a * minf(1.0, look_t * 2.0)
	var y := 30.0 if old_hud == false and hud != null and hud.wide or mode != "play" or menus.view != "" else 84.0      # under the score line when that is in the picture
	for d in [Vector2(-1, 0), Vector2(1, 0), Vector2(0, -1), Vector2(0, 1), Vector2(1, 2)]:
		draw_string(ThemeDB.fallback_font, Vector2(0, y) + d, LOOKS[look], HORIZONTAL_ALIGNMENT_RIGHT, W - 12, 16, Color(INK_C, k))
	draw_string(ThemeDB.fallback_font, Vector2(0, y), LOOKS[look], HORIZONTAL_ALIGNMENT_RIGHT, W - 12, 16, Color(C_BONE, k))

func set_look(i: int) -> void:
	look = posmod(i, LOOKS.size())
	look_t = 2.5
	set_ova(look >= 3, 1.0)
	if ova_mat != null: ova_mat.set_shader_parameter("cold", 1.0 if look == 4 else 0.0)
	if ova_mat != null and look != 4: ova_mat.set_shader_parameter("paint", 0.0)
	set_crt(menus.crt or look in LOOK_CRT or OS.get_cmdline_user_args().has("--crt"))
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
	draw_texture_rect(lt(k), Rect2(tl, Vector2(w, h)), false, mod * foe_mod * white_k)

# light that is hottest in the middle and fades smoothly to nothing, at any size (glow() bakes a picture per size)
var _lamp: GradientTexture2D
func lamp(p: Vector2, r: float, col: Color) -> void:
	if _lamp == null:
		var gr := Gradient.new()
		gr.offsets = PackedFloat32Array([0.0, 0.12, 0.3, 0.55, 0.8, 1.0])
		gr.colors = PackedColorArray([Color.WHITE, Color(1, 1, 1, 0.78), Color(1, 1, 1, 0.42), Color(1, 1, 1, 0.15), Color(1, 1, 1, 0.035), Color(1, 1, 1, 0.0)])
		_lamp = GradientTexture2D.new()
		_lamp.gradient = gr
		_lamp.width = 256
		_lamp.height = 256
		_lamp.fill = GradientTexture2D.FILL_RADIAL
		_lamp.fill_from = Vector2(0.5, 0.5)
		_lamp.fill_to = Vector2(1.0, 0.5)
	draw_texture_rect(_lamp, Rect2(p - Vector2(r, r), Vector2(r, r) * 2.0), false, col)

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


# a pulse runs down every stroke from the hand that wrote it: the ink swells and lights as it goes by
func _ink_pulse(b: Shot) -> float:
	return maxf(0.0, sin(b.seq * 0.30 + t * 8.5) - 0.35) / 0.65

func _ink_key(b: Shot, ph: int) -> String:
	var fa: float = b.face if not is_nan(b.face) else atan2(b.vy, b.vx)
	var d := posmod(int(round(fa / (TAU / 16.0))), 16)
	var pu := _ink_pulse(b)
	if b.look == 30: return "pb_blade%d_%d" % [d, 2 if pu > 0.7 else (ph & 1)]
	var w: float = (b.wt if b.wt >= 0.0 else (0.9 if b.look == 20 else 0.5)) + 0.34 * pu
	var f := 2 if pu > 0.55 else (ph & 1)
	return ("pb_petal%d_%d" % [d, f]) if w > 0.70 else (("pb_drop%d_%d" % [d, f]) if w > 0.30 else "pb_bead_%d" % f)

# the wet line between two touches of the brush, under every bullet
func _draw_ink_lines() -> void:
	# gathered by width, so a whole screen of strokes is a dozen drawings and not a thousand
	var dark := {}
	var lit := {}
	for b in shots:
		var a = b.link
		if a == null: continue
		if a.seen < sim_n - 1:
			b.link = null
			continue
		var p := Vector2(b.x, b.y)
		var q := Vector2(a.x, a.y)
		if p.distance_squared_to(q) > 484.0: continue
		var w: float = snappedf(1.0 + 3.0 * minf(b.wt, a.wt), 0.5)
		if not dark.has(w):
			dark[w] = PackedVector2Array()
			lit[w] = [PackedVector2Array(), PackedColorArray()]
		dark[w].append(p)
		dark[w].append(q)
		lit[w][0].append(p)
		lit[w][0].append(q)
		lit[w][1].append(Color(0.96, 0.52, 0.74, 0.35 + 0.5 * _ink_pulse(b)))
	for w in dark: draw_multiline(dark[w], Color(0.56, 0.12, 0.36, 0.62), w + 1.5)
	for w in lit: draw_multiline_colors(lit[w][0], lit[w][1], maxf(1.0, w * 0.5))

# every bullet picture and its dark rim on one sheet: a screen of bullets is then one drawing for the graphics card, not one each
var sheet: ImageTexture = null
var sheet_at := {}                     # key -> [body rect, body half size, rim rect, rim half size]
func _sheet_build() -> void:
	var L: Array = []
	for lk in [40, 41]: for f in 4: _big_key(lk, f)
	for k in tex:
		if not str(k).begins_with("pb_") or str(k).begins_with("pb_shot"): continue
		var im: Image = tex[k].get_image()
		if im.is_compressed(): im.decompress()
		im.convert(Image.FORMAT_RGBA8)
		_rim_make(k)
		L.append([k, im, _ink_cache[k].get_image()])
	const SW := 1024
	var x := 2
	var y := 2
	var row := 0
	var at := []
	for q in L:
		for j in [1, 2]:
			var w: int = q[j].get_width()
			var h: int = q[j].get_height()
			if x + w + 2 > SW:
				x = 2
				y += row + 2
				row = 0
			at.append([q[0], j, q[j], Rect2i(x, y, w, h)])
			x += w + 2
			row = maxi(row, h)
	var out := Image.create(SW, y + row + 2, false, Image.FORMAT_RGBA8)
	for q in at:
		out.blit_rect(q[2], Rect2i(Vector2i.ZERO, q[3].size), q[3].position)
		if not sheet_at.has(q[0]): sheet_at[q[0]] = [null, Vector2.ZERO, null, Vector2.ZERO]
		var size: Vector2 = Vector2(dims[q[0]].w, dims[q[0]].h) if q[1] == 1 else Vector2(q[3].size) / 2.0
		sheet_at[q[0]][q[1] * 2 - 2] = Rect2(q[3])
		sheet_at[q[0]][q[1] * 2 - 1] = size
	sheet = ImageTexture.create_from_image(out)

func _draw_shots() -> void:
	if shots.is_empty(): return
	if sheet == null: _sheet_build()
	var ents: Array = []
	ents.resize(shots.size())
	var i := 0
	for b in shots:
		var it: Array = sheet_at[_shot_key(b, int(t * 10.0 + b.p0))]
		ents[i] = it
		i += 1
		if b.wait > 0.0: continue
		var sz: Vector2 = it[3]
		draw_texture_rect_region(sheet, Rect2(round(b.x * 2.0 - sz.x) * 0.5, round(b.y * 2.0 - sz.y) * 0.5, sz.x, sz.y), it[2])
	i = 0
	for b in shots:
		var it: Array = ents[i]
		i += 1
		var sz: Vector2 = it[1]
		var rc := Rect2(round(b.x * 2.0 - sz.x) * 0.5, round(b.y * 2.0 - sz.y) * 0.5, sz.x, sz.y)
		if b.wait > 0.0: draw_texture_rect_region(sheet, rc, it[0], Color(1, 1, 1, 0.38))      # not live yet: a ghost with no rim. It snaps solid as it goes (FV.fair)
		else: draw_texture_rect_region(sheet, rc, it[0])

# the storm's big slow bullets (family/gunshipStorm.gd), 26 and 44 px, painted once in the bullets' own pinks at the same pixel size.
# FV.big_look: 2 halo, the game's own; 3 cell, kept for a later stage
const BIG_G := [Color8(58, 8, 36), Color8(92, 16, 58), Color8(130, 30, 84), Color8(170, 48, 112), Color8(208, 76, 142), Color8(238, 116, 172), Color8(252, 160, 202), Color8(255, 204, 228), Color8(255, 242, 249)]
func _big_px(v: int, u: float, o: Vector2, f: int, R: float) -> Color:
	# u 0 centre .. 1 edge
	if v == 3:                              # cell: a thin skin, see-through flesh, a white nucleus that floats off centre
		if u > 1.0 - 1.2 / R: return BIG_G[2]
		if u > 1.0 - 2.6 / R: return BIG_G[7]
		var nu := (o / R - Vector2(-0.16 + 0.06 * [0, 1, 0, -1][f], -0.12 + 0.06 * [-1, 0, 1, 0][f])).length()
		if nu < 0.27: return BIG_G[8]
		if nu < 0.36: return BIG_G[6]
		if nu < 0.44: return BIG_G[4]
		var c: Color = BIG_G[4 if u > 0.80 else (3 if u > 0.62 else 2)]
		c.a = 0.84
		return c
	var bre: float = [0.0, 0.5, 1.0, 0.5][f]
	# halo: a ring of light with dark inside it, a spark in the middle
	var q := absf(u - 0.74) * R
	if u > 1.0 - 1.1 / R: return BIG_G[1]
	if q < 0.09 * R + 0.4: return BIG_G[8]
	if q < 0.15 * R + 0.6: return BIG_G[6]
	if q < 0.22 * R + 0.8: return BIG_G[4]
	if u < 0.13 + 0.05 * bre: return BIG_G[8]
	if u < 0.22 + 0.05 * bre: return BIG_G[5]
	var c: Color = BIG_G[1]
	c.a = 0.62
	return c

func _big_key(lk: int, f: int) -> String:
	var k := "pb_big%d_%d" % [lk, f]
	if tex.has(k): return k
	var R := 13.0 if lk == 40 else 22.0
	var n := int(R) * 2 + 1
	var im := Image.create(n * 2, n * 2, false, Image.FORMAT_RGBA8)
	var v := int(FV.big_look)
	for y in n:
		for x in n:
			var o := Vector2(x - R, y - R)
			var d := o.length()
			if d > R + 0.2: continue
			im.fill_rect(Rect2i(x * 2, y * 2, 2, 2), _big_px(v, d / R, o, f, R))
	tex[k] = ImageTexture.create_from_image(im)
	dims[k] = {"w": float(n), "h": float(n)}
	return k

func _shot_key(b: Shot, ph: int) -> String:
	match b.look:
		40, 41: return _big_key(b.look, ph & 3)
		20, 21, 30:
			return _ink_key(b, ph)
		22: return _ink_key(b, ph) if b.wt >= 0.0 else "pb_bead_%d" % (ph & 1)
		3: return "pb_thorn%d_%d" % [_dir16(b.vx, b.vy), ph & 1]
		11: return "pb_lance%d_%d" % [_dir16(b.vx, b.vy), ph & 1]
		1: return "pb_rice%d_%d" % [_dir16(b.vx, b.vy) & 7, ph & 1]
		2: return "pb_orb_%d" % (ph & 3)
		10: return "pb_spore_%d" % (ph & 3)
	return "pb_seed_%d" % (ph & 3)

const INK_R := 2
const INK_C := Color8(6, 2, 10, 216)
var _ink_cache := {}

func _rim_make(k: String) -> void:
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

var _soft_cache := {}
func _soft_t(R: int, core: bool) -> ImageTexture:
	var k := R * 2 + int(core)
	if _soft_cache.has(k): return _soft_cache[k]
	var n := R * 2 + 1
	var im := Image.create(n, n, false, Image.FORMAT_RGBA8)
	var cr := maxf(0.9, R * 0.11)
	for y in n:
		for x in n:
			var d := Vector2(x - R, y - R).length()
			var u := minf(1.0, d / (R + 0.5))
			var a := exp(-(d / cr) * (d / cr)) if core else exp(-3.1 * u) * (1.0 - u) * (1.0 - u * u)
			im.set_pixel(x, y, Color(1, 1, 1, a))
	_soft_cache[k] = ImageTexture.create_from_image(im)
	return _soft_cache[k]

func glow(c: Vector2, r: float, col: Color) -> void: glow_on(self, c, r, col)

# the glow an enemy shows as it is about to fire: one amber for all of them, the enemies' own C_AMBER (Pat, Dec 22 4:50 PM: "tuned to an
# amber color across the board"). glow() pulls its light toward ember orange, so nothing that warns of a shot goes through it.
# k 0..1 = how close the shot is.
const AMBER_HOT := Color8(255, 236, 186)
func tell(c: Vector2, k: float, r: float) -> void:
	if k <= 0.0: return
	var R := maxi(2, int(round(r * 1.5 * (0.55 + 0.45 * k))))
	var tl := Vector2(round(c.x) - R, round(c.y) - R)
	var sz := Vector2(R * 2 + 1, R * 2 + 1)
	draw_texture_rect(_soft_t(R, false), Rect2(tl, sz), false, Color(C_AMBER, minf(1.0, 0.35 + 0.65 * k)))
	var b := maxi(2, int(R * 0.7))      # its body: solid amber, so it reads on bright bone and at speed
	for i in 2: draw_texture_rect(_soft_t(b, false), Rect2(Vector2(round(c.x) - b, round(c.y) - b), Vector2.ONE * (b * 2 + 1)), false, Color(C_AMBER, k))
	draw_texture_rect(_soft_t(R, true), Rect2(tl, sz), false, Color(AMBER_HOT, k))

# how lit a gun is on a repeating cycle: q now, it fires at `at` and keeps firing for `hold`, the cycle is `per` long
static func tell_k(q: float, at: float, hold: float, per: float) -> float:
	if at >= per: return 0.0
	var since := fposmod(q - at, per)
	if since < hold: return 0.8
	var out := 1.0 - (since - hold) / 0.08 if since < hold + 0.08 else 0.0
	var left := per - since
	return maxf(out * 0.8, smoothstep(0.0, 1.0, 1.0 - left / TELL_T) if left < TELL_T else 0.0)

# a small enemy's glow, from the times its shots leave: d.tells = [[its own time, from its centre x, y, size], ...]
const TELL_T := 0.34
func _draw_tells(f) -> void:
	for q in f.d.get("tells", []):
		var left: float = q[0] - f.t
		if left > TELL_T or left < -0.06: continue
		tell(Vector2(f.x + q[1], f.y + q[2]), smoothstep(0.0, 1.0, 1.0 - left / TELL_T) if left > 0.0 else 1.0 + left / 0.06, q[3])

func glow_on(cv, c: Vector2, r: float, col: Color) -> void:
	# a soft dot of light that fades out in steps (Pat's note Dec 18: glows, not flat discs); enemy glow is amber and
	# never outshines a bullet
	var R := maxi(2, int(round(r * 1.5)))
	var tl := Vector2(round(c.x) - R, round(c.y) - R)
	if col.h > 0.02 and col.h < 0.17 and col.s > 0.2:
		# amber and ember light (enemies): one smooth fall-off to a hot point. The stepped discs with a flat core on top
		# read as orange circles (Pat's notes, Dec 21: sockets, chin core, faces).
		cv.draw_texture_rect(_soft_t(R, false), Rect2(tl, Vector2(R * 2 + 1, R * 2 + 1)), false, Color(col.lerp(Color(1.0, 0.36, 0.10), 0.35), minf(1.0, col.a * 1.8)))
		cv.draw_texture_rect(_soft_t(R, true), Rect2(tl, Vector2(R * 2 + 1, R * 2 + 1)), false, Color(col.lightened(0.7), minf(1.0, col.a * 2.4)))
		return
	cv.draw_texture_rect(_glow_t(R), Rect2(tl, Vector2(R * 2, R * 2)), false, Color(col.lightened(0.22), col.a))
	if cv == self: energy.glow_core(c, r, col)

func _draw_laser(h: Laser) -> void:
	var e := beam_ends(h)
	var col := Color8(255, 61, 90) if h.red else Color8(255, 90, 210)
	if h.t < h.warn:
		var k := h.t / h.warn
		var on := int(t * (16.0 + 30.0 * k)) % 2
		draw_line(e[0], e[1], Color(col, 0.2 + 0.5 * k * on), 1.0)
		tell(e[0], k, 7.0)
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
	# amber chevrons at the view edge where a line is about to enter; heavies get one at the top while they come in.
	# Pat's play note, Dec 19: "bigger and bolder, they get lost easily": three big chevrons on a dark ink rim.
	var cx: float = round(pan)
	for w in stage.warns:
		if int(w.t * 8.0) % 2 == 1: continue
		var x: float = cx + 4.0 if w.side < 0 else cx + W - 4.0
		var s: float = -w.side
		for k in 3:
			var xo: float = x + s * (k * 9.0 + 7.0)
			var pts := PackedVector2Array([Vector2(xo - s * 7.0, w.y - 11.0), Vector2(xo, w.y), Vector2(xo - s * 7.0, w.y + 11.0)])
			draw_polyline(pts, INK_C, 6.0)
			draw_polyline(pts, C_AMBER, 3.0)
	for f in foes:
		if f.heavy > 0.0 and f.y < 10.0 and f.t < 2.0 and int(t * 8.0) % 2 == 0:
			var x2 := clampf(f.x, cx + 14.0, cx + W - 14.0)
			for k in 2:
				var yo := 6.0 + k * 9.0
				var pts := PackedVector2Array([Vector2(x2 - 11.0, yo), Vector2(x2, yo + 7.0), Vector2(x2 + 11.0, yo)])
				draw_polyline(pts, INK_C, 6.0)
				draw_polyline(pts, C_AMBER, 3.0)

func _dir16(vx: float, vy: float) -> int:
	return ((int(round(atan2(vy, vx) / (TAU / 16.0))) % 16) + 16) % 16

# a thrown plate. In Fever they are plates and not two-pixel dots: slim darts going out, big ones with a long tail coming home
func _draw_shard(s: Shard) -> void:
	if not fever_on:
		draw_rect(Rect2(round(s.x) - 1, round(s.y) - 1, 2, 2), C_GOLD)
		return
	var q := Vector2(round(s.x), round(s.y))
	var back := -Vector2(s.vx, s.vy).normalized()
	if not s.home:      # bone is armour, gold is score: a thrown plate is a slim bone dart along its flight
		var side := Vector2(-back.y, back.x)
		draw_colored_polygon(PackedVector2Array([q - back * 7.0, q + side * 3.5, q + back * 8.0, q - side * 3.5]), C_INK)
		draw_colored_polygon(PackedVector2Array([q - back * 5.5, q + side * 2.0, q + back * 6.5, q - side * 2.0]), C_BONE)
		return
	if s.vx != 0.0 or s.vy != 0.0:
		for j in 12: draw_rect(Rect2((q + back * (6.0 + j * 2.5)).round() - Vector2(1, 1), Vector2(2, 2)), Color(C_BONE, 0.85 - j * 0.065))
	draw_colored_polygon(PackedVector2Array([q + Vector2(0, -9), q + Vector2(7, 0), q + Vector2(0, 9), q + Vector2(-7, 0)]), C_INK)
	draw_colored_polygon(PackedVector2Array([q + Vector2(0, -7), q + Vector2(5, 0), q + Vector2(0, 7), q + Vector2(-5, 0)]), C_BONE)
	draw_colored_polygon(PackedVector2Array([q + Vector2(0, -7), q + Vector2(5, 0), q + Vector2(0, 0)]), Color.WHITE)

func _draw() -> void:
	if mode == "title":
		areas.tick(get_process_delta_time())
		if not areas.on: bg.draw(0.0)
		var scr: String = front.which() if front != null else ""
		if scr == "hangar": menus.draw_show()      # front.gd shows it in the hangar's dark stripe
		elif scr == "":
			_draw_title()
			menus.draw()
		return
	if not areas.on:
		bg.draw(pan)
		if show != null: show.draw_bg()
	areas.tick(get_process_delta_time())
	if ova_mat != null and look == 4:
		if areas.on: ova_mat.set_shader_parameter("scenery", areas.vp.get_texture())
		ova_mat.set_shader_parameter("paint", 1.0 if areas.on and mode != "title" else 0.0)
		ova_mat.set_shader_parameter("veil", Color(6 / 255.0, 4 / 255.0, 10 / 255.0, clampf(dim, 0.0, 1.0)))
	_lit_lights()
	# the view slides up to 90 toward the side the ship flies to
	hunter_death.refresh()
	var sk := Vector2.ZERO
	if shake > 0.0:
		var k := minf(1.0, shake) * 3.0
		sk = Vector2(round(sin(t * 91.0) * k), round(cos(t * 77.0) * k))
	draw_sk = sk
	draw_set_transform(Vector2(-round(pan), 0) + sk)
	if dim > 0.005: draw_rect(Rect2(-PAN, 0, W + 2 * PAN, H), Color8(6, 4, 10, int(255 * minf(1.0, dim))))
	# LEECH The Hollow: the pocket of space opens under everything that moves (enemies, shots, bullets stay on top)
	if hollow != null and hollow.openness > 0.001: draw_texture_rect(hollow.get_texture(), hollow.bounds(pos), false)
	for f in foes:
		if not f.cache: continue
		if f.drw.is_valid(): f.drw.call(f)   # caches sit under the enemies (the vault draws itself)
		else: _spr(("st_pod1" if f.hp < f.hp0 * 0.5 else "st_pod0"), Vector2(f.x, f.y), f.scale)
	if stage != null and stage.course != null: stage.course.draw_back()
	_draw_fleet()
	blasts.draw_smoke()        # behind every enemy
	for f in foes:
		if f.cache: continue
		var c3 := Vector2(f.x, f.y)
		if f.draw_kind == "none": continue
		# a white hit flash for two frames after each hit, so every shot that lands reads (Pat note16)
		foe_mod = Color.WHITE if f == boss or f.key.begins_with("bio_r1") else hit_mod(f)
		if f.drw.is_valid(): f.drw.call(f)
		elif f.banked: _spr(f.key + str(f.bk + 3), c3)
		else: _spr(f.key, c3)
		foe_mod = Color.WHITE
		if f.d.has("tells"): _draw_tells(f)
	if stage != null and stage.course != null: stage.course.draw_front()
	_draw_warnings()
	if hud != null and not old_hud: hud.draw_field()
	else: _hud_backs()   # over the hulls, under the ship, lasers and every enemy bullet, so it never dims a threat
	_draw_parts()
	blasts.draw_fire()
	hunter_death.draw_under()
	if show != null: show.draw_fx()
	hunter.draw_rags()
	_draw_rings()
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
				if g.fly > 0.0:
					# no line back to where it was caught in Fever: it hung off the ship like a string (Pat, Dec 22 8:10 PM)
					if not fever_on: energy.draw_strand(Vector2(g.fx, g.fy), p, 1.0 - g.fly / GRAFT_FLY)
				var q := Vector2(round(p.x), round(p.y))
				draw_colored_polygon(PackedVector2Array([q + Vector2(0, -3), q + Vector2(3, 0), q + Vector2(0, 3), q + Vector2(-3, 0)]), C_INK)
				draw_colored_polygon(PackedVector2Array([q + Vector2(0, -2), q + Vector2(2, 0), q + Vector2(0, 2), q + Vector2(-2, 0)]), C_BONE)
		var blink := inv > 0.0 and int(t * 20.0) % 2 == 0
		var drawn: bool = hunter.draw(blink)
		energy.draw_seats()
		# the graze ring (Pat, Dec 9; back by his ask Dec 18): a faint circle at the graft radius around the heart,
		# flaring as a bullet enters it, so you can see where a seed gets caught
		if victory.is_empty(): hunter._px_arc(round(pos.x), round(pos.y), graze_r(), 1 if ride() < 0.6 else 2, (C_GOLD if fever_on and plate_count() == 36 else Color8(0xb8, 0xff, 0xcf).lerp(Color(GRAFT_PINK[1]), ride())) * Color(1, 1, 1, 0.3 + graze_flash * 0.55 + (0.35 + 0.25 * sin(t * (7.0 if not og_ready else 14.0)) if fever_on and plate_count() == 36 else 0.0)))      # Fever: a full shell turns the ring gold and it beats: spend it
		if not drawn and not blink:
			var c := pos - SHIP_PIVOT
			_spr("hv_fl%d" % (int(t * 20.0) % 2), c)
			_spr("hv_ship%d" % int(round(hvk * 3.0)), c)
		if focus:
			draw_circle(Vector2(round(pos.x), round(pos.y)), 2.0, C_CYAN)
		weapons.draw_muzzle(pos)
	for s in shards:
		if not s.home: _draw_shard(s)
	for h in lasers: _draw_laser(h)
	_draw_popups()
	if fever_on:
		for s in shards: if s.home: _draw_shard(s)      # over the gold, the medals and the numbers; only enemy bullets are above them
	_draw_threads(get_process_delta_time())
	if not shv.is_empty(): _draw_shaves()
	scrape.draw()
	draw_set_transform(Vector2.ZERO)
	radio.draw_flight()
	draw_set_transform(Vector2(-round(pan), 0) + sk)
	# enemy bullets last: always the brightest thing on screen
	# each shot's bold dark rim is its own shape grown two art pixels (the HTML ink rim, Pat's note Dec 18), drawn
	# for every shot before any shot body, so a rim never covers a neighbour
	_draw_ink_lines()
	_draw_shots()
	_draw_og_over()
	if shot_f != null and boss != null:
		shot_marks = shot_marks.filter(func(m): return t - m[2] < 0.35)
		for m in shot_marks:
			var o: Vector2 = Vector2(boss.x, boss.y) + m[0]
			draw_line(o, o + Vector2.from_angle(m[1]) * 26.0, Color(0.3, 1.0, 0.3, 0.9), 1.0)
			draw_circle(o, 2.5, Color(0.3, 1.0, 0.3))
	draw_set_transform(Vector2.ZERO)
	if not og_fx.is_empty():
		var kk: float = og_fx.t / OG_LIFE
		draw_rect(Rect2(0, 0, W, H), Color(Color8(0xff, 0xb3, 0x47), maxf(0.0, 0.35 * (1.0 - kk) * (0.8 + 0.2 * sin(og_fx.t * 18.0)))))
	if old_hud: _draw_old_hud()
	else: _draw_wisps()
	if not old_hud: _look_name(1.0)
	if ship_t > 0.0: ship_t -= get_process_delta_time()
	var font := ThemeDB.fallback_font
	if warn_sign != null and warn_sign.wants(plate): warn_sign.draw()
	elif not plate.is_empty():
		var u: float = plate.t / plate.dur
		var al := minf(1.0, minf(plate.t * 3.0, (1.0 - u) * 4.0))
		var col := Color(C_HUD, al)
		draw_string(font, Vector2(0, 250), plate.a, HORIZONTAL_ALIGNMENT_CENTER, W, 22, Color(C_BONE, al))
		draw_string(font, Vector2(0, 268), plate.b, HORIZONTAL_ALIGNMENT_CENTER, W, 9, col)
		draw_string(font, Vector2(0, 282), plate.c, HORIZONTAL_ALIGNMENT_CENTER, W, 8, col)
	if leg_t < 1.2:
		leg_t += get_process_delta_time()
		draw_rect(Rect2(0, 0, W, H), Color(0, 0, 0, clampf(1.0 - (leg_t - 0.25) / 0.9, 0.0, 1.0)))
	var up: String = front.which() if front != null else ""
	if up != "": pass
	elif clear_t >= 0.0 and menus.view == "": _draw_clear()
	if up == "" and over_t >= 0.0 and menus.view == "": _draw_over()
	if up == "" and story != null and story.active(): story.draw()
	if up == "" and paused: _draw_pause()
	if flash > 0.0:
		# Flashes SOFT in the options draws the white at half strength; what it clears is the same
		draw_rect(Rect2(0, 0, W, H), Color(1, 1, 1, minf(1.0, flash) * menus.flash_k()))
	if up == "": menus.draw()
	if radio.on() and (hud == null or not hud.wide): radio.draw_scene(self, Rect2(0, 0, W, H))
	if perf != null: perf.draw()
	if review: _draw_review()


# ---------------------------------------------------------------- Overgrowth release as hot light (Pat note76, Dec 20)
# "the actual overgrowth attack still drawn with flat circles? can we make these more hot and glowy?" On the add-blend
# glow node: each front is a white-hot leading line exactly at the radius it clears (Muse: no fake reach), heat falling
# back inside it in uneven amber bands, and a few hot flecks tearing off just behind the line. Cream-white to amber,
# not pickup gold; Overgrowth's second ring keeps its graft mint. FLASHES SOFT tones it all down.
const RL_HOT := Color(1.0, 0.97, 0.88)
const RL_MID := Color(1.0, 0.70, 0.30)
const RL_DEEP := Color(0.78, 0.33, 0.10)
const RL_MINT := [Color(0.92, 1.0, 0.95), Color(0.72, 1.0, 0.81), Color(0.23, 0.66, 0.48)]

func _hot_front(node: CanvasItem, c: Vector2, r: float, a: float, cols: Array, w: float, seed: float) -> void:
	if a <= 0.01 or r <= 2.0: return
	var seg := clampi(int(r * 0.45), 24, 140)
	for i in 4:
		var rr: float = r - w * (0.7 + i * 1.15)
		if rr <= 1.0: break
		var pts := PackedVector2Array()
		for j in seg + 1:
			var th := j * TAU / seg
			var wob: float = (0.5 + 0.5 * sin(th * 7.0 + seed + t * 6.0) * sin(th * 3.0 - seed * 2.0 + t * 4.3)) * w * 1.1
			pts.append(c + Vector2(cos(th), sin(th)) * (rr - wob))
		node.draw_polyline(pts, Color(cols[1] if i < 2 else cols[2], a * [0.32, 0.18, 0.1, 0.05][i]), w * (0.6 + i * 0.35))
	node.draw_arc(c, r - w * 0.3, 0.0, TAU, seg, Color(cols[1], a * 0.8), maxf(1.0, w * 0.45))
	node.draw_arc(c, r, 0.0, TAU, seg, Color(cols[0], a), maxf(1.0, w * 0.25))
	var soft: Texture2D = node.soft
	for i in 18:
		var th: float = seed * 1.7 + i * TAU / 18.0 + sin(t * 3.0 + i) * 0.15
		var d: float = r - w * (0.6 + 1.6 * absf(sin(seed + i * 2.3 + t * 9.0)))
		var q := c + Vector2(cos(th), sin(th)) * d
		var rb: float = w * (0.9 + 0.7 * absf(sin(i * 1.3 + t * 7.0)))
		node.draw_texture_rect(soft, Rect2(q.x - rb, q.y - rb, rb * 2.0, rb * 2.0), false, Color(cols[0], a * 0.7))

func draw_release_light(node: CanvasItem) -> void:
	if mode != "play": return
	var fk: float = menus.flash_k() if menus != null else 1.0
	var hot := [RL_HOT, RL_MID, RL_DEEP]
	for w in rel_waves:
		var k: float = 1.0 - w.a / 0.4
		_hot_front(node, pos, w.R * (1.05 - k * 0.4) + 4.0, (0.35 + 0.65 * k) * fk, hot, 2.5 + 3.5 * k, w.R)
	for h in rel_halos:
		var u: float = 1.0 - h.a / 0.35
		var rr: float = h.R * 1.15
		node.draw_texture_rect(node.soft, Rect2(pos.x - rr, pos.y - rr, rr * 2.0, rr * 2.0), false, Color(RL_MID, 0.1 * u * fk))
	for w in og_waves:
		var k: float = w.a / 0.9
		var r: float = 20.0 + 260.0 * w.s * (1.0 - pow(1.0 - k, 2.4))
		_hot_front(node, Vector2(w.x, w.y), r, w.al * (1.0 - k) * fk, hot, 2.0 + 5.0 * (1.0 - k), w.s * 3.1)
	var f := og_fx
	if f.is_empty(): return
	var tt: float = f.t
	var cf := maxf(0.0, 1.0 - tt / 0.5)
	if cf > 0.0:
		# the core flare: soft white-hot light with no hard edge, swelling as it fades
		var rc: float = 30.0 + 90.0 * (1.0 - cf)
		node.draw_texture_rect(node.soft, Rect2(f.x - rc * 1.6, f.y - rc * 1.6, rc * 3.2, rc * 3.2), false, Color(RL_MID, 0.35 * cf * fk))
		node.draw_texture_rect(node.soft, Rect2(f.x - rc * 0.7, f.y - rc * 0.7, rc * 1.4, rc * 1.4), false, Color(RL_HOT, 0.8 * cf * fk))
	for j in 2:
		var tj := tt - j * 0.14
		if tj <= 0.0 or tj > 1.0: continue
		var r := 20.0 + 520.0 * (1.0 - pow(1.0 - tj, 2.4))
		var a := 1.0 - tj
		_hot_front(node, Vector2(f.x, f.y), r, a * fk, RL_MINT if j == 1 else hot, 3.0 + 6.0 * a, 1.3 + j)
	# the petals carry a little light of their own
	var ease := 1.0 - pow(1.0 - minf(1.0, tt / 0.9), 3.0)
	var k2 := tt / OG_LIFE
	var pa := maxf(0.0, 1.0 - maxf(0.0, tt - 0.9) / 1.1)
	for p in f.petals:
		if p.s < 3.0: continue
		var r2: float = 14.0 + 560.0 * ease * p.v
		var q := Vector2(f.x + cos(p.a) * r2, f.y + sin(p.a) * r2 + 40.0 * k2 * k2)
		var rb: float = p.s * 1.6
		node.draw_texture_rect(node.soft, Rect2(q.x - rb, q.y - rb, rb * 2.0, rb * 2.0), false, Color(OG_HUE[p.hue], 0.45 * pa * fk))


# LEECH The Hollow (Pat Dec 20 21:00 CST; ChatGPT's shader and wrapper, scripts/fx/): opens while Focus is held on
# LEECH, closes when it lets go; its edge ripples on a real graft. Looks only: the siphon, its radius and every rule
# are as before; it is no shield and the heart is still lethal.
func _hollow_step(delta: float) -> void:
	if hollow == null: return
	var on: bool = weapons != null and weapons.idx == 5 and focus and alive and mode == "play" and not paused and not weapons.demo and not victory_hidden()
	var fk: float = menus.flash_k() if menus != null else 1.0
	var lean: float = hunter.bank_v() if hunter != null and hunter.ok() else 0.0
	# its sound (Pat Dec 21): a vacuum inhale as it opens, a soft seal as it shuts (placeholders, tools/godot/hollow_sfx.py)
	if on and not hollow_was and hollow.openness < 0.2: sfx.play("lh_open", 0.55, 0.03, 1.0, 250)
	elif not on and hollow_was and hollow.openness > 0.4 and alive: sfx.play("lh_close", 0.4, 0.03, 1.0, 250)
	hollow_was = on
	hollow.step_visual(0.0 if paused else delta, t, on, weapons.leech_depth if weapons != null else 0, pos + Vector2(-round(pan), 0) + draw_sk, hollow_pulse, fk, lean)
	hollow_pulse = 0.0
