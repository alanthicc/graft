extends RefCounted
# Pause, continue, stage clear and the story talk in the red, paper and black look (Pat, Dec 23 and 24), drawn over the
# whole window by cabinet.gd in place of the old ones inside the playfield. They only read the game's state: every key and
# every rule stays where it was. In a tall window, and with --oldmenus, the old ones draw as before.
# Layout units are the prototype's 1920 x 1080; the sheets run past the edges, so wider windows are filled too.

const RED := Color(0.784, 0.086, 0.114)
const PAPER := Color(0.918, 0.886, 0.839)
const INK := Color(0.039, 0.027, 0.035)
const GOLD := Color(1.0, 0.839, 0.4)
const SAY := {"GO ON": "Back to the fight", "TAKE A NOTE": "Write down what you saw", "BOUNTIES": "Your five goals", "OPTIONS": "Sound, rumble, flashes",
	"MAIN MENU": "Ends this run", "QUIT": "Closes the game"}
const PTS := [["Grafts", 35], ["Chain", 30], ["Survival", 35]]

var g
var h                                   # hud.gd: its fonts and drawing helpers
var jp: Font = load("res://art/ui/front/dela_menus.ttf")
var body: Font = load("res://art/ui/chakra_petch.ttf")
var art := {}
var at := ""
var t := 0.0                            # since this screen came up
var row_k := 0.0                        # the pause token's own place, sliding after the picked row
var maro_in := 0.0
var who := ""
var who_t := 0.0

func _init(game) -> void:
	g = game
	h = g.hud
	for n in ["ink_scream", "ink_mask", "cov_wren4", "cov_maro", "cov_wren_full"]: art[n] = load("res://art/ui/front/%s.webp" % n)

func which() -> String:
	if not h.wide or g.menus == null or g.menus.view != "": return ""
	if g.paused: return "pause"
	if g.over_t >= 0.0: return "continue"
	if g.clear_t >= 1.0: return "results"
	if g.story != null and g.story.active(): return "talk"
	return ""

func step(dt: float) -> void:
	var w := which()
	if w != at:
		at = w
		t = 0.0
		row_k = g.menus.row if g.menus != null else 0.0
	t += dt
	var sp: String = g.story.lines[g.story.i][0] if w == "talk" else ""
	if sp != who:
		who = sp
		who_t = 0.0
	who_t += dt
	maro_in = move_toward(maro_in, 1.0 if w == "talk" else 0.0, dt / 0.35)
	if w == "pause": row_k = lerpf(row_k, float(g.menus.row), 1.0 - exp(-dt * 20.0))

static func _io(u: float) -> float:
	u = clampf(u, 0.0, 1.0)
	return 8.0 * u * u * u * u if u < 0.5 else 1.0 - pow(-2.0 * u + 2.0, 4.0) / 2.0

static func _out(u: float) -> float: return 1.0 - pow(1.0 - clampf(u, 0.0, 1.0), 3.0)

func draw(node: CanvasItem, win: Vector2, field: Rect2) -> void:
	if at == "" and maro_in <= 0.0: return
	h.ci = node
	h.k = win.y / 1080.0
	h.o = Vector2((win.x - 1920.0 * h.k) / 2.0, 0)
	match at:
		"pause": _pause(field)
		"continue": _continue()
		"results": _results()
	if at == "talk" or at == "" and maro_in > 0.0: _talk(field)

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
	h.ci.draw_texture_rect(tx, Rect2(h._at(x, y), Vector2(w, w * tx.get_height() / tx.get_width()) * h.k), false, c)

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
	_sheet([[1440, 0], [2900, 0], [2900, 1080], [1270, 1080]], RED, (1.0 - _io((t - 0.06) / 0.42)) * 900.0)
	h._grain(Rect2(0, 0, field.position.x, 1080.0 * h.k), Color(1, 1, 1, 0.05 * e))
	h._grain(Rect2(field.end.x, 0, field.position.x + 2.0, 1080.0 * h.k), Color(1, 1, 1, 0.05 * e))
	var a := clampf((t - 0.16) / 0.2, 0.0, 1.0)
	var s := (1.0 - _out((t - 0.16) / 0.3)) * -70.0
	_lean("PAUSED", 132 + s, 212, 160, Color(PAPER, a))
	# the rail, and its token riding to the picked row
	var pts := PackedVector2Array()
	for i in 33:
		var u := i / 32.0
		pts.append(h._at(_rail(u), 268 + 640 * u))
	h.ci.draw_polyline(pts, Color(RED, a), 3.5 * h.k, true)
	var rows: Array = g.menus.PAUSE_ROWS
	for i in rows.size():
		var near := clampf(1.0 - absf(row_k - i), 0.0, 1.0)
		var y := 372.0 + i * 96.0 + 26.0 * clampf(i - row_k, 0.0, 1.0)
		var ra := clampf((t - 0.2 - i * 0.035) / 0.18, 0.0, 1.0)
		var x := _rail((y - 288.0) / 640.0) + 44.0 + 34.0 * near - (1.0 - _out(ra)) * 60.0
		var w := _lean(rows[i], x, y, 62.0 + 16.0 * near, Color(PAPER.lerp(Color.WHITE, near * 0.5), ra * lerpf(0.66, 1.0, near)))
		if near > 0.0:
			# the picked name is cut through, like the title's own letters
			var cy := y - 36.0
			h.ci.draw_line(h._at(x - 10, cy + 9), h._at(x - 10 + (w + 34) * near, cy - 9), INK, 5.0 * h.k, true)
			h._txt(h.lab, SAY.get(rows[i], ""), x, y + 32, 19, Color(PAPER, near * ra))
	var ty := 372.0 + row_k * 96.0 - 24.0
	var tc: Vector2 = h._at(_rail((ty + 24.0 - 288.0) / 640.0), ty)
	var d: float = 17.0 * h.k * _out((t - 0.2) / 0.3)
	if d > 0.5: h.ci.draw_colored_polygon(PackedVector2Array([tc + Vector2(0, -d * 1.25), tc + Vector2(d, 0), tc + Vector2(0, d * 1.25), tc + Vector2(-d, 0)]), RED)
	var b := clampf((t - 0.3) / 0.25, 0.0, 1.0)
	var facts := [[h.commas(g.score), "score"], [str(g.weapons.gun().name), "gun"], ["%d of 5" % g.menus.bounties.stars(), "bounties"]]
	for i in facts.size():
		var fx := 1482.0 - i * 14.0 + (1.0 - b) * 50.0
		h._txt(h.big, facts[i][0], fx, 392 + i * 138, 68, Color(PAPER, b))
		h._txt(h.lab, facts[i][1], fx, 428 + i * 138, 21, Color(PAPER, b))
	_down("一時停止", 1770, 640, 92, INK, (t - 0.25) / 0.35)

func _rail(u: float) -> float: return 116.0 + 44.0 * pow(absf(u - 0.5) * 2.0, 2.0)

# ---------------------------------------------------------------- continue: nine seconds, counted in the mouth
func _continue() -> void:
	var e := _io(t / 0.45)
	_sheet([[-900, 0], [2900, 0], [2900, 1080], [-1100, 1080]], RED, (e - 1.0) * 3900.0)
	if e < 0.6: return
	var a := clampf((t - 0.28) / 0.15, 0.0, 1.0)
	var left := maxf(0.0, 9.8 - g.over_t)
	var n := maxi(0, 9 - int(g.over_t))
	var beat: float = 1.0 - fmod(maxf(0.0, g.over_t), 1.0)       # 1 as each number lands
	var near := 1.0 + 0.03 * (1.0 - left / 9.8)                    # it leans in as the time runs out
	_pic("ink_scream", 285 - 1250 * (near - 1.0), -50 - 560 * (near - 1.0), 2500 * near, Color(1, 1, 1, a))
	var fs := 236.0 * (1.0 + 0.22 * pow(beat, 6.0))
	_lean(str(n), 890, 716 + fs * 0.43, fs, Color(PAPER, a), 1)
	var wx := (1.0 - _out((t - 0.3) / 0.35)) * 700.0
	_pic("cov_wren4", 1130 + wx, 66, 840)
	h._grain(Rect2(0, 0, 9000, 1080.0 * h.k), Color(1, 1, 1, 0.05))
	_lean("CONTINUE?", 132 + (1.0 - a) * -80.0, 212, 172, Color(PAPER, a), 0, 8.0)
	h._txt(body, "Your score starts again", 132, 338, 34, Color(PAPER, a))
	h._txt(body, "from zero.", 132, 382, 34, Color(PAPER, a))
	h._txt(body, "Your best this run is kept.", 132, 426, 34, Color(PAPER, a))
	if g.over_t > 0.8:
		_lean("FLY AGAIN", 190, 632, 84, PAPER, 0, 7.0)
		_press("Press release", 192, 676, PAPER)
	_lean("OR LET IT END", 190, 774, 46, Color(PAPER, 0.85 * a), 0, 5.0)
	h._box(190, 800, 330, 8, Color(INK, a))
	h._box(190, 800, 330.0 * clampf(left / 9.8, 0.0, 1.0), 8, Color(PAPER, a))

# ---------------------------------------------------------------- stage clear
func _results() -> void:
	var e := _io(t / 0.5)
	_sheet([[-900, 0], [2900, 0], [2900, 1080], [-1100, 1080]], RED, (e - 1.0) * 3900.0)
	if e < 0.5: return
	var a := clampf((t - 0.3) / 0.2, 0.0, 1.0)
	_sheet([[1130, 0], [2900, 0], [2900, 1080], [930, 1080]], INK, (1.0 - _io((t - 0.2) / 0.45)) * 1100.0)
	_pic("ink_mask", 400, -40, 880, Color(1, 1, 1, a))
	_pic("cov_wren_full", 570 - (1.0 - _out((t - 0.35) / 0.4)) * 500.0, 250, 440, Color(1, 1, 1, a))
	h._grain(Rect2(0, 0, 9000, 1080.0 * h.k), Color(1, 1, 1, 0.05))
	_lean("SPIRE FALLEN", 132 + (1.0 - a) * -80.0, 212, 156, Color(PAPER, a), 0, 8.0)
	var ct: float = g.clear_t
	var y := 146.0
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
			h._txt(body, str(r[0]).left(1) + str(r[0]).to_lower().substr(1), 1210 + sx, y, 32, Color(PAPER, u * 0.9))
			h._txt(h.big, val, 1650 + sx, y, 38, Color(PAPER, u), 2)
			if pay != "": h._txt(h.big, pay, 1806 + sx, y, 30, Color(GOLD, u), 2)
		y += 56.0
	var tu := clampf((ct - g.CLEAR_T0 - (g.clear_rows.size() + 1) * g.CLEAR_ROW_DT) / 0.25, 0.0, 1.0)
	if tu > 0.0:
		h._txt(body, "Total", 1210, 826, 32, Color(PAPER, tu))
		var tw: float = h._num(h.commas(int(h.shown)), 1776, 836, 104, Color(PAPER, tu), 2)
		if g.clear_best: h._txt(h.lab, "New best", 1776, 880, 24, Color(GOLD, tu), 2)
	_down("尖塔陥落", 1802, 700, 84, RED, (ct - g.CLEAR_T0 - 0.4) / 0.5)
	var gt: float = ct - g._stamp_t()
	var cx := 340.0
	var cy := 556.0
	var tot: int = g.clear_pts[0] + g.clear_pts[1] + g.clear_pts[2]
	# the ring fills in its three parts as the rows come in, then the grade lands in it
	var fill := clampf((ct - g.CLEAR_T0) / maxf(0.1, g._stamp_t() - g.CLEAR_T0), 0.0, 1.0)
	var ang := -PI / 2.0
	for i in 3:
		var full: float = PTS[i][1] / 100.0 * TAU - 0.09
		var part: float = clampf(fill * 3.0 - i, 0.0, 1.0) * g.clear_pts[i] / float(PTS[i][1])
		h.ci.draw_arc(h._at(cx, cy), 186.0 * h.k, ang + 0.045, ang + 0.045 + full, 48, Color(INK, 0.45 * a), 34.0 * h.k, true)
		if part > 0.0: h.ci.draw_arc(h._at(cx, cy), 186.0 * h.k, ang + 0.045, ang + 0.045 + full * part, 48, Color(PAPER, a), 34.0 * h.k, true)
		ang += PTS[i][1] / 100.0 * TAU
		if fill * 3.0 > i:
			var px := 120.0 + i * 148.0
			var pw: float = h._num(str(g.clear_pts[i]), px, 878, 60, PAPER)
			h._txt(h.big, "/%d" % PTS[i][1], px + pw + 2, 878, 32, PAPER)
			h._txt(h.lab, PTS[i][0], px, 910, 18, PAPER)
	if g.clear_grade != "" and gt >= 0.0:
		var gu := clampf(gt / 0.2, 0.0, 1.0)
		var fs := 290.0 * (1.0 + pow(1.0 - gu, 2.0) * 1.7)
		var ru := clampf(gt / 0.6, 0.0, 1.0)
		if ru < 1.0: h.ci.draw_arc(h._at(cx, cy), (210.0 + 240.0 * _out(ru)) * h.k, 0, TAU, 64, Color(PAPER, 1.0 - ru), 16.0 * (1.0 - ru) * h.k, true)
		_lean(g.clear_grade, cx - 14, cy + fs * 0.43, fs, Color(PAPER, gu), 1, 9.0)
	if ct > g._clear_ready(): _press("Press release", 120, 1000, PAPER)

# ---------------------------------------------------------------- the story talk: Wren is already on the right, Maro comes up on the left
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
	_pic("cov_maro", l - 640.0 + shake, 1080.0 - 478.0 * e, 350, Color(lit, lit, lit, 1.0))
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
