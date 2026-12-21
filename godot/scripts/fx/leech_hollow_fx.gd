extends SubViewport
## Isolated LEECH visual-only underlay; parent Game owns the draw order.
## Put this beside the shader, then instantiate once as a child of Game.
const LOGICAL_SIZE := Vector2(240.0, 300.0)   # Claude: opened up from 112x132 (see the shader)
const HEART_UV := Vector2(0.5, 0.56)
const HOLLOW_SHADER := preload("leech_hollow_mantle.gdshader")
const LENSED_SHADER := preload("leech_hollow_lensed.gdshader")
const OLD_SHADER := preload("leech_hollow.gdshader")
var use_mantle := not OS.get_cmdline_user_args().has("--nohollowmantle")
var use_lensing := not OS.get_cmdline_user_args().has("--nohollowlensing")
const MANTLE_ART := preload("res://art/fx_leech_hollow_mantle.png")
var _mat: ShaderMaterial
var openness: float = 0.0
var frenzy: float = 0.0
var intake: float = 0.0
var _drift: float = 0.0
var _visual_clock: float = 0.0
var _visual_flash: float = 1.0
const ROOT_LEFT := Vector2(0.2266, 0.32)
const ROOT_RIGHT := Vector2(0.8984, 0.36)
const ROOT_TIP := Vector2(0.5922, 0.05)
const ART_ORIGIN := Vector2(0.5, 0.46)
const MANTLE_SIZE := Vector2(136.0, 190.0)

func _ready() -> void:
	size = Vector2i(LOGICAL_SIZE * 2.0)
	transparent_bg = true
	disable_3d = true
	render_target_clear_mode = SubViewport.CLEAR_MODE_ALWAYS
	render_target_update_mode = SubViewport.UPDATE_DISABLED
	var rect := ColorRect.new()
	rect.size = Vector2(size)
	rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_mat = ShaderMaterial.new()
	_mat.shader = (LENSED_SHADER if use_lensing else HOLLOW_SHADER) if use_mantle else OLD_SHADER
	_mat.set_shader_parameter("logical_size", LOGICAL_SIZE)
	_mat.set_shader_parameter("heart_uv", HEART_UV)
	if use_mantle:
		_mat.set_shader_parameter("mantle_art", MANTLE_ART)
		_mat.set_shader_parameter("mantle_size", MANTLE_SIZE)
	rect.material = _mat
	add_child(rect)

func bounds(heart: Vector2) -> Rect2:
	return Rect2(heart - LOGICAL_SIZE * HEART_UV, LOGICAL_SIZE)

## Call once per presentation update, not per projectile. Game clock and dt are
## supplied by Game so pause/replays stay calm; this has no simulation side effects.
## heart_screen includes the game's camera pan and shake in LOGICAL units.
## absorbed is a visual event/intensity from an actual graft, not a new gate.
func step_visual(dt: float, game_time: float, active: bool, shot_depth: int, heart_screen: Vector2, absorbed: float = 0.0, flash: float = 1.0, lean: float = 0.0) -> void:
	if _mat == null:
		return
	_visual_clock = game_time
	_visual_flash = clampf(flash, 0.0, 1.0)
	var target := 1.0 if active else 0.0
	openness = move_toward(openness, target, maxf(0.0, dt) / (0.16 if active else 0.22))
	frenzy = move_toward(frenzy, float(clampi(shot_depth, 0, 3)), maxf(0.0, dt) * 8.0)
	intake = maxf(clampf(absorbed, 0.0, 1.0), move_toward(intake, 0.0, maxf(dt, 0.0) * 4.0))
	_drift = lerpf(_drift, clampf(lean, -1.0, 1.0), clampf(dt * 10.0, 0.0, 1.0))
	render_target_update_mode = SubViewport.UPDATE_ALWAYS if openness > 0.001 else SubViewport.UPDATE_DISABLED
	if openness <= 0.001:
		return
	_mat.set_shader_parameter("opening", openness)
	_mat.set_shader_parameter("depth", frenzy)
	_mat.set_shader_parameter("clock", game_time)
	_mat.set_shader_parameter("intake", intake)
	_mat.set_shader_parameter("flash_k", clampf(flash, 0.0, 1.0))
	_mat.set_shader_parameter("drift", _drift)
	_mat.set_shader_parameter("screen_origin", bounds(heart_screen).position)

func reset_visual() -> void:
	openness = 0.0
	frenzy = 0.0
	intake = 0.0
	_drift = 0.0
	_visual_clock = 0.0
	_visual_flash = 1.0
	render_target_update_mode = SubViewport.UPDATE_DISABLED



## The shader samples the authored texture backwards (screen -> art UV).
## Ribbons need the inverse: art rim point -> world position, before camera/pan/shake.
## side: negative left, positive right, zero central tip. Call once per lane/frame,
## only while Focus and mantle open; do not pin live ribbons during release/death.
func ribbon_root(heart: Vector2, side: float) -> Vector2:
	var f := smoothstep(0.0, 1.0, openness)
	if not use_mantle:
		# Old procedural pocket rollback: closed analytic radial contour.
		var grow_old := lerpf(0.42, 1.0, f)
		var angle := -PI * 0.5 if is_zero_approx(side) else (-0.32 if side > 0.0 else -PI + 0.32)
		var lobes := 1.0 + 0.105 * sin(angle * 3.0 + _visual_clock * 0.7) + 0.075 * sin(angle * 5.0 - _visual_clock * 0.9 + frenzy * 0.35) + 0.037 * sin(angle * 9.0 + _visual_clock * 1.2)
		var q := Vector2(cos(angle), sin(angle)) * Vector2(46.0 + frenzy * 5.0, 64.0 + frenzy * 6.0) * grow_old * lobes
		return heart + q + Vector2(_drift * (6.0 + 0.16 * maxf(q.y, 0.0)), -14.0 * grow_old)
	var target := ROOT_TIP if is_zero_approx(side) else (ROOT_LEFT if side < 0.0 else ROOT_RIGHT)
	var raw := target
	# Smooth bounded displacement: fixed-point inversion until subpixel residual.
	for i in 8:
		raw += target - _warp_for_root(raw)
	return heart + (raw - ART_ORIGIN) * _span_for_root()

func _span_for_root() -> Vector2:
	var f := smoothstep(0.0, 1.0, openness)
	var span := (MANTLE_SIZE + Vector2(6.0, 7.0) * frenzy) * lerpf(0.38, 1.0, f)
	if use_lensing:
		var breath := sin(_visual_clock * 1.6534698) * lerpf(0.40, 1.0, _visual_flash) * f
		span *= Vector2.ONE + Vector2(0.022, 0.017) * breath
	return span

func _warp_for_root(raw: Vector2) -> Vector2:
	var u := raw
	var y := raw.y
	var side := smoothstep(0.36, 0.64, raw.x)
	if use_lensing:
		var soft := lerpf(0.40, 1.0, _visual_flash)
		var a := sin(y * 7.0 - _visual_clock * (0.32 + 0.04 * frenzy))
		var b := sin(y * 9.0 + _visual_clock * (0.27 + 0.04 * frenzy) + 1.6)
		u.x += (lerpf(a, b, side) * (0.020 + frenzy * 0.003) + 0.007 * sin(y * 14.0 - _visual_clock * 0.26 + side * 2.1)) * soft
		u.x -= _drift * (0.014 + 0.075 * maxf(y - 0.46, 0.0))
		u.y += 0.010 * soft * sin(u.x * 4.0 + y * 6.0 + _visual_clock * 0.30)
		u.y -= 0.018 * soft * (1.0 - smoothstep(0.0, 0.35, y)) * sin(_visual_clock * 0.38)
	else:
		# Exact previous thin-mantle A/B warp.
		var a := sin(y * 13.0 - _visual_clock * (1.0 + 0.13 * frenzy))
		var b := sin(y * 18.0 + _visual_clock * (0.8 + 0.12 * frenzy) + 1.6)
		u.x += lerpf(a, b, side) * (0.014 + frenzy * 0.003) + 0.009 * sin(y * 29.0 - _visual_clock * 0.82 + side * 2.1)
		u.x -= _drift * (0.019 + 0.12 * maxf(y - 0.46, 0.0))
		u.y += 0.011 * sin(u.x * 8.0 + y * 11.0 + _visual_clock * 0.9)
		u.y -= 0.025 * (1.0 - smoothstep(0.0, 0.35, y)) * sin(_visual_clock * 1.3)
	return u
