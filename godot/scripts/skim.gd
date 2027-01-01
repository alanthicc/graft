extends RefCounted
# The fast stretch (Pat, Dec 27: "I want a fast stretch after the Ossuary, i need the background to transition to something and we're
# speeding past it while fighting"). When the Ossuary falls the ship drops into the planet's red air: the planet swells, the storm pours
# over us from the horizon and we race low over it, day on the left, night on the right, cold cities under the gaps. Before the Admiral
# it climbs out again and the black is still. Looks only: it reads the stage clock and never touches the fight.
const IN := 45.0                        # stage seconds: the clock waits at 44 while the Ossuary lives
const OUT := 87.6                       # out before the hush at 89.8
const LEN_IN := 5.0
const LEN_OUT := 4.6
const LOW := Vector3(150.0, 1370.0, 1262.0)      # the planet's edge when we are down: nearly flat, high on the screen
var g
var rect: ColorRect
var small: SubViewport
var mat: ShaderMaterial
var over: Node2D                        # the halo and the streaks go over the storm
var u := 0.0                            # 0 in orbit, 1 down in the storm
var leaving := false
var fly := 0.0
var speed := 0.0
var side := 0.0
var race := 0.0                         # 1 while the three Spears race us (family/spearRace.gd): the storm tears past faster still

func _init(game, vp: SubViewport) -> void:
	g = game
	mat = ShaderMaterial.new()
	mat.shader = load("res://shaders/skim.gdshader")
	mat.set_shader_parameter("deck", load("res://art/skim/deck.png"))
	mat.set_shader_parameter("cities", load("res://art/skim/cities.png"))
	# drawn at the size of the art, then doubled like every sprite
	small = SubViewport.new()
	small.size = Vector2i(int(g.W), int(g.H))
	small.disable_3d = true
	small.transparent_bg = true
	small.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	rect = ColorRect.new()
	rect.size = Vector2(g.W, g.H)
	rect.material = mat
	small.add_child(rect)
	g.add_child(small)
	var show := TextureRect.new()
	show.texture = small.get_texture()
	show.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	show.size = Vector2(g.W, g.H) * 2.0
	vp.add_child(show)
	over = Node2D.new()
	over.scale = Vector2(2, 2)
	over.draw.connect(func(): g.bg.draw_over(over, 0.0 if g.mode == "title" else g.pan))
	vp.add_child(over)

func here() -> bool: return g.mode != "title" and g.course_id == "" and g.stage.course == null

# called by bg.gd with the fight's own time
func tick(dt: float) -> void:
	var st: float = g.stage.stage_t
	if not here() or st < IN:
		u = 0.0; leaving = false; speed = 0.0
		return
	leaving = st >= OUT
	u = move_toward(u, 0.0 if leaving else 1.0, dt / (LEN_OUT if leaving else LEN_IN))
	race = move_toward(race, g.bg.rush, dt / 1.5)
	speed = 1150.0 * smoothstep(0.0, 0.5, u) * (1.0 + 0.6 * smoothstep(0.0, 1.0, race))
	fly += speed * dt
	side = lerpf(side, g.pan * 0.6, minf(1.0, dt * 3.0))

# the planet's edge now: from where the painted planet has it to low over the storm
func disc(from: Vector3) -> Vector3:
	var k := smoothstep(0.0, 1.0, u)
	var r := 1.0 / lerpf(1.0 / from.z, 1.0 / LOW.z, k)
	var top := lerpf(from.y - from.z, LOW.y - LOW.z, k)
	return Vector3(lerpf(from.x, LOW.x, k), top + r, r)

func show_it(from: Vector3, air: Color) -> void:
	rect.visible = u > 0.001
	small.render_target_update_mode = SubViewport.UPDATE_ALWAYS if rect.visible else SubViewport.UPDATE_ONCE
	if not rect.visible: return
	mat.set_shader_parameter("disc", disc(from))
	mat.set_shader_parameter("paint", from)
	mat.set_shader_parameter("cam", Vector2(fposmod(side + 12.0 * sin(g.t * 0.5), 1024.0), fposmod(-fly, 1024.0 * 512.0)))
	mat.set_shader_parameter("roll", 0.05 * sin(g.t * 0.37) + g.pan * 0.0012)
	mat.set_shader_parameter("high", lerpf(760.0, 430.0, smoothstep(0.1, 1.0, u)))
	mat.set_shader_parameter("front", 1.4 if leaving else 1.5 * smoothstep(0.02, 0.85, u))
	mat.set_shader_parameter("back", 1.3 * smoothstep(0.98, 0.15, u) if leaving else -1.0)
	mat.set_shader_parameter("air", air)
