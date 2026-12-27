extends Node
# Sound for High Orbit: Pat's recorded effects (audio/sfx/sx_*.mp3, the same files the HTML build inlines), the bio
# voices rendered by tools/godot/render_bio_sfx.mjs (bone snap, arm tear, hull shear, death groan) and the songs with
# their loop points from music/loops.json. Mirrors 03-sound-effects.js: the same volumes, gates and pitch spread,
# the music dips under big blasts, and every dip smears through a low-pass on the Music bus (Q9, Pat's Dec 18
# play note). It also watches the game for the Focus rack and laser charge/fire, so game.gd needs no hooks.
# Silent in headless runs (fixtures, bots) and frame captures.

const SFX_GAIN := 0.9
const MUSIC_GAIN := 0.42
const POOL := 24
const LONG := ["bio_alarm", "bio_groan"]   # long one-off cues (3.4 s, 2.6 s): their own player each
const FILES := ["sx_armor_deflect.mp3", "sx_big_enemy.mp3", "sx_enemy_hit.mp3", "sx_graft.mp3", "sx_graze.mp3",
	"sx_guardian_death.mp3", "sx_gun.mp3", "sx_plate_break.mp3", "sx_release.mp3", "sx_ship_destroyed.mp3",
	"sx_small_kill.mp3", "bio_snap.wav", "bio_snap_big.wav", "bio_tear.wav", "bio_shear.wav", "bio_groan.wav",
	"bio_medal0.wav", "bio_medal1.wav", "bio_medal2.wav", "bio_coin.wav", "bio_cancel.wav",
	"bio_blip_wren.wav", "bio_blip_maro.wav", "bio_fold_in.wav", "bio_fold_out.wav",
	"bio_laser_charge.wav", "bio_laser_fire.wav", "bio_alarm.wav",
	"end_room.wav",                   # the ending: a low rumble round them (tools/godot/ending_art.py)
	"hb_beat.wav", "hb_lub.wav",      # the heart, a real one (tools/godot/heartbeat.py, CC0)
	"tl_thud.wav", "tl_crack.wav",   # TALON spear strikes (synthesized here, Dec 20; Pat note43)
	"tl_surge.wav", "tl_hum.wav", "sh_shing.wav", "tier_up.wav", "tier_down.wav", "lh_open.wav", "lh_close.wav",   # TALON T3 aura coming up, and its throb (tools/godot/talon_sfx.py; stand-ins until ElevenLabs)
	"gz_grain0_0.wav", "gz_grain0_1.wav", "gz_grain0_2.wav", "gz_grain0_3.wav", "gz_grain1_0.wav", "gz_grain1_1.wav", "gz_grain1_2.wav", "gz_grain1_3.wav",
	"gz_grain2_0.wav", "gz_grain2_1.wav", "gz_grain2_2.wav", "gz_grain2_3.wav", "gz_crack0.wav", "gz_crack1.wav", "gz_crack2.wav",
	"gz_sear0_0.wav", "gz_sear0_1.wav", "gz_sear0_2.wav", "gz_sear0_3.wav", "gz_sear1_0.wav", "gz_sear1_1.wav", "gz_sear1_2.wav", "gz_sear1_3.wav", "gz_brand.wav",   # the scrape (tools/godot/graze_sfx.py)
	"vo_warning.mp3", "vo_overgrowth.mp3", "vo_overgrowth_ready.mp3", "vo_chain1.mp3", "vo_chain2.mp3",
	"vo_chain3.mp3", "vo_chain4.mp3", "vo_chain5.mp3", "vo_chain6.mp3", "vo_chain7.mp3", "vo_chain8.mp3",
	"vo_chain9.mp3", "vo_chain_max.mp3", "vo_chain_lost.mp3", "vo_full_graft.mp3", "vo_last_ship.mp3",
	"vo_stage_clear.mp3", "vo_extra_ship.mp3", "vo_high_orbit.mp3",
	"vo_grade_s.mp3", "vo_grade_a.mp3", "vo_grade_b.mp3", "vo_grade_c.mp3", "vo_grade_d.mp3"]
# song: file, where it starts, loop start and end (seconds), fade-in
const SONGS := {
	"title": ["title", 0.0, 23.02, 167.0192, 0.0],
	"bio": ["bio2", 0.0, 5.338, 207.878, 0.0],
	"show": ["bio2", 158.186, 158.186, 223.0, 0.0],   # the showpiece starts here in the song (showpiece.gd SONG_AT)
	"boss": ["boss", 97.333, 109.333, 173.3364, 0.05],
	"results": ["results", 0.0, 1.5, 31.4819, 0.0],
	"gameover": ["gameover", 0.0, 2.93, 25.4049, 0.0],
}

var muted := false
var lib := {}
var pool: Array[AudioStreamPlayer] = []
var nxt := 0
var long_p := {}
var gates := {}
var mus: AudioStreamPlayer
var song := ""
var fade_k := 1.0
var fade_t := 0.0
var duck_k := 1.0      # music level under a blast, eases back to 1
var duck_rel := 1.0
var cue_k := 1.0       # music dip (Pat, Dec 18): banners, player death, pause (held until resume)
var cue_tgt := 1.0
var cue_rate := 2.0
var smear_lp: AudioEffectLowPassFilter   # the dip smear, put on the Music bus menus.gd makes
var smear_hz := 20000.0
var was_focus := false
var laser_seen := {}   # laser instance id -> 0 charging, 1 burning
var log_on := false   # --sfxlog prints what loads and plays (a check without speakers)
var plays := 0
var vo_p: AudioStreamPlayer   # the announcer's own player, so lines never stack (HTML say())
var vo_pri := 0
var vo_until := 0

func _ready() -> void:
	muted = DisplayServer.get_name() == "headless"
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--shot"): muted = true
		if a == "--sfxlog": log_on = true
	if muted: return
	for k in FILES:
		var path: String = "res://audio/sfx/%s" % k
		if ResourceLoader.exists(path): lib[k.get_basename()] = load(path)
	_boom_load()
	if log_on: print("SFX loaded %d of %d" % [lib.size(), FILES.size()])
	for i in POOL:
		var p := AudioStreamPlayer.new()
		add_child(p)
		pool.append(p)
	mus = AudioStreamPlayer.new()
	add_child(mus)
	vo_p = AudioStreamPlayer.new()
	add_child(vo_p)

# one effect: vol is linear (as in the HTML bank() calls), vary spreads the speed, gate_ms keeps a stream from stacking
# silence at the front of two of the files (measured, Dec 22): a graft was heard 55 ms after it happened and a throw swelled in late.
# Fever skips it, so the sound lands with the catch
const LEAD := {"sx_graft": 0.052, "sx_release": 0.045}
func play(k: String, vol: float, vary: float = 0.06, rate: float = 1.0, gate_ms: int = 0) -> void:
	if muted or not lib.has(k): return
	if gate_ms > 0:
		var now := Time.get_ticks_msec()
		if now - int(gates.get(k, -100000)) < gate_ms: return
		gates[k] = now
	var p: AudioStreamPlayer
	if LONG.has(k):
		# a long cue keeps its own player, so a busy fight's hits never take its voice mid-sound (Pat note74: the
		# alarm klaxon was cut off when the 24 shared players came round to it)
		if not long_p.has(k):
			var lp := AudioStreamPlayer.new()
			# Pat note81 (Dec 21): the klaxon kept full volume with the effects turned down; this player was made after
			# Options put the pool on the Effects bus, so it played on Master. It joins the effects now.
			if AudioServer.get_bus_index("Effects") >= 0: lp.bus = "Effects"
			add_child(lp)
			long_p[k] = lp
		p = long_p[k]
	else:
		# the next free player; only when all are busy does the oldest get cut (gunfire used to cut a big blast while
		# others sat idle, C2)
		var at := nxt
		for i in POOL:
			if not pool[(nxt + i) % POOL].playing:
				at = (nxt + i) % POOL
				break
		p = pool[at]
		nxt = (at + 1) % POOL
	p.stream = lib[k]
	p.volume_db = linear_to_db(maxf(0.0001, vol * SFX_GAIN))
	p.pitch_scale = maxf(0.1, rate * (1.0 + randf_range(-vary, vary)))
	p.play(LEAD.get(k, 0.0) if get_parent().get("fever_on") == true else 0.0)
	plays += 1
	if log_on and plays % 50 == 1: print("SFX play #%d %s" % [plays, k])

# ---- the scrape's grains (scripts/scrape.gd). Three players for each side of the ship, so a long grind never takes a voice from the guns
# and blasts, and you hear which side is being rubbed. side: -1 left to 1 right
const GRAIN_PAN := [-0.6, 0.0, 0.6]
var grain_p: Array = []
var grain_i := [0, 0, 0]
func grain(lv: int, take: int, vol: float, rate: float, side: float, kind: String = "grain") -> void:
	var k := "gz_%s%d_%d" % [kind, lv, take]
	if muted or not lib.has(k): return
	if grain_p.is_empty():
		for s in 3:
			var bus := "Graze%d" % s
			if AudioServer.get_bus_index(bus) < 0:      # buses outlive a scene reload
				AudioServer.add_bus()
				var i := AudioServer.bus_count - 1
				AudioServer.set_bus_name(i, bus)
				if AudioServer.get_bus_index("Effects") >= 0: AudioServer.set_bus_send(i, "Effects")
				var fx := AudioEffectPanner.new()
				fx.pan = GRAIN_PAN[s]
				AudioServer.add_bus_effect(i, fx)
			for j in 3:
				var np := AudioStreamPlayer.new()
				np.bus = bus
				add_child(np)
				grain_p.append(np)
	var at := 0 if side < -0.33 else (1 if side < 0.33 else 2)
	grain_i[at] = (grain_i[at] + 1) % 3
	var p: AudioStreamPlayer = grain_p[at * 3 + grain_i[at]]
	p.stream = lib[k]
	p.volume_db = linear_to_db(maxf(0.0001, vol * SFX_GAIN))
	p.pitch_scale = rate
	p.play()

# ---- the random explosions' sounds (Pat, Dec 22 3:14 PM: the polished B, and "stop them from piling up"). One slot for each kind: a new
# small kill takes over from the last small kill, a big one from the last big one, a pop from the oldest of three pops. The one it takes
# over from fades out in two frames, so nothing clicks and nothing stacks. tools/godot/blast_sounds.py
const BOOM_VOL := {"small": 1.0, "big": 1.0, "pop": 1.0}
const BOOM_GATE := {"small": 40, "big": 70, "pop": 18}
var boom_on := true                    # off when a sound is missing
var boom_lib := {}
var boom_slot := {}                    # slot name -> [playing now, the one fading out]
var boom_last := {}                    # kind -> the version heard last, never twice running
var boom_n := {}                       # kind -> how many sounded (checks)
var big_at := -100000
var pop_i := 0

func _boom_load() -> void:
	for i in 8: boom_lib["small%d" % i] = null
	for i in 6: boom_lib["big%d" % i] = null
	for s in 3: for i in 4: for p in 3: boom_lib["pop%d_%d_%d" % [s, i, p]] = null
	for k in boom_lib.keys():
		var q := "res://audio/sfx/blast/%s.ogg" % k
		if ResourceLoader.exists(q): boom_lib[k] = load(q)
		else: boom_on = false

func booming() -> bool:
	return boom_on and not muted and not boom_lib.is_empty()

func boom(kind: String, x: float = 180.0, size: float = 40.0) -> void:
	if not booming(): return
	var now := Time.get_ticks_msec()
	if now - int(gates.get("boom_" + kind, -100000)) < int(BOOM_GATE[kind]): return
	gates["boom_" + kind] = now
	var n := 8 if kind == "small" else (6 if kind == "big" else 4)
	var v := randi() % n
	if v == int(boom_last.get(kind, -1)): v = (v + 1) % n
	boom_last[kind] = v
	boom_n[kind] = int(boom_n.get(kind, 0)) + 1
	var key := "%s%d" % [kind, v]
	var slot := kind
	if kind == "pop":
		pop_i = (pop_i + 1) % 3
		slot = "pop%d" % pop_i
		key = "pop%d_%d_%d" % [0 if size < 36.0 else (1 if size < 62.0 else 2), v, 0 if x < 120.0 else (1 if x < 240.0 else 2)]
	if not boom_slot.has(slot):
		var two := []
		for i in 2:
			var p := AudioStreamPlayer.new()
			if AudioServer.get_bus_index("Effects") >= 0: p.bus = "Effects"
			add_child(p)
			two.append(p)
		boom_slot[slot] = two
	var pr: Array = boom_slot[slot]
	pr.reverse()
	var vol: float = BOOM_VOL[kind]
	if kind == "big": big_at = now
	else: vol *= lerpf(0.45, 1.0, clampf((now - big_at) / 450.0, 0.0, 1.0))      # the small ones make room for a big one
	pr[0].stream = boom_lib[key]
	pr[0].volume_db = linear_to_db(vol * SFX_GAIN)
	pr[0].pitch_scale = randf_range(0.95, 1.06)
	pr[0].play()

func _boom_tick(dt: float) -> void:
	for pr in boom_slot.values():
		if pr[1].playing:
			pr[1].volume_db -= dt * 1500.0
			if pr[1].volume_db < -46.0: pr[1].stop()

# the music dip: the song ducks under banners, the player's death and pause (Pat, Dec 18; wider than the
# HTML LASERS-banner-only dip). Pause holds the duck until resume; banner and death dip and recover.
# The boss WARNING and Overgrowth cues also speak here (Claude's hooks, Dec 18): the HTML alarm() siren
# plus Pat's recorded announcer lines. play() no-ops on a missing file, so these stay silent, not broken,
# until bio_alarm.wav is rendered and the vo_*.mp3 clips are copied into audio/sfx/.
# the announcer (HTML 03b-voice.js say()): a higher pri cuts off a lower line still talking,
# an equal or lower one is skipped, so lines never step on each other.
func say(k: String, pri: int) -> void:
	if muted or not lib.has(k): return
	var now := Time.get_ticks_msec()
	if now < vo_until and pri <= vo_pri: return
	vo_pri = pri
	vo_p.stream = lib[k]
	vo_p.volume_db = linear_to_db(0.9 * SFX_GAIN)
	vo_p.pitch_scale = 1.0
	vo_p.play()
	vo_until = now + int(vo_p.stream.get_length() * 1000.0)
	if log_on: print("SFX voice %s pri %d" % [k, pri])

func cue(what: String, arg: String = "") -> void:
	match what:
		"banner": cue_k = minf(cue_k, 0.45); cue_tgt = 1.0; cue_rate = 0.55
		"death": cue_k = minf(cue_k, 0.15); cue_tgt = 1.0; cue_rate = 0.45
		"pause": cue_tgt = 0.25; cue_rate = 3.0
		"resume": cue_tgt = 1.0; cue_rate = 1.2
		"warning":
			cue_k = minf(cue_k, 0.45); cue_tgt = 1.0; cue_rate = 0.4
			play("bio_alarm", 0.9, 0.0, 1.0, 4000)
			say("vo_warning", 4)
		"overgrowth": say("vo_overgrowth", 5)
		"overgrowth_ready": say("vo_overgrowth_ready", 4)
		"chain":
			var n := int(arg)
			if n >= 10: say("vo_chain_max", 3)
			elif n >= 1: say("vo_chain%d" % n, 2)
		"chain_lost": say("vo_chain_lost", 3)
		"full_graft": say("vo_full_graft", 4)
		"last_ship": say("vo_last_ship", 2)
		"stage_clear": say("vo_stage_clear", 4)
		"grade": say("vo_grade_" + arg.to_lower(), 4)   # "Grade S." on the clear stamp (HTML say('Grade S.'))
		"extra_ship": say("vo_extra_ship", 3)
		# Pat approved Dec 18: vo_high_orbit.mp3 is the "High orbit." phrase cut from vo_stage2.mp3
		# (no stage number). say() no-ops until Claude commits the mp3+import; recipe on #14.
		"stage_start": say("vo_high_orbit", 4)
		# continue / game_over: no recorded lines exist; the songs carry those screens.

# the song pulled down to lvl, then back up over rel seconds (big blasts, the boss's death)
var slam_until := 0                    # the slam plays at full: the throw that set it off may not duck it
func duck(lvl: float, rel: float) -> void:
	if Time.get_ticks_msec() < slam_until: return
	duck_k = minf(duck_k, lvl)
	duck_rel = maxf(0.05, rel)

# Q9 smear: the deeper the dip, the darker the song (03-sound-effects.js smearHz: death 500, banner 800,
# pause held near 600). Driven off the dip levels themselves, so it tracks banner, death, pause and blasts.
func _smear_hz(depth: float) -> float:
	if depth <= 0.15: return 500.0
	if depth <= 0.45: return 500.0 + (depth - 0.15) / 0.3 * 300.0
	if depth >= 0.75: return 4000.0
	return 800.0 * pow(5.0, (depth - 0.45) / 0.3)

func _smear_tick(dt: float) -> void:
	if smear_lp == null:
		var i := AudioServer.get_bus_index("Music")
		if i < 0: return
		# the bus outlives a scene reload (MAIN MENU, back to title): reuse the filter an earlier run left there, opened
		# up again, instead of stacking a second one under it (Pat Dec 20: music muffled after MAIN MENU, because the
		# old filter stayed at its pause setting)
		for e in AudioServer.get_bus_effect_count(i):
			var fx = AudioServer.get_bus_effect(i, e)
			if fx is AudioEffectLowPassFilter:
				smear_lp = fx
				break
		if smear_lp == null:
			smear_lp = AudioEffectLowPassFilter.new()
			smear_lp.resonance = 0.2
			AudioServer.add_bus_effect(i, smear_lp)
		smear_lp.cutoff_hz = 20000.0
		smear_hz = 20000.0
	var depth := minf(cue_k, duck_k)
	var tgt := 20000.0 if depth >= 0.98 else _smear_hz(depth)
	var tau := 0.05 if tgt < smear_hz else 0.5   # falls fast like the HTML ramp, swells back with the dip
	smear_hz = exp(lerpf(log(smear_hz), log(tgt), 1.0 - exp(-dt / tau)))
	smear_lp.cutoff_hz = smear_hz

# Pat's Dec 18 notes: Focus racks in and out (foldIn/foldOut, 06d-lancer-armour.js), lasers charge then fire
# (laserCharge/laserFire). Watched here off the game's own state; no game.gd hooks, Claude's lock untouched.
func _watch() -> void:
	var g = get_parent()
	if g == null or g.get("mode") != "play" or g.get("autoplay"): return
	var foc: bool = g.get("in_focus")
	if foc != was_focus:
		was_focus = foc
		if g.get("alive"): play("bio_fold_in" if foc else "bio_fold_out", 0.5 if foc else 0.42, 0.02, 1.0, 90)
	var live := {}
	for h in g.get("lasers"):
		var id: int = h.get_instance_id()
		live[id] = true
		if not laser_seen.has(id):
			laser_seen[id] = 0
			if h.warn > 0.05: play("bio_laser_charge", 0.9, 0.0, clampf(1.0 / h.warn, 0.7, 1.4), 260)
		if laser_seen[id] == 0 and h.t >= h.warn:
			laser_seen[id] = 1
			play("bio_laser_fire", 0.9, 0.0, 1.0, 160)
	for id in laser_seen.keys():
		if not live.has(id): laser_seen.erase(id)

func music(want: String) -> void:
	if muted: return
	if want != song:
		song = want
		mus.stop()
		if mus_old != null: mus_old.stop()
		old_k = 0.0
		in_k = 1.0
		hush_wait = -1.0
		hushed = false
		if want == "" or not SONGS.has(want): return
		var s: Array = SONGS[want]
		mus.stream = load("res://audio/music/%s.mp3" % s[0])
		fade_t = float(s[4])
		fade_k = 0.0 if fade_t > 0.0 else 1.0
		mus.play(float(s[1]))
		if log_on: print("SFX song %s from %.1f s, stream %s" % [want, float(s[1]), mus.stream != null])

# The song morphs with a swarm (Pat, Dec 22: a volume dip "feels like a glitch"). The stage song has a real passage where
# the band thins out (2:51) and slams back in (2:57.4). hush() slides into it on a beat; drop() goes straight to the slam.
# Left alone the passage reaches the slam by itself. Volume and filter are not touched.
const HUSH_AT := 171.386
const SLAM_AT := 177.386
const BEATS := [20.17, 20.57, 20.93, 21.27, 21.66, 22.06, 22.42, 22.78, 23.16, 23.57, 23.97, 24.39, 24.8, 25.19, 25.61, 26.02, 26.42, 26.83, 27.25, 27.65, 28.06, 28.48, 28.89, 29.29, 29.69, 30.1, 30.51, 30.93, 31.32, 31.74, 32.15, 32.55, 32.96, 33.38, 33.79, 34.19, 34.6, 34.99, 35.42, 35.83, 36.22, 36.64, 37.05, 37.45, 37.86, 38.28, 38.68, 39.09, 39.5, 39.9, 40.3, 40.73, 41.13, 41.54, 41.96, 42.36, 42.76, 43.18, 43.57, 43.99, 44.4, 44.81, 45.21, 45.62, 46.03, 46.44, 46.86, 47.26, 47.67, 48.08, 48.48, 48.91, 49.31, 49.71, 50.12, 50.54, 50.93, 51.34, 51.75, 52.15, 52.56, 52.98, 53.38, 53.78, 54.2, 54.6, 55.01, 55.41, 55.82, 56.23, 56.63, 57.04, 57.45, 57.86, 58.27, 58.68, 59.08, 59.49, 59.9, 60.3, 60.71, 61.11, 61.52, 61.93, 62.33, 62.75, 63.16, 63.58, 63.97, 64.38, 64.78, 65.2, 65.6, 66.0, 66.42, 66.83, 67.22, 67.63, 68.05, 68.45, 68.86, 69.27, 69.67, 70.08, 70.48, 70.89, 71.3, 71.7, 72.11, 72.52, 72.91, 73.33, 73.73, 74.14, 74.55, 74.95, 75.36, 75.77, 76.17, 76.59, 76.99, 77.39, 77.81, 78.22, 78.62, 79.03, 79.44, 79.84, 80.25, 80.65, 81.06, 81.47, 81.87, 82.28, 82.69, 83.09, 83.5, 83.89, 84.31, 84.72, 85.12, 85.53, 85.94, 86.33, 86.74, 87.14, 87.55, 87.96, 88.36, 88.77, 89.18, 89.58, 89.98, 90.38, 90.79, 91.18, 91.6, 92.01, 92.42, 92.82, 93.22, 93.63, 94.04, 94.44, 94.84, 95.26, 95.65, 96.06, 96.46, 96.86, 97.27, 97.66, 98.08, 98.5, 98.91, 99.3, 99.71, 100.11, 100.51, 100.93, 101.32, 101.73, 102.13, 102.54, 102.93, 103.34, 103.75, 104.15, 104.56, 104.98, 105.37, 105.79, 106.18, 106.61, 107.0, 107.39, 107.8, 108.2, 108.61, 109.02, 109.42, 109.82, 110.23, 110.63, 111.04, 111.44, 111.85, 112.26, 112.65, 113.06, 113.46, 113.87, 114.28, 114.68, 115.09, 115.48, 115.89, 116.3, 116.7, 117.12, 117.5, 117.92, 118.32, 118.74, 119.13, 119.54, 119.93, 120.34, 120.74, 121.16, 121.56, 121.96, 122.36, 122.76, 123.17, 123.58, 123.97, 124.38, 124.78, 125.2, 125.6, 126.0, 126.41, 126.8, 127.21, 127.62, 128.02, 128.43, 128.82, 129.23, 129.61, 130.03, 130.44, 130.84, 131.25, 131.66, 132.05, 132.47, 132.86, 133.27, 133.67, 134.07, 134.48, 134.87, 135.28, 135.69, 136.08, 136.5, 136.89, 137.29, 137.69, 138.1, 138.51, 138.9, 139.31, 139.71, 140.11, 140.52, 140.92, 141.33, 141.72, 142.13, 142.54, 142.94, 143.34, 143.75, 144.15, 144.56, 144.95, 145.36, 145.76, 146.16, 146.56, 146.97, 147.37, 147.77, 148.17, 148.57, 148.98, 149.39, 149.78, 150.19, 150.59, 151.0, 151.39, 151.8, 152.2, 152.61, 153.01, 153.4, 153.81, 154.22, 154.61, 155.02, 155.41, 155.82, 156.22, 156.63, 157.02, 157.42, 157.81, 158.22, 158.62, 159.03, 159.42, 159.81, 160.22, 160.61, 161.01, 161.41, 161.82, 162.21, 162.61, 163.0, 163.41, 163.81, 164.2, 164.59, 165.0, 165.41, 165.8, 166.2, 166.59, 166.99, 167.39, 167.79, 168.18, 168.58, 168.99, 169.39, 169.8]
var mus_old: AudioStreamPlayer         # the passage being left, fading out
var old_k := 0.0
var old_rate := 1.0
var in_k := 1.0                        # the passage coming in
var in_rate := 1.0
var hush_wait := -1.0                  # song time of the beat the slide waits for
var hushed := false

func hush() -> void:
	if muted or song != "bio" or hushed or not mus.playing: return
	var now := mus.get_playback_position()
	hush_wait = now
	for q in BEATS:
		if q >= now + 0.02:
			if q - now < 0.6: hush_wait = q
			break

func drop() -> void:
	hush_wait = -1.0
	if hushed and mus.playing and mus.get_playback_position() < SLAM_AT - 0.05:
		_slide(SLAM_AT, 0.012, 0.05)
		duck_k = 1.0
		smear_hz = 20000.0
		slam_until = Time.get_ticks_msec() + 1800
	hushed = false

func _slide(to: float, fade_in: float, fade_out: float) -> void:
	if mus_old == null:
		mus_old = AudioStreamPlayer.new()
		add_child(mus_old)
	mus_old.stop()
	mus_old.bus = mus.bus
	mus_old.stream = mus.stream
	var t := mus
	mus = mus_old
	mus_old = t
	old_k = 1.0
	old_rate = 1.0 / fade_out
	in_k = 0.0
	in_rate = 1.0 / fade_in
	mus.volume_db = -60.0
	mus.play(to)
	if log_on: print("SFX slide to %.2f" % to)

func _slide_tick(dt: float) -> void:
	if hush_wait >= 0.0 and mus.playing and mus.get_playback_position() + AudioServer.get_time_since_last_mix() >= hush_wait:
		hush_wait = -1.0
		hushed = true
		_slide(HUSH_AT, 0.25, 0.5)
	if hushed and mus.get_playback_position() >= SLAM_AT: hushed = false
	in_k = minf(1.0, in_k + dt * in_rate)
	if old_k > 0.0:
		old_k = maxf(0.0, old_k - dt * old_rate)
		mus_old.volume_db = linear_to_db(maxf(0.0001, MUSIC_GAIN * duck_k * cue_k * sin(old_k * PI / 2.0)))
		if old_k <= 0.0: mus_old.stop()

func _process(dt: float) -> void:
	_boom_tick(dt)
	if muted: return
	_watch()
	_slide_tick(dt)
	_smear_tick(dt)
	if song == "": return
	var s: Array = SONGS[song]
	if fade_k < 1.0: fade_k = minf(1.0, fade_k + dt / maxf(0.01, fade_t))
	duck_k = minf(1.0, duck_k + dt / duck_rel)
	cue_k = move_toward(cue_k, cue_tgt, cue_rate * dt)
	mus.volume_db = linear_to_db(maxf(0.0001, MUSIC_GAIN * fade_k * duck_k * cue_k * sin(in_k * PI / 2.0)))
	if mus.playing and mus.get_playback_position() >= float(s[3]): mus.seek(float(s[2]))
	elif not mus.playing: mus.play(float(s[2]))
