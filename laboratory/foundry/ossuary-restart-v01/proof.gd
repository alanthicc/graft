extends SceneTree
## Render the actual delivered textures at native size, without shared runtime.
var asset_dir := ""
var output_dir := ""
var canvas: Node2D
var textures := {}

func _initialize() -> void:
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--assets="): asset_dir = arg.substr(9)
		if arg.begins_with("--output="): output_dir = arg.substr(9)
	call_deferred("run")

func add_layer(path: String, at: Vector2) -> void:
	if not textures.has(path):
		var image := Image.load_from_file(asset_dir.path_join(path))
		assert(image != null and not image.is_empty(), path)
		textures[path] = ImageTexture.create_from_image(image)
	var sprite := Sprite2D.new()
	sprite.texture = textures[path]
	sprite.centered = false
	sprite.position = at
	sprite.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	canvas.add_child(sprite)

func clear() -> void:
	for child in canvas.get_children():
		canvas.remove_child(child)
		child.queue_free()

func capture(name: String) -> void:
	await process_frame
	await RenderingServer.frame_post_draw
	assert(root.get_texture().get_image().save_png(output_dir.path_join(name+".png")) == OK)

func run() -> void:
	assert(not asset_dir.is_empty() and not output_dir.is_empty())
	var data: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(asset_dir.path_join("rig.json")))
	canvas = Node2D.new()
	root.add_child(canvas)
	RenderingServer.set_default_clear_color(Color(0.06,0.08,0.11))
	var at := Vector2(239,300)
	for phase in data.registration.phases:
		clear()
		for key in data.registration.phases[phase]: add_layer("native/"+key+".png",at)
		await capture(phase)
	for index in range(7):
		clear()
		add_layer("parts/hull_intact_bare.png",at)
		for key in data.registration.accessoryLayerOrder:
			var pose: Dictionary = data.accessory[key][mini(index,4)]
			add_layer(pose.file,at)
		for key in data.registration.weapons:
			var weapon: Dictionary = data.registration.weapons[key]
			if key in ["AL","AR"]: add_layer(weapon.overlay,at)
			else:
				var aim: Dictionary = data.yaw[key][index]
				var pos := Vector2(weapon.pivotHullPx[0]-aim.pivotPx[0],weapon.pivotHullPx[1]-aim.pivotPx[1])
				add_layer(aim.file,at+pos)
		await capture("aim-%d" % index)
	for index in range(8):
		clear()
		var n := 0
		for key in data.tumble:
			add_layer("native/bio_os_%s_r%d.png" % [key,index],Vector2(100+(n%3)*170,300+floori(n/3.0)*170))
			n += 1
		await capture("tumble-%d" % index)
	print("OSSUARY NATIVE RENDER PASS: 8 phases, 7 aim and 8 tumble poses")
	quit()
