extends SubViewport
## Isolated LEECH visual-only underlay; parent Game owns the draw order.
## Put this beside the shader, then instantiate once as a child of Game.
const LOGICAL_SIZE := Vector2(240.0, 300.0)   # Claude: opened up from 112x132 (see the shader)
const HEART_UV := Vector2(0.5, 0.56)
const HOLLOW_SHADER := preload("leech_hollow_mantle.gdshader")
const OLD_SHADER := preload("leech_hollow.gdshader")
var use_mantle := not OS.get_cmdline_user_args().has("--nohollowmantle")
const MANTLE_ART := preload("res://art/fx_leech_hollow_mantle.png")
var _mat: ShaderMaterial
var openness: float = 0.0
var frenzy: float = 0.0
var intake: float = 0.0
var _drift: float = 0.0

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
	_mat.shader = HOLLOW_SHADER if use_mantle else OLD_SHADER
	_mat.set_shader_parameter("logical_size", LOGICAL_SIZE)
	_mat.set_shader_parameter("heart_uv", HEART_UV)
	if use_mantle: _mat.set_shader_parameter("mantle_art", MANTLE_ART)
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
	render_target_update_mode = SubViewport.UPDATE_DISABLED

