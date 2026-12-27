extends RefCounted
# ONE CLIMB, FROM THE GROUND TO ORBIT (Pat, Dec 27: "we should start by launching from somewhere, fighting our way to above the clouds. The
# stage starts mostly blue or cool tinted then gets progressively red till we finally fight the Ossuary with the clouds roaring past, then
# after she's defeated we climb through the last layers of the atmosphere to the planet below, full red tint to the end with the Admiral").
# We launch low under the cloud ceiling at night, the cities cold below; a few seconds in we punch up through it, and race over the storm
# tops through the Gunship and the Ossuary while the air turns from cold blue to red. When she falls we pull up through the last thin
# layer into the black, and the planet hangs low across the screen for the rest. Looks only: it reads the clocks and never touches the fight.
const PUNCH := 4.0                      # seconds into the stage: up through the ceiling
const PUNCH_LEN := 2.6
const OUT := 46.0                       # stage seconds: out by here even if she never came (the Ossuary's fall starts it: ossuary_down)
const LEN_OUT := 4.6
const LOW := Vector3(150.0, 1370.0, 1262.0)      # the planet's edge over the storm: nearly flat, high on the screen
const DY := 260.0                       # how far down the painted planet hangs once we are above it all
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
var out_p := 0.0                        # 0..1 through the climb out
var k_disc := 0.0                       # how far the planet's edge has gone from the painted planet to low over the storm
var punch := -1.0                       # 0..1 through the ceiling, -1 outside it
var down_t := -1.0                      # when the Ossuary fell, on the elapsed clock

func ossuary_down() -> void:
	if down_t < 0.0: down_t = g.t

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

# the painted planet is only seen from above it all, hanging low
func pl_dy() -> float:
	return DY if here() else 0.0

# low under the ceiling at the launch: no horizon yet
func under() -> bool: return here() and not leaving and punch < 0.5

func here() -> bool: return g.mode != "title" and g.course_id == "" and g.stage.course == null

# called by bg.gd with the fight's own time
func tick(dt: float) -> void:
	var st: float = g.stage.stage_t
	if not here():
		u = 0.0; leaving = false; speed = 0.0; punch = -1.0
		return
	if down_t > g.t: down_t = -1.0      # a new run
	leaving = down_t >= 0.0 or st >= OUT
	punch = clampf((g.t - PUNCH) / PUNCH_LEN, -1.0, 2.0)      # elapsed time: the stage clock can wait at a gate, the climb never hangs
	if punch > 1.0: punch = 2.0
	if leaving:
		out_p = clampf((g.t - (down_t if down_t >= 0.0 else g.t)) / LEN_OUT, 0.0, 1.0) if down_t >= 0.0 else clampf((st - OUT) / LEN_OUT, 0.0, 1.0)
		u = 1.0 - smoothstep(0.66, 0.8, out_p)
		k_disc = 1.0 - smoothstep(0.04, 0.6, out_p)
	else:
		out_p = 0.0
		u = 1.0
		k_disc = 1.0
	speed = 1150.0 * smoothstep(0.0, 0.5, u)
	fly += speed * dt
	side = lerpf(side, g.pan * 0.6, minf(1.0, dt * 3.0))

# the planet's edge now: from where the painted planet has it to low over the storm
func disc(from: Vector3) -> Vector3:
	var k := k_disc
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
	var st: float = g.stage.stage_t
	var climb := smoothstep(PUNCH + PUNCH_LEN, 44.0, st)      # higher and higher over the storm as the stage goes on
	mat.set_shader_parameter("high", lerpf(430.0 + 260.0 * climb, 1250.0, smoothstep(0.0, 0.6, out_p)) if leaving else 430.0 + 260.0 * climb)
	mat.set_shader_parameter("front", 1.5)
	mat.set_shader_parameter("back", -1.0)
	var vv := -1.0
	if leaving: vv = (out_p - 0.26) / 0.52
	elif punch >= 0.0 and punch <= 1.0: vv = punch
	mat.set_shader_parameter("veil", vv)
	mat.set_shader_parameter("fade", 1.0 - smoothstep(0.42, 0.55, vv) if leaving else 1.0)
	# under the ceiling until the cloud we punch through is at its thickest
	mat.set_shader_parameter("under", 1.0 if not leaving and (punch < 0.0 or punch <= 1.0 and punch < 0.5) else 0.0)
	mat.set_shader_parameter("ceil_k", clampf(g.t / PUNCH, 0.0, 1.0))
	mat.set_shader_parameter("air", air)
	mat.set_shader_parameter("warm", smoothstep(6.0, 44.0, g.bg.geo_t))      # cold at the launch, full red by the Ossuary
