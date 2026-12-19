extends RefCounted
# The 3D background (Pat picked "3D background", Dec 18 7:12 PM). Two small 3D scenes, each rendered off screen at art
# size (450 x 640, one art pixel = two screen pixels like every sprite) and drawn into the 2D background by bg.gd:
#  - the planet: a live globe from Pat's surface and night-lights maps (art/bg3d/, tools/godot/bg3d_prep.py) with its
#    cloud shell and lit-limb haze. It turns and swells smoothly across the stage where the old build crossfaded 20
#    Blender steps; size, rise and sun match those steps.
#  - the wreckage: faceted hull plates, shards and bone splinters at many depths in a perspective view, so the far
#    ones crawl and the near ones rush past, tumbling. They fade into deep space with distance.
# Both sit under the bullets in brightness (darkened and snapped to a few steps per channel). Headless runs build
# nothing (no frames to render), so the bot and fixtures are untouched.

const VW := 450
const VH := 640
const PL_T := 200.0
const SUN := Vector3(-0.80, 0.45, -0.12)
const WRECK_N := 26
const NEAR_Z := 6.0
const FAR_Z := 34.0
const FOV := 40.0

var g
var on := false
var vp_pl: SubViewport
var vp_wr: SubViewport
var planet: Node3D
var cloud: MeshInstance3D
var chunks: Array = []
var rng := RandomNumberGenerator.new()

func _init(game) -> void:
	g = game
	if DisplayServer.get_name() == "headless": return
	if not ResourceLoader.exists("res://art/bg3d/planet_alb.png"): return
	on = true
	rng.seed = 1812
	vp_pl = _viewport()
	var cam := Camera3D.new()
	cam.projection = Camera3D.PROJECTION_ORTHOGONAL
	cam.size = 6.4                       # 640 art px tall = 6.4 units, as the Blender camera
	cam.position = Vector3(0, 0, 30)
	cam.far = 100.0
	vp_pl.add_child(cam)
	planet = Node3D.new()
	vp_pl.add_child(planet)
	var mi := MeshInstance3D.new()
	mi.mesh = _sphere(1.0)
	var m := ShaderMaterial.new()
	m.shader = load("res://shaders/planet3d.gdshader")
	m.set_shader_parameter("alb", load("res://art/bg3d/planet_alb.png"))
	m.set_shader_parameter("inf", load("res://art/bg3d/planet_inf.png"))
	m.set_shader_parameter("lit", load("res://art/bg3d/planet_lights.png"))
	mi.material_override = m
	planet.add_child(mi)
	cloud = MeshInstance3D.new()
	cloud.mesh = _sphere(1.008)
	var cm := ShaderMaterial.new()
	cm.shader = load("res://shaders/cloud3d.gdshader")
	cloud.material_override = cm
	planet.add_child(cloud)
	var at := MeshInstance3D.new()
	at.mesh = _sphere(1.018)
	var am := ShaderMaterial.new()
	am.shader = load("res://shaders/atmo3d.gdshader")
	at.material_override = am
	planet.add_child(at)
	vp_wr = _viewport()
	var c2 := Camera3D.new()
	c2.fov = FOV
	c2.position = Vector3.ZERO
	c2.far = 60.0
	vp_wr.add_child(c2)
	var wsh: Shader = load("res://shaders/wreck3d.gdshader")
	for i in WRECK_N:
		var ch := MeshInstance3D.new()
		var kind := i % 5
		ch.mesh = _chunk(kind)
		var wm := ShaderMaterial.new()
		wm.shader = wsh
		wm.set_shader_parameter("col", [Color(0.52, 0.50, 0.55), Color(0.46, 0.45, 0.50), Color(0.78, 0.74, 0.66), Color(0.40, 0.39, 0.44), Color(0.36, 0.09, 0.13)][kind])
		wm.set_shader_parameter("near_z", NEAR_Z)
		wm.set_shader_parameter("far_z", FAR_Z)
		ch.material_override = wm
		vp_wr.add_child(ch)
		var c := {"n": ch, "spin": Vector3(rng.randf_range(-1, 1), rng.randf_range(-1, 1), rng.randf_range(-1, 1)).normalized() * rng.randf_range(0.2, 0.9)}
		_place(c, true)
		chunks.append(c)

func _viewport() -> SubViewport:
	var v := SubViewport.new()
	v.size = Vector2i(VW, VH)
	v.transparent_bg = true
	v.own_world_3d = true
	v.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	v.msaa_3d = Viewport.MSAA_DISABLED
	g.add_child(v)
	return v

func _sphere(r: float) -> SphereMesh:
	var s := SphereMesh.new()
	s.radius = r
	s.height = r * 2.0
	s.radial_segments = 128
	s.rings = 64
	return s

func _half_w(z: float) -> float:
	return tan(deg_to_rad(FOV * 0.5)) * z * float(VW) / float(VH)

func _place(c: Dictionary, anywhere: bool) -> void:
	var z := rng.randf_range(NEAR_Z + 3.0, FAR_Z)
	var hh := tan(deg_to_rad(FOV * 0.5)) * z
	var hw := _half_w(z) * 1.3
	var y := rng.randf_range(-hh, hh) if anywhere else hh + rng.randf_range(1.0, 6.0)
	c.n.position = Vector3(rng.randf_range(-hw, hw), y, -z)
	var s := rng.randf_range(0.10, 0.38)
	c.n.scale = Vector3(s, s, s)
	c.n.rotation = Vector3(rng.randf() * TAU, rng.randf() * TAU, rng.randf() * TAU)

func _chunk(kind: int) -> ArrayMesh:
	# a broken piece as a jittered solid: plates (wide, thin), shards (long wedges), splinters (thin, long)
	var e: Vector3 = [Vector3(1.4, 0.18, 0.9), Vector3(0.5, 0.35, 1.6), Vector3(0.22, 0.22, 1.8), Vector3(1.0, 0.5, 0.7), Vector3(0.6, 0.4, 0.5)][kind]
	var p: Array = []
	for sx in [-1.0, 1.0]:
		for sy in [-1.0, 1.0]:
			for sz in [-1.0, 1.0]:
				var j := Vector3(rng.randf_range(0.55, 1.0), rng.randf_range(0.6, 1.0), rng.randf_range(0.5, 1.0))
				if kind == 1 and sz > 0.0: j *= Vector3(0.2, 0.3, 1.0)   # wedge: one end pinched to an edge
				if kind == 2 and sz > 0.0: j *= Vector3(0.15, 0.15, 1.0)  # splinter: a point
				p.append(Vector3(sx, sy, sz) * e * j)
	var faces := [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for f in faces:
		for t in [[f[0], f[1], f[2]], [f[0], f[2], f[3]]]:
			for idx in t: st.add_vertex(p[idx])
	return st.commit()

func tick(dt: float) -> void:
	if not on: return
	var bt: float = g.t
	var u := clampf(bt / PL_T, 0.0, 1.0)
	var e: float = 1.0 - pow(1.0 - u, 3.0)
	# the old 20 steps: limb top from 235 art px down the frame to 164, the globe growing as it nears
	var rk := lerpf(2.6, 3.3, e)
	var top := lerpf(3.2 - 2.35, 3.2 - 1.64, e)
	planet.position = Vector3(0, top - rk, -rk)
	planet.basis = Basis(Vector3.RIGHT, deg_to_rad(18.0)) * Basis(Vector3.UP, deg_to_rad(-14.0 + 46.0 * u)) * Basis.from_scale(Vector3(rk, rk, rk))
	cloud.rotation.y = bt * 0.004
	# the wreckage drifts down the screen as the stage scrolls: near pieces fast, far ones slow
	var sv: float = g.bg.scroll_v if g.bg != null else 420.0
	for c in chunks:
		var z: float = -c.n.position.z
		c.n.position.y -= sv * 0.0011 * (12.0 / z) * dt * 4.0
		c.n.rotate(c.spin.normalized(), c.spin.length() * dt)
		if c.n.position.y < -tan(deg_to_rad(FOV * 0.5)) * z - 3.0: _place(c, false)

func draw_planet(x: float) -> void:
	if on: g.draw_texture_rect(vp_pl.get_texture(), Rect2(round(x), 0, VW, VH), false)

func draw_wreck(x: float) -> void:
	if on: g.draw_texture_rect(vp_wr.get_texture(), Rect2(round(x), 0, VW, VH), false)
