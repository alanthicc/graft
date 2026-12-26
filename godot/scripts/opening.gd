extends RefCounted
# High Orbit's opening (Pat, Dec 26: "very nice, lets batch it for the next build"): close-ups in the dark under the lines of
# scene_open in data/radio.json. The red veins climb Wren's neck while Maro says it will fade. Every picture is a pair, lo and hi:
# the light between beats and the light on the beat, and radio.glow_k() mixes them, so picture and heartbeat cannot drift apart.
# The pictures follow the LINE, not a clock, so pressing release to move on stays in step.
const SHOT := ["neck", "neck", "face", "face", "maro", "far", "heart", "heart", "face", "close", "close"]      # one for each line of scene_open
const EYE := {"neck": 0.56, "face": 0.42, "far": 0.42, "maro": 0.36, "close": 0.36, "heart": 0.5}      # what a narrow window keeps in view
const GLOW := {"neck": 0.32, "face": 0.32, "far": 0.32, "heart": 0.75}      # how much of the bright picture a beat may show (Pat: "more subtle")
const STAGES := 6                      # the veins, from the chest up to the jaw
const CLIMB := 4.6                     # s for the whole climb

var tex := {}
var was := -1
var t0 := 0.0

func _init() -> void:
	for n in ["face_lo", "face_hi", "far_lo", "far_hi", "maro_lo", "maro_hi", "close_lo", "close_hi", "close_flare", "heart_lo", "heart_hi"]:
		tex[n] = load("res://art/opening/%s.webp" % n)
	for i in STAGES:
		for k in ["lo", "hi"]: tex["neck%d_%s" % [i, k]] = load("res://art/opening/neck%d_%s.webp" % [i, k])

func _pic(ci: CanvasItem, n: String, r: Rect2, src: Rect2, a: float) -> void:
	if a > 0.003: ci.draw_texture_rect_region(tex[n], r, src, Color(1, 1, 1, minf(a, 1.0)))

# line: which line of the scene; all: seconds since the scene began; lt: seconds since the line began; beat: 0..1
func draw(ci: CanvasItem, r: Rect2, line: int, all: float, lt: float, beat: float) -> void:
	line = mini(line, SHOT.size() - 1)
	var s: String = SHOT[line]
	if was < 0 or line < was or SHOT[was] != s: t0 = all - lt
	was = line
	var t := all - t0
	beat = clampf(beat, 0.0, 1.0) * float(GLOW.get(s, 1.0))
	# fill the window, cut the sides if it is narrow, and push in slowly
	var full := Vector2(1920, 1080)
	var sz := full
	if r.size.x / r.size.y < full.x / full.y: sz.x = full.y * r.size.x / r.size.y
	else: sz.y = full.x * r.size.y / r.size.x
	sz /= 1.0 + 0.012 * minf(t, 8.0)
	var src := Rect2(Vector2(clampf(full.x * EYE[s] - sz.x / 2.0, 0.0, full.x - sz.x), (full.y - sz.y) / 2.0), sz)
	if s == "neck":
		var p := clampf((t - 0.5) / (CLIMB - 0.5), 0.0, 1.0) * (STAGES - 1)
		var i := mini(int(p), STAGES - 2)
		for k in 2:                    # the lit stage below, the next one coming up over it
			_pic(ci, "neck%d_lo" % (i + k), r, src, 1.0 if k == 0 else p - i)
			if k == 0: _pic(ci, "neck%d_hi" % i, r, src, beat)
			else: _pic(ci, "neck%d_hi" % (i + 1), r, src, beat * (p - i))
	else:
		_pic(ci, s + "_lo", r, src, 1.0)
		_pic(ci, s + "_hi", r, src, beat)
		if s == "close": _pic(ci, "close_flare", r, src, smoothstep(0.5, 2.0, t))
	if line == 0: ci.draw_rect(r, Color(0, 0, 0, 1.0 - clampf(all / 1.2, 0.0, 1.0)))
	var foot := r.position.y + r.size.y * 0.70                                                      # a dark foot under the words
	var none := Color(0, 0, 0, 0)
	var dark := Color(0, 0, 0, 0.75)
	ci.draw_polygon(PackedVector2Array([Vector2(r.position.x, foot), Vector2(r.end.x, foot), r.end, Vector2(r.position.x, r.end.y)]), PackedColorArray([none, none, dark, dark]))
	if line == SHOT.size() - 1: ci.draw_rect(r, Color(1, 1, 1, smoothstep(0.45, 0.8, lt)))      # the glare takes the screen, then the sky
