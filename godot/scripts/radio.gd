extends RefCounted
# The voices (Pat, Dec 25: "a few short lines over the radio, with no speeches"). Two ways to speak, both set like the subtitles of an old
# film: say(id) runs over the flight and never stops it; scene(id) is paintings on black with a heartbeat, before and after the flight.
# The words live in data/radio.json. Each exchange is heard once a run. STORY OFF in the options silences all of it.
const COLS := {"wren": Color8(240, 234, 222), "maro": Color8(214, 190, 255), "pay": Color8(255, 212, 120)}
const FLIGHT_Y := {"wren": 480.0, "maro": 190.0, "pay": 300.0}      # with no side panels: she speaks from above, he from below
const BEAT := 2.25                     # s from one heartbeat to the next: too slow for a man (Pat, Dec 26: "not beat so fast, a bit slower and softer")
const DUB := 0.32                      # the second half of a beat comes this long after the first (as recorded)

var g
var book: Dictionary = {}
var font: Font = load("res://art/ui/chakra_petch.ttf")
var said := {}
var lines: Array = []                  # what is still to be said, over the flight
var cur: Array = []
var cur_t := 0.0
var by := -1.0                         # no new line starts after this game time: the fight has begun
# a scene
var sc: Array = []
var sc_id := ""
var sc_i := 0
var sc_t := 0.0                        # since this line began
var sc_all := 0.0
var sc_done: Callable
var heart := false                     # the heartbeat goes on in flight too (the quiet ending)
var beat_t := 0.0
var opening = null                     # scripts/opening.gd: the pictures of scene_open
var ending = null                      # scripts/ending.gd: the pictures of scene_ending
var room: AudioStreamPlayer = null     # the low sound of the places in it

func _init(game) -> void:
	g = game
	var d = JSON.parse_string(FileAccess.get_file_as_string("res://data/radio.json"))
	if d is Dictionary: book = d

static func secs(l: Array) -> float: return float(l[2]) if l.size() > 2 else maxf(1.15, 0.75 + 0.05 * str(l[1]).length())

func say(id: String, within: float = 99.0) -> void:
	if not g.story_on or g.mode == "test" or g.course_id != "" or g.craft_n > 0 and id != "breath" or said.has(id) or not book.has(id): return
	said[id] = true
	lines = book[id].duplicate()
	cur = []
	by = g.t + within

func cut() -> void:                    # thrown, dead, or the guns opened: whoever was talking stops
	lines = []
	cur = []

func tick(dt: float) -> void:
	if heart: _beat(dt)
	if not cur.is_empty():
		cur_t += dt
		if cur_t < secs(cur): return
		cur = []
	if lines.is_empty(): return
	if g.t > by:
		lines = []
		return
	cur = lines.pop_front()
	cur_t = 0.0
	_click(cur)

func _click(l: Array) -> void:
	if g.sfx == null or l[0] == "": return
	if l[0] == "pay": g.sfx.play("bio_medal2", 0.55, 0.0, 0.8)
	else: g.sfx.play("bio_blip_" + str(l[0]), 0.4, 0.0, 0.8, 40)

func _beat(dt: float) -> void:
	var was := beat_t
	beat_t += dt
	if fposmod(beat_t, BEAT) < fposmod(was, BEAT) and g.sfx != null: g.sfx.play("hb_beat", 1.0)      # one recording of the whole lub-dub
func beat_k() -> float:
	var u := fposmod(beat_t - 0.1, BEAT)      # its first blow lands 0.1 s into the recording
	return exp(-u * 5.0) + (0.6 * exp(-(u - DUB) * 5.0) if u >= DUB else 0.0)

# the same beat as light in the opening: it swells and sinks, nothing flashes
func glow_k() -> float:
	var u := fposmod(beat_t - 0.1, BEAT)
	return minf(1.0, _swell(u) + 0.35 * _swell(u - DUB)) * (1.0 - smoothstep(BEAT - 0.4, BEAT, u))
func _swell(x: float) -> float: return smoothstep(0.0, 0.4, x) * exp(-maxf(0.0, x - 0.4) * 1.7)

# ---------------------------------------------------------------- a scene on black
func scene(id: String, done: Callable) -> void:
	if not g.story_on or not book.has("scene_" + id):
		if done.is_valid(): done.call()
		return
	sc = book["scene_" + id]
	sc_id = id
	sc_i = 0
	sc_t = 0.0
	sc_all = 0.0
	beat_t = 0.0
	sc_done = done
	g.hush_song = true
	if id == "ending": ready_ending()

# the pictures of the ending start loading at the kill
func ready_ending() -> void:
	if ending == null: ending = load("res://scripts/ending.gd").new()

func on() -> bool: return not sc.is_empty()

func _end() -> void:
	sc = []
	g.hush_song = false
	ending = null                       # its paintings are big, and it is seen once a run
	if room != null:
		room.queue_free()
		room = null
	var f := sc_done
	sc_done = Callable()
	if f.is_valid(): f.call()

func tick_scene(dt: float) -> void:
	if Input.is_action_just_pressed("pause"):
		_end()
		return
	sc_all += dt
	sc_t += dt
	if sc_id != "ending" or sc_i >= ending.HEART: _beat(dt)
	if sc_id == "ending": _room(ending.room(sc_i, sc_t))
	if Input.is_action_just_pressed("release") and sc_all > 0.3 or sc_t >= secs(sc[sc_i]) + 0.25:
		sc_i += 1
		sc_t = 0.0
		if sc_i >= sc.size(): _end()
		else:
			_click(sc[sc_i])
			if sc_id == "ending" and sc_i == ending.HEART: beat_t = -0.4      # the first beat comes as the hangar comes up

func _room(k: float) -> void:
	if g.sfx == null or g.sfx.muted or not g.sfx.lib.has("end_room"): return
	if room == null:
		var w: AudioStreamWAV = g.sfx.lib.end_room.duplicate()
		w.loop_mode = AudioStreamWAV.LOOP_FORWARD
		w.loop_end = int(w.get_length() * w.mix_rate)
		room = AudioStreamPlayer.new()
		room.stream = w
		if AudioServer.get_bus_index("Effects") >= 0: room.bus = "Effects"
		room.volume_db = -80.0
		g.add_child(room)
		room.play()
	room.volume_db = linear_to_db(maxf(0.0001, 0.15 * k))

# ---------------------------------------------------------------- drawing: ci is the game, or the window round it
func _sub(ci: CanvasItem, l: Array, t: float, mid: Vector2, px: float, k: float, room: float = 1e9) -> void:
	if l.is_empty() or l[0] == "": return
	var al := minf(1.0, minf(t / 0.10, (secs(l) - t) / 0.18 + 0.02)) * k
	if al <= 0.0: return
	var sz := int(px)
	var rows: PackedStringArray = [l[1]]
	if font.get_string_size(l[1], HORIZONTAL_ALIGNMENT_LEFT, -1, sz).x > room: rows = _two(l[1])
	for i in rows.size():
		var w := font.get_string_size(rows[i], HORIZONTAL_ALIGNMENT_LEFT, -1, sz).x
		var p := (mid - Vector2(w / 2.0, (rows.size() - 1 - i) * px * 1.2)).round()
		ci.draw_string_outline(font, p, rows[i], HORIZONTAL_ALIGNMENT_LEFT, -1, sz, int(px * 0.34), Color(0.02, 0.01, 0.03, al))
		ci.draw_string(font, p, rows[i], HORIZONTAL_ALIGNMENT_LEFT, -1, sz, Color(COLS[l[0]], al))

# a line too wide for the field goes on two rows, like a film subtitle: after a full stop if it has one inside, else near the middle
func _two(s: String) -> PackedStringArray:
	var at := s.find(". ") + 1
	if at <= 0:
		at = s.find(" ")
		for i in s.length():
			if s[i] == " " and absi(i * 2 - s.length()) < absi(at * 2 - s.length()): at = i
	return [s.left(at), s.substr(at + 1)] if at > 0 else [s]

# over the flight, under every enemy bullet. Each voice always has the same place (Pat, Dec 26)
func draw_flight() -> void:
	if cur.is_empty() or on(): return
	if cur[0] != "pay" and g.hud != null and g.hud.wide: return      # with the side panels up each voice has its own strip there (front.gd _voice)
	g.draw_set_transform(Vector2.ZERO, 0.0, Vector2(0.5, 0.5))
	_sub(g, cur, cur_t, Vector2(g.W, 2.0 * FLIGHT_Y.get(cur[0], 300.0)), 42.0, 1.0, g.W * 2.0 - 60.0)
	g.draw_set_transform(Vector2.ZERO)

# r: the whole picture; one: a 1080th of its height
func draw_scene(ci: CanvasItem, r: Rect2) -> void:
	if not on(): return
	var one := r.size.y / 1080.0
	ci.draw_rect(r, Color.BLACK)
	var line: Array = sc[sc_i]
	if sc_id == "open":
		if opening == null: opening = load("res://scripts/opening.gd").new()
		opening.draw(ci, r, sc_i, sc_all, sc_t, glow_k())
	elif sc_id == "ending":
		ending.draw(ci, r, sc_i, sc_all, sc_t, ending.length(sc_i, sc), glow_k() if sc_i >= ending.HEART else 0.0)
	_sub(ci, line, sc_t, Vector2(r.position.x + r.size.x / 2.0, r.position.y + r.size.y * (0.51 if line[0] == "pay" else 0.90)), 46.0 * one, 1.0, r.size.x * 0.94)
	if sc_all < 5.0: _hint(ci, r, one)

func _hint(ci: CanvasItem, r: Rect2, one: float) -> void:
	var a := 0.4 * minf(1.0, sc_all) * minf(1.0, 5.0 - sc_all)
	ci.draw_string(font, r.position + Vector2(0, r.size.y - 40.0 * one), "RELEASE  next     ESC  skip", HORIZONTAL_ALIGNMENT_CENTER, r.size.x, int(18.0 * one), Color(1, 1, 1, a))
