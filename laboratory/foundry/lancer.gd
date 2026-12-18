# Lancer v01 presentation only. The existing Laser objects remain the timing authority.
var lancer_sheets: Array[Texture2D] = []
var lancer_charge_mask: Texture2D

func lancer_init() -> void:
	for key in ["classic","neo","modern"]:
		var image := Image.load_from_file(ProjectSettings.globalize_path("res://lancer/" + key + ".png"))
		assert(image != null and image.get_size() == Vector2i(658,209))
		lancer_sheets.append(ImageTexture.create_from_image(image))
	var mask := Image.load_from_file(ProjectSettings.globalize_path("res://lancer/charge.png"))
	assert(mask != null and mask.get_size() == Vector2i(94,209))
	lancer_charge_mask = ImageTexture.create_from_image(mask)

func lancer_charge(f: Foe) -> float:
	var intensity := 0.0
	for beam in lasers:
		if beam.src != f: continue
		if beam.t < beam.warn:
			intensity = maxf(intensity,smoothstep(0.0,beam.warn,beam.t) * 0.82)
		else:
			var u := clampf((beam.t-beam.warn)/beam.burn,0.0,1.0)
			intensity = maxf(intensity,0.82*(1.0-smoothstep(0.72,1.0,u)))
	return intensity

func lancer_draw(f: Foe, center: Vector2) -> void:
	if diver_mode == 0:
		_spr(f.key + str(f.bk+3),center)
	else:
		var size := Vector2(94,209)
		var rect := Rect2((center-size/2).round(),size)
		draw_texture_rect_region(lancer_sheets[diver_mode-1],rect,Rect2(Vector2((f.bk+3)*94,0),size))
		var charge := lancer_charge(f)
		if charge>0:
			draw_texture_rect(lancer_charge_mask,rect,false,Color(1.0,0.58,0.19,charge))
	if diver_overlay:
		for box in f.boxes:
			draw_arc(center+Vector2(box.x,box.y),box.z,0,TAU,48,Color.LIME_GREEN,1)
		for offset in [Vector2(-19,84.5),Vector2(18,84.5),Vector2(0,-38.5)]:
			draw_rect(Rect2(center+offset-Vector2(2,2),Vector2(4,4)),Color.WHITE,false,1)
