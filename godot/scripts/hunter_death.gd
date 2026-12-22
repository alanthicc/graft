extends RefCounted
# The Hunter's death (Pat, Dec 22 4:30 PM: "B with sashes from C", in the colour of the gun you carry). It freezes as a black shape on the
# white flash with its heart alight; light runs through its seams and it burns from the tips inward, everything streaming to the heart;
# a beat of nothing; then the heart bursts and throws the sashes open, burning. Looks only: its own dice, no timing changed. --oldrip = before
var g
var on := not OS.get_cmdline_user_args().has("--oldrip")
var t := -1.0                          # seconds since the hit, -1 = nothing to draw
var at := Vector2.ZERO
var key := ""
var tails := {}                        # the sashes' pose at the hit: side -> points
var c: Array = []                      # the gun's ramp, bright to dark
var r := RandomNumberGenerator.new()
var box := {}
var nvar := {}
var sheets := {}
var sheet: Texture2D
var hull: Node2D
var light: Node2D
var soft: Texture2D
var blasts: Array = []
var strips: Array = []
var sparks: Array = []
const FORM := 0.03                     # the black shape
const BURST := 0.36
const END := 1.5
const FIRE_DT := 0.036
const SMOKE_DT := 0.08
const HEART := Vector2(59.5, 79.0)     # where the ship's own spot is on its frames

func _init(game) -> void:
	g = game
	var d = JSON.parse_string(FileAccess.get_file_as_string("res://data/hunter_blasts.json"))
	if d == null: on = false
	else:
		box = d.box
		nvar = d.n
	r.seed = 77

func _nodes() -> void:
	if hull != null: return
	hull = Node2D.new()
	hull.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	var m := ShaderMaterial.new()
	m.shader = load("res://shaders/hunter_death.gdshader")
	hull.material = m
	hull.draw.connect(_draw_hull)
	g.add_child(hull)
	light = Node2D.new()
	light.draw.connect(_draw_light)
	g.add_child(light)
	var gr := Gradient.new()
	gr.offsets = PackedFloat32Array([0.0, 0.25, 0.6, 1.0])
	gr.colors = PackedColorArray([Color(1, 1, 1, 1), Color(1, 1, 1, 0.62), Color(1, 1, 1, 0.16), Color(1, 1, 1, 0)])
	var q := GradientTexture2D.new()
	q.gradient = gr
	q.width = 64
	q.height = 64
	q.fill = GradientTexture2D.FILL_RADIAL
	q.fill_from = Vector2(0.5, 0.5)
	q.fill_to = Vector2(1.0, 0.5)
	soft = q

func clear() -> void:
	t = -1.0
	blasts.clear(); strips.clear(); sparks.clear()
	if hull != null:
		hull.visible = false
		light.visible = false

func start(pos: Vector2, k: String, sash: Dictionary) -> void:
	_nodes()
	clear()
	t = 0.0
	at = Vector2(round(pos.x), round(pos.y))
	key = k
	tails = sash.duplicate(true)
	c = g.weapons.ramp()
	var nm: String = str(g.weapons.WPN[g.weapons.idx].name).to_lower()
	if not sheets.has(nm): sheets[nm] = load("res://art/blast/hunter_%s.png" % nm)
	sheet = sheets[nm]
	var m: ShaderMaterial = hull.material
	for e in [["hot", c[0]], ["mid", c[2]], ["deep", c[4]]]: m.set_shader_parameter(e[0], Vector3(e[1].r, e[1].g, e[1].b))
	var lean := r.randf() * TAU
	_blast(Vector2.ZERO, 0.0, 96, 0.0)
	for i in 4:
		var a := lean + (i + r.randf_range(-0.25, 0.25)) * TAU / 4.0
		_blast(Vector2.from_angle(a) * r.randf_range(20, 30), 0.03 + 0.02 * i, 54 if i % 2 == 0 else 40, 60.0)
	_blast(Vector2.from_angle(lean) * 7.0, 0.10, 72, 0.0)
	for i in 9:
		strips.append({"a": lean + i / 9.0 * TAU + r.randf_range(-0.25, 0.25), "v": r.randf_range(80, 130), "n": r.randf_range(48, 70),
			"curl": r.randf_range(-1.5, 1.5), "b": r.randf_range(-0.07, 0.1), "k": "hv_tl" if i % 2 == 0 else "hv_tr", "ph": r.randf() * TAU})
	for i in 80: sparks.append([r.randf() * TAU, r.randf_range(50, 165), r.randf_range(0.2, 0.5)])

func _blast(p: Vector2, wait: float, s: int, push: float) -> void:
	blasts.append([p, wait, s, r.randi() % int(nvar[str(s)]), r.randi() % 4, r.randf() < 0.5, push, r.randi() % 3])

func tick(dt: float) -> void:
	if t < 0.0: return
	t += dt
	if t > END: clear()

# called every frame by the game: the top layer follows the clock, and never sits over a menu
func refresh() -> void:
	if hull == null: return
	var up: bool = t >= 0.0 and t < BURST and not g.paused and g.menus.view == ""
	hull.visible = up
	light.visible = up
	if not up: return
	var k := clampf((t - FORM) / (BURST - 0.05 - FORM), 0.0, 1.0)
	var m: ShaderMaterial = hull.material
	m.set_shader_parameter("dark", 1.0 if t < FORM else maxf(0.0, 1.0 - (t - FORM) / 0.05))
	m.set_shader_parameter("k", 0.0 if t < FORM else k * k * 0.35 + k * 0.65)
	hull.position = Vector2(-round(g.pan), 0)
	light.position = hull.position
	hull.queue_redraw()
	light.queue_redraw()

func _draw_hull() -> void:
	# the sashes as they hung at the hit, then the hull over them
	for s in [["hv_tl", "l"], ["hv_tr", "r"]]:
		var tk: String = key + "_s" + s[1]
		if not g.tex.has(tk): continue
		var tx: Texture2D = g.tex[tk]
		if not tails.has(s[0]):
			hull.draw_texture(tx, at - HEART.floor())
			continue
		var p: Array = tails[s[0]].p
		var h := float(tx.get_height())
		var w := float(tx.get_width())
		var top := clampf(HEART.y + p[0].y, 0.0, h - 1.0)
		var o := at - HEART
		var n := p.size() - 1
		for i in n:
			var ya := lerpf(top, h, float(i) / n)
			var yb := lerpf(top, h, float(i + 1) / n)
			var xa := clampf(p[i].x - p[0].x, -32, 32)
			var xb := clampf(p[i + 1].x - p[0].x, -32, 32)
			hull.draw_polygon(PackedVector2Array([o + Vector2(xa, ya), o + Vector2(w + xa, ya), o + Vector2(w + xb, yb), o + Vector2(xb, yb)]),
				PackedColorArray([Color.WHITE]), PackedVector2Array([Vector2(0, ya / h), Vector2(1, ya / h), Vector2(1, yb / h), Vector2(0, yb / h)]), tx)
	if g.tex.has(key): hull.draw_texture(g.tex[key], at - HEART.floor())

func _draw_light() -> void:
	var k := clampf((t - FORM) / (BURST - 0.05 - FORM), 0.0, 1.0)
	var beat := 1.0 if t < BURST - 0.045 else 0.45        # it goes quiet just before the burst
	var R := (24.0 + 20.0 * k) * beat
	light.draw_texture_rect(soft, Rect2(at - Vector2(R, R), Vector2(R, R) * 2.0), false, Color(c[2], 0.9))
	light.draw_texture_rect(soft, Rect2(at - Vector2(R, R) * 0.5, Vector2(R, R)), false, Color(c[0], 1.0))
	if t < FORM or beat < 1.0: return
	# what burned off streams into the heart
	for i in 46:
		var h := fmod(i * 0.618, 1.0)
		var u := fmod(h * 7.3 + k * 2.2, 1.0)
		if h > k * 2.5: continue
		var d := (1.0 - u * u) * 80.0 * (1.0 - 0.45 * k) + 4.0
		var a := h * TAU * 5.0 + d * 0.006
		var v := Vector2.from_angle(a)
		var q := 0.0
		while q < 3.0 + 7.0 * u:
			light.draw_rect(Rect2((at + v * (d + q)).round(), Vector2.ONE), c[2] if u < 0.35 else (c[1] if u < 0.7 else c[0]))
			q += 1.0

# with the enemies' fire: over the ships, under every bullet
func draw_under() -> void:
	if t < BURST: return
	var u := t - BURST
	for b in blasts:
		var q: float = u - b[1] - 0.14
		var i := int(q / SMOKE_DT) + 4      # past its first frames: those still glow orange from the enemies' fire
		if q >= 0.0 and i < 12: g.blasts._put("s%d_%d_%d" % [b[2], b[7] % int(g.blasts.vars[b[2]][1]), i], at.x + b[0].x, at.y + b[0].y + 14.0 * q, b[4], b[5], Color(0.85, 0.92, 1.0))
	for b in blasts:
		var q: float = u - b[1]
		var i := int(q / FIRE_DT)
		if q < 0.0 or i > 9: continue
		var p: Vector2 = at + b[0] + b[0].normalized() * b[6] * (1.0 - exp(-q * 8.0)) / 8.0
		_back()
		if i < 5:
			var R: float = b[2] * 0.95
			g.draw_texture_rect(soft, Rect2(p - Vector2(R, R), Vector2(R, R) * 2.0), false, Color(c[2], [0.8, 0.6, 0.38, 0.2, 0.1][i]))
		var x = box.get("f%d_%d_%d" % [b[2], b[3], i])
		if x == null: continue
		g.draw_set_transform(Vector2(-round(g.pan) + round(p.x), round(p.y)) + g.draw_sk, b[4] * PI / 2.0, Vector2(-1.0 if b[5] else 1.0, 1.0))
		g.draw_texture_rect_region(sheet, Rect2(x[4], x[5], x[2], x[3]), Rect2(x[0], x[1], x[2], x[3]))
	_back()
	for s in sparks:
		if u > s[2]: continue
		var v := Vector2.from_angle(s[0])
		var a: float = (1.0 - exp(-u * 7.0)) * s[1]
		var b2: float = (1.0 - exp(-maxf(0.0, u - 0.035) * 7.0)) * s[1]
		var col: Color = c[mini(4, int(u / s[2] * 5.0))]
		while b2 <= a:
			g.draw_rect(Rect2((at + v * b2).round(), Vector2.ONE), col)
			b2 += 1.0
	for s in strips: _strip(s, u)

func _strip(s: Dictionary, u: float) -> void:
	# a length of its own cloth: thrown out, curling, slowing, eaten by fire from the loose end
	var burn := clampf((u - 0.12) * 1.5 + s.b, 0.0, 1.0)
	if burn >= 0.86: return
	var tx: Texture2D = g.tex.get(s.k)
	if tx == null: return
	var N := 9
	var p: Vector2 = at + Vector2.from_angle(s.a) * s.v * (1.0 - exp(-u * 5.5)) + Vector2(0, 46.0 * u * u)
	var a: float = s.a
	var pts: Array = [p]
	for j in N:
		var q := float(j) / N
		a = s.a + s.curl * q + 0.55 * sin(q * 9.0 + u * 10.0 + s.ph)
		p -= Vector2.from_angle(a) * s.n / N * minf(1.0, 0.35 + u * 5.0)
		pts.append(p)
	var w := tx.get_width() * 0.42
	var keep := 1.0 - burn
	for j in N:
		var ua := float(j) / N
		var ub := minf(float(j + 1) / N, keep)
		if ua >= keep: break
		var A: Vector2 = pts[j]
		var B: Vector2 = A.lerp(pts[j + 1], (ub - ua) * N)
		var na: Vector2 = (pts[mini(j + 1, N)] - pts[maxi(j - 1, 0)]).orthogonal().normalized() * w
		var nb: Vector2 = (pts[mini(j + 2, N)] - pts[j]).orthogonal().normalized() * w
		g.draw_polygon(PackedVector2Array([A - na, A + na, B + nb, B - nb]), PackedColorArray([Color.WHITE]),
			PackedVector2Array([Vector2(0, ua), Vector2(1, ua), Vector2(1, ub), Vector2(0, ub)]), tx)
		if ub >= keep and burn > 0.0:
			# the burning hem, ragged, with embers coming off it
			for i in 11:
				var e := (i / 10.0 - 0.5) * 0.8 * minf(1.0, keep * 1.8)
				var y := fmod(i * 3.7 + floor(u * 24.0) * 1.3, 3.0)
				var h := (B + nb * e + (B - A).normalized() * (y - 1.0)).round()
				g.draw_rect(Rect2(h, Vector2(2, 2)), c[0] if y < 1.0 else (c[1] if y < 2.0 else c[2]))
			g.draw_texture_rect(soft, Rect2(B - Vector2(12, 12), Vector2(24, 24)), false, Color(c[2], 0.5 * minf(1.0, keep * 1.8)))

func _back() -> void:
	g.draw_set_transform(Vector2(-round(g.pan), 0) + g.draw_sk)
