# Pod v04. Draw-only access to the existing vertical speed and burst threshold.
var pod_atlases: Array[Texture2D] = []

func pod_init() -> void:
	for key in ["classic","neo","modern"]:
		var path := ProjectSettings.globalize_path("res://pod/" + key + ".png")
		var image := Image.load_from_file(path)
		assert(image != null)
		pod_atlases.append(ImageTexture.create_from_image(image))

func pod_draw(f: Foe, center: Vector2) -> void:
	var flight: Vector2 = f.get_meta("pod_v04")
	var left := (flight.x - f.y) / maxf(flight.y,0.001)
	var progress := smoothstep(0.0,1.0,(0.72-left)/0.56)
	var frame := clampi(roundi(progress*32.0),0,32)
	var size := Vector2(45,39) if diver_mode==1 else Vector2(90,78)
	var cell := Vector2(frame%11,floori(frame/11.0))*size
	var anchor := center.round()
	draw_texture_rect_region(pod_atlases[diver_mode-1], Rect2(anchor-Vector2(45,39),Vector2(90,78)),Rect2(cell,size))
	# The bead remains on the disk. The ignition front reaches the release point
	# before the Pod disappears. The flash is never a detached projectile.
	var bead := anchor+Vector2(0,-8.5)
	var charge := smoothstep(0.0,1.0,(0.46-left)/0.36)
	var front := bead.lerp(anchor,smoothstep(0.0,1.0,(0.30-left)/0.23))
	var amber := Color("#f29a2a")
	amber.a = 0.35+0.58*charge
	draw_circle(bead,1.65+charge*0.65,amber)
	if charge>0:
		amber.a=charge*0.8
		draw_line(bead,front,amber,1.5)
		draw_circle(front,1.4,amber)
		if left<0.16:
			amber.a=0.95*smoothstep(0.0,1.0,(0.16-left)/0.09)
			draw_arc(anchor,3.5,0,TAU,16,amber,1.0)
	if diver_overlay:
		for b in f.boxes:
			draw_arc(center+Vector2(b.x,b.y),b.z,0,TAU,48,Color.LIME_GREEN,1.0)
		draw_rect(Rect2(center-Vector2(2,2),Vector2(4,4)),Color.WHITE,false,1)
		draw_arc(center+Vector2(0,-8.5),3,0,TAU,16,Color.AQUA,1)
