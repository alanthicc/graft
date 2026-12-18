extends RefCounted
# Play notes (Pat, Dec 18): pause anywhere, draw on the frozen frame and type what needs changing; it saves one
# picture with the note and the exact moment stamped on it, for Pat to send to Claude, Muse and Codex.
#   F9 (or TAKE A NOTE on the pause menu) freezes the game and takes the picture
#   left mouse draws, right mouse takes the last line back, Ctrl+Delete clears them all
#   type the note in the box (Backspace, Delete and Ctrl+Z edit the text); Enter saves, Esc (or pad B) drops it
# Saved to the Desktop, folder "HighOrbit notes": note-<date>_<time>.png (frame + drawing + a stamp bar with the note,
# stage time, section, seed, look, score and build). Pat sends the pictures; no other file is written.
# game.gd passes events here from _input, ahead of the text box, so Esc reaches us.
# After saving, O opens the folder and any other key goes back to the game.

var g
var state := ""                 # "", "grab", "edit", "save", "saved"
var shot: ImageTexture
var strokes: Array = []         # PackedVector2Array per line, in game units
var drawing := false
var info := {}
var saved_path := ""
var saved_t := 0.0
var layer: CanvasLayer
var from_pause := false         # opened from the pause menu: go back to it after
var box: LineEdit

const INK := Color(0.55, 1.0, 0.35)
const DIR_NAME := "HighOrbit notes"

func _init(game) -> void:
	g = game
	layer = CanvasLayer.new()
	layer.layer = 10
	g.add_child(layer)
	box = LineEdit.new()
	box.placeholder_text = "Type what needs changing, then Enter to save (Esc drops it)"
	box.position = Vector2(24, 1150)
	box.size = Vector2(672, 52)
	box.add_theme_font_size_override("font_size", 22)
	box.max_length = 400
	box.visible = false
	box.text_submitted.connect(func(_t): save())
	layer.add_child(box)

func active() -> bool:
	return state != ""

func open() -> void:
	if state != "": return
	state = "grab"
	info = _facts()
	# the frame on screen now; if the window isn't drawing (minimised, no focus), take what the viewport holds
	var tm: SceneTreeTimer = g.get_tree().create_timer(0.5)
	var done := [false]
	RenderingServer.frame_post_draw.connect(func(): done[0] = true, CONNECT_ONE_SHOT)
	while not done[0] and tm.time_left > 0.0: await g.get_tree().process_frame
	shot = ImageTexture.create_from_image(g.get_viewport().get_texture().get_image())
	strokes.clear()
	box.text = ""
	box.visible = true
	box.grab_focus()
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	state = "edit"
	g.queue_redraw()

func close() -> void:
	state = ""
	if from_pause: g.paused = true
	from_pause = false
	box.visible = false
	box.release_focus()
	drawing = false
	g.queue_redraw()

func _facts() -> Dictionary:
	var st: float = g.stage.stage_t
	var build := ""
	if FileAccess.file_exists("res://data/build.txt"): build = FileAccess.get_file_as_string("res://data/build.txt").strip_edges()
	return {"stage_time": "%d:%04.1f" % [int(st) / 60, fmod(st, 60.0)], "stage_seconds": snappedf(st, 0.1),
		"section": str(g.stage.section), "seed": g.run_seed, "look": g.LOOKS[g.look], "score": g.score, "ships": g.lives,
		"continues": g.continues, "build": build, "when": Time.get_datetime_string_from_system(false, true)}

func tick(dt: float) -> void:
	if state == "saved": saved_t += dt

func input(ev: InputEvent) -> bool:
	if state == "": return false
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
	if ev is InputEventMouseButton:
		if ev.button_index == MOUSE_BUTTON_LEFT:
			drawing = ev.pressed
			if ev.pressed: strokes.append(PackedVector2Array([g.get_local_mouse_position()]))
		elif ev.button_index == MOUSE_BUTTON_RIGHT and ev.pressed and not strokes.is_empty():
			strokes.pop_back()
		g.queue_redraw()
		return true
	if ev is InputEventMouseMotion and drawing and not strokes.is_empty():
		var p: Vector2 = g.get_local_mouse_position()
		var s: PackedVector2Array = strokes[strokes.size() - 1]
		if s.is_empty() or s[s.size() - 1].distance_to(p) >= 0.75:
			s.append(p)
			strokes[strokes.size() - 1] = s
			g.queue_redraw()
		return true
	if ev is InputEventKey and ev.pressed and not ev.echo:
		if ev.physical_keycode == KEY_ESCAPE:
			close()
			return true
		if ev.physical_keycode == KEY_DELETE and ev.ctrl_pressed:
			strokes.clear()
			g.queue_redraw()
			return true
	return false

func save() -> void:
	if state != "edit": return
	info["note"] = box.text.strip_edges()
	box.visible = false
	state = "save"
	g.queue_redraw()
	await RenderingServer.frame_post_draw
	await RenderingServer.frame_post_draw
	var img: Image = g.get_viewport().get_texture().get_image()
	var dir := OS.get_system_dir(OS.SYSTEM_DIR_DESKTOP)
	if dir == "" or not DirAccess.dir_exists_absolute(dir): dir = "user://"
	dir = dir.path_join(DIR_NAME)
	DirAccess.make_dir_recursive_absolute(dir)
	var stem: String = "note-" + str(info.when).replace(" ", "_").replace(":", "-")
	saved_path = dir.path_join(stem + ".png")
	img.save_png(saved_path)
	saved_t = 0.0
	state = "saved"
	g.queue_redraw()

func draw() -> void:
	if state == "" or state == "grab": return
	var W: float = g.W
	var H: float = g.H
	var font := ThemeDB.fallback_font
	g.draw_texture_rect(shot, Rect2(0, 0, W, H), false)
	for s in strokes:
		if s.size() == 1: g.draw_circle(s[0], 1.5, INK)
		elif s.size() > 1: g.draw_polyline(s, INK, 2.0, true)
	if state == "edit":
		g.draw_rect(Rect2(0, 0, W, 22), Color(0, 0, 0, 0.7))
		g.draw_string(font, Vector2(6, 14), "NOTE  ·  %s  %s" % [info.stage_time, info.section], HORIZONTAL_ALIGNMENT_LEFT, -1, 9, INK)
		g.draw_string(font, Vector2(0, 14), "DRAW: LEFT MOUSE   UNDO: RIGHT MOUSE   CLEAR: CTRL+DEL", HORIZONTAL_ALIGNMENT_RIGHT, W - 6, 7, Color(1, 1, 1, 0.7))
		g.draw_rect(Rect2(0, H - 76, W, 76), Color(0, 0, 0, 0.55))
		return
	# the stamp bar baked into the saved picture
	var lines: Array = _wrap(str(info.get("note", "")), 58)
	var bh := 34.0 + 13.0 * lines.size()
	g.draw_rect(Rect2(0, H - bh, W, bh), Color(0, 0, 0, 0.82))
	g.draw_rect(Rect2(0, H - bh, W, 1), INK)
	var y := H - bh + 13.0
	for l in lines:
		g.draw_string(font, Vector2(6, y), l, HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color(1, 1, 1))
		y += 13.0
	g.draw_string(font, Vector2(6, H - 16), "HIGH ORBIT  ·  %s  %s  ·  seed %d  ·  %s  ·  score %d  ·  ships %d" % [info.stage_time, info.section, info.seed, info.look, info.score, info.ships], HORIZONTAL_ALIGNMENT_LEFT, -1, 7, INK)
	g.draw_string(font, Vector2(6, H - 6), "%s  ·  build %s" % [info.when, info.build if info.build != "" else "?"], HORIZONTAL_ALIGNMENT_LEFT, -1, 7, Color(1, 1, 1, 0.6))
	if state == "saved":
		g.draw_rect(Rect2(30, 260, W - 60, 72), Color(0.02, 0.02, 0.04, 0.92))
		g.draw_rect(Rect2(30, 260, W - 60, 1), INK)
		g.draw_string(font, Vector2(30, 282), "NOTE SAVED", HORIZONTAL_ALIGNMENT_CENTER, W - 60, 13, INK)
		var where := ("Desktop › " + DIR_NAME) if not saved_path.begins_with("user://") else ProjectSettings.globalize_path(saved_path.get_base_dir())
		g.draw_string(font, Vector2(30, 300), where, HORIZONTAL_ALIGNMENT_CENTER, W - 60, 9, Color(1, 1, 1, 0.85))
		g.draw_string(font, Vector2(30, 318), "O: OPEN THE FOLDER   ·   ANY OTHER KEY: BACK TO THE GAME", HORIZONTAL_ALIGNMENT_CENTER, W - 60, 7, Color(1, 1, 1, 0.6))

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
