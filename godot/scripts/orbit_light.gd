extends SubViewport
# Light on the Hunter and depth under it, in the race over the red storm only (Pat, Jan 1 2027: "after looks better for sure", and yes to it):
# the ship takes the light of the place it is in, blasts light the clouds under them, and
# we fly lower so the near cloud tops pass faster than the far ones. (A shadow of the ship on the clouds was tried: it always fell where they are dark already.) Looks only. --oldlight shows the race before it.
const ALT := 205.0                       # the height the fight is flown at, over the storm's floor
const LOWER := 322.0                     # the eye, when we are down (430 without the test)
var g
var pic: TextureRect
var mat := ShaderMaterial.new()

static func wanted() -> bool: return not OS.get_cmdline_user_args().has("--oldlight")

func _init(game, graft) -> void:
	g = game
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

# the same line between day and night as the storm's own paint (skim.gdshader)
static func day_at(p: Vector2) -> float: return smoothstep(330.0, 130.0, p.x + (p.y - 235.0) * 0.26)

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
	var k: float = smoothstep(0.25, 0.9, sk.u) if sk.here() else 0.0
	mat.set_shader_parameter("k", k)
	sk.mat.set_shader_parameter("lit", k)
	if k <= 0.001: return
	var s := ship()
	var day := day_at(s)
	mat.set_shader_parameter("day", day)
	var fire := blasts()
	var near := PackedVector3Array()
	var tone := PackedVector3Array()
	var ground := PackedVector3Array()
	for b in fire:
		ground.append(b)
		var d := Vector2(b.x, b.y) - s
		near.append(Vector3(d.x, d.y, b.z * (1.0 - smoothstep(40.0, 230.0, d.length()))))
		tone.append(Vector3(1.0, 0.62, 0.26))
	while near.size() < 6:
		near.append(Vector3.ZERO); tone.append(Vector3.ZERO); ground.append(Vector3.ZERO)
	mat.set_shader_parameter("n", fire.size())
	mat.set_shader_parameter("at", near)
	mat.set_shader_parameter("tone", tone)
	sk.mat.set_shader_parameter("blasts", ground)
	sk.mat.set_shader_parameter("blast_n", fire.size())
	sk.mat.set_shader_parameter("alt", ALT)
