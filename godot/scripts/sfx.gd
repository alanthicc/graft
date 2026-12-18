extends Node
# Sound for High Orbit: Pat's recorded effects (audio/sfx/sx_*.mp3, the same files the HTML build inlines), the bio
# voices rendered by tools/godot/render_bio_sfx.mjs (bone snap, arm tear, hull shear, death groan) and the songs with
# their loop points from music/loops.json. Mirrors 03-sound-effects.js: the same volumes, gates and pitch spread,
# and the music dips under big blasts. Silent in headless runs (fixtures, bots) and frame captures.

const SFX_GAIN := 0.9
const MUSIC_GAIN := 0.42
const POOL := 24
const FILES := ["sx_armor_deflect.mp3", "sx_big_enemy.mp3", "sx_enemy_hit.mp3", "sx_graft.mp3", "sx_graze.mp3",
	"sx_guardian_death.mp3", "sx_gun.mp3", "sx_plate_break.mp3", "sx_release.mp3", "sx_ship_destroyed.mp3",
	"sx_small_kill.mp3", "bio_snap.wav", "bio_snap_big.wav", "bio_tear.wav", "bio_shear.wav", "bio_groan.wav",
	"bio_medal0.wav", "bio_medal1.wav", "bio_medal2.wav", "bio_coin.wav", "bio_cancel.wav"]
# song: file, where it starts, loop start and end (seconds), fade-in
const SONGS := {
	"title": ["title", 0.0, 23.02, 167.0192, 0.0],
	"bio": ["bio2", 0.0, 5.338, 207.878, 0.0],
	"boss": ["boss", 97.333, 109.333, 173.3364, 0.05],
	"results": ["results", 0.0, 1.5, 31.4819, 0.0],
	"gameover": ["gameover", 0.0, 2.93, 25.4049, 0.0],
}

var muted := false
var lib := {}
var pool: Array[AudioStreamPlayer] = []
var nxt := 0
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
var log_on := false   # --sfxlog prints what loads and plays (a check without speakers)
var plays := 0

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

# one effect: vol is linear (as in the HTML bank() calls), vary spreads the speed, gate_ms keeps a stream from stacking
func play(k: String, vol: float, vary: float = 0.06, rate: float = 1.0, gate_ms: int = 0) -> void:
	if muted or not lib.has(k): return
	if gate_ms > 0:
		var now := Time.get_ticks_msec()
		if now - int(gates.get(k, -100000)) < gate_ms: return
		gates[k] = now
	var p := pool[nxt]
	nxt = (nxt + 1) % POOL
	p.stream = lib[k]
	p.volume_db = linear_to_db(maxf(0.0001, vol * SFX_GAIN))
	p.pitch_scale = maxf(0.1, rate * (1.0 + randf_range(-vary, vary)))
	p.play()
	plays += 1
	if log_on and plays % 50 == 1: print("SFX play #%d %s" % [plays, k])

# the music dip: the song ducks under banners, the player's death and pause (Pat, Dec 18; wider than the
# HTML LASERS-banner-only dip). Pause holds the duck until resume; banner and death dip and recover.
func cue(what: String, _arg: String = "") -> void:
	match what:
		"banner": cue_k = minf(cue_k, 0.45); cue_tgt = 1.0; cue_rate = 0.55
		"death": cue_k = minf(cue_k, 0.15); cue_tgt = 1.0; cue_rate = 0.45
		"pause": cue_tgt = 0.25; cue_rate = 3.0
		"resume": cue_tgt = 1.0; cue_rate = 1.2

# the song pulled down to lvl, then back up over rel seconds (big blasts, the boss's death)
func duck(lvl: float, rel: float) -> void:
	duck_k = minf(duck_k, lvl)
	duck_rel = maxf(0.05, rel)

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
	if muted or song == "": return
	var s: Array = SONGS[song]
	if fade_k < 1.0: fade_k = minf(1.0, fade_k + dt / maxf(0.01, fade_t))
	duck_k = minf(1.0, duck_k + dt / duck_rel)
	cue_k = move_toward(cue_k, cue_tgt, cue_rate * dt)
	mus.volume_db = linear_to_db(maxf(0.0001, MUSIC_GAIN * fade_k * duck_k * cue_k))
	if mus.playing and mus.get_playback_position() >= float(s[3]): mus.seek(float(s[2]))
	elif not mus.playing: mus.play(float(s[2]))
