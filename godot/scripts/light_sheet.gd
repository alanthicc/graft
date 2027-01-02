extends SceneTree
# One picture of the Hunter in every place of data/place_light.json: rows are places, columns are the light side, the line and the dark side
# for the white ship, then the same for the black one, then a blast beside the white ship. Run by tools/agent/light_sheet.sh.
# --old=FILE also compares "storm" with an older copy of the shader, pixel by pixel.
const L := preload("res://scripts/orbit_light.gd")

func _pane(tex: Texture2D, sh: Shader, p: Dictionary, day: float, blast: bool) -> SubViewport:
	var v := SubViewport.new()
	v.size = Vector2i(147, 178)
	v.transparent_bg = true
	v.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	v.canvas_item_default_texture_filter = Viewport.DEFAULT_CANVAS_ITEM_TEXTURE_FILTER_NEAREST
	var m := ShaderMaterial.new()
	m.shader = sh
	var r := TextureRect.new()
	r.texture = tex
	r.material = m
	L.dress(m, p)
	m.set_shader_parameter("pic", tex)
	m.set_shader_parameter("k", 1.0)
	m.set_shader_parameter("day", day)
	m.set_shader_parameter("n", 1 if blast else 0)
	m.set_shader_parameter("at", PackedVector3Array([Vector3(70, -50, 1), Vector3(), Vector3(), Vector3(), Vector3(), Vector3()]))
	m.set_shader_parameter("tone", PackedVector3Array([Vector3(p.blast[0], p.blast[1], p.blast[2]), Vector3(), Vector3(), Vector3(), Vector3(), Vector3()]))
	v.add_child(r)
	root.add_child(v)
	return v

func _initialize() -> void:
	var out := "/tmp/light_sheet.png"
	var old := ""
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--out="): out = a.substr(6)
		if a.begins_with("--old="): old = a.substr(6)
	var sh: Shader = load("res://shaders/orbit_light.gdshader")
	var skins := [load("res://art/hunter/ivory/f0_b0.png"), load("res://art/hunter/black/f0_b0.png")]
	var cols := [[0, 1.0, false], [0, 0.5, false], [0, 0.0, false], [1, 1.0, false], [1, 0.5, false], [1, 0.0, false], [0, 0.5, true]]
	var places := L.read()
	var panes := []
	for k in places:
		for f in L.faults(places[k]): print("FAULT %s %s" % [k, f])
		for c in cols: panes.append(_pane(skins[c[0]], sh, places[k], c[1], c[2]))
	var was := []
	if old != "":
		var o := Shader.new()
		o.code = FileAccess.get_file_as_string(old)
		for c in cols: was.append(_pane(skins[c[0]], o, places.storm, c[1], c[2]))
	for i in 4: await process_frame
	var big := Image.create(147 * cols.size(), 178 * places.size(), false, Image.FORMAT_RGBA8)
	big.fill(Color(0.05, 0.05, 0.08))
	for i in panes.size():
		var im: Image = panes[i].get_texture().get_image()
		im.convert(Image.FORMAT_RGBA8)
		big.blend_rect(im, Rect2i(0, 0, 147, 178), Vector2i(147 * (i % cols.size()), 178 * (i / cols.size())))
		if i < was.size():      # storm is the first place
			var w: Image = was[i].get_texture().get_image()
			w.convert(Image.FORMAT_RGBA8)
			var d := 0
			var x := im.get_data()
			var y := w.get_data()
			for q in x.size(): d = maxi(d, absi(x[q] - y[q]))
			print("storm column %d: largest difference from the old shader %d of 255" % [i + 1, d])
	big.resize(big.get_width() * 2, big.get_height() * 2, Image.INTERPOLATE_NEAREST)
	big.save_png(out)
	print("rows: %s  -> %s" % [", ".join(places.keys()), out])
	quit()
