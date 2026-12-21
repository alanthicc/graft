extends RefCounted
## HO-02 (#17): an opt-in frame-time readout, F10 to show or hide. It only watches: it reads the real time between
## drawn frames and a few counts, and changes no timing, physics, RNG or setting. Shown top right over the HUD:
## build, window size, vsync and frame cap, the options that cost the most (glow, CRT, flashes, hit light),
## fps, and the frame time p50 / p95 / p99 / worst over the last WINDOW drawn frames (a rolling window), with the
## peak bullets, particles and player shots since it was switched on.

const WINDOW := 600             # frames in the rolling window (10 s at 60 fps)
var g
var on := false
var ms := PackedFloat32Array()
var head := 0
var filled := 0
var peak_b := 0
var peak_p := 0
var peak_s := 0
var build := "?"

func _init(game) -> void:
	g = game
	ms.resize(WINDOW)
	if FileAccess.file_exists("res://data/build.txt"):
		build = FileAccess.get_file_as_string("res://data/build.txt").strip_edges()

func toggle() -> void:
	on = not on
	filled = 0
	head = 0
	peak_b = 0
	peak_p = 0
	peak_s = 0

# once per drawn frame, with the frame's real delta (seconds)
func sample(delta: float) -> void:
	if not on: return
	ms[head] = delta * 1000.0
	head = (head + 1) % WINDOW
	filled = mini(filled + 1, WINDOW)
	peak_b = maxi(peak_b, g.shots.size())
	peak_p = maxi(peak_p, g.parts.size())
	peak_s = maxi(peak_s, g.bolts.size())

func _pct(sorted: PackedFloat32Array, q: float) -> float:
	if sorted.is_empty(): return 0.0
	return sorted[clampi(int(ceil(q * sorted.size())) - 1, 0, sorted.size() - 1)]

func draw() -> void:
	if not on: return
	var v := PackedFloat32Array()
	v.resize(filled)
	for i in filled: v[i] = ms[i]
	v.sort()
	var win := DisplayServer.window_get_size()
	var vs: String = ["off", "on", "adaptive", "mailbox"][clampi(DisplayServer.window_get_vsync_mode(), 0, 3)]
	var m = g.menus
	var opts := "glow %s  crt %s  flashes %s  hit light %s" % [
		"on" if m != null and m.glow else "off", "on" if m != null and m.crt else "off",
		"soft" if m != null and m.soft_flash else "full", "on" if m != null and m.hit_light else "off"]
	var lines := [
		"build %s  %dx%d  vsync %s  cap %d" % [build, win.x, win.y, vs, Engine.max_fps],
		opts,
		"fps %d   frame ms (last %d)" % [Engine.get_frames_per_second(), filled],
		"p50 %.1f  p95 %.1f  p99 %.1f  worst %.1f" % [_pct(v, 0.5), _pct(v, 0.95), _pct(v, 0.99), v[v.size() - 1] if v.size() > 0 else 0.0],
		"peak bullets %d  particles %d  shots %d" % [peak_b, peak_p, peak_s]]
	var font := ThemeDB.fallback_font
	var x: float = g.W - 4.0
	var y := 66.0   # under the HUD gauges
	g.draw_rect(Rect2(x - 176.0, y - 8.0, 178.0, lines.size() * 9.0 + 4.0), Color(0, 0, 0, 0.62))
	for ln in lines:
		g.draw_string(font, Vector2(x - 174.0, y), ln, HORIZONTAL_ALIGNMENT_LEFT, -1, 7, Color(0.85, 1.0, 0.9, 0.95))
		y += 9.0
