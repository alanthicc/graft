extends RefCounted
# Every screen round the fight in the red, paper and black look (Pat, Dec 23 and 24): press start, title, hangar, options,
# top ten, bounties and name entry, pause, continue, stage clear and the story talk. cabinet.gd draws them over the whole
# window in place of the old ones inside the playfield. They only read the game's state: every key and every rule stays in
# menus.gd and game.gd. In a tall window, and with --oldmenus, the old ones draw as before.
# Layout units are the prototype's 1920 x 1080; the sheets run past the edges, so wider windows are filled too.

const RED := Color(0.784, 0.086, 0.114)
const PAPER := Color(0.918, 0.886, 0.839)
const INK := Color(0.039, 0.027, 0.035)
const GOLD := Color(1.0, 0.839, 0.4)
const SAY := {"GO ON": "Back to the fight", "RETRY": "Same gun, from the start", "TAKE A NOTE": "Write down what you saw", "BOUNTIES": "Your five goals", "OPTIONS": "Sound, rumble, flashes",
	"MAIN MENU": "Ends this run", "QUIT": "Closes the game"}
const TITLE_SAY := {"OPTIONS": "Sound, picture and play", "QUIT": "Back to the desktop"}
const OPT_SAY := {
	"MUSIC": ["Sound", "How loud the songs play. Changes as you move it."],
	"EFFECTS": ["", "Shots, blasts and the announcer. You hear the new level as you set it."],
	"FLASHES": ["Picture", "Soft draws the white flash at half strength. It still clears the same bullets."],
	"GLOW": ["", "Light around bullets and engines."],
	"HIT LIGHT": ["", "Your hits light up the hull they land on."],
	"CRT": ["", "Scanlines and a soft tube curve."],
	"STORY": ["Play", "Wren and Maro talk before the stage and each boss."],
	"RUMBLE": ["", "The controller shakes when you are hit and when a boss falls."],
	"BACK": ["", ""]}
const CONTROLS := [["Move", "Arrows, WASD, left stick"], ["Focus", "Shift, shoulders"], ["Release", "X or K, pad A. Hold to throw all"], ["Pause", "Esc or P, Start"], ["Full screen", "F11"], ["Look", "F2, right stick press"]]

# The three sheets, and the black ground they lie on: every menu is an arrangement of the same ones, and going from one
# to another slides them. Corners clockwise from the top left. g ground, r red, p paper, k black
const L := -1200.0
const R := 3120.0
const OFF_L := [-4400, 0, -1250, 0, -1600, 1080, -4400, 1080]
const OFF_R := [3450, 0, 5600, 0, 5400, 1080, 3150, 1080]
const FULL := [L, 0, R, 0, R, 1080, L, 1080]
const LATE := {"g": 0.0, "r": 0.0, "p": 0.04, "k": 0.09}
const SET := {
	"boot": {"ink": ["ink_column", 350, -2, 1549]},
	"title": {"r": [L, 0, 1230, 0, 880, 1080, L, 1080], "ink": ["ink_column", 350, -2, 1549]},
	"hangar": {"p": [L, 0, 1130, 0, 960, 1080, L, 1080], "r": [1560, 0, R, 0, R, 1080, 1420, 1080], "jp": ["格納庫", 1800, 60, 92, INK]},
	"options": {"r": [L, 0, 1010, 0, 965, 204, L, 204]},
	"scores": {"r": [L, 0, 1010, 0, 953, 256, L, 256]},
	"bounties": {"p": [1040, 0, R, 0, R, 1080, 812, 1080], "jp": ["賞金", 1800, 850, 96, RED]},
	"names": {"r": [L, 0, 1010, 0, 953, 256, L, 256]}}
const PTS := [["Grafts", 35], ["Chain", 30], ["Survival", 35]]

var g
var h                                   # hud.gd: its fonts and drawing helpers
var jp: Font = load("res://art/ui/front/dela_menus.ttf")
# A screen can own a small collection of pictures that take turns, never the same one twice in a row (Pat, Dec 26: "curated per menu
# screen ... a collection that rotates per menu"). Only pictures that share the screen's mood belong in its list.
const TURNS := {"results": ["fallen", "standing"], "pause": ["eye", "lens"], "continue": ["boss", "alone", "hand", "heart"]}
var shown := {}                         # the picture each of those screens has up
var body: Font = load("res://art/ui/chakra_petch.ttf")
var art := {}
var at := ""
var t := 0.0                            # since this screen came up
var row_k := 0.0                        # the pause token's own place, sliding after the picked row
var maro_in := 0.0
var voice := {"wren": 0.0, "maro": 0.0}      # the radio lines during a flight: hers on the left panel, his on the right, always
var heard := {"wren": "", "maro": ""}
var maro_up := 0.0                      # her picture while the two of them talk
var shout := 0.0                        # Maro on the radio while the end boss's WARNING shows
var who := ""
var who_t := 0.0
static var left := {}                   # the arrangement the last scene ended on: a run's end reloads the game, the sheets carry on
var now := {}
var from := {}
var goal := {}
var was := ""                           # the screen before this one
var cast := {"hero": 0.0, "maro": 0.0, "toll": 0.0, "rest": 0.0, "tune": 0.0, "ace": 0.0}   # rest: the boss from below on bounties. toll: her profile and the bell on the names. tune: the Lancer on options. ace: the boss with three faces on the top ten
var inks := []                          # the drawing going out: [name, x, y, w]
var gun := -1
var gun_t := 9.0
var gun_d := 1.0
var gun_k := 0.0
var nm := {}
var nm_ch := [0, 0, 0]
var nm_t := [9.0, 9.0, 9.0]
var nm_d := [1.0, 1.0, 1.0]
var opt_t := 9.0
var row0 := 0
var page_t := 9.0
var page := -1
var still: ImageTexture                 # the hangar's show as it was left, so the ship can fly out of the frame
var al := 1.0                           # how solid the words are drawn

func _init(game) -> void:
	g = game
	h = g.hud
	for n in ["ink_scream", "ink_mask", "new_wren_full", "new_wren_win", "new_wren_hurt", "new_maro_glare", "new_maro_afraid", "new_maro_radio", "boss_faces", "mark_graft", "hero_ship", "hero_light", "hero_heart", "hero_charge",
		"new_maro_full", "new_maro_hangar", "ink_column", "ink_heart", "ship_climb", "ship_climb_glow", "boss_giant", "boss_profile", "boss_bell", "boss_broken", "lancer", "fallen", "fallen_band", "wren_standing", "wren_eye", "wren_alone", "ship_beat", "ship_dark", "maro_hand", "maro_lens", "maro_floor"]: art[n] = load("res://art/ui/front/%s.webp" % n)
	for c in LATE: now[c] = left[c].duplicate() if left.has(c) else OFF_L.duplicate()
	now.g = FULL.duplicate()

func which() -> String:
	if not h.wide or g.menus == null: return ""
	if g.menus.view != "": return g.menus.view
	if g.mode == "title": return "title"
	if g.paused: return "pause"
	if g.over_t >= 0.0: return "continue"
	if g.clear_t >= 1.0: return "results"
	if g.story != null and g.story.active(): return "talk"
	return ""

func step(dt: float) -> void:
	if g.mode == "title" and h.wide and not g.menus.booted and g.menus.view == "" and not g.autoplay: g.menus.open_boot()
	var w := which()
	if w != at: _turn(w)
	t += dt
	var sp: String = g.story.lines[g.story.i][0] if w == "talk" else ""
	if sp != who:
		who = sp
		who_t = 0.0
	who_t += dt
	var alarm: bool = w == "" and g.mode == "play" and g.warn_sign != null and g.warn_sign.wants(g.plate)
	_hear(w, dt)
	shout = move_toward(shout, 1.0 if alarm else 0.0, dt / 0.3)
	maro_in = move_toward(maro_in, 1.0 if w == "talk" else 0.0, dt / 0.35)
	if w == "pause" or w == "title" or w == "continue": row_k = lerpf(row_k, float(g.menus.row), 1.0 - exp(-dt * 20.0))
	_sheets()
	for c in cast:
		var on: bool = at in {"hero": ["boot", "title"], "maro": ["hangar"], "toll": ["names"], "rest": ["bounties"],
			"tune": ["options"], "ace": ["scores"]}[c]
		cast[c] = move_toward(cast[c], 1.0 if on else 0.0, dt / ((1.3 if c in ["ace", "toll", "tune"] else 0.6) if on else (0.2 if c in ["tune", "ace"] else 0.4)))   # those two stand where the title's rows come back
	if at == "": return
	gun_t += dt
	if g.menus.weapon != gun:
		gun_d = -1.0 if posmod(gun - g.menus.weapon, 6) == 1 else 1.0
		gun_t = 0.0 if gun >= 0 and at == "hangar" else 9.0
		gun = g.menus.weapon
	gun_k = lerpf(gun_k, float(gun), 1.0 - exp(-dt * 16.0))
	page_t += dt
	if g.menus.view_weapon != page:
		page = g.menus.view_weapon
		page_t = 0.0
	opt_t += dt
	if at == "options" and g.menus.row != row0:
		row0 = g.menus.row
		opt_t = 0.0
	if at == "names" and not g.menus.names.is_empty():
		nm = g.menus.names.duplicate(true)
		for i in 3:
			nm_t[i] += dt
			if nm.ch[i] != nm_ch[i]:
				nm_d[i] = -1.0 if posmod(nm_ch[i] - nm.ch[i], g.menus.NAME_CH.length()) == 1 else 1.0
				nm_t[i] = 0.0
				nm_ch[i] = nm.ch[i]

# to another screen: what is on show becomes where the sheets slide from
func _turn(w: String) -> void:
	was = at
	at = w
	t = 0.0
	if TURNS.has(w):
		var pick: Array = TURNS[w].filter(func(n): return n != shown.get(w, ""))
		shown[w] = pick[randi() % pick.size()]
		if w == "results" and g.tour: shown[w] = "floor"      # all five are down, and Maro is still sitting there
		elif w == "results" and g.clear_grade in ["S", "A"]: shown[w] = "standing"      # earned
	if g.menus != null:
		row_k = g.menus.row
		row0 = g.menus.row
	if was == "results" or was == "continue":      # those two draw their own red sheet; carry on from it
		now = {"g": FULL.duplicate(), "r": FULL.duplicate(), "p": OFF_L.duplicate(), "k": OFF_R.duplicate()}
		if was == "continue" and shown.get("continue", "") in ["alone", "heart"]: now["r"] = OFF_R.duplicate()
		if was == "results": now["k" if shown.results == "standing" else "r"] = [L, 0, 900, 0, 700, 1080, L, 1080]
	# a sheet comes in from the side it will lie on, and leaves by the side it lies nearest
	goal = {}
	for c in LATE:
		var to: Array = SET.get(w, {}).get(c, FULL if c == "g" and SET.has(w) else [])
		if to.is_empty(): to = OFF_L if c == "g" or _mid(now[c]) < 960.0 else OFF_R
		elif _mid(now[c]) < L or _mid(now[c]) > R: now[c] = (OFF_L if _mid(to) < 960.0 or c == "g" else OFF_R).duplicate()
		goal[c] = to
	from = now.duplicate(true)
	var old = SET.get(was, {}).get("ink", [])
	inks = old
	if w == "names" and not g.menus.names.is_empty(): nm_ch = g.menus.names.ch.duplicate()

static func _mid(q: Array) -> float: return (maxf(q[0], L) + minf(q[2], R)) / 2.0 if q[2] > L and q[0] < R else (q[0] + q[2]) / 2.0

# the hangar closes (menus.gd): its last picture stays, so the ship can fly out of the frame
func keep_show() -> void:
	still = null
	if at != "hangar": return
	var im: Image = g.get_viewport().get_texture().get_image()
	if im != null and not im.is_empty(): still = ImageTexture.create_from_image(im)

func _sheets() -> void:
	if from.is_empty(): return
	for c in LATE:
		var to: Array = goal[c]
		var u := _io((t - (LATE[c] if c != "g" or SET.has(at) else 0.16)) / 0.52)
		for i in 8: now[c][i] = lerpf(from[c][i], to[i], u)
	left = now

static func _io(u: float) -> float:
	u = clampf(u, 0.0, 1.0)
	return 8.0 * u * u * u * u if u < 0.5 else 1.0 - pow(-2.0 * u + 2.0, 4.0) / 2.0

static func _out(u: float) -> float: return 1.0 - pow(1.0 - clampf(u, 0.0, 1.0), 3.0)

func draw(node: CanvasItem, win: Vector2, field: Rect2) -> void:
	var covers: bool = SET.has(at) or SET.has(was) and t < 0.72
	if at == "" and maro_in <= 0.0 and shout <= 0.0 and maro_up <= 0.0 and voice.wren <= 0.0 and voice.maro <= 0.0 and not covers: return
	h.ci = node
	h.k = win.y / 1080.0
	h.o = Vector2((win.x - 1920.0 * h.k) / 2.0, 0)
	match at:
		"pause": _pause(field)
		"continue": _continue()
		"results": _results()
	if at == "talk" or at == "" and maro_in > 0.0: _talk(field)
	if at == "" and shout > 0.0:
		# she shouts over the alarm: up from below, with the shake of the sirens
		var l: float = (field.position.x - h.o.x) / h.k
		_pic("new_maro_radio", l - 640.0 + sin(t * 47.0) * 1.6 * shout, 1084.0 - 520.0 * _out(shout), 460)
	if at == "": _voice(field)
	if covers: _covers()

# ---------------------------------------------------------------- the menus on their sheets
func _covers() -> void:
	_lay("g", INK)
	if was == "results" and t < 0.18 and shown.results == "fallen": _fallen(1.0 - _io(t / 0.18), false)
	if was == "results" and t < 0.18 and shown.results == "floor": _floor(1.0 - _io(t / 0.18))
	if cast.ace > 0.0: _boss(cast.ace)
	if cast.tune > 0.0: _lancer(cast.tune)
	if cast.rest > 0.0: _giant(cast.rest)
	if cast.toll > 0.0: _toll(cast.toll)
	if at == "hangar" or was == "hangar" and t < 0.5: _show()
	for c in [["p", PAPER], ["r", RED], ["k", INK]]: _lay(c[0], c[1])
	var ink: Array = SET.get(at, {}).get("ink", [])
	if not inks.is_empty() and (ink.is_empty() or ink[0] != inks[0]) and t < 0.3: _ink(inks, _io(t / 0.26), 1.0)
	if not ink.is_empty():
		var same: bool = not inks.is_empty() and inks[0] == ink[0]
		var u := _io(t / 0.52)
		if same: _ink([ink[0], lerpf(inks[1], ink[1], u), lerpf(inks[2], ink[2], u), lerpf(inks[3], ink[3], u)], 0.0, 1.0)
		else: _ink([ink[0], ink[1] + 160.0 * (1.0 - _out((t - 0.11) / 0.5)), ink[2], ink[3]], 0.0, _io((t - 0.11) / 0.5))
	if cast.hero > 0.0: _hero()
	if was == "results" and t < 0.3 and shown.results == "standing": _standing(-_io(t / 0.3))
	if cast.maro > 0.0: _pic("new_maro_hangar", 1330.0 + 900.0 * (1.0 - _out(cast.maro)), 104, 520)
	h._grain(Rect2(0, 0, 9000, 1080.0 * h.k), Color(1, 1, 1, 0.045))
	# the words: the last screen's go at once, this one's come in as the sheets land
	if t < 0.12 and SET.has(was) and SET.has(at) and was != "names":
		al = 1.0 - t / 0.12
		_words(was, 9.0)
	al = 1.0
	if SET.has(at): _words(at, t)

func _words(n: String, u: float) -> void:
	match n:
		"boot", "title": _title(n, u)
		"hangar": _hangar(u)
		"options": _options(u)
		"scores": _scores(u)
		"bounties": _bounties(u)
		"names": _names(u)
	var j: Array = SET[n].get("jp", [])
	if not j.is_empty() and al == 1.0: _down(j[0], j[1], j[2], j[3], j[4], (u - 0.3) / 0.4)

func _lay(c: String, col: Color) -> void:
	var q: Array = now[c]
	if maxf(q[2], q[4]) < L or minf(q[0], q[6]) > R: return
	h._poly([[q[0], q[1]], [q[2], q[3]], [q[4], q[5]], [q[6], q[7]]], col)

# an ink drawing, uncovered along the slant from its right edge, and wiped away toward the left
func _ink(i: Array, gone: float, here: float) -> void:
	var tx: Texture2D = art[i[0]]
	var sz := Vector2(i[3], i[3] * tx.get_height() / tx.get_width())
	if gone <= 0.0 and here >= 1.0:
		_pic(i[0], i[1], i[2], i[3])
		return
	var lean := sz.y * 0.3
	var box := PackedVector2Array([Vector2.ZERO, Vector2(sz.x, 0), sz, Vector2(0, sz.y)])
	var a := lerpf(-lean, sz.x + lean, 1.0 - here if gone <= 0.0 else 0.0)
	var b := lerpf(-lean, sz.x + lean, 1.0 - gone if gone > 0.0 else 1.0)
	var cut := PackedVector2Array([Vector2(a if here < 1.0 else -9999.0, 0), Vector2(b if gone > 0.0 else 9999.0, 0), Vector2((b if gone > 0.0 else 9999.0) - lean, sz.y), Vector2((a if here < 1.0 else -9999.0) - lean, sz.y)])
	for q in Geometry2D.intersect_polygons(box, cut):
		if q.size() < 3 or _area(q) < 4.0: continue
		var uv := PackedVector2Array()
		var at_ := PackedVector2Array()
		for v in q:
			uv.append(v / sz)
			at_.append(h._at(i[1] + v.x, i[2] + v.y))
		h.ci.draw_colored_polygon(at_, Color.WHITE, uv, tx)

static func _area(q: PackedVector2Array) -> float:
	var a := 0.0
	for i in q.size(): a += q[i].cross(q[(i + 1) % q.size()])
	return absf(a) / 2.0

func _show() -> void:
	# the game's own picture, moved so the ship stands in the middle of the dark stripe
	var up := (1.0 - _out(t / 0.55)) * 620.0 if at == "hangar" else 0.0
	var tx: Texture2D = g.get_viewport().get_texture()
	if which() != "hangar":
		if still == null: return
		tx = still
		if at != "title" and at != "hangar": up = -1900.0 * pow(t / 0.42, 2.2)
	if gun_t < 0.3: up += 380.0 * pow(1.0 - gun_t / 0.3, 3.0)
	h.ci.draw_texture_rect(tx, Rect2(h._at(876, -20 + up), Vector2(720, 1280) * h.k), false)

# words with the screen's own strength
func _tx(f: Font, s: String, x: float, y: float, size: float, c: Color, side := 0, edge := 0.0) -> void: h._txt(f, s, x, y, size, Color(c, c.a * al), side, edge)
func _ln(s: String, x: float, y: float, size: float, c: Color, side := 0, edge := 0.0) -> float: return _lean(s, x, y, size, Color(c, c.a * al), side, edge)
static func _ramp(u: float, from_: float, len := 0.2) -> float: return clampf((u - from_) / len, 0.0, 1.0)

func _diamond(x: float, y: float, d: float, c: Color) -> void:
	if d > 0.5: h._poly([[x, y - d * 1.25], [x + d, y], [x, y + d * 1.25], [x - d, y]], c)

func _tri(x: float, y: float, s: float, dx: float, dy: float, c: Color) -> void:
	h._poly([[x + dx * s, y + dy * s], [x - dx * s * 0.7 - dy * s, y - dy * s * 0.7 - dx * s], [x - dx * s * 0.7 + dy * s, y - dy * s * 0.7 + dx * s]], c)

# what the buttons do, along the foot: the keyboard's names, or the pad's when one is plugged in
func _foot(x: float, keys: Array, c: Color, a: float) -> void:
	var pad := not Input.get_connected_joypads().is_empty()
	for q in keys:
		var s: String = q[1] if pad else q[0]
		var arrows: Array = {"lr": [[-1, 0], [1, 0]], "ud": [[0, -1], [0, 1]]}.get(s, [])
		var w: float = 46.0 if not arrows.is_empty() else h._w(body, s, 20) + 20.0
		h.ci.draw_rect(Rect2(h._at(x, 998), Vector2(w, 30) * h.k), Color(c, a * al), false, maxf(1.0, 2.0 * h.k))
		if arrows.is_empty(): _tx(body, s, x + w / 2.0, 1020, 20, Color(c, a), 1)
		for i in arrows.size(): _tri(x + 14.0 + 18.0 * i, 1013, 6, arrows[i][0], arrows[i][1], Color(c, a * al))
		_tx(h.lab, q[2], x + w + 12.0, 1020, 18, Color(c, a * 0.8))
		x += w + 40.0 + h._w(h.lab, q[2], 18)

func _names_of(s: String) -> String: return " ".join(Array(s.split(" ")).map(func(w): return _nice(w)))
func _nice(s: String) -> String: return s.left(1) + s.substr(1).to_lower()

func _title(n: String, u: float) -> void:
	var fresh := was == "" or not was in ["boot", "title"]
	var a := _out(_ramp(u, 0.05, 0.4)) if fresh and n == at else 1.0
	_pic("mark_graft", 90.0 - 1100.0 * (1.0 - a), 44, 842, Color(1, 1, 1, al if n == "title" and not at in ["boot", "title"] else 1.0))
	if n == "boot":
		if al == 1.0: _ln("PRESS START", 120, 936, 64, Color(PAPER, _ramp(u, 0.5, 0.3) * (0.72 + 0.28 * cos(u * 3.1))))
		return
	var best: Array = g.menus.top
	var say := TITLE_SAY.duplicate()
	say.START = "Last flown: " + _nice(g.weapons.WPN[g.menus.weapon].name)
	say["HIGH SCORES"] = "Best run " + h.commas(best[0].s) if not best.is_empty() else "No runs yet"
	say["STAGE"] = "All five in one run   X: next stage" if g.tour else "High Orbit" if g.course_id == "" else _names_of(g.stage.COURSES[g.course_id]) + ", rough"
	if not g.tour:
		var all: Array = g._crafts()
		if g.craft_n > 0 and g.craft_n <= all.size(): say["STAGE"] = "%s   %d of %d, %s" % ["High Orbit" if g.course_id == "" else _names_of(g.stage.COURSES[g.course_id]), g.craft_n, all.size(), _names_of(str(all[g.craft_n - 1].name))]
		elif not all.is_empty(): say["STAGE"] += "   X: next stage   left, right: one encounter"
	_rows(g.menus.TITLE_ROWS, say, 540.0, 96.0, 40.0, INK, RED, u)
	if g.look_t > 0.0: _tx(h.lab, g.LOOKS[g.look], 120, 1020, 20, Color(PAPER, minf(1.0, g.look_t * 2.0)))

# rows on a rail, the token riding to the picked one; its name is cut through, like the title's own letters
func _rows(rows: Array, say: Dictionary, y0: float, gap: float, open: float, token: Color, cut: Color, u: float) -> void:
	var y1 := y0 - 104.0
	var len := (rows.size() - 1) * gap + open + 220.0
	var a := _ramp(u, 0.16)
	var pts := PackedVector2Array()
	for i in 33:
		var v := i / 32.0
		pts.append(h._at(_rail(v), y1 + len * v))
	h.ci.draw_polyline(pts, Color(token, a * al), 3.5 * h.k, true)
	for i in rows.size():
		var near := clampf(1.0 - absf(row_k - i), 0.0, 1.0)
		var y := y0 + i * gap + open * clampf(i - row_k, 0.0, 1.0)
		var ra := _ramp(u, 0.2 + i * 0.035, 0.18)
		var x := _rail((y - 24.0 - y1) / len) + 44.0 + 34.0 * near - (1.0 - _out(ra)) * 60.0
		var w := _ln(rows[i], x, y, 62.0 + 16.0 * near, Color(PAPER.lerp(Color.WHITE, near * 0.5), ra * lerpf(0.66 if cut == INK else 0.9, 1.0, near)))
		if near > 0.0:
			var cy := y - 36.0
			h.ci.draw_line(h._at(x - 10, cy + 9), h._at(x - 10 + (w + 34) * near, cy - 9), Color(cut, al), 5.0 * h.k, true)
			_tx(h.lab, say.get(rows[i], ""), x, y + 32, 19, Color(PAPER, near * ra))
	var ty := y0 + row_k * gap - 24.0
	_diamond(_rail((ty - y1) / len), ty, 17.0 * _out(_ramp(u, 0.2, 0.3)) * al, token)

func _hangar(u: float) -> void:
	var a := _ramp(u, 0.18)
	_ln("HANGAR", 120, 158, 80, Color(INK, a))
	var W: Dictionary = g.weapons.WPN[g.menus.weapon]
	var best: Array = g.menus.top
	var d := 1.0 - _out(gun_t / 0.36)
	var bs: String = h.commas(best[0].s) if not best.is_empty() else "No runs"
	_tx(h.big, bs, 1010.0 - h._w(body, "best with this gun" if not best.is_empty() else "yet with this gun", 26) - 14.0 + gun_d * d * 200.0, 150, 46, Color(INK, a), 2)
	_tx(body, "best with this gun" if not best.is_empty() else "yet with this gun", 1010, 150, 26, Color(INK, a * 0.72), 2)
	# the gun's name, letter by letter from the side it was picked from
	var x := 116.0
	for i in W.name.length():
		var li: int = i if gun_d > 0.0 else W.name.length() - 1 - i
		var lk := 1.0 - _out((minf(gun_t, u - 0.12) - 0.02 - li * 0.022) / 0.3)
		_ln(W.name[i], x + gun_d * lk * 700.0, 470, 292, Color(INK, a * (1.0 - lk * lk)))
		x += h._w(h.big, W.name[i], 292)
	_tx(body, W.a, 120 + gun_d * d * 260.0, 582, 36, Color(INK, a * (1.0 - d)))
	_tx(body, W.b, 120 + gun_d * d * 340.0, 632, 36, Color(RED, a * (1.0 - d)))
	var st: float = g.menus.hg_t
	var mode := 2 if st > 5.2 and st < 7.6 else (1 if st > 0.9 else 0)
	x = 120.0
	for i in 3:
		var c := Color(RED if i == mode else Color(INK, 0.42), a if i == mode else a * 0.42)
		h._box(x, 728, 26, 7, Color(c, c.a * al))
		_tx(h.big, ["BARE", "GRAFTED", "FOCUS"][i], x + 38, 746, 40, c)
		x += 82.0 + h._w(h.big, ["BARE", "GRAFTED", "FOCUS"][i], 40)
	h._box(120, 871, 760.0 * _out(_ramp(u, 0.25, 0.4)), 2.5, Color(INK, al))
	for i in 6:
		var gx := 183.0 + i * 127.0
		var ga := _ramp(u, 0.28 + i * 0.03)
		var on := clampf(1.0 - absf(gun_k - i), 0.0, 1.0)
		_diamond(gx, 872, 9.0 * _out(ga) * al, INK)
		_tx(h.big, g.weapons.WPN[i].name, gx, 926, 28, Color(INK, ga * lerpf(0.6, 1.0, on)), 1)
	_diamond(183.0 + gun_k * 127.0, 872, 21.0 * a * al, RED)
	_foot(120, [["lr", "lr", "Change gun"], ["X", "A", "Fly"], ["Esc", "B", "Back"]], INK, _ramp(u, 0.4))

func _options(u: float) -> void:
	var a := _ramp(u, 0.18)
	_ln("OPTIONS", 120 - (1.0 - _out(a)) * 80.0, 152, 128, Color(PAPER, a))
	var pick: String = g.menus.OPT_ROWS[g.menus.row]
	_wrap(OPT_SAY[pick][1], 556 + (1.0 - _out(opt_t / 0.26)) * -40.0, 78, 27, 385, Color(PAPER, a * _ramp(opt_t, 0.0, 0.15)))
	var y := 212.0
	for i in g.menus.OPT_ROWS.size():
		var r: String = g.menus.OPT_ROWS[i]
		var ra := _ramp(u, 0.2 + i * 0.03)
		var sx := (1.0 - _out(ra)) * 90.0
		if OPT_SAY[r][0] != "":
			y += 31.0
			_tx(h.lab, OPT_SAY[r][0], 124 + sx, y, 19, Color(RED, ra))
		y += 60.0
		var on: bool = i == g.menus.row
		var k := _out(opt_t / 0.22) if on else 0.0
		h._box(124, y, 830, 1.5, Color(PAPER, 0.16 * ra * al))
		if on:
			h._box(124, y - 3, 830.0 * k, 5, Color(RED, ra * al))
			_diamond(88, y - 31, 13.0 * k * al, RED)
		_tx(h.big, r, 124 + 22.0 * k + sx, y - 12, 40, Color(PAPER, ra * (1.0 if on else 0.82)))
		var ar := Color(RED, al * ra)
		if r == "MUSIC" or r == "EFFECTS":
			var n: int = g.menus.music_vol if r == "MUSIC" else g.menus.sfx_vol
			for j in 10:
				var cx := 646.0 + j * 26.0 + sx
				h._poly([[cx + 5, y - 48], [cx + 24, y - 48], [cx + 19, y - 18], [cx, y - 18]], Color(PAPER, ra * al * (1.0 if j < n else 0.2)))
			if on:
				_tri(620, y - 33, 10, -1, 0, ar)
				_tri(936, y - 33, 10, 1, 0, ar)
		elif r != "BACK":
			var v: String = g.menus._value(r)
			_tx(h.big, v, 904 + sx, y - 12, 40, Color(PAPER, ra * (1.0 if on else 0.82)), 2)
			if on:
				_tri(886.0 - h._w(h.big, v, 40), y - 33, 10, -1, 0, ar)
				_tri(936, y - 33, 10, 1, 0, ar)
	# the controls, small, under the rows
	var ca := _ramp(u, 0.45, 0.3)
	for i in CONTROLS.size():
		var cx := 124.0 + (i % 3) * 292.0
		var cy := 888.0 + (i / 3) * 56.0
		_tx(h.lab, CONTROLS[i][0], cx, cy, 16, Color(RED, ca))
		_tx(body, CONTROLS[i][1], cx, cy + 24, 19, Color(PAPER, ca * 0.8))
	_foot(124, [["lr", "lr", "Change"], ["Esc", "B", "Back"]], PAPER, _ramp(u, 0.4))

func _scores(u: float) -> void:
	var a := _ramp(u, 0.18)
	_ln("TOP TEN", 120 - (1.0 - _out(a)) * 80.0, 178, 128, Color(PAPER, a))
	var i0: int = g.menus.view_weapon
	_tri(580, 129, 15, -1, 0, Color(PAPER, a * al))
	_tx(h.big, g.weapons.WPN[i0].name, 749, 163, 70, Color(PAPER, a * _ramp(page_t, 0.0, 0.15)), 1)
	_tri(918, 129, 15, 1, 0, Color(PAPER, a * al))
	var list: Array = g.menus._top_for(i0)
	var me: int = g.menus.mark if i0 == g.menus.weapon else -1
	var note := "New score rule" if g.menus._key(i0).ends_with("o") else ""
	if me >= 0 and me < list.size():
		note = "Nobody has gone higher" if me == 0 else "%s short of %s" % [h.commas(list[me - 1].s - list[me].s), "first" if me == 1 else "number %d" % me]
	if note != "": _tx(body, note, 749, 214, 28, Color(PAPER, a), 1, 4.0)
	if list.is_empty(): _ln("NO RUNS YET", 124, 372, 74, Color(PAPER, a * 0.6))
	var y := 280.0
	for i in list.size():
		var r: Dictionary = list[i]
		var hh := 92.0 if i == 0 else 64.0
		var ra := minf(_ramp(u, 0.2 + i * 0.03), _ramp(page_t, i * 0.02, 0.16))
		var sx := (_out(ra) - 1.0) * 120.0
		if i == me: h._poly([[90, y + 2], [856, y + 2], [856.0 - hh * 0.22, y + hh - 4], [90.0 - hh * 0.22, y + hh - 4]], Color(RED, ra * al))
		else: h._box(124, y + hh - 2, 686, 1.5, Color(PAPER, 0.16 * ra * al))
		var base := y + hh * 0.5 + (24.0 if i == 0 else 15.0)
		_tx(h.big, str(i + 1), 124 + sx, base, 30, Color(PAPER, ra * (1.0 if i == me else 0.62)))
		_tx(h.big, r.n, 188 + sx, base, 64 if i == 0 else 42, Color(PAPER, ra))
		if r.c: _tx(body, "Clear", (340 if i == 0 else 304) + sx, base, 24, Color(PAPER, ra * (1.0 if i == me else 0.62)))
		_tx(h.big, h.commas(r.s), 810 + sx, base, 66 if i == 0 else 42, Color(PAPER, ra), 2)
		y += hh
	_foot(124, [["lr", "lr", "Gun"], ["X", "A", "Go on"] if g.menus.then_reload else ["Esc", "B", "Back"]], PAPER, _ramp(u, 0.5))

# the boss with three faces, watching the top ten out of the dark. The light comes up on her slowly, then she drifts a little nearer
func _boss(k: float) -> void:
	var lit := _io((k - 0.15) / 0.85)
	var w := 1466.0 * (1.03 + 0.012 * sin(g.title_t * 0.3))
	_pic("boss_faces", 1485.0 - w * 0.488 + 70.0 * (1.0 - _out(k)), 540.0 - w * 0.3765 + cos(g.title_t * 0.23) * 4.0, w, Color(lit, lit, lit, minf(1.0, k * 5.0)))

# the Lancer on the options: it seems to sleep, and one eye is not quite shut. The light comes up on it slowly
func _lancer(k: float) -> void:
	var lit := _io((k - 0.15) / 0.85)
	var w := 1058.0 * (1.02 + 0.010 * sin(g.title_t * 0.3))
	_pic("lancer", 975.0 + maxf(0.0, h.o.x / h.k) + 70.0 * (1.0 - _out(k)), 545.0 - w * 0.511 + cos(g.title_t * 0.23) * 4.0, w, Color(lit, lit, lit, minf(1.0, k * 5.0)))

# the boss as a wanted thing, seen from the ground, on the bounties. It leans in from the left; the paper covers its far side
func _giant(k: float) -> void:
	var u := _out(k)
	var w := 1553.0 * (1.02 + 0.010 * sin(g.title_t * 0.3))
	h._poly([[-900 - 700.0 * (1.0 - u), 0], [200 - 700.0 * (1.0 - u), 0], [200 - 700.0 * (1.0 - u), 1080], [-900 - 700.0 * (1.0 - u), 1080]], RED)      # past the picture, on a very wide screen
	_pic("boss_giant", -30.0 - 700.0 * (1.0 - u), 540.0 - w * 0.3553 + cos(g.title_t * 0.23) * 4.0, w)

# her profile and the bell, while you leave your name. The bell stirs on its chain, and swings when a letter turns
func _toll(k: float) -> void:
	var lit := _io((k - 0.15) / 0.85)
	var c := Color(lit, lit, lit, minf(1.0, k * 5.0))
	var x := 822.0 + 70.0 * (1.0 - _out(k))
	_pic("boss_profile", x, -12.0, 1261, c)
	var kick := 0.0
	for i in 3: kick += exp(-nm_t[i] * 1.6) * sin(nm_t[i] * 5.0) * nm_d[i]
	var p: Vector2 = h._at(x + 69.0, -12.0)
	h.ci.draw_set_transform_matrix(Transform2D(0.012 * sin(g.title_t * 1.7) + 0.05 * clampf(kick, -1.0, 1.0), p))
	var tx: Texture2D = art.boss_bell
	var s: float = 0.73 * h.k
	h.ci.draw_texture_rect(tx, Rect2(Vector2(-74.0, 0) * s, tx.get_size() * s), false, c)
	h.ci.draw_set_transform_matrix(Transform2D.IDENTITY)

func _bounties(u: float) -> void:
	var a := _ramp(u, 0.18)
	_ln("BOUNTIES", 100 - (1.0 - _out(a)) * 80.0, 196, 156, Color(PAPER, a), 0, 8.0)
	var n: int = g.menus.bounties.stars()
	_wrap("%s of five met on this contract." % ["None", "One", "Two", "Three", "Four", "All"][n] if n < 5 else "All five met on this contract.", 1082, 836, 34, 700, Color(INK, a * 0.75))
	var y := 110.0
	for i in g.menus.bounties.GOALS.size():
		var q: Dictionary = g.menus.bounties.GOALS[i]
		var ra := _ramp(u, 0.2 + i * 0.05)
		var sx := (1.0 - _out(ra)) * 120.0
		var on: bool = g.menus.bounties.has(q.id)
		_star(1032 + sx, y + 62, 24.0 * _out(ra), on, Color(RED, ra * al))
		_tx(h.big, q.name, 1082 + sx, y + 60, 46, Color(INK, ra))
		_tx(body, q.desc, 1082 + sx, y + 94, 26, Color(INK, ra * 0.75))
		var pr: String = g.menus.bounties.progress(g, q.id)
		_tx(h.big, "Met" if on else (_nice(pr).replace("/", "of").replace(" wiped", "") if pr != "" and not pr.begins_with("inside") else "Not yet"), 1780 + sx, y + 58, 34, Color(RED, ra), 2)
		h._box(1008, y + 128, 772, 1.5, Color(INK, 0.22 * ra * al))
		y += 130.0
	_foot(1082, [["Esc", "B", "Back"]], INK, _ramp(u, 0.4))

func _star(x: float, y: float, s: float, on: bool, c: Color) -> void:
	if s < 2.0: return
	var pts := PackedVector2Array()
	for i in 9:
		var q := Vector2.from_angle(-PI / 2.0 + i * PI / 4.0) * (s if i % 2 == 0 else s * 0.38)
		pts.append(h._at(x + q.x, y + q.y))
	if on: h.ci.draw_colored_polygon(pts.slice(0, 8), c)
	h.ci.draw_polyline(pts, c, 3.0 * h.k, true)

func _names(u: float) -> void:
	if nm.is_empty(): return
	var a := _ramp(u, 0.18)
	var sx := (1.0 - _out(a)) * -80.0
	_ln("NEW HIGH SCORE", 120 + sx, 178, 128, Color(PAPER, a))
	h._num(h.commas(nm.s), 124, 420, 116, Color(PAPER, a * al))
	for i in 3:
		var x := 124.0 + i * 228.0
		var on: bool = i == int(nm.i)
		var ra := _ramp(u, 0.26 + i * 0.05)
		var c := Color(PAPER, ra * al * (1.0 if on else 0.42))
		var slide: float = (1.0 - _out(nm_t[i] / 0.18)) * 70.0 * nm_d[i]
		_tx(h.big, g.menus.NAME_CH[nm.ch[i]], x + 98.0, 778.0 + slide, 250, Color(c, c.a * _ramp(nm_t[i], 0.0, 0.1)), 1)
		h._box(x, 812, 196, 12, Color(RED if on else PAPER, c.a if on else c.a * 0.6))
		var bob := 5.0 * sin(t * 6.0) if on else 0.0
		_tri(x + 98, 494 - bob, 18, 0, -1, c)
		_tri(x + 98, 876 + bob, 18, 0, 1, c)
	_foot(124, [["ud", "ud", "Letter"], ["lr", "lr", "Move"], ["Enter", "A", "Keep" if int(nm.i) == 2 or Input.get_connected_joypads().is_empty() else "Next"]], PAPER, _ramp(u, 0.4))
	if Input.get_connected_joypads().is_empty(): _tx(body, "Or just type your three letters", 124, 958, 28, Color(PAPER, _ramp(u, 0.4) * 0.75))

func _wrap(s: String, x: float, y: float, size: float, w: float, c: Color) -> void:
	var line := ""
	for q in s.split(" "):
		if line != "" and h._w(body, line + " " + q, size) > w:
			_tx(body, line, x, y, size, c)
			y += size * 1.35
			line = q
		else: line = q if line == "" else line + " " + q
	_tx(body, line, x, y, size, c)

# ---------------------------------------------------------------- helpers
# the covers' leaning capitals: baseline at x, y
func _lean(s: String, x: float, y: float, size: float, c: Color, al := 0, edge := 0.0, f: Font = null) -> float:
	var ff: Font = f if f != null else h.big
	var sz := maxi(1, roundi(size * h.k))
	var w := ff.get_string_size(s, HORIZONTAL_ALIGNMENT_LEFT, -1, sz).x
	var p: Vector2 = h._at(x, y) - Vector2(w * (0.5 if al == 1 else (1.0 if al == 2 else 0.0)), 0)
	h.ci.draw_set_transform_matrix(Transform2D(Vector2(1, 0), Vector2(-0.1228, 1), p))
	if edge > 0.0: h.ci.draw_string_outline(ff, Vector2.ZERO, s, HORIZONTAL_ALIGNMENT_LEFT, -1, sz, maxi(1, roundi(edge * 2.0 * h.k)), Color(INK, c.a))
	h.ci.draw_string(ff, Vector2.ZERO, s, HORIZONTAL_ALIGNMENT_LEFT, -1, sz, c)
	h.ci.draw_set_transform_matrix(Transform2D.IDENTITY)
	return w / h.k

func _pic(n: String, x: float, y: float, w: float, c := Color.WHITE) -> void:
	var tx: Texture2D = art[n]
	# half a pixel in from its edges: the panels tile their grain, and a picture's foot would show again as a line over its head
	h.ci.draw_texture_rect_region(tx, Rect2(h._at(x, y), Vector2(w, w * tx.get_height() / tx.get_width()) * h.k), Rect2(Vector2(0.5, 0.5), tx.get_size() - Vector2.ONE), c)

# the ship on the cover. Its engines burn, its heart slowly glows and dims, and each time it is brightest a charge
# runs out along the flesh of its arms. The nose and the right wing run on past the window's edge
const HERO_GLOW := 5.5                  # seconds for the heart to brighten and dim once

func _hero() -> void:
	var t: float = g.title_t
	var a := 1.0 - _out(cast.hero)
	var x: float = 930.0 + maxf(0.0, h.o.x / h.k) + 1100.0 * a + sin(t * 0.42) * 5.0
	var y: float = -84.0 - 420.0 * a + cos(t * 0.34) * 5.0
	var s := 1060.0 / 1209.0                                 # window units to one pixel of the drawing
	_pic("hero_ship", x - 60.0 * s, y - 20.0 * s, 1500.0 * s)
	_pic("hero_light", x - 98.0, y - 98.0, 1256, Color(1, 1, 1, [0.92, 0.72, 0.85, 1.0, 0.78][int(t * 10.0) % 5]))
	var p := fmod(t, HERO_GLOW)
	var b := 0.5 - 0.5 * cos(TAU * p / HERO_GLOW)            # a slow fade in and out
	_pic("hero_heart", x - 98.0, y - 98.0, 1256, Color(1, 1, 1, 0.42 + 0.58 * b))
	var w := 1256.0 * (1.15 + 0.75 * b)                      # the light it throws, swelling about the heart itself
	_pic("hero_heart", x - 98.0 + (1256.0 - w) * 0.4824, y - 98.0 + (1256.0 - w) * 0.625, w, Color(1, 1, 1, 0.55 * b))
	var c := int(floorf((p - HERO_GLOW * 0.5) * 15.0))
	if c >= 0 and c < 16 and a < 0.05:
		h.ci.draw_texture_rect_region(art.hero_charge, Rect2(h._at(x + (217.0 - 60.0) * s, y + (548.0 - 20.0) * s), Vector2(876.0, 507.0) * s * h.k),
			Rect2(float(c % 4) * 876.0, float(c / 4) * 507.0, 876.0, 507.0))

# a picture by its middle, turned
func _spin(n: String, cx: float, cy: float, w: float, turn: float) -> void:
	var tx: Texture2D = art[n]
	var sz: Vector2 = Vector2(w, w * tx.get_height() / tx.get_width()) * h.k
	h.ci.draw_set_transform(h._at(cx, cy), turn)
	h.ci.draw_texture_rect_region(tx, Rect2(-sz * 0.5, sz), Rect2(Vector2(0.5, 0.5), tx.get_size() - Vector2.ONE))      # inset, as in _pic
	h.ci.draw_set_transform_matrix(Transform2D.IDENTITY)

# Wren on what he brought down, on the stage clear. The loose ends of his headband fly out over the red
func _fallen(k: float, band: bool) -> void:
	var w := 1206.0 * (1.03 + 0.010 * sin(g.title_t * 0.3))
	var x := 1360.0 - w * 0.5
	var y := 540.0 - w * 0.4476 + cos(g.title_t * 0.23) * 4.0
	if band:
		var f := w / 1604.0
		_pic("fallen_band", x + 47.0 * f, y + 422.0 * f, 203.0 * f, Color(k, k, k))
	else: _pic("fallen", x, y, w, Color(k, k, k))

# Maro by herself after all five stages, her glasses off. The light comes up on her and never quite gets there
func _floor(k: float) -> void:
	var w := 1349.0 * (1.01 + 0.006 * sin(g.title_t * 0.3))
	k *= 0.94
	_pic("maro_floor", maxf(800.0, 1920.0 + h.o.x / h.k - w + 6.0), 540.0 - w * 0.4004, w, Color(k, k, k))

# Wren standing over us, on the other stage clear. off: 1 = still below the screen, 0 = in his place, -1 = gone, to the right
func _standing(off: float) -> void:
	var w := 1200.0 * (1.0 + 0.10 * maxf(off, 0.0) + 0.006 * sin(g.title_t * 0.3))
	_pic("wren_standing", 772.0 + 1300.0 * maxf(-off, 0.0), 1086.0 - w * 0.8591 + 1100.0 * maxf(off, 0.0) + 3.0 * cos(g.title_t * 0.4), w)

func _sheet(p: Array, c: Color, dx: float) -> void:
	var q := []
	for v in p: q.append([v[0] + dx, v[1]])
	h._poly(q, c)

func _down(s: String, x: float, y: float, size: float, c: Color, u: float) -> void:
	for i in s.length():
		var a := clampf(u * s.length() * 0.7 - i * 0.6, 0.0, 1.0)
		if a > 0.0: h._txt(jp, s[i], x, y + size * (i + 0.86) - (1.0 - _out(a)) * 26.0, size, Color(c, a))

func _press(s: String, x: float, y: float, c: Color) -> void:
	h._txt(h.lab, s, x, y, 22, Color(c, 0.85 + 0.15 * sin(t * 4.0)), 0, 3.0)

# ---------------------------------------------------------------- pause
func _pause(field: Rect2) -> void:
	var e := _io(t / 0.42)
	var l: float = (field.position.x - h.o.x) / h.k
	var r: float = (field.end.x - h.o.x) / h.k
	h._box(l, 0, r - l, 1080, Color(INK, 0.66 * minf(1.0, t / 0.2)))
	_sheet([[-900, 0], [l, 0], [l, 1080], [-900, 1080]], INK, (e - 1.0) * 700.0)
	_sheet([[r, 0], [2900, 0], [2900, 1080], [r, 1080]], INK, (1.0 - e) * 700.0)
	# a face fills the panel, half in the dark: Wren's, or Maro's with one lens blind. Her hair needs the sheet a little further in
	var lens: bool = shown.get("pause", "eye") == "lens"
	var come := (1.0 - _io((t - 0.06) / 0.42)) * 900.0
	var cut := r - (196.0 if lens else 8.0)
	_sheet([[cut, 0], [2900, 0], [2900, 1080], [cut - 170.0, 1080]], INK, come)
	var lit := _io((t - 0.3) / 0.9)
	var fw := (1066.0 if lens else 791.0) * (1.02 + 0.008 * sin(g.title_t * 0.3))
	if lens: _pic("maro_lens", 1920.0 + h.o.x / h.k - fw + 172.0 + come, 540.0 - fw * 0.508, fw, Color(lit, lit, lit))
	else: _pic("wren_eye", 1920.0 + h.o.x / h.k - fw + 4.0 + come, 540.0 - fw * 0.6823, fw, Color(lit, lit, lit))
	h._grain(Rect2(0, 0, field.position.x, 1080.0 * h.k), Color(1, 1, 1, 0.05 * e))
	h._grain(Rect2(field.end.x, 0, field.position.x + 2.0, 1080.0 * h.k), Color(1, 1, 1, 0.05 * e))
	h._grain_poly([[cut + come, 0], [r + come, 0], [r + come, 1080], [cut - 170.0 + come, 1080]], field.end.x, Color(1, 1, 1, 0.05 * e))      # the slanted part, out over the field
	var a := clampf((t - 0.16) / 0.2, 0.0, 1.0)
	var s := (1.0 - _out((t - 0.16) / 0.3)) * -70.0
	_lean("PAUSED", 132 + s, 212, 160, Color(PAPER, a))
	_rows(g.menus.PAUSE_ROWS, SAY, 362.0, 88.0, 26.0, RED, INK, t)
	var b := clampf((t - 0.3) / 0.25, 0.0, 1.0)
	var facts := [[h.commas(g.score), "score"], [str(g.weapons.gun().name), "gun"], ["%d of 5" % g.menus.bounties.stars(), "bounties"]]
	var at_x := 204.0
	for f in facts:
		h._txt(h.big, f[0], at_x, 1010, 40, Color(PAPER, b))
		h._txt(h.lab, f[1], at_x, 1038, 17, Color(PAPER, b))
		at_x += maxf(h._w(h.big, f[0], 40), h._w(h.lab, f[1], 17)) + 38.0
	_down("一時停止", cut - 110.0, 706, 78, RED, (t - 0.25) / 0.35)

func _rail(u: float) -> float: return 116.0 + 44.0 * pow(absf(u - 0.5) * 2.0, 2.0)

# one beat of a heart, u seconds after it starts: quickly up, slowly out
static func _thump(u: float) -> float: return smoothstep(0.0, 0.09, u) * exp(-maxf(0.0, u - 0.09) * 5.0) if u > 0.0 else 0.0

# ---------------------------------------------------------------- continue: nine seconds, counted in the mouth
const COUNT_AT := Vector2(780, 862)       # the count's middle and its foot
func _continue() -> void:
	var e := _io(t / 0.45)
	var heart: bool = shown.get("continue", "boss") == "heart"
	var alone: bool = heart or shown.get("continue", "boss") == "alone"      # these two stand on black
	var hand: bool = shown.get("continue", "boss") == "hand"
	_sheet([[-900, 0], [2900, 0], [2900, 1080], [-1100, 1080]], INK if alone else RED, (e - 1.0) * 3900.0)
	if e < 0.6: return
	var a := clampf((t - 0.28) / 0.15, 0.0, 1.0)
	var left := maxf(0.0, 9.8 - g.over_t)
	var n := maxi(0, 9 - int(g.over_t))
	var beat: float = 1.0 - fmod(maxf(0.0, g.over_t), 1.0)       # 1 as each number lands
	# the boss you nearly had: torn open, sinking slowly, and smiling
	var wx := (1.0 - _out((t - 0.3) / 0.6)) * 900.0
	var d: float = g.over_t
	if heart:      # or the ship. Its heart beats once for every number, weaker each time, and at zero it is out
		var here := _io((t - 0.28) / 0.6)
		var lit := lerpf(1.0, 0.6, clampf(d / 9.8, 0.0, 1.0))
		var pw := 1220.0 * (1.0 + 0.003 * d)
		var px: float = 1920.0 + h.o.x / h.k - pw
		var py: float = 540.0 - pw * 0.448 + 3.0 * cos(g.title_t * 0.4)
		var b := minf(1.0, _thump(1.0 - beat) + 0.4 * _thump(0.7 - beat)) * lerpf(1.0, 0.3, clampf(d / 9.0, 0.0, 1.0)) if n > 0 else 0.0
		_pic("ship_dark", px, py, pw, Color(lit, lit, lit, here))
		_pic("ship_beat", px, py, pw, Color(lit, lit, lit, here * lerpf(0.16, 1.0, b) * clampf((9.8 - d) / 0.8, 0.0, 1.0)))
	elif alone:      # or Wren by himself, holding it down. The light on him goes as the count does
		var lit := _io((t - 0.35) / 0.9) * lerpf(1.0, 0.42, clampf(d / 9.8, 0.0, 1.0))
		var pw := 1449.0 * (1.0 + 0.004 * d)
		_pic("wren_alone", 2240.0 - pw + 0.55 * (pw - 1449.0), 540.0 - pw * 0.3728, pw, Color(lit, lit, lit))
	elif hand:      # or Maro, bending down to whoever is lying there. She comes nearer as the count runs out
		var mw := 1320.0 * (1.0 + 0.006 * d)
		_pic("maro_hand", 1920.0 + h.o.x / h.k - 1320.0 - (mw - 1320.0) * 0.7 + wx, -(mw - 1320.0) * 0.35, mw)
	else: _spin("boss_broken", 1348.0 + maxf(0.0, h.o.x / h.k) + wx - d * 1.5, 536.0 + d * 1.6, 1424.0, -0.006 + d * 0.0022)
	# the count, in front of the picture and overlapping its edge (Pat, Dec 26: "smaller and over the art instead of behind it"). One place on
	# every Continue screen, just right of the two rows and centred on them, from FLY AGAIN down to the bar (Pat, Dec 27)
	_lean(str(n), COUNT_AT.x, COUNT_AT.y + 10.0 * pow(beat, 6.0), 400.0 * (1.0 + 0.06 * pow(beat, 6.0)), Color(RED if alone and not heart else INK if hand else PAPER, a), 1, 0.0 if hand else 10.0)
	h._grain(Rect2(0, 0, 9000, 1080.0 * h.k), Color(1, 1, 1, 0.05))
	_lean("CONTINUE?", 132 + (1.0 - a) * -80.0, 212, 172, Color(PAPER, a), 0, 8.0)
	h._txt(body, "Your score starts again", 132, 338, 34, Color(PAPER, a))
	h._txt(body, "from zero.", 132, 382, 34, Color(PAPER, a))
	h._txt(body, "Your best this run is kept.", 132, 426, 34, Color(PAPER, a))
	# two rows: the picked one stands large, the diamond rides to it
	var y := 626.0
	for i in 2:
		var on := clampf(1.0 - absf(row_k - i), 0.0, 1.0)
		var size := lerpf(48.0, 84.0, on)
		_lean(str(g.menus.OVER_ROWS[i]), 190, y, size, Color(PAPER, a * lerpf(0.8, 1.0, on)), 0, lerpf(5.0, 7.0, on))
		if on > 0.5 and g.over_t > 0.8: _press("Press release", 192, y + 42, Color(PAPER, on * 2.0 - 1.0))
		if i == 0: y += lerpf(108.0, 142.0, on)
	_diamond(150, 626.0 - 30.0 + row_k * 108.0, 17.0 * a, RED if alone else INK)
	h._box(190, 800, 330, 8, Color(PAPER, 0.2 * a) if alone else Color(INK, a))
	h._box(190, 800, 330.0 * clampf(left / 9.8, 0.0, 1.0), 8, Color(PAPER, a))

# ---------------------------------------------------------------- stage clear
func _results() -> void:
	var e := _io(t / 0.5)
	# a red sheet wipes over the fight. Then it draws back to the left and the light comes up on the fallen mask,
	# or it stays, and a black one comes in from the left as Wren steps up
	var pic: String = shown.get("results", "fallen")
	var fell := pic != "standing"
	var back := _io((t - 0.35) / 0.5)
	var lit := _io((t - 0.5) / 1.3)
	if fell and back > 0.0:
		h._box(-900, 0, 3900, 1080, INK)
		if pic == "floor": _floor(lit)
		else: _fallen(lit, false)
	var foot := lerpf(2900.0, 700.0, back) if fell else 2900.0
	_sheet([[-1100, 0], [foot + 200.0, 0], [foot, 1080], [-1300, 1080]], RED, (e - 1.0) * 4100.0)
	if e < 0.5: return
	if pic == "fallen" and back > 0.95: _fallen(lit, true)
	if not fell:
		_sheet([[-1100, 0], [900, 0], [700, 1080], [-1100, 1080]], INK, (_io((t - 0.1) / 0.45) - 1.0) * 1900.0)
		if t > 0.35: _standing(1.0 - _out((t - 0.35) / 0.6))
	var a := clampf((t - 0.3) / 0.2, 0.0, 1.0)
	h._grain(Rect2(0, 0, 9000, 1080.0 * h.k), Color(1, 1, 1, 0.05))
	_lean("ALL FIVE" if g.tour else "SPIRE FALLEN" if g.stage.course == null else str(g.stage.course.name), 132 + (1.0 - a) * -80.0, 200, 140, Color(PAPER, a), 0, 8.0)
	var ct: float = g.clear_t
	var y := 288.0
	for i in g.clear_rows.size():
		var r: Array = g.clear_rows[i]
		var u := clampf((ct - g.CLEAR_T0 - i * g.CLEAR_ROW_DT) / 0.15, 0.0, 1.0)
		if u > 0.0:
			var sx := (1.0 - _out(u)) * 60.0
			var parts := str(r[1]).split("   +")
			var val: String = parts[0]
			var pay: String = "+" + h.commas(int(parts[1])) if parts.size() > 1 and int(parts[1]) > 0 else ("+" + h.commas(r[2]) if r[2] > 0 else "")
			if " x " in val: val = val.get_slice(" x ", 0)
			elif val.is_valid_int(): val = h.commas(int(val))
			h._txt(body, str(r[0]).left(1) + str(r[0]).to_lower().substr(1), 120 + sx, y, 27, Color(PAPER, u * 0.9))
			h._txt(h.big, val, 548 + sx, y, 33, Color(PAPER, u), 2)
			if pay != "": h._txt(h.big, pay, 700 + sx, y, 27, Color(GOLD, u), 2)
		y += 42.0
	var tu := clampf((ct - g.CLEAR_T0 - (g.clear_rows.size() + 1) * g.CLEAR_ROW_DT) / 0.25, 0.0, 1.0)
	if tu > 0.0:
		h._txt(body, "Total", 404, 798, 27, Color(PAPER, tu))
		h._num(h.commas(int(h.shown)), 400, 890, 84, Color(PAPER, tu), 0, 5.0)
		if g.clear_best: h._txt(h.lab, "New best", 490, 798, 21, Color(GOLD, tu))
	_down("尖塔陥落", 1812 if pic == "fallen" else 950, 690 if pic == "fallen" else 66, 84, RED if fell else INK, (ct - g.CLEAR_T0 - 0.4) / 0.5)
	var gt: float = ct - g._stamp_t()
	var cx := 240.0
	var cy := 850.0
	var tot: int = g.clear_pts[0] + g.clear_pts[1] + g.clear_pts[2]
	# the ring fills in its three parts as the rows come in, then the grade lands in it
	var fill := clampf((ct - g.CLEAR_T0) / maxf(0.1, g._stamp_t() - g.CLEAR_T0), 0.0, 1.0)
	var ang := -PI / 2.0
	for i in 3:
		var full: float = PTS[i][1] / 100.0 * TAU - 0.09
		var part: float = clampf(fill * 3.0 - i, 0.0, 1.0) * g.clear_pts[i] / float(PTS[i][1])
		h.ci.draw_arc(h._at(cx, cy), 112.0 * h.k, ang + 0.045, ang + 0.045 + full, 48, Color(INK, 0.45 * a) if fell else Color(PAPER, 0.17 * a), 22.0 * h.k, true)
		if part > 0.0: h.ci.draw_arc(h._at(cx, cy), 112.0 * h.k, ang + 0.045, ang + 0.045 + full * part, 48, Color(PAPER, a), 22.0 * h.k, true)
		ang += PTS[i][1] / 100.0 * TAU
		if fill * 3.0 > i:
			var px := 404.0 + i * 100.0
			var pw: float = h._num(str(g.clear_pts[i]), px, 960, 44, PAPER)
			h._txt(h.big, "/%d" % PTS[i][1], px + pw + 2, 960, 23, PAPER)
			h._txt(h.lab, PTS[i][0], px, 986, 15, PAPER)
	if g.clear_grade != "" and gt >= 0.0:
		var gu := clampf(gt / 0.2, 0.0, 1.0)
		var fs := 176.0 * (1.0 + pow(1.0 - gu, 2.0) * 1.7)
		var ru := clampf(gt / 0.6, 0.0, 1.0)
		if ru < 1.0: h.ci.draw_arc(h._at(cx, cy), (126.0 + 200.0 * _out(ru)) * h.k, 0, TAU, 64, Color(PAPER, 1.0 - ru), 16.0 * (1.0 - ru) * h.k, true)
		_lean(g.clear_grade, cx - 8, cy + fs * 0.43, fs, Color(PAPER, gu), 1, 9.0)
	if ct > g._clear_ready(): _press("Press release", 120, 1040, PAPER)

# ---------------------------------------------------------------- the story talk: Wren is already on the right, Maro comes up on the left
func _hear(w: String, dt: float) -> void:
	var on: bool = g.radio != null and w == "" and not g.radio.on() and not g.radio.cur.is_empty()
	var now_on := str(g.radio.cur[0]) if on else ""
	for v in voice:
		voice[v] = move_toward(voice[v], 1.0 if now_on == v else 0.0, dt / 0.16)
		if now_on == v: heard[v] = str(g.radio.cur[1])
	var hers: bool = now_on == "maro" or on and (maro_up > 0.0 and now_on == "wren" or g.radio.lines.any(func(q): return q[0] == "maro"))
	maro_up = move_toward(maro_up, 1.0 if hers else 0.0, dt / 0.3)

# a strip along the foot of a side panel, its name tag against the field. No bullet ever crosses it
func _voice(field: Rect2) -> void:
	var l: float = (field.position.x - h.o.x) / h.k
	var r: float = (field.end.x - h.o.x) / h.k
	var w: float = l + h.o.x / h.k
	if maro_up > 0.0 and shout <= 0.0:
		var pw := 430.0
		var lit := lerpf(0.5, 1.0, voice.maro)
		_pic("new_maro_full", l - w * 0.5 - pw * 0.62, 1090.0 - 350.0 * _out(maro_up), pw, Color(lit, lit, lit))
	for v in voice:
		var e := _out(voice[v])
		if e <= 0.0: continue
		var her: bool = v == "maro"
		var d := -1.0 if her else 1.0                  # away from the field
		var x0: float = l if her else r
		var off: float = (1.0 - e) * (w + 20.0) * d
		var tag: float = h._w(h.big, v.to_upper(), 46) + 40.0
		h._poly([[x0 + off, 978], [x0 + d * (w + 20.0) + off, 990], [x0 + d * (w + 20.0) + off, 1090], [x0 + off, 1090]], PAPER if her else INK)
		h._poly([[x0 + off, 978], [x0 + d * tag + off, 978], [x0 + d * tag + off, 1090], [x0 + off, 1090]], RED)
		h._txt(h.big, v.to_upper(), x0 + d * tag * 0.5 + off, 1048, 46, PAPER, 1)
		var rows: PackedStringArray = [heard[v]]
		if h._w(body, heard[v], 38) > w - tag - 60.0: rows = g.radio._two(heard[v])
		for i in rows.size():
			h._txt(body, rows[i], x0 + d * (tag + 26.0) + off, 1044.0 if rows.size() == 1 else 1024.0 + i * 40.0, 38 if rows.size() == 1 else 36, INK if her else PAPER, 2 if her else 0)

func _talk(field: Rect2) -> void:
	var l: float = (field.position.x - h.o.x) / h.k
	var r: float = (field.end.x - h.o.x) / h.k
	var e := _out(maro_in)
	var mood := false
	if at == "talk" and g.story.active():
		var ln: Array = g.story.lines[g.story.i]
		mood = ln.size() > 2 and ln[2] == 1
	var lit := 1.0 if who == "maro" else 0.42
	var shake := sin(who_t * 53.0) * 2.2 if mood and who == "maro" else 0.0
	# frightened for him, she comes in close; that drawing is cut at its left side, so it stands at the window's edge
	if mood and who == "maro": _pic("new_maro_afraid", -h.o.x / h.k - 4.0 + shake, 1080.0 - 520.0 * e, 384)
	else: _pic("new_maro_full", l - 834.0 + shake, 1090.0 - 478.0 * e, 612, Color(lit, lit, lit, 1.0))
	if at != "talk" or not g.story.active(): return
	var y := 846.0 + (1.0 - _out(t / 0.3)) * 240.0
	h._poly([[l, y + 26], [r, y - 6], [r, 1090], [l, 1090]], INK)
	h._poly([[l, y + 36], [r, y + 4], [r, 1090], [l, 1090]], PAPER.darkened(0.12))
	var nm := "MARO" if who == "maro" else "WREN"
	var nk := _out(who_t / 0.18)
	var nw: float = h._w(h.big, nm, 46) + 44.0
	var nx: float = l if who == "maro" else r - nw
	var dir := -1.0 if who == "maro" else 1.0
	h._poly([[nx + dir * (1.0 - nk) * nw, y - 10], [nx + nw + dir * (1.0 - nk) * nw, y - 10], [nx + nw + dir * (1.0 - nk) * nw, y + 54], [nx + dir * (1.0 - nk) * nw, y + 54]], RED)
	h._txt(h.big, nm, nx + 22 + dir * (1.0 - nk) * nw, y + 41, 46, PAPER)
	# the line, typed on, wrapped once for its whole length so words never jump
	var s: String = g.story.lines[g.story.i][1]
	var shown := int(g.story.n)
	var line := ""
	var ly := y + 98.0
	var used := 0
	var fits := []
	for w in s.split(" "):
		if line != "" and h._w(body, line + " " + w, 31) > r - l - 64.0:
			fits.append(line)
			line = w
		else: line = w if line == "" else line + " " + w
	fits.append(line)
	for f in fits:
		h._txt(body, f.left(clampi(shown - used, 0, f.length())), l + 32, ly, 31, INK)
		used += f.length() + 1
		ly += 37.0
	h._txt(h.lab, "Release: next", l + 32, 1064, 15, Color(INK, 0.62))
	h._txt(h.lab, "Esc: skip", r - 32, 1064, 15, Color(INK, 0.62), 2)
