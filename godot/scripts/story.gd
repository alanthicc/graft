extends RefCounted
# Story scenes (HTML 12c-story.js bio scenes, Pat Dec 14 rewrite; Wren he/him, Maro the engineer).
# The game holds still while they talk: a press of release shows the whole line, a second press moves on,
# pause skips the scene; left alone, each line moves on once it has been readable long enough.
# No biomid scene (Dec 14 coherence tidy). Bots, frames and --nostory skip scenes (game.gd story_cue).

const CPS := 42.0
const SCENES := {
	"bio_s2": [["maro", "That's the Spire. The fleet we grew climbed it, and it never came back down."],
		["wren", "The contract is for the flagship. Everything else is a bonus."],
		["maro", "The heart I put in your ship keeps every shot it touches. Don't let it keep too much."]],
	"ossuary": [["wren", "The entire hull is bone, whose?"],
		["maro", "Everyone who ever crewed this fleet. It keeps them."],
		["wren", "Not after today."]],
	"admiral": [["maro", "There she is. The flagship grew into the Spire, and the fleet grew around her."],
		["wren", "Then the contract ends here."],
		["maro", "Careful, Wren. Your heart is answering hers."]],
}
const NAMES := {"wren": "WREN", "maro": "MARO"}
const COLS := {"wren": Color8(143, 216, 255), "maro": Color8(214, 184, 255)}

var g
var lines: Array = []
var i := 0
var n := 0.0
var t := 0.0
var hold := 0.0
var wrap: Array = []

func _init(game) -> void:
	g = game

func active() -> bool:
	return not lines.is_empty()

func play(id: String) -> void:
	if not SCENES.has(id): return
	lines = SCENES[id]
	i = 0; n = 0.0; t = 0.0; hold = 0.0
	wrap = _wrap(lines[0][1])

func _wrap(s: String) -> Array:
	var out: Array = []
	var line := ""
	for w in s.split(" "):
		if (line + " " + w).strip_edges().length() > 40:
			out.append(line); line = w
		else:
			line = (line + " " + w).strip_edges()
	if line != "": out.append(line)
	return out

func _full() -> bool:
	return n >= lines[i][1].length()

func _next() -> void:
	if not _full():
		n = lines[i][1].length()
		return
	i += 1; n = 0.0; t = 0.0; hold = 0.0
	if i >= lines.size():
		lines = []
		return
	wrap = _wrap(lines[i][1])

func tick(dt: float) -> void:
	if not active(): return
	if Input.is_action_just_pressed("pause"):
		lines = []   # pause skips the scene
		return
	if Input.is_action_just_pressed("release"):
		_next()
		return
	t += dt
	var len: int = lines[i][1].length()
	if t > 0.35 and n < len:
		n = minf(len, n + CPS * dt)
	elif n >= len:
		hold += dt
		if hold > 1.6 + len * 0.045: _next()

func draw() -> void:
	if not active(): return
	var font := ThemeDB.fallback_font
	var who: String = lines[i][0]
	g.draw_rect(Rect2(0, g.H - 92, g.W, 92), Color(0, 0, 0, 0.78))
	g.draw_rect(Rect2(0, g.H - 92, g.W, 1), Color(COLS[who], 0.6))
	g.draw_string(font, Vector2(18, g.H - 68), NAMES[who], HORIZONTAL_ALIGNMENT_LEFT, -1, 11, COLS[who])
	var shown := int(n)
	for k in wrap.size():
		var line: String = wrap[k]
		var take := clampi(shown, 0, line.length())
		g.draw_string(font, Vector2(18, g.H - 48 + k * 15), line.substr(0, take),
			HORIZONTAL_ALIGNMENT_LEFT, -1, 11, Color8(232, 226, 212))
		shown -= line.length() + 1
	if _full() and int(Time.get_ticks_msec() / 400) % 2 == 0:
		g.draw_string(font, Vector2(g.W - 30, g.H - 14), "▾", HORIZONTAL_ALIGNMENT_LEFT, -1, 11, COLS[who])
