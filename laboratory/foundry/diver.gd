# Appended to the isolated preview only. All drawing uses the original foe center.
var diver_mode := 3
var diver_overlay := false
var diver_sheets: Array[Texture2D] = []

func diver_init() -> void:
	for key in ["classic", "neo", "modern"]:
		var image := Image.load_from_file(ProjectSettings.globalize_path("res://diver/" + key + ".png"))
		assert(image != null)
		diver_sheets.append(ImageTexture.create_from_image(image))
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--diver="): diver_mode = clampi(int(arg.get_slice("=", 1)), 0, 3)
		if arg == "--boxes": diver_overlay = true
	diver_title()

func diver_title() -> void:
	if DisplayServer.get_name() != "headless":
		DisplayServer.window_set_title("High Orbit   |   Diver v1   |   %s   |   F6 mode   F7 boxes" % ["Reference","Classic","Neo Arcade","Modern"][diver_mode])

func _unhandled_key_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_F6:
			diver_mode = (diver_mode + 1) % 4
			diver_title()
		if event.keycode == KEY_F7: diver_overlay = not diver_overlay

func diver_draw(f: Foe, center: Vector2) -> void:
	if diver_mode == 0:
		_spr(f.key + str(f.bk + 3), center)
	else:
		var size := Vector2(41,43) if diver_mode == 1 else Vector2(82,86)
		var rect := Rect2(Vector2((f.bk+3)*size.x,0),size)
		draw_texture_rect_region(diver_sheets[diver_mode-1],Rect2((center-Vector2(41,43)).round(),Vector2(82,86)),rect)
	if diver_overlay:
		for box in f.boxes:
			draw_arc(center+Vector2(box.x,box.y),box.z,0,TAU,32,Color.LIME_GREEN,1.0)
		draw_rect(Rect2(stage.ff_muzzle(f)-Vector2(2,2),Vector2(4,4)),Color.WHITE,false,1)
