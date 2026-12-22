extends RefCounted
# Colour and light by area (Pat, Dec 21): cold blue orbit, deep wine once the Ossuary falls, an ashen sunrise for the end.
# The scenery is drawn in its own viewport and coloured by shaders/area_grade.gdshader; the same sun lights the enemy
# hulls through their normal maps (key light in lit_hull.gdshader). --noarea = before.
var g
var on := not OS.get_cmdline_user_args().has("--noarea")
var vp: SubViewport
var rect: TextureRect
var node: Node2D
var a := 0.0                           # where we are now: 0 orbit, 1 inside, 2 dawn (between two while it turns)
var force := -1.0                      # --area=N: test, hold one area
const AREAS := [
	{"ramp": [[4, 7, 18], [14, 34, 62], [34, 70, 104], [84, 134, 166]], "haze": [38, 84, 124, 0.20], "hy": 0.37, "hw": 0.10,
		"sun": [150, 205, 255, 0.55], "at": [0.84, 0.31, 0.26], "gain": 1.5, "key": [0.62, -0.62], "kc": [0.74, 0.90, 1.05], "ks": 0.62, "amb": [0.93, 0.97, 1.02]},
	{"ramp": [[12, 3, 7], [50, 11, 20], [88, 26, 30], [132, 56, 46]], "haze": [70, 14, 20, 0.16], "hy": 0.98, "hw": 0.30,
		"sun": [255, 92, 36, 0.40], "at": [0.50, 1.06, 0.55], "gain": 1.45, "key": [0.10, 0.95], "kc": [1.10, 0.62, 0.36], "ks": 0.58, "amb": [1.0, 0.93, 0.90]},
	{"ramp": [[20, 19, 38], [62, 50, 80], [128, 88, 100], [206, 154, 128]], "haze": [226, 150, 112, 0.34], "hy": 0.34, "hw": 0.11,
		"sun": [255, 196, 128, 0.85], "at": [0.70, 0.31, 0.30], "gain": 1.5, "key": [0.55, -0.60], "kc": [1.10, 0.88, 0.62], "ks": 0.72, "amb": [0.92, 0.89, 0.95]}]

func _init(game) -> void:
	g = game
	for q in OS.get_cmdline_user_args(): if q.begins_with("--area="): force = float(q.substr(7))
	if DisplayServer.get_name() == "headless": on = false
	if not on: return
	vp = SubViewport.new()
	vp.size = Vector2i(int(g.W) * 2, int(g.H) * 2)
	vp.disable_3d = true
	vp.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	vp.canvas_item_default_texture_filter = Viewport.DEFAULT_CANVAS_ITEM_TEXTURE_FILTER_NEAREST
	node = Node2D.new()
	node.scale = Vector2(2, 2)
	node.draw.connect(_paint)
	vp.add_child(node)
	g.add_child(vp)
	rect = TextureRect.new()
	rect.texture = vp.get_texture()
	rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	rect.size = Vector2(g.W, g.H)
	rect.show_behind_parent = true
	rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var m := ShaderMaterial.new()
	m.shader = load("res://shaders/area_grade.gdshader")
	rect.material = m
	g.add_child(rect)

func _paint() -> void:
	g.bg.cv = node
	g.bg.draw(0.0 if g.mode == "title" else g.pan)
	if g.show != null and g.mode != "title": g.show.draw_bg()

func want() -> float:
	if force >= 0.0: return force
	if g.show != null: return 0.0 if g.show.T < g.show.DROP else (1.0 if g.show.T < g.show.LAST + 0.6 else 2.0)
	if g.stage.stage_t >= 90.0: return 2.0
	return 1.0 if g.stage.stage_t >= 46.0 else 0.0     # the clock waits at 44 while the Ossuary lives

func tick(dt: float) -> void:
	if not on: return
	var w := want()
	var rate := 0.33
	if g.show != null: rate = 12.0 if w == 1.0 else 0.4
	if force >= 0.0 or g.t < 0.2: a = w
	a = move_toward(a, w, dt * rate)
	node.queue_redraw()
	var i := mini(1, int(floor(a)))
	var k := smoothstep(0.0, 1.0, a - i)
	var A: Dictionary = AREAS[i]
	var B: Dictionary = AREAS[i + 1]
	var col := func(p: Array, q: Array, al: float = -1.0) -> Color:
		var u := Color(p[0] / 255.0, p[1] / 255.0, p[2] / 255.0, p[3] if p.size() > 3 else 1.0)
		var v := Color(q[0] / 255.0, q[1] / 255.0, q[2] / 255.0, q[3] if q.size() > 3 else 1.0)
		return u.lerp(v, k)
	var m := rect.material as ShaderMaterial
	var rp := []
	for j in 4: rp.append(col.call(A.ramp[j], B.ramp[j]))
	m.set_shader_parameter("ramp", PackedColorArray(rp))
	m.set_shader_parameter("haze", col.call(A.haze, B.haze))
	m.set_shader_parameter("sun", col.call(A.sun, B.sun))
	m.set_shader_parameter("sun_at", Vector3(lerpf(A.at[0], B.at[0], k), lerpf(A.at[1], B.at[1], k), lerpf(A.at[2], B.at[2], k)))
	m.set_shader_parameter("haze_y", lerpf(A.hy, B.hy, k))
	m.set_shader_parameter("haze_w", lerpf(A.hw, B.hw, k))
	m.set_shader_parameter("gain", lerpf(A.gain, B.gain, k))
	m.set_shader_parameter("amt", 0.0 if g.mode == "title" else 1.0)
	var h := g.material as ShaderMaterial
	if h == null: return
	h.set_shader_parameter("key", Vector3(lerpf(A.key[0], B.key[0], k), lerpf(A.key[1], B.key[1], k), 0.0 if g.mode == "title" else lerpf(A.ks, B.ks, k)))
	h.set_shader_parameter("key_c", Vector3(A.kc[0], A.kc[1], A.kc[2]).lerp(Vector3(B.kc[0], B.kc[1], B.kc[2]), k))
	h.set_shader_parameter("amb", Vector3(A.amb[0], A.amb[1], A.amb[2]).lerp(Vector3(B.amb[0], B.amb[1], B.amb[2]), k))
