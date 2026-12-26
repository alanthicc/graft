extends SceneTree
# the pixel runs of tools/godot/ossuary_bank.py as one mesh a pose: every quad is a run of whole art pixels, its UVs the level ship's
const W := 242.0
const H := 331.0
func _initialize() -> void:
	var J: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("/tmp/ossuary_bank.json"))
	for p in J:
		var v := PackedVector2Array()
		var uv := PackedVector2Array()
		var col := PackedColorArray()
		var ix := PackedInt32Array()
		for q in J[p]:
			var i := v.size()
			for c in [[0.0, 0.0], [1.0, 0.0], [1.0, 1.0], [0.0, 1.0]]:
				v.append(Vector2(q[0] + q[2] * c[0], q[1] + c[1]))
				uv.append(Vector2((q[3] + q[2] * c[0]) / W, (q[1] + c[1]) / H))
				var l: float = (q[4] if c[0] == 0.0 else q[5]) / 1.25      # drawn at 1.25: a vertex colour cannot pass 1
				col.append(Color(l, l, l))
			ix.append_array([i, i + 1, i + 2, i, i + 2, i + 3])
		var a := []
		a.resize(Mesh.ARRAY_MAX)
		a[Mesh.ARRAY_VERTEX] = v
		a[Mesh.ARRAY_TEX_UV] = uv
		a[Mesh.ARRAY_COLOR] = col
		a[Mesh.ARRAY_INDEX] = ix
		var m := ArrayMesh.new()
		m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a)
		var k := int(p)
		print(p, " ", ResourceSaver.save(m, "res://data/ossuary_bank_%s%d.res" % ["l" if k < 0 else "r", absi(k)], ResourceSaver.FLAG_COMPRESS))
	quit()
