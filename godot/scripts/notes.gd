extends RefCounted
# Play notes (Pat, Dec 18): freeze anywhere, draw on the frozen picture and type what needs changing; it saves one picture with the note and
# the exact moment stamped on it, for Pat to send.
#   F9 on any screen (flying, title, hangar, options, pause, results), or TAKE A NOTE on the pause menu
#   left mouse draws, right mouse takes the last line back, Ctrl+Delete clears them all
#   type the note in the box; Enter saves, Esc (or pad B) drops it
# Pat, Dec 24: "work on the HUD and UI parts of the screen too". So it lives on the window, above the game, the side panels and the filters:
# the whole window is the picture. The picture is shown a little smaller while you work so nothing of it is under the bars.
# Saved to the Desktop, folder "HighOrbit notes": note-<date>_<time>.png. After saving, O opens the folder, any other key goes back.

class Pad extends Control:
	var n
	func _init() -> void:
		process_mode = Node.PROCESS_MODE_ALWAYS
		mouse_filter = Control.MOUSE_FILTER_IGNORE
		texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR
	func _input(ev: InputEvent) -> void: if n.input(ev): get_viewport().set_input_as_handled()
	func _process(dt: float) -> void: n.tick(dt)
	func _draw() -> void: n.draw()

var g
var state := ""                 # "", "grab", "edit", "save", "saved"
var shot: ImageTexture
var strokes: Array = []         # PackedVector2Array per line, 0..1 across the picture
var drawing := false
var info := {}
var saved_path := ""
var saved_t := 0.0
var layer: CanvasLayer
var pad: Pad
var from_pause := false         # opened from the pause menu: go back to it after
var box: LineEdit
var mouse_was := Input.MOUSE_MODE_VISIBLE

const INK := Color(0.55, 1.0, 0.35)
const DIR_NAME := "HighOrbit notes"

func _init(game) -> void:
	g = game
	layer = CanvasLayer.new()
	layer.layer = 120
	layer.process_mode = Node.PROCESS_MODE_ALWAYS
	pad = Pad.new()
	pad.n = self
	layer.add_child(pad)
	box = LineEdit.new()
	box.placeholder_text = "Type what needs changing, then Enter to save (Esc drops it)"
	box.max_length = 400
	box.visible = false
	box.text_submitted.connect(func(_t): save())
	layer.add_child(box)
	g.get_tree().root.add_child.call_deferred(layer)
	g.tree_exiting.connect(func(): if is_instance_valid(layer): layer.queue_free())

func active() -> bool:
	return state != ""

func _win() -> Vector2:
	return pad.get_viewport_rect().size

# one unit of the old 360 x 640 layout, so words stay the same size on any window
func _u() -> float:
	return maxf(1.0, _win().y / 640.0)

# where the picture sits: under the top bar and above the bottom one
func _frame(top: float, bottom: float) -> Rect2:
	var w := _win()
	var sz: Vector2 = shot.get_size()
	var s := minf(w.x / sz.x, (w.y - top - bottom) / sz.y)
	return Rect2((w.x - sz.x * s) / 2.0, top, sz.x * s, sz.y * s)

func _edit_frame() -> Rect2:
	return _frame(22.0 * _u(), 40.0 * _u())

func open() -> void:
	if state != "": return
	state = "grab"
	info = _facts()
	g.queue_redraw()
	# the picture on screen now; if the window isn't drawing (minimised, no focus), take what it holds
	var tm: SceneTreeTimer = g.get_tree().create_timer(0.5)
	var done := [0]
	var count := func(): done[0] += 1
	RenderingServer.frame_post_draw.connect(count)
	while done[0] < 2 and tm.time_left > 0.0: await g.get_tree().process_frame
	RenderingServer.frame_post_draw.disconnect(count)
	shot = ImageTexture.create_from_image(g.get_tree().root.get_texture().get_image())
	g.get_tree().paused = true
	strokes.clear()
	var u := _u()
	box.position = Vector2(12.0 * u, _win().y - 33.0 * u)
	box.size = Vector2(_win().x - 24.0 * u, 26.0 * u)
	box.add_theme_font_size_override("font_size", int(11.0 * u))
	box.text = ""
	box.visible = true
	box.grab_focus()
	mouse_was = Input.mouse_mode
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	state = "edit"
	pad.queue_redraw()

func close() -> void:
	state = ""
	if from_pause: g.paused = true
	from_pause = false
	box.visible = false
	box.release_focus()
	drawing = false
	Input.mouse_mode = mouse_was
	g.get_tree().paused = false
	pad.queue_redraw()
	g.queue_redraw()

# which screen it was taken on
func _where() -> String:
	if g.menus != null and g.menus.view != "": return str(g.menus.view).to_upper()
	if g.front != null and g.front.which() != "": return str(g.front.which()).to_upper()
	if g.mode == "title": return "TITLE"
	if g.paused: return "PAUSED"
	if g.clear_t >= 0.0: return "RESULTS"
	if g.over_t >= 0.0: return "CONTINUE"
	if g.story != null and g.story.active(): return "STORY"
	return str(g.stage.section)

func _facts() -> Dictionary:
	var c = g.stage.course
	var st: float = c.ct if c != null else g.stage.stage_t
	var build := ""
	if FileAccess.file_exists("res://data/build.txt"): build = FileAccess.get_file_as_string("res://data/build.txt").strip_edges()
	return {"stage": "HIGH ORBIT" if g.course_id == "" else str(g.course_id).to_upper(), "stage_time": "%d:%04.1f" % [int(st) / 60, fmod(st, 60.0)],
		"section": _where(), "seed": g.run_seed, "look": g.LOOKS[g.look], "score": g.score, "ships": g.lives,
		"build": build, "when": Time.get_datetime_string_from_system(false, true)}

func tick(dt: float) -> void:
	if state == "saved": saved_t += dt

func input(ev: InputEvent) -> bool:
	if state == "":
		if ev is InputEventKey and ev.pressed and not ev.echo and ev.physical_keycode == KEY_F9 and not g.autoplay and g.mode != "bot" and not g.menus.PREVIEW:
			open()
			return true
		return false
	if state == "saved":
		if (ev is InputEventKey or ev is InputEventJoypadButton or ev is InputEventMouseButton) and ev.pressed and saved_t > 0.3:
			if ev is InputEventKey and ev.physical_keycode == KEY_O:
				OS.shell_open(ProjectSettings.globalize_path(saved_path.get_base_dir()) if saved_path.begins_with("user://") else saved_path.get_base_dir())
			close()
		return true
	if state != "edit": return true
	if ev is InputEventJoypadButton and ev.pressed and ev.button_index == JOY_BUTTON_B:
		close()
		return true
	if ev is InputEventMouseButton or ev is InputEventMouseMotion:
		var fr := _edit_frame()
		var p: Vector2 = (ev.position - fr.position) / fr.size
		if ev is InputEventMouseButton:
			if ev.button_index == MOUSE_BUTTON_LEFT:
				if ev.pressed and ev.position.y > _win().y - 36.0 * _u(): return false      # the text box
				drawing = ev.pressed
				if ev.pressed: strokes.append(PackedVector2Array([p]))
			elif ev.button_index == MOUSE_BUTTON_RIGHT and ev.pressed and not strokes.is_empty():
				strokes.pop_back()
			pad.queue_redraw()
			return true
		if drawing and not strokes.is_empty():
			var s: PackedVector2Array = strokes[strokes.size() - 1]
			s.append(p)
			strokes[strokes.size() - 1] = s
			pad.queue_redraw()
			return true
		return false
	if ev is InputEventKey and ev.pressed and not ev.echo:
		if ev.physical_keycode == KEY_ESCAPE:
			close()
			return true
		if ev.physical_keycode == KEY_DELETE and ev.ctrl_pressed:
			strokes.clear()
			pad.queue_redraw()
			return true
	return false

func save() -> void:
	if state != "edit": return
	info["note"] = box.text.strip_edges()
	box.visible = false
	state = "save"
	pad.queue_redraw()
	await RenderingServer.frame_post_draw
	await RenderingServer.frame_post_draw
	var img: Image = g.get_tree().root.get_texture().get_image()
	var dir := OS.get_system_dir(OS.SYSTEM_DIR_DESKTOP)
	if dir == "" or not DirAccess.dir_exists_absolute(dir): dir = "user://"
	dir = dir.path_join(DIR_NAME)
	DirAccess.make_dir_recursive_absolute(dir)
	var stem: String = "note-" + str(info.when).replace(" ", "_").replace(":", "-")
	saved_path = dir.path_join(stem + ".png")
	img.save_png(saved_path)
	saved_t = 0.0
	state = "saved"
	pad.queue_redraw()

func _tx(at: Vector2, s: String, size: float, col: Color, al: int = HORIZONTAL_ALIGNMENT_LEFT, w: float = -1.0) -> void:
	pad.draw_string(ThemeDB.fallback_font, at, s, al, w, int(size * _u()), col)

func _picture(fr: Rect2) -> void:
	pad.draw_rect(Rect2(Vector2.ZERO, _win()), Color(0.02, 0.02, 0.03))
	pad.draw_texture_rect(shot, fr, false)
	for s in strokes:
		var q := PackedVector2Array()
		for p in s: q.append(fr.position + p * fr.size)
		if q.size() == 1: pad.draw_circle(q[0], 1.5 * _u(), INK)
		elif q.size() > 1: pad.draw_polyline(q, INK, 2.0 * _u(), true)

func draw() -> void:
	if state == "" or state == "grab" or shot == null: return
	var W: float = _win().x
	var H: float = _win().y
	var u := _u()
	if state == "edit":
		_picture(_edit_frame())
		_tx(Vector2(6, 14) * u, "NOTE  ·  %s  %s" % [info.stage_time, info.section], 9, INK)
		_tx(Vector2(0, 14) * u, "DRAW: LEFT MOUSE   UNDO: RIGHT MOUSE   CLEAR: CTRL+DEL", 7, Color(1, 1, 1, 0.7), HORIZONTAL_ALIGNMENT_RIGHT, W - 6.0 * u)
		return
	# the stamp baked under the saved picture
	var lines: Array = _wrap(str(info.get("note", "")), int(W / (5.9 * u)))
	var bh: float = (34.0 + 13.0 * lines.size()) * u
	_picture(_frame(0.0, bh))
	pad.draw_rect(Rect2(0, H - bh, W, u), INK)
	var y := H - bh + 13.0 * u
	for l in lines:
		_tx(Vector2(6.0 * u, y), l, 10, Color(1, 1, 1))
		y += 13.0 * u
	_tx(Vector2(6.0 * u, H - 16.0 * u), "%s  ·  %s  %s  ·  seed %d  ·  %s  ·  score %d  ·  ships %d" % [info.stage, info.stage_time, info.section, info.seed, info.look, info.score, info.ships], 7, INK)
	_tx(Vector2(6.0 * u, H - 6.0 * u), "%s  ·  build %s" % [info.when, info.build if info.build != "" else "?"], 7, Color(1, 1, 1, 0.6))
	if state == "saved":
		var r := Rect2(W / 2.0 - 150.0 * u, 260.0 * u, 300.0 * u, 72.0 * u)
		pad.draw_rect(r, Color(0.02, 0.02, 0.04, 0.92))
		pad.draw_rect(Rect2(r.position, Vector2(r.size.x, u)), INK)
		_tx(r.position + Vector2(0, 22) * u, "NOTE SAVED", 13, INK, HORIZONTAL_ALIGNMENT_CENTER, r.size.x)
		var where := ("Desktop › " + DIR_NAME) if not saved_path.begins_with("user://") else ProjectSettings.globalize_path(saved_path.get_base_dir())
		_tx(r.position + Vector2(0, 40) * u, where, 9, Color(1, 1, 1, 0.85), HORIZONTAL_ALIGNMENT_CENTER, r.size.x)
		_tx(r.position + Vector2(0, 58) * u, "O: OPEN THE FOLDER   ·   ANY OTHER KEY: BACK TO THE GAME", 7, Color(1, 1, 1, 0.6), HORIZONTAL_ALIGNMENT_CENTER, r.size.x)

static func _wrap(s: String, n: int) -> Array:
	var out: Array = []
	var line := ""
	for w in s.split(" ", false):
		if line != "" and (line + " " + w).length() > n:
			out.append(line)
			line = w
		else:
			line = w if line == "" else line + " " + w
	if line != "": out.append(line)
	return out
