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
	"tl_thud.wav", "tl_crack.wav",   # TALON spear strikes (synthesized here, Dec 20; Pat note43)
	"tl_surge.wav", "tl_hum.wav", "sh_shing.wav", "tier_up.wav", "tier_down.wav", "lh_open.wav", "lh_close.wav",   # TALON T3 aura coming up, and its throb (tools/godot/talon_sfx.py; stand-ins until ElevenLabs)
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
	p.play()
	plays += 1
	if log_on and plays % 50 == 1: print("SFX play #%d %s" % [plays, k])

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
		"hang": cue_tgt = 0.35; cue_rate = 2.5      # the song holds its breath with the bullets
		"drop": cue_k = 1.0; cue_tgt = 1.0; cue_rate = 1.2; smear_hz = 9000.0   # and comes back on your throw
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
func duck(lvl: float, rel: float) -> void:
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
		if want == "" or not SONGS.has(want): return
		var s: Array = SONGS[want]
		mus.stream = load("res://audio/music/%s.mp3" % s[0])
		fade_t = float(s[4])
		fade_k = 0.0 if fade_t > 0.0 else 1.0
		mus.play(float(s[1]))
		if log_on: print("SFX song %s from %.1f s, stream %s" % [want, float(s[1]), mus.stream != null])

func _process(dt: float) -> void:
	if muted: return
	_watch()
	_smear_tick(dt)
	if song == "": return
	var s: Array = SONGS[song]
	if fade_k < 1.0: fade_k = minf(1.0, fade_k + dt / maxf(0.01, fade_t))
	duck_k = minf(1.0, duck_k + dt / duck_rel)
	cue_k = move_toward(cue_k, cue_tgt, cue_rate * dt)
	mus.volume_db = linear_to_db(maxf(0.0001, MUSIC_GAIN * fade_k * duck_k * cue_k))
	if mus.playing and mus.get_playback_position() >= float(s[3]): mus.seek(float(s[2]))
	elif not mus.playing: mus.play(float(s[2]))
