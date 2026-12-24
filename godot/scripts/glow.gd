extends Node2D
# Bullet glow (Pat picked it, Dec 18 8:19 PM): a soft bloom round every enemy bullet and laser, added on top of the
# picture so the shots stand out more against the dark, like an arcade monitor. The halo is stepped in three bands
# on the art grid (like the glows Pat liked) and takes each shot's own colour: pink for seeds that graft, red for the
# ones that never do. Options > GLOW turns it off. Drawn by its own node so the add-blend touches nothing else.

var g
var halo: ImageTexture
const HALO_PX := 24
var soft: ImageTexture
const SOFT_PX := 32

func _init(game) -> void:
	g = game
	var m := CanvasItemMaterial.new()
	m.blend_mode = CanvasItemMaterial.BLEND_MODE_ADD
	material = m
	var im := Image.create(HALO_PX, HALO_PX, false, Image.FORMAT_RGBA8)
	var c := (HALO_PX - 1) / 2.0
	for y in HALO_PX:
		for x in HALO_PX:
			var d := Vector2(x - c, y - c).length() / c
			var a := 0.0
			if d < 0.38: a = 0.5
			elif d < 0.66: a = 0.27
			elif d < 1.0: a = 0.11
			im.set_pixel(x, y, Color(1, 1, 1, a))
	halo = ImageTexture.create_from_image(im)
	# SEEKER's hunters (Pat note68): a soft light with no hard edge at all
	var sf := Image.create(SOFT_PX, SOFT_PX, false, Image.FORMAT_RGBA8)
	var c2 := (SOFT_PX - 1) / 2.0
	for y in SOFT_PX:
		for x in SOFT_PX:
			var d2 := minf(1.0, Vector2(x - c2, y - c2).length() / c2)
			sf.set_pixel(x, y, Color(1, 1, 1, pow(1.0 - d2, 2.2)))
	soft = ImageTexture.create_from_image(sf)

func _process(_dt: float) -> void:
	position = Vector2(-round(g.pan), 0)
	queue_redraw()

func _draw() -> void:
	if g.mode != "play" or g.paused or g.over_t >= 0.0: return   # never over the pause or CONTINUE text
	if g.menus != null and g.menus.view != "": return
	# the hunters keep their light through story cards and boss arrivals too (Pat note70: no glow under the Wren card)
	if g.weapons != null and g.weapons.idx == 2: g.weapons.draw_hunter_light(self)
	if g.weapons != null: g.weapons.draw_spread_light(self)
	if g.weapons != null: g.weapons.draw_pearl_light(self)
	if g.weapons != null: g.weapons.draw_leech_light(self)
	if g.weapons != null: g.weapons.draw_muzzle_light(self)
	if g.hunter != null: g.hunter.draw_og_light(self)
	g.draw_release_light(self)
	if g.story != null and g.story.active(): return
	if g.menus == null or not g.menus.glow: return
	var pink := Color(1.0, 0.36, 0.72)
	var red := Color(1.0, 0.27, 0.22)
	for b in g.shots:
		var s: float = round(b.r * 2.4 + 8.0)
		if b.look >= 40 and b.look <= 41 and g.FV.big_look > 0.0:      # the big ones: a soft light round them, or it burns their middle white
			s = round(b.r * 4.2 + 8.0)
			draw_texture_rect(soft, Rect2(round(b.x - s / 2.0), round(b.y - s / 2.0), s, s), false, Color(pink, 0.42))
			continue
		draw_texture_rect(halo, Rect2(round(b.x - s / 2.0), round(b.y - s / 2.0), s, s), false, red if b.red else pink)
	for h in g.lasers:
		if h.t < h.warn: continue
		var e: Array = g.beam_ends(h)
		var u: float = (h.t - h.warn) / h.burn
		var swell := u / 0.15 if u < 0.15 else ((1.0 - u) / 0.2 if u > 0.8 else 1.0)
		var col: Color = red if h.red else pink
		draw_line(e[0], e[1], Color(col, 0.10 * swell), h.w * 6.0)
		draw_line(e[0], e[1], Color(col, 0.16 * swell), h.w * 4.0)
