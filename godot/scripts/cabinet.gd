extends Control
# The window round the game (Pat plays on a desktop, Dec 23). The playfield keeps its own 720 x 1280 picture, exactly as
# before; this only places it, and when the window is wide enough it draws the display's side panels beside it at the
# window's full resolution (scripts/hud.gd). main.tscn still runs by itself for the tools.

const FIELD := Vector2(720, 1280)
const SIDE_MIN := 500.0                 # the least room a panel needs, in units of 1080 to the window's height
var box: SubViewportContainer
var view: SubViewport
var g
var panels: Control

func _ready() -> void:
	set_anchors_preset(PRESET_FULL_RECT)
	mouse_filter = MOUSE_FILTER_IGNORE
	box = SubViewportContainer.new()
	box.size = FIELD
	box.mouse_filter = MOUSE_FILTER_PASS
	box.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR
	var m := ShaderMaterial.new()
	m.shader = load("res://shaders/field_scale.gdshader")
	box.material = m
	view = SubViewport.new()
	view.size = Vector2i(FIELD)
	view.disable_3d = true
	view.snap_2d_transforms_to_pixel = true
	view.snap_2d_vertices_to_pixel = true
	view.canvas_item_default_texture_filter = Viewport.DEFAULT_CANVAS_ITEM_TEXTURE_FILTER_NEAREST
	view.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	view.handle_input_locally = false
	box.add_child(view)
	add_child(box)
	g = load("res://main.tscn").instantiate()
	view.add_child(g)
	panels = Control.new()
	panels.mouse_filter = MOUSE_FILTER_IGNORE
	panels.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	panels.texture_repeat = CanvasItem.TEXTURE_REPEAT_ENABLED
	panels.draw.connect(_draw_panels)
	add_child(panels)
	_place()
	get_viewport().size_changed.connect(_place)

func field() -> Rect2:
	var w := get_viewport_rect().size
	var s := minf(w.x / FIELD.x, w.y / FIELD.y)
	var sz := (FIELD * s).round()
	return Rect2(((w - sz) / 2.0).floor(), sz)

func _place() -> void:
	var r := field()
	box.position = r.position
	box.scale = r.size / FIELD
	(box.material as ShaderMaterial).set_shader_parameter("zoom", r.size.x / FIELD.x)
	if g.hud != null: g.hud.wide = r.position.x * 1080.0 / maxf(1.0, get_viewport_rect().size.y) >= SIDE_MIN

func _process(_dt: float) -> void:
	if g.hud != null: panels.queue_redraw()

func _draw_panels() -> void:
	if g.hud != null and g.hud.wide: g.hud.draw_sides(panels, get_viewport_rect().size, field())
	if g.front != null and g.hud != null and g.hud.wide: g.front.draw(panels, get_viewport_rect().size, field())
	if g.radio != null and g.radio.on() and g.hud != null and g.hud.wide: g.radio.draw_scene(panels, Rect2(Vector2.ZERO, get_viewport_rect().size))
