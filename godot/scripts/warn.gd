extends RefCounted
# The boss WARNING (HTML 20-hud-and-screens.js drawBioWarning; Pat Dec 16: "a hazard sign, not a cozy hello"; his
# Dec 18 note: "Still no WARNING before the stage boss arrives"). A yellow centre band slides in from the right, two
# black WARNING bars from the left, and they land joined. The boss name scrolls inside knockout letters stretched
# strip to strip, so the stage shows through the letterforms. The band is painted in its own viewport so the letters
# can be cut clean out of the yellow (a multiply on alpha), then drawn over the field.

const YEL := Color8(0xf7, 0xc9, 0x48)
const INK := Color8(0x11, 0x11, 0x11)
const SMALL_H := 37.0
const MAIN_H := 200.0
const STRIP_H := 14.0
const Y0 := 183.0
const SS := 2                     # the band is painted at screen resolution (2 px per game unit)

var g
var vp: SubViewport
var band: Band
var font: Font

class Band extends Node2D:
	var w := 360.0
	func _draw() -> void:
		draw_rect(Rect2(0, 0, w, MAIN_H), YEL)

# the hazard stripes go on after the letters are cut, so the letters stop flat against them (Pat's note Dec 18)
class Stripes extends Node2D:
	var w := 360.0
	var stripe := Callable()
	func _draw() -> void:
		stripe.call(self, 0.0, 0.0, w, STRIP_H, INK, YEL)
		stripe.call(self, 0.0, MAIN_H - STRIP_H, w, STRIP_H, INK, YEL)

class Letters extends Node2D:
	var text := ""
	var scroll := 0.0
	var period := 1.0
	var font: Font
	var w := 360.0
	func _draw() -> void:
		var h := MAIN_H - STRIP_H * 2.0
		var fs := int(round(h / 0.66))   # caps a little taller than the gap: the stripes trim them flat
		var tw: float = font.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, fs).x
		var k: float = period / maxf(1.0, tw)
		var x := -scroll - period
		while x < w:
			draw_set_transform(Vector2(x, STRIP_H + h + 3.0), 0.0, Vector2(k, 1.0))
			draw_string(font, Vector2(0, 0), text, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, Color.WHITE)
			x += period
		draw_set_transform(Vector2.ZERO)

# one black WARNING bar, painted in its own viewport so its words end where the bar ends (Pat's note Dec 19: the
# words hung on in the open after the bar had scrolled away)
class Bar extends Node2D:
	var w := 360.0
	var off := 0.0
	var wp := 1.0
	var edge_y := 0.0
	var text_y := 31.0
	var font: Font
	var stripe := Callable()
	func _draw() -> void:
		draw_rect(Rect2(0, 0, w, SMALL_H), INK)
		stripe.call(self, 0.0, edge_y, w, 6.0, YEL, INK, 20.0)
		var word := "WARNING   "
		var fs := 26
		var tw: float = font.get_string_size(word, HORIZONTAL_ALIGNMENT_LEFT, -1, fs).x
		var k: float = wp / maxf(1.0, tw)
		var x: float = -wp + off
		while x < w:
			draw_set_transform(Vector2(x, text_y), 0.0, Vector2(k, 1.0))
			draw_string(font, Vector2.ZERO, word, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, YEL)
			x += wp
		draw_set_transform(Vector2.ZERO)

var bars: Array = []          # [[SubViewport, Bar], ...] top, bottom
var letters: Letters
var strips: Stripes
var was_on := false

func _init(game) -> void:
	g = game
	var fv := FontVariation.new()
	fv.base_font = ThemeDB.fallback_font
	fv.variation_embolden = 0.9
	font = fv
	vp = SubViewport.new()
	vp.size = Vector2i(int(g.W) * SS, int(MAIN_H) * SS)
	vp.transparent_bg = true
	vp.render_target_update_mode = SubViewport.UPDATE_DISABLED
	band = Band.new()
	band.w = g.W
	strips = Stripes.new()
	strips.w = g.W
	strips.stripe = stripes
	letters = Letters.new()
	letters.font = font
	letters.w = g.W
	var sh := Shader.new()
	sh.code = "shader_type canvas_item;\nrender_mode blend_mul;\nvoid fragment() {\n\tCOLOR = vec4(1.0, 1.0, 1.0, 1.0 - texture(TEXTURE, UV).a);\n}\n"
	var mat := ShaderMaterial.new()
	mat.shader = sh
	letters.material = mat
	band.scale = Vector2(SS, SS)
	letters.scale = Vector2(SS, SS)
	strips.scale = Vector2(SS, SS)
	vp.add_child(band)
	vp.add_child(letters)
	vp.add_child(strips)
	g.add_child(vp)
	for row in [[0.0, 31.0], [SMALL_H - 6.0, 25.0]]:
		var bv := SubViewport.new()
		bv.size = Vector2i(int(g.W) * SS, int(SMALL_H) * SS)
		bv.transparent_bg = true
		bv.render_target_update_mode = SubViewport.UPDATE_DISABLED
		var b := Bar.new()
		b.w = g.W
		b.font = font
		b.stripe = stripes
		b.edge_y = row[0]
		b.text_y = row[1]
		b.wp = "WARNING   ".length() * 6.0 * 2.2
		b.scale = Vector2(SS, SS)
		bv.add_child(b)
		g.add_child(bv)
		bars.append([bv, b])

# diagonal hazard stripes in a strip: fg bars on a bg field, 20 apart and 10 wide (screen px in the HTML)
func stripes(ci: CanvasItem, x: float, y: float, w: float, h: float, fg: Color, bg: Color, step: float = 10.0) -> void:
	ci.draw_rect(Rect2(x, y, w, h), bg)
	var sw := step * 0.5
	var sx := x - h - step
	while sx < x + w + step:
		var pts := PackedVector2Array([Vector2(sx, y + h), Vector2(sx + h, y), Vector2(sx + h + sw, y), Vector2(sx + sw, y + h)])
		# clip to the strip's own box
		for i in pts.size(): pts[i] = Vector2(clampf(pts[i].x, x, x + w), pts[i].y)
		ci.draw_colored_polygon(pts, fg)
		sx += step

func wants(p: Dictionary) -> bool:
	# the end boss only (Pat's note Dec 18: "Dont need a Warning here for the mid boss, reserve it for the end boss")
	return not p.is_empty() and p.a == "THE PALE ADMIRAL"

func tick() -> void:
	# repaint the band only while a warning shows
	var on: bool = wants(g.plate)
	if on and not was_on: g.audio_cue("warning", g.plate.a)   # Muse's alarm, if sfx.gd has one
	was_on = on
	vp.render_target_update_mode = SubViewport.UPDATE_ALWAYS if on else SubViewport.UPDATE_DISABLED
	for bb in bars: bb[0].render_target_update_mode = vp.render_target_update_mode
	if not on: return
	# the top bar's words run one way fast, the bottom bar's back the other way slower
	for i in 2:
		var b: Bar = bars[i][1]
		b.off = fposmod([-1.0, 1.0][i] * g.plate.t * [150.0, 85.0][i], b.wp)
		b.queue_redraw()
	var name: String = g.plate.a + "   "
	letters.text = name
	letters.period = name.length() * 66.0
	letters.scroll = fmod(g.plate.t * 95.0, letters.period)
	band.queue_redraw()
	letters.queue_redraw()
	strips.queue_redraw()

func _ease(u: float) -> float:
	u = clampf(u, 0.0, 1.0)
	return 1.0 - pow(1.0 - u, 3.0)

func draw() -> void:
	var p: Dictionary = g.plate
	if not wants(p): return
	var W: float = g.W
	var t: float = p.t
	var inE := _ease(t / 0.5)
	var outE := _ease((t - (p.dur - 0.45)) / 0.45)
	var cx := (1.0 - inE + outE) * W
	var sx := -(1.0 - inE + outE) * W
	# the two black bars (each one picture, words and hazard edge, so nothing hangs past the bar's end)
	g.draw_texture_rect(bars[0][0].get_texture(), Rect2(sx, Y0, W, SMALL_H), false)
	g.draw_texture_rect(bars[1][0].get_texture(), Rect2(sx, Y0 + SMALL_H + MAIN_H, W, SMALL_H), false)
	# the centre band, letters knocked out
	g.draw_texture_rect(vp.get_texture(), Rect2(cx, Y0 + SMALL_H, W, MAIN_H), false)
	if p.has("c") and inE > 0.7 and outE < 0.3:
		g.draw_string(ThemeDB.fallback_font, Vector2(0, Y0 + SMALL_H * 2.0 + MAIN_H + 20.0), p.c, HORIZONTAL_ALIGNMENT_CENTER, W, 9, Color(g.C_HUD, 0.9))
