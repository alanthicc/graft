extends RefCounted
# The showpiece (Pat, Dec 21 10:04 PM): 43 seconds built the way the whole game could be. FILL the shell on a river of
# pink, HOLD it while the music thins and the world stops, throw it on the DROP, then a run through the spine to a last
# kill as the music cuts out. SHOWPIECE on the title, or --show. The regular stage is not touched.
# Everything is placed on the song's own beat: bio2.mp3 is a rigid 150 BPM (0.4 s) here; the script starts at SONG_AT.
const BEAT := 0.4
const SONG_AT := 158.186
const DROP := 19.2                     # song 177.386
const STOP := 24.8                     # song 183.0: the band stops dead for a second, and so do the bullets
const LAST := 39.2                     # song 197.386: the music cuts out
const END := 43.6
const W := 360.0
const H := 640.0
const EYES := [[272, 17], [279, 22], [272, 77], [279, 82], [271, 135], [278, 140], [271, 195], [278, 200], [271, 257], [278, 262], [272, 321], [279, 326], [272, 389], [279, 394], [271, 455], [278, 460], [271, 516], [278, 521], [271, 577], [278, 582]]

var g
var st
var T := 0.0                           # the script's clock: it follows the song, not the simulation
var shot_k := 1.0                      # how fast enemy bullets move: the held breath
var beat_n := -1
var half_n := -1
var on := {}
var kick := 0.0                        # 1 on each beat, falling away
var scroll := 0.0
var speed := 0.0
var walls := 0.0                       # 0 open sky, 1 inside the spine
var ferry: Array = []
var wake: Array = []                   # where the lane was, by the game clock: [time, x]
var swarm: Array = []
var heavies: Array = []
var ended := false
var frame0 := -1
var film := OS.get_cmdline_user_args().has("--film")
var fx: SubViewport = null
var pools := {}
var seeds := RandomNumberGenerator.new()

func _init(game) -> void:
	g = game
	st = g.stage
	seeds.seed = 5

func start() -> void:
	st.hold_timeline = true
	st.pop_quiet = 1e9
	g.lives = 9
	g.fever_on = false      # its script was timed to the old rules
	g.harvest_on = true
	g.stage.stage_t = 4.0
	_fx_make()

func song_t(dt: float) -> float:
	# lock to the song when it can be heard; a hit stop then never drags the script off the beat
	var s = g.sfx
	if film:      # filming: one frame is exactly 1/60 s of song
		if frame0 < 0: frame0 = Engine.get_process_frames()
		return T + dt + clampf((Engine.get_process_frames() - frame0) / 60.0 - (T + dt), -dt * 0.5, dt * 0.5)
	if not g.frame_at.is_empty(): return T + dt
	if s == null or s.muted or s.song != "show" or not s.mus.playing: return T + dt
	var m: float = s.mus.get_playback_position() + AudioServer.get_time_since_last_mix() - SONG_AT
	var e := m - (T + dt)
	return T + dt + (e if absf(e) > 0.5 else clampf(e, -dt * 0.5, dt * 0.5))

func once(at: float, id: String) -> bool:
	if T < at or on.has(id): return false
	on[id] = true
	return true

func tick(dt: float) -> void:
	T = song_t(dt)
	kick = maxf(0.0, kick - dt * 4.0)
	# the fall: the whole approach to the planet and the tether's passing, in nineteen seconds
	st.stage_t = lerpf(4.0, 91.0, clampf(T / DROP, 0.0, 1.0)) if T < LAST + 1.0 else 92.0
	var quiet := T > 14.0 and T < DROP - 0.05
	var stopped := T > STOP and T < STOP + 1.0
	var want := 0.10 if quiet else (0.0 if stopped else (0.25 if T > LAST - 0.8 and T < LAST else 1.0))
	shot_k = move_toward(shot_k, want, dt * (1.6 if quiet else 9.0))
	var sv := 0.0
	if T >= DROP: sv = 1500.0 if T < DROP + 2.0 else (120.0 if stopped else (860.0 if T < 35.6 else 1250.0))
	if T >= LAST: sv = 160.0
	speed += (sv - speed) * minf(1.0, dt * (12.0 if stopped or T >= LAST else 4.0))
	scroll += speed * dt
	if T >= DROP: walls = 1.0
	if T > LAST + 0.4: walls = maxf(0.0, 1.0 - (T - LAST - 0.4) / 3.0)
	var b := int(floor(T / BEAT + 0.0001))
	if b > beat_n:
		beat_n = b
		kick = 1.0
		_beat(b)
	var h := int(floor(T / (BEAT * 0.25) + 0.0001))
	while half_n < h:
		half_n += 1
		_tick16(half_n)
	if T >= DROP and once(DROP, "drop"): _drop()
	if T >= LAST - 0.35 and once(LAST - 0.35, "last"): _last()
	if T > END and not ended:
		ended = true
		if film:
			if g.pilot != null: print("FILM score=%d deaths=%d overgrowths=%d kills=%s %s" % [g.score, g.stats.deaths, g.stats.overgrowths, str(g.hv_log), g.pilot.report()])
			g.get_tree().quit()
		if g.mode == "play" and not g.autoplay: g.get_tree().reload_current_scene.call_deferred()

# ---------------------------------------------------------------- the score, beat by beat

func river_x(t: float) -> float:
	return 180.0 + 92.0 * sin(t * TAU / 6.4) + 26.0 * sin(t * TAU / 3.2 + 0.8)

func _beat(b: int) -> void:
	var bar := b % 4 == 0
	var t := b * BEAT
	# FILL. Two ferries weave down the front of the wave and leave a river of pink behind them, with a lane to fly in
	if once(0.0, "ferries"):
		for s in [-1.0, 1.0]: ferry.append(_ferry(s))
	if t < 11.0:
		if bar and b >= 4: st.sweep_line(-1.0 if (b / 4) % 2 == 0 else 1.0, 6, 110.0)
		if b % 8 == 6: st.diver_v(180.0, 5, 0.0)
		if b >= 12 and b % 4 == 2: _red_lane()
	# HOLD. The swarm takes the shape of your shell
	if b == 35: _ring_in(6, 46.0, 0)
	if b == 37: _ring_in(12, 92.0, 1)
	if b == 39: _ring_in(18, 138.0, 2)
	# FURY
	if t > DROP and t < STOP - 0.1:
		if b % 2 == 0: st.sweep_line(-1.0 if (b / 2) % 2 == 0 else 1.0, 6, 90.0 + 40.0 * float((b / 2) % 3))
		if b % 4 == 3: _fan(Vector2(180, 40), 13, 1.9, 190.0)
		else: _fan(Vector2(60.0 if b % 2 == 0 else 300.0, 20), 5, 0.7, 165.0)
	if once(STOP + 1.0, "gun"): heavies.append(st.gunship(180.0, {"hold": 60.0, "hp": 420.0, "ty": 130.0}))
	if t >= 32.0 and t < LAST - 0.5:
		if once(32.0, "shells"):
			for s in [90.0, 270.0]: heavies.append(st.shell(s, {"hold": 60.0, "hp": 150.0, "ty": 120.0, "halves": false, "phase": 0.0 if s < 180.0 else 1.3}))
		if bar: st.sweep_line(-1.0 if (b / 4) % 2 == 0 else 1.0, 7, 70.0)
		if t >= 35.6: _flower(Vector2(180, 118), 18, (b % 2) * TAU / 36.0, 118.0, 2)
		elif b % 2 == 0: _flower(Vector2(180, 118), 14, b * 0.11, 112.0, 0)
	if once(36.0, "spears"): st.spear_row(4)

func _tick16(n: int) -> void:
	var t := n * BEAT * 0.25
	if t < 11.2:
		wake.append([g.t, river_x(T)])
		for f in ferry:
			if f.dead or f.gone or f.y < 20.0: continue
			var s: float = 1.0 if f.x > river_x(T) else -1.0
			g.fire(f.x, f.y + 16.0, PI / 2.0, 138.0, false, 1)
			g.fire(f.x + s * 11.0, f.y + 6.0, PI / 2.0, 138.0, false, 1)
			if n % 4 == 0: g.fire(f.x + s * 24.0, f.y, PI / 2.0, 138.0, false, 0)
	# one flower of ten curling arms opens round the middle of the screen, and stops in the air with the music
	if t >= 11.6 and t < 14.2 and n % 2 == 0: _flower(Vector2(180, 215), 8, (n - 112) * 0.05, 104.0, 0)
	# the helix: two strands winding round each other down the spine, a rung of rice on each beat
	if t >= 26.4 and t < 32.0:
		var a := t * TAU / 3.2
		for s in [0.0, PI]:
			g.fire(180.0 + 88.0 * sin(a + s), -8.0, PI / 2.0, 150.0, false, 0)
		if n % 8 == 0: g.fire(180.0, -8.0, PI / 2.0, 150.0, true, 3)

func _red_lane() -> void:
	# one red dart straight down the lane: lean out of it into the pink
	var x := river_x(T)
	st.later(0.05, func(): g.fire(x, 40.0, PI / 2.0, 230.0, true, 3))

func _flower(c: Vector2, n: int, a0: float, spd: float, look: int) -> void:
	for i in n: g.fire(c.x, c.y, a0 + i * TAU / n, spd, false, look)

func _fan(c: Vector2, n: int, width: float, spd: float) -> void:
	var a: float = g.aim(c.x, c.y)
	for i in n: g.fire(c.x, c.y, a + width * (float(i) / (n - 1) - 0.5), spd, false, 1)

func _ferry(s: float):
	var f = g.new_foe(st.DIVER_KEY, 180.0 + s * 22.0, -60.0, 260.0, 1500)
	f.banked = true
	f.boxes = [Vector3(0, 6, 15)]
	f.upd = func(e, dt):
		var x := river_x(T) + s * 22.0
		e.bk = st.bank_idx(e, (x - e.x) / maxf(dt, 0.001), 0.02, 3, dt)
		e.x = x
		e.y = lerpf(-60.0, 64.0, minf(1.0, e.t / 0.7)) if T < 11.2 else e.y - 260.0 * dt
		if e.y < -90.0: e.gone = true
	return f

# the swarm: 6, 12 and 18 ships, the same three rings as your plates
func _ring_in(n: int, r: float, ri: int) -> void:
	for i in n:
		var a0 := TAU * i / n
		var f = g.new_foe(st.DIVER_KEY, 180.0 + cos(a0) * 420.0, -120.0, 16.0, 200)
		f.banked = true
		f.boxes = [Vector3(0, 0, 15)]
		f.d = {"shot": true}
		f.upd = func(e, dt):
			var u := minf(1.0, e.t / 0.75)
			var k := 1.0 - pow(1.0 - u, 3.0)
			var a := a0 + (T - 15.0) * 0.34 * (1.0 if ri % 2 == 0 else -1.0)
			var rr := r + 5.0 * kick + (1.0 - k) * 330.0
			var c := Vector2(180.0, 172.0)
			var q := c + Vector2(cos(a), sin(a)) * rr
			e.bk = clampi(int(round(-cos(a) * 2.0)), -3, 3)
			if T > DROP + 1.5: q.y = e.y + 330.0 * dt      # any left alive come for you
			e.x = q.x if T <= DROP + 1.5 else e.x
			e.y = q.y
			if e.y > H + 60.0: e.gone = true
		swarm.append(f)

func _drop() -> void:
	g.flash = maxf(g.flash, 0.5)
	g.shock(180.0, 172.0, 2.4, 1.1)
	g.shake = maxf(g.shake, 0.9)
	burst(180.0, 172.0, 3.0)

func _last() -> void:
	for f in g.foes:
		if f.dead or f.gone: continue
		f.hp = minf(f.hp, 1.0)          # what is left of them comes apart with the throw
	g.shake = maxf(g.shake, 1.0)

# where someone who reads the pattern would fly: down the river's lane leaning on one bank then the other, low and still
# in the hush, along a strand of the helix. The pilot's own eyes still do the dodging
func lead(p: Vector2) -> Vector2:
	if T > 2.0 and T < 12.6:
		var y := 430.0
		var t0: float = g.t + 0.1 - (y - 80.0) / (138.0 * (1.0 + 0.28 * g.heat))
		for i in range(wake.size() - 1, 0, -1):
			if wake[i - 1][0] <= t0:
				var u := clampf((t0 - wake[i - 1][0]) / maxf(0.001, wake[i][0] - wake[i - 1][0]), 0.0, 1.0)
				return Vector2(lerpf(wake[i - 1][1], wake[i][1], u) + 10.0 * signf(sin(T * 3.4)), y)
	if T >= 12.6 and T < DROP + 0.6: return Vector2(180.0 + 16.0 * sin(T * 0.9), 500.0)
	if T > 28.6 and T < 34.5:
		var y2 := 440.0
		var s := signf(p.x - 180.0) if absf(p.x - 180.0) > 6.0 else 1.0
		return Vector2(180.0 + s * maxf(0.0, absf(88.0 * sin((T + 0.1 - (y2 + 8.0) / 150.0) * TAU / 3.2)) - 12.0), y2)
	return Vector2.INF

# the throw the script is built round: for the pilot only, a player throws when they like
func throw_now() -> bool:
	return (T > DROP - 0.95 and T < DROP) or (T > LAST - 0.95 and T < LAST)      # the plates take half a second to arrive

# ---------------------------------------------------------------- weight

# a kill you feel: the bigger the hull, the longer the world holds, the more of it flies
func killed(f) -> void:
	var k := clampf(sqrt(f.hp0) * 0.13, 0.35, 2.6)
	burst(f.x, f.y, k)
	if f.big or f.hp0 >= 100.0:
		g.stop_t = maxf(g.stop_t, 0.09)
		g.shake = maxf(g.shake, 0.5)
		g.shock(f.x, f.y, 1.3, 0.7)
		g.flash = maxf(g.flash, 0.16)
	else: g.stop_t = maxf(g.stop_t, 0.012)

# the graphics card's own particles, drawn at the art's pixel size into a small screen of their own and laid in under
# the bullets: shards of shell, embers, and the dust that hangs after
func _fx_make() -> void:
	if DisplayServer.get_name() == "headless" or fx != null: return
	fx = SubViewport.new()
	fx.size = Vector2i(int(W), int(H))
	fx.transparent_bg = true
	fx.disable_3d = true
	fx.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	g.add_child(fx)
	pools["shard"] = _pool(10, 34, _shard_tex(), 1.5, 90.0, 330.0, 150.0, 1.2, [Color(1, 1, 1, 1), Color(0.8, 0.7, 0.65, 1), Color(0.35, 0.28, 0.28, 0)], 540.0)
	pools["ember"] = _pool(10, 70, null, 1.3, 40.0, 380.0, 40.0, 2.6, [Color(1.0, 0.97, 0.82, 1), Color(1.0, 0.66, 0.2, 1), Color(0.78, 0.2, 0.06, 0.9), Color(0.25, 0.05, 0.05, 0)], 0.0)
	var air := GPUParticles2D.new()
	air.amount = 90
	air.lifetime = 2.2
	air.preprocess = 2.0
	air.position = Vector2(W / 2.0, -10)
	var m := ParticleProcessMaterial.new()
	m.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	m.emission_box_extents = Vector3(W / 2.0, 4, 0)
	m.direction = Vector3(0, 1, 0)
	m.spread = 6.0
	m.gravity = Vector3.ZERO
	m.initial_velocity_min = 260.0
	m.initial_velocity_max = 620.0
	m.color_ramp = _ramp([Color(1.0, 0.62, 0.3, 0.0), Color(1.0, 0.55, 0.22, 0.55), Color(0.6, 0.16, 0.08, 0.0)])
	air.process_material = m
	air.texture = _dot(1)
	air.emitting = false
	fx.add_child(air)
	pools["air"] = air

func _ramp(cols: Array) -> GradientTexture1D:
	var gr := Gradient.new()
	gr.offsets = PackedFloat32Array(range(cols.size()).map(func(i): return float(i) / (cols.size() - 1)))
	gr.colors = PackedColorArray(cols)
	var tx := GradientTexture1D.new()
	tx.gradient = gr
	return tx

func _dot(s: int) -> Texture2D:
	var im := Image.create(s, s, false, Image.FORMAT_RGBA8)
	im.fill(Color.WHITE)
	return ImageTexture.create_from_image(im)

func _shard_tex() -> Texture2D:
	# a chip of bone: lit edge, body, shadow, ink
	var rows := [".obb.", "obccd", "obcdd", ".odde", "..ee."]
	var col := {"o": Color8(236, 226, 210), "b": Color8(206, 194, 178), "c": Color8(160, 144, 134), "d": Color8(104, 84, 80), "e": Color8(44, 28, 30)}
	var im := Image.create(5, 5, false, Image.FORMAT_RGBA8)
	for y in 5:
		for x in rows[y].length():
			if col.has(rows[y][x]): im.set_pixel(x, y, col[rows[y][x]])
	return ImageTexture.create_from_image(im)

func _pool(n: int, amount: int, tx: Texture2D, life: float, vmin: float, vmax: float, grav: float, damp: float, cols: Array, spin: float) -> Array:
	var out := []
	for i in n:
		var p := GPUParticles2D.new()
		p.amount = amount
		p.lifetime = life
		p.one_shot = true
		p.explosiveness = 0.96
		p.emitting = false
		p.texture = tx if tx != null else _dot(2)
		p.visibility_rect = Rect2(-500, -700, 1000, 1400)
		var m := ParticleProcessMaterial.new()
		m.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_SPHERE
		m.emission_sphere_radius = 8.0
		m.direction = Vector3(0, -1, 0)
		m.spread = 180.0
		m.gravity = Vector3(0, grav, 0)
		m.initial_velocity_min = vmin
		m.initial_velocity_max = vmax
		m.damping_min = damp * 40.0
		m.damping_max = damp * 90.0
		m.angular_velocity_min = -spin
		m.angular_velocity_max = spin
		m.scale_min = 0.5
		m.scale_max = 1.5
		m.color_ramp = _ramp(cols)
		p.process_material = m
		fx.add_child(p)
		out.append(p)
	return [out, 0]

func burst(x: float, y: float, k: float) -> void:
	if fx == null: return
	for id in ["shard", "ember"]:
		var pl: Array = pools[id]
		var p: GPUParticles2D = pl[0][pl[1]]
		pl[1] = (pl[1] + 1) % pl[0].size()
		p.position = Vector2(x - g.pan, y)
		p.amount_ratio = clampf(k / 2.0, 0.2, 1.0)
		p.speed_scale = 1.0
		p.restart()

func draw_fx() -> void:
	if fx == null: return
	pools["air"].emitting = T > DROP and T < LAST
	g.draw_texture_rect(fx.get_texture(), Rect2(g.pan, 0, W, H), false)

# ---------------------------------------------------------------- inside the spine

func draw_bg() -> void:
	var cv = g.bg.cv
	if walls <= 0.0: return
	var tx = g.tex.get("bio_show_spine")
	if tx == null: return
	var fl: Texture2D = g.flip_tex("bio_show_spine")
	var open := 1.0 - walls
	var ease := open * open
	cv.draw_rect(Rect2(0, 0, W, H), Color(0.035, 0.012, 0.016, 0.86 * walls))
	var P := 621.0
	# far columns, slow and dark, then the two walls you fly between
	for L in [[0.38, 60.0, 0.20], [1.0, -20.0, 0.56]]:
		var y := fposmod(scroll * L[0], P)
		var v: float = L[2] + (0.07 * kick if L[0] == 1.0 else 0.0)
		var c := Color(v * 1.06, v * 0.94, v * 0.92, 1.0)
		var shift: float = L[1] + 260.0 * ease - g.pan * 0.35 * L[0]
		for k in [-1, 0, 1]:
			var yy: float = round(y + k * P)
			if yy > H or yy + P < 0.0: continue
			var xr: float = round(W - 128.0 + L[1] - 20.0 * L[0] + 280.0 * ease - 140.0 + g.pan * -0.35 * L[0])
			var xl: float = round(-(W - 128.0 + L[1] - 20.0 * L[0] + 280.0 * ease - 140.0) + W - 400.0 + g.pan * -0.35 * L[0])
			cv.draw_texture_rect(tx, Rect2(xr, yy, 400, P), false, c)
			cv.draw_texture_rect(fl, Rect2(xl, yy, 400, P), false, c)
			if L[0] < 1.0: continue
			# the eyes between the bones open on the beat
			var ea := 0.18 + 0.82 * kick
			for e in EYES:
				var ey: float = yy + e[1]
				if ey < -8.0 or ey > H + 8.0: continue
				for ex in [xr + e[0], xl + 400.0 - e[0]]:
					if ex < -6.0 or ex > W + 6.0: continue
					g.glow_on(cv, Vector2(ex, ey), 3.0 + 2.5 * kick, Color(1.0, 0.52, 0.16, 0.42 * ea * walls))
	# speed: long thin dust down the middle
	var sl := clampf(speed / 1500.0, 0.0, 1.0)
	for i in 26:
		var hx: float = g.bg.hash01(i * 7.7) * W
		var hy := fposmod(g.bg.hash01(i * 3.1) * 900.0 + scroll * (1.1 + g.bg.hash01(i * 5.3) * 0.7), 900.0) - 130.0
		cv.draw_rect(Rect2(round(hx), round(hy), 1, round(10.0 + 90.0 * sl)), Color(0.85, 0.72, 0.62, 0.05 + 0.10 * sl))
