extends SubViewport
# The light of the place on the Hunter: each place is a few settings in data/place_light.json (how to: docs/place-light.md). In the game
# now: "storm", the race over the red storm, with its blasts lighting the clouds and a lower flight so near cloud tops pass faster (Pat,
# Jan 1 2027: "after looks better for sure", and yes to it). Looks only. --oldlight = no light; --light=NAME tries any place everywhere.
const FILE := "res://data/place_light.json"
const COLOURS := ["sunny", "sunny_hull", "sunny_lee", "dark", "dark_hull", "blast"]
const NEEDS := ["sun", "sunny", "sunny_hull", "sunny_lee"]
const LIKE := {"dark": [0.0, 0.0, 0.0], "dark_hull": [1.0, 1.0, 1.0], "dark_from": [0.8, -0.6], "blast": [1.0, 0.62, 0.26], "day": 1.0}      # what a place may leave out
var places := {}
var place := ""                          # the one that is lit now
var at := {}
var force := ""
var g
var pic: TextureRect
var mat := ShaderMaterial.new()

static func wanted() -> bool: return not OS.get_cmdline_user_args().has("--oldlight")

func _init(game, graft) -> void:
	g = game
	places = read()
	for a in OS.get_cmdline_user_args(): if a.begins_with("--light="): force = a.substr(8)
	if force != "" and not places.has(force):
		push_warning("no such place in %s: %s" % [FILE, force])
		force = ""
	size = graft.size
	transparent_bg = true
	disable_3d = true
	canvas_item_default_texture_filter = Viewport.DEFAULT_CANVAS_ITEM_TEXTURE_FILTER_NEAREST
	render_target_update_mode = SubViewport.UPDATE_ALWAYS
	add_child(graft)                     # drawn first, then lit here
	mat.shader = preload("res://shaders/orbit_light.gdshader")
	pic = TextureRect.new()
	pic.texture = graft.get_texture()
	mat.set_shader_parameter("pic", pic.texture)
	pic.material = mat
	add_child(pic)

func ship() -> Vector2: return Vector2(g.pos.x - g.pan, g.pos.y)

static func read() -> Dictionary:
	var out: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(FILE))
	for k in out: out[k].merge(LIKE)
	return out

# what is wrong with a place's settings; empty when it is fine
static func faults(p: Dictionary) -> Array:
	var out := []
	for k in NEEDS: if not p.has(k): out.append("has no " + k)
	if not out.is_empty(): return out
	for k in ["sun", "dark_from"]: if p[k].size() != 2 or Vector2(p[k][0], p[k][1]).length() < 0.01: out.append(k + " is not a direction")
	for k in COLOURS: if p[k].size() != 3: out.append(k + " is not a colour")
	if p.has("line") and p.line.size() != 4: out.append("line needs four numbers")
	if not out.is_empty(): return out
	# what the white hull turns to: pink belongs to bullets
	for k in [["sunny", "sunny_hull"], ["dark", "dark_hull"], ["", "sunny_hull"], ["", "sunny_lee"], ["", "dark_hull"]]:
		var l: Array = p[k[0]] if k[0] != "" else [0.0, 0.0, 0.0]
		var h: Array = p[k[1]]
		var c := Color(l[0] * 0.8 + h[0] * 0.8, l[1] * 0.8 + h[1] * 0.8, l[2] * 0.8 + h[2] * 0.8)
		var top := maxf(c.r, maxf(c.g, c.b))
		if c.r > c.g * 1.12 and c.b > c.g * 1.08: out.append("%s turns the white hull pink (%.2f %.2f %.2f)" % [k[0] if k[0] != "" else k[1], c.r / top, c.g / top, c.b / top])
	return out

# put a place's settings on a hull
static func dress(m: ShaderMaterial, p: Dictionary) -> void:
	for k in COLOURS: if k != "blast": m.set_shader_parameter(k, Vector3(p[k][0], p[k][1], p[k][2]))
	var s := Vector2(p.sun[0], p.sun[1])
	m.set_shader_parameter("sun", s)
	m.set_shader_parameter("across", Vector2(p.across[0], p.across[1]) if p.has("across") else -s.normalized())
	m.set_shader_parameter("dark_from", Vector2(p.dark_from[0], p.dark_from[1]))

func go(name: String) -> void:
	place = name
	at = places[name]
	dress(mat, at)

# which side of the place's line between light and dark: [dark from x, light from x, at this y, how much it leans]
static func day_at(pl: Dictionary, p: Vector2) -> float:
	if not pl.has("line"): return pl.day
	return smoothstep(pl.line[0], pl.line[1], p.x + (p.y - pl.line[2]) * pl.line[3])

# the live blasts, strongest first: [x, y, strength]
func blasts() -> Array:
	var out := []
	for q in g.parts:
		if q.kind != "xp" or q.wait > 0.0 or q.max <= 0.0: continue
		var big: float = 1.0 if q.key.begins_with("xp_h") else (0.75 if q.key.begins_with("xp_x") else 0.45)
		out.append(Vector3(q.x - g.pan, q.y, big * smoothstep(0.0, 0.7, q.life / q.max)))
	out.sort_custom(func(a, b): return a.z > b.z)
	return out.slice(0, 6)

func _process(_dt: float) -> void:
	var sk = g.bg.skim
	if sk == null: return
	var storm: float = smoothstep(0.25, 0.9, sk.u) if sk.here() else 0.0
	var k := storm if force == "" else 1.0
	var now := "storm" if force == "" else force      # a stage with its own light names it here
	if now != place: go(now)
	mat.set_shader_parameter("k", k)
	sk.mat.set_shader_parameter("lit", storm)
	if k <= 0.001: return
	var s := ship()
	var day := day_at(at, s)
	mat.set_shader_parameter("day", day)
	var fire := blasts()
	var near := PackedVector3Array()
	var tone := PackedVector3Array()
	var ground := PackedVector3Array()
	for b in fire:
		ground.append(b)
		var d := Vector2(b.x, b.y) - s
		near.append(Vector3(d.x, d.y, b.z * (1.0 - smoothstep(40.0, 230.0, d.length()))))
		tone.append(Vector3(at.blast[0], at.blast[1], at.blast[2]))
	while near.size() < 6:
		near.append(Vector3.ZERO); tone.append(Vector3.ZERO); ground.append(Vector3.ZERO)
	mat.set_shader_parameter("n", fire.size())
	mat.set_shader_parameter("at", near)
	mat.set_shader_parameter("tone", tone)
	sk.mat.set_shader_parameter("blasts", ground)
	sk.mat.set_shader_parameter("blast_n", fire.size())
	sk.mat.set_shader_parameter("alt", places.storm.fight)
