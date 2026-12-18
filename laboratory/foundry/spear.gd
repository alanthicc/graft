# Isolated cumulative review, appended to the pinned game's script by spear.py.
# Production can import each 98x168 Modern frame with the existing bank sprite path.
var diver_mode := 3
var diver_overlay := false
var spear_sheets: Array[Texture2D] = []

func spear_init() -> void:
	for key in ["classic", "neo", "modern"]:
		var image := Image.load_from_file(ProjectSettings.globalize_path("res://spear/" + key + ".png"))
		assert(image != null and image.get_size() == Vector2i(686,168))
		spear_sheets.append(ImageTexture.create_from_image(image))
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--diver="): diver_mode = clampi(int(arg.get_slice("=", 1)), 0, 3)
		if arg == "--boxes": diver_overlay = true
	spear_title()

func spear_title() -> void:
	if DisplayServer.get_name() != "headless":
		DisplayServer.window_set_title("High Orbit | Spear v06 + Pod v04 | %s | F6 mode F7 boxes" % ["Reference","Classic","Neo Arcade","Modern"][diver_mode])

func spear_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_F6:
			diver_mode = (diver_mode+1)%4
			spear_title()
		if event.keycode == KEY_F7: diver_overlay = not diver_overlay

func spear_draw(f: Foe, center: Vector2) -> void:
	if diver_mode == 0:
		_spr(f.key + str(f.bk+3),center)
	else:
		var size := Vector2(98,168)
		var origin := (center - size/2).round()
		var cell := Rect2(Vector2((f.bk+3)*98,0),size)
		draw_texture_rect_region(spear_sheets[diver_mode-1],Rect2(origin,size),cell)
	if diver_overlay:
		for box in f.boxes:
			draw_arc(center+Vector2(box.x,box.y),box.z,0,TAU,48,Color.LIME_GREEN,1)
		for offset in [Vector2(-39,38),Vector2(40,38),Vector2(-1,82)]:
			draw_rect(Rect2(center+offset-Vector2(2,2),Vector2(4,4)),Color.WHITE,false,1)
