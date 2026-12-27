extends RefCounted
# High Orbit's ending, the pictures of scene_ending in data/radio.json (from the clip Pat approved, Dec 27). Black, the cockpit, what is
# still out there, the hangar with the heart beating, two faces, and black again. Like opening.gd it follows the LINE, not a clock, so
# pressing release to move on stays in step. The pictures come from tools/godot/ending_art.py.
const SHOT := ["", "", "wide", "wide", "wide", "fleet", "fleet", "near", "near", "", "hangar", "hangar", "hangar", "wren", "wren", "maro",
	"wren2", "wren2", "maro2", "", "floor", ""]      # one for each line of scene_ending
const HEART := 10                      # the line the heart starts on
# what each picture covers of its painting (x, y, w, h): the same numbers as RECT in ending_art.py
const RECT := {"wide": Rect2(0, 0, 2688, 1512), "near": Rect2(950, 138.125, 1500, 843.75), "fleet": Rect2(290, 78, 2306, 1299),
	"wide_out": Rect2(0, 0, 2748, 1536), "near_out": Rect2(950, 138.125, 1572, 868.75), "hangar": Rect2(0, 0, 2688, 1512),
	"wren": Rect2(785, 215.625, 1900, 1068.75), "wren2": Rect2(1245, 148.4375, 1250, 703.125),
	"maro": Rect2(935, 227.8125, 1750, 984.375), "maro2": Rect2(1080, 274.375, 1300, 731.25), "floor": Rect2(170, 52.875, 2500, 1406.25)}
# the camera, from and to: middle x, middle y, width. The cockpit and the floor never move (Pat: "I wouldnt do a slow close up")
const CAM := {"wide": [Vector3(1344, 756, 2688)], "near": [Vector3(1700, 560, 1500)], "floor": [Vector3(1420, 756, 2500)],
	"fleet": [Vector3(1440, 730, 2300), Vector3(1490, 700, 2210)], "hangar": [Vector3(1344, 740, 2480), Vector3(1344, 756, 2688)],
	"wren": [Vector3(1735, 750, 1900), Vector3(1735, 750, 1850)], "wren2": [Vector3(1870, 500, 1250), Vector3(1870, 500, 1200)],
	"maro": [Vector3(1810, 720, 1750), Vector3(1810, 720, 1690)], "maro2": [Vector3(1730, 640, 1300), Vector3(1730, 640, 1240)]}
const FADE := {"wide": 1.4, "fleet": 0.5, "hangar": 1.2, "floor": 0.7}      # s to come up out of black; the rest cut
const EYE := {"wide": 0.68, "near": 0.62, "fleet": 0.70, "wren": 0.55, "maro": 0.36, "maro2": 0.36, "floor": 0.70}      # what a narrow window keeps in view
const DRIFT := Vector2(4.2, 1.47)      # painting px a second: only the mask outside moves
const INK := Color8(10, 7, 9)
const FILES := ["wide", "wide_out", "near", "near_out", "fleet", "hangar_lo", "hangar_hi", "wren", "wren2", "maro", "maro2", "glare", "floor", "shade"]

var tex := {}
var was := -1
var t0 := 0.0
var out_t0 := -1.0                     # when the mask outside came into view

func _init() -> void:                  # made at the kill, wanted some ten seconds later: they load behind the last of the flight
	for n in FILES: ResourceLoader.load_threaded_request(_path(n))
func _path(n: String) -> String: return "res://art/ending/%s.webp" % n
func _t(n: String) -> Texture2D:
	if not tex.has(n): tex[n] = ResourceLoader.load_threaded_get(_path(n))
	return tex[n]

# how loud the room round them is, 0 to 1
static func room(line: int, lt: float) -> float:
	if line < 2: return 0.0
	if line == 2: return minf(1.0, lt / 1.8)
	return 1.0 - minf(1.0, lt / 1.4) if line == SHOT.size() - 1 else 1.0

# view: the part of the painting on screen, in painting px
func _pic(ci: CanvasItem, n: String, at: String, r: Rect2, view: Rect2, c: Color) -> void:
	if c.a <= 0.003: return
	var x: Texture2D = _t(n)
	var full: Rect2 = RECT[at]
	var k := x.get_size() / full.size
	ci.draw_texture_rect_region(x, r, Rect2((view.position - full.position) * k, view.size * k), c)

# how long a shot lasts: all its lines
static func length(line: int, sc: Array) -> float:
	var a := line
	while a > 0 and SHOT[a - 1] == SHOT[line]: a -= 1
	var s := 0.0
	while a < sc.size() and a < SHOT.size() and SHOT[a] == SHOT[line]:
		s += float(sc[a][2]) + 0.25
		a += 1
	return s

# line: which line of the scene; all: seconds since the scene began; lt: seconds since the line began; long: how long this shot lasts; beat: 0..1
func draw(ci: CanvasItem, r: Rect2, line: int, all: float, lt: float, long: float, beat: float) -> void:
	line = mini(line, SHOT.size() - 1)
	var s: String = SHOT[line]
	if was < 0 or line < was or SHOT[was] != s: t0 = all - lt
	was = line
	if s == "": return
	var t := all - t0
	var u := clampf(t / maxf(long, 0.1), 0.0, 1.0)
	if s == "hangar": u = u * u * (3.0 - 2.0 * u)
	var cam: Vector3 = CAM[s][0].lerp(CAM[s][-1], u)
	var sz := Vector2(cam.z, cam.z * 9.0 / 16.0)
	var view := Rect2(Vector2(cam.x, cam.y) - sz / 2.0, sz)
	# a wide window loses a little above and below, a narrow one its sides; but the hangar is always shown from end to end
	var asp := r.size.x / r.size.y
	if asp > 16.0 / 9.0:
		view.size.y = view.size.x / asp
		view.position.y += (sz.y - view.size.y) / 2.0
	elif s == "hangar":
		ci.draw_rect(r, INK)
		var h := r.size.x * 9.0 / 16.0
		r = Rect2(r.position.x, r.position.y + (r.size.y - h) / 2.0, r.size.x, h)
	else:
		view.size.x = view.size.y * asp
		view.position.x += clampf(sz.x * EYE.get(s, 0.5) - view.size.x / 2.0, 0.0, sz.x - view.size.x)
	match s:
		"wide", "near":
			if out_t0 < 0.0: out_t0 = t0
			_pic(ci, s + "_out", s + "_out", r, Rect2(view.position + DRIFT * minf(all - out_t0, 14.0), view.size), Color.WHITE)
			_pic(ci, s, s, r, view, Color.WHITE)
		"hangar":
			_pic(ci, "hangar_lo", s, r, view, Color.WHITE)
			_pic(ci, "hangar_hi", s, r, view, Color(1, 1, 1, beat))
		_:
			var k := 1.0
			match s:
				"wren", "wren2": k = 0.92 + 0.08 * beat
				"maro", "maro2": k = 0.95 + 0.05 * beat
				"floor": k = 0.90 + 0.10 * beat
			_pic(ci, s, s, r, view, Color(k, k, k))
			if s == "maro2": _pic(ci, "glare", s, r, view, Color(1, 1, 1, smoothstep(0.2, 1.0, u)))
			ci.draw_texture_rect(_t("shade"), r, false)
	if FADE.has(s): ci.draw_rect(r, Color(0, 0, 0, 1.0 - smoothstep(0.0, FADE[s], t)))
