extends RefCounted
# Story scenes (HTML 12c-story.js bio scenes, Pat Dec 14 rewrite; Wren he/him, Maro the engineer).
# The game holds still while they talk: a press of release shows the whole line, a second press moves on,
# pause skips the scene; left alone, each line moves on once it has been readable long enough.
# No biomid scene (Dec 14 coherence tidy). Bots, frames and --nostory skip scenes (game.gd story_cue).

const CPS := 42.0
const SCENES := {
	"bio_s2": [["maro", "That's the Spire. The fleet we grew climbed it, and it never came back down.", 0],
		["wren", "The contract is for the flagship. Everything else is a bonus.", 1],
		["maro", "The heart I put in your ship keeps every shot it touches. Don't let it keep too much.", 0]],
	"ossuary": [["wren", "The entire hull is bone, whose?", 0],
		["maro", "Everyone who ever crewed this fleet. It keeps them.", 1],
		["wren", "Not after today.", 1]],
	"admiral": [["maro", "There she is. The flagship grew into the Spire, and the fleet grew around her.", 1],
		["wren", "Then the contract ends here.", 1],
		["maro", "Careful, Wren. Your heart is answering hers.", 1]],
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
var blips := 0   # typing blips: every other non-space character, as 12c-story.js

func _init(game) -> void:
	g = game

func active() -> bool:
	return not lines.is_empty()

func play(id: String) -> void:
	if not SCENES.has(id): return
	lines = SCENES[id]
	i = 0; n = 0.0; t = 0.0; hold = 0.0; blips = 0
	wrap = _wrap(lines[0][1])

func _wrap(s: String) -> Array:
	var out: Array = []
	var line := ""
	for w in s.split(" "):
		if (line + " " + w).strip_edges().length() > 38:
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
	i += 1; n = 0.0; t = 0.0; hold = 0.0; blips = 0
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
		var was := int(n)
		n = minf(len, n + CPS * dt)
		for k in range(was, int(n)):
			if lines[i][1][k] != " ":
				blips += 1
				if blips % 2 == 0 and g.sfx != null:
					g.sfx.play("bio_blip_" + lines[i][0], 0.55, 0.0, 1.0, 40)
	elif n >= len:
		hold += dt
		if hold > 1.6 + len * 0.045: _next()

# the speaker's portrait (the HTML's pixel busts, art/pixel/pf_*: calm or set/afraid, eyes open or shut): Wren on
# the left, Maro on the right, in a framed square with a wash of the speaker's colour (Pat's notes, Dec 18)
var moods_on := not OS.get_cmdline_user_args().has("--nomoods")
const FACE := 72.0
const FACE_BG := {"wren": [Color8(11, 18, 32), Color8(17, 32, 58), Color8(26, 51, 82), Color8(36, 73, 106)],
	"maro": [Color8(18, 14, 30), Color8(29, 23, 52), Color8(44, 35, 76), Color8(61, 50, 102)]}

func _face(who: String, mood: bool, x: float, y: float) -> void:
	var B: Array = FACE_BG[who]
	g.draw_rect(Rect2(x - 2, y - 2, FACE + 4, FACE + 4), Color8(22, 20, 28))
	for k in 12:
		var u := k / 11.0
		g.draw_rect(Rect2(x, y + k * FACE / 12.0, FACE, FACE / 12.0 + 0.5), B[mini(3, int(u * u * 4.0))])
	var blink := fmod(t + (1.3 if who == "maro" else 0.0), 3.4) < 0.12
	var key := "pf_%s_%d" % [who, (2 if blink else 0) + (4 if mood else 0)]
	# Pat Dec 21 (HTML v36b story moods, "Bring back ... the Story Moods"): a mood line carries its feeling with effects,
	# starting once the bar has faded in. Wren's fury hits with a white flash and a hard jolt, then a slow red pulse;
	# Maro's fear sets the portrait trembling under a cold blue. Portrait only; --nomoods for the plain face.
	var mt := maxf(0.0, t - 0.22)
	var fury := mood and moods_on and who == "wren"
	var fear := mood and moods_on and who == "maro"
	var jolt := 0.0
	if t >= 0.22:
		if fury: jolt = clampf(1.0 - mt / 0.45, 0.0, 1.0)
		elif fear: jolt = 0.35 + 0.25 * clampf(1.0 - mt / 0.6, 0.0, 1.0)
	var off := Vector2(roundf(sin(t * 53.0) * 3.0 * jolt), roundf(cos(t * 47.0) * 2.0 * jolt))
	if g.tex.has(key): g.draw_texture_rect(g.tex[key], Rect2(Vector2(x, y) + off, Vector2(FACE, FACE)), false)
	if fury and t >= 0.22:
		g.draw_rect(Rect2(x, y, FACE, FACE), Color(1, 1, 1, clampf(1.0 - mt / 0.14, 0.0, 1.0) * 0.85))
		g.draw_rect(Rect2(x, y, FACE, FACE), Color(0.75, 0.08, 0.14, clampf(mt / 0.3, 0.0, 1.0) * (0.10 + 0.08 * sin(mt * 3.2))))
	elif fear:
		g.draw_rect(Rect2(x, y, FACE, FACE), Color(0.35, 0.55, 0.95, clampf(mt / 0.3, 0.0, 1.0) * 0.16))
	g.draw_rect(Rect2(x - 1, y - 1, FACE + 2, FACE + 2), Color(COLS[who], 0.5), false, 1.0)

func draw() -> void:
	if not active(): return
	var font := ThemeDB.fallback_font
	var who: String = lines[i][0]
	var mood: bool = lines[i].size() > 2 and lines[i][2] == 1
	var y0: float = g.H - 96.0
	g.draw_rect(Rect2(0, y0, g.W, 96), Color(0.008, 0.012, 0.02, 0.9))
	g.draw_rect(Rect2(0, y0, g.W, 1), Color(COLS[who], 0.6))
	var left := who == "wren"
	_face(who, mood, 10.0 if left else g.W - 10.0 - FACE, y0 + 12.0)
	var tx := 92.0 if left else 16.0
	g.draw_string(font, Vector2(tx, y0 + 22), NAMES[who], HORIZONTAL_ALIGNMENT_LEFT, -1, 11, COLS[who])
	g.draw_rect(Rect2(tx, y0 + 26, 34, 1), Color(COLS[who], 0.5))
	var shown := int(n)
	for k in wrap.size():
		var line: String = wrap[k]
		var take := clampi(shown, 0, line.length())
		g.draw_string(font, Vector2(tx, y0 + 42 + k * 14), line.substr(0, take),
			HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color8(232, 226, 212))
		shown -= line.length() + 1
	if _full() and int(Time.get_ticks_msec() / 400) % 2 == 0:
		var ax: float = g.W - 18.0 if left else g.W - 96.0
		g.draw_colored_polygon(PackedVector2Array([Vector2(ax, y0 + 82), Vector2(ax + 6, y0 + 82), Vector2(ax + 3, y0 + 86)]), COLS[who])
	g.draw_string(font, Vector2(0, g.H - 3), "RELEASE: NEXT   ·   START / ESC: SKIP", HORIZONTAL_ALIGNMENT_CENTER, g.W, 6, Color(1, 1, 1, 0.45))
