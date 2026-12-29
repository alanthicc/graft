extends RefCounted
# The in-game display (Pat, Dec 23: the red, white and black look of the menu prototype, brought in game).
# Two layouts, one language: Anton numbers, Krona One labels, flat red #c8161d, paper and black.
#   wide   the window has room beside the playfield (scripts/cabinet.gd): the run's numbers move off the fight on to two
#          side panels drawn at the window's own resolution, and Wren rides on the right one. Only the boss stays in play.
#   tall   everything sits in the playfield, edged in black.
# What sits in the playfield is drawn over the hulls and UNDER the ship, the lasers and every bullet, so it never hides
# a threat, and it fades when the ship flies up beside it. --oldhud brings the old display back.

const RED := Color(0.784, 0.086, 0.114)
const PAPER := Color(0.918, 0.886, 0.839)
const INK := Color(0.039, 0.027, 0.035)
const GOLD := Color(1.0, 0.839, 0.4)
const PINK := Color(0.941, 0.314, 0.561)
const PINK_L := Color(1.0, 0.612, 0.776)
const RING_AT := [78.0, 132.0, 188.0]
const NEXT := [4, 18, 30]

var g
var big: Font = load("res://art/ui/anton.ttf")
var lab: Font = load("res://art/ui/krona.ttf")
var jp: Font = load("res://art/ui/dela.ttf")
var ship: Texture2D = load("res://art/ui/hunter_mark.png")      # the Hunter from above, flat
var pit: Texture2D = load("res://art/ui/front/wren_cockpit.webp")                 # Wren in his seat
var pit_lit: Texture2D = load("res://art/ui/front/wren_cockpit_screens.webp")     # only the screens round him, lit up
# his other faces: the same picture round the head only. The crack in the glass belongs to a lost ship
var faces := {"grit": load("res://art/ui/front/wren_cockpit_grit.webp"), "hit": load("res://art/ui/front/wren_cockpit_hit.webp"), "after_hit": load("res://art/ui/front/wren_cockpit_after_hit.webp"),
	"fever": load("res://art/ui/front/wren_cockpit_fever.webp"), "after": load("res://art/ui/front/wren_cockpit_after.webp")}
const FACE_AT := Vector2(360, 160)      # where that part sits in the picture
var face := ""                          # "" is the calm one
var face_was := ""
var face_t := 9.0
var spent := 0.0                        # he lets go: after a boss, or a big fever thrown
var lost_t := 9.0                       # since a ship was lost
var _hot := false
var _duel := false
var lean := 0.0                         # how far the turn pushes him, -1..1
var _px := 0.0
var grain: Texture2D = load("res://art/ui/grain.png")
var wide := false                       # set by cabinet.gd: the side panels are up
var show := 0.0                         # the panels' slide, 0 away to 1 in
var shown := 0.0                        # the score as it rolls up
var grit_t := 0.0
var hit_t := 0.0
var chain_k := 0.0                      # the chain number's punch when it climbs
var mult_k := 0.0
var top_a := 1.0                        # tall: how solid the top and bottom rows are
var low_a := 1.0
var atk_t := 9.0
var tt := 0.0
var heat_l := 0.0                       # the fever as it was a moment ago: a big throw leaves it hanging, then it falls away
var fv := 10.0                          # the fever's number in tenths, as it rolls after the real one
var fv_ph := 0.0                        # 0..1 through one heartbeat; the beat quickens with the fever
var fv_flat := 0.0                      # after a big throw the line lies flat for a moment
var fv_was := 0.0
var fv_line := PackedFloat32Array()     # the heartbeat line, oldest first, one sample every 60th
var fv_due := 0.0
var fv_up := 0.0                        # 1 as the fever crosses into the next whole number, then fading
var bar_l := 1.0                        # the boss's health, the same way
var boss_in := 0.0                      # the boss's name and bar arriving
var score_k := 0.0
var pay                                 # the throw being paid out (game.gd fv_live), for the slip over the score
var slip := 0.0
var slip_t := 9.0
var _score := 0.0
var drop_n := 0                         # a lost chain falls off its band
var drop_t := 9.0
var ship_t := 9.0                       # a lost ship breaks off the row
var ship_in := 9.0                      # a new one flies in
var grit_a := 0.0
var seat := {}                          # plates on the diagram: slot -> seconds since it locked in
var off := []                           # plates thrown: [ring, slot, seconds]
var _chain := 0
var _lives := 0
var _tier := 0
var _atk := ""

# where drawing goes: a canvas item, an origin and a scale (type is set at its real pixel size, so it stays sharp)
var ci: CanvasItem
var o := Vector2.ZERO
var k := 1.0

func _init(game) -> void:
	g = game

func playing() -> bool:
	return g.mode == "play" or g.mode == "bot"

func step(dt: float) -> void:
	var up: bool = playing() and (g.menus == null or g.menus.view == "" or g.paused)
	show = move_toward(show, 1.0 if up else 0.0, dt / 0.55)
	if absf(g.score - shown) < 6.0 or g.score < shown: shown = g.score
	else: shown += (g.score - shown) * minf(1.0, dt * 11.0)
	if g.paused: return
	tt += dt
	grit_t = maxf(0.0, grit_t - dt)
	heat_l = maxf(g.heat, heat_l - dt * (0.12 if heat_l - g.heat < 0.02 else 0.75))
	_step_plates(dt)
	_step_score(dt)
	_step_fever(dt)
	_step_face(dt, g.boss != null and not g.boss.gone and not g.boss.d.get("bare", false))
	var fighting: bool = g.boss != null and not g.boss.gone and not g.boss.d.get("bare", false)
	boss_in = move_toward(boss_in, 1.0, dt / 0.6) if fighting else 0.0
	var bar: float = g.boss.d.get("bar", 0.0) if fighting else 1.0
	bar_l = maxf(bar, bar_l - dt * 0.10) if fighting and bar_l - bar < 0.6 else bar
	drop_t += dt
	ship_t += dt
	ship_in += dt
	grit_a = move_toward(grit_a, 1.0 if grit_t > 0.0 or not g.alive else 0.0, dt / 0.09)
	hit_t = maxf(0.0, hit_t - dt)
	lean = lerpf(lean, clampf((g.pos.x - _px) / maxf(dt, 0.001) / 420.0, -1.0, 1.0), minf(1.0, dt * 5.0))
	_px = g.pos.x
	chain_k = maxf(0.0, chain_k - dt / 0.28)
	mult_k = maxf(0.0, mult_k - dt / 0.28)
	atk_t += dt
	if g.chain > _chain: chain_k = 1.0
	if g.chain < _chain and g.chain == 0 and playing() and not g.fever_on:      # under the one rule every throw starts it again, and nothing is lost
		drop_n = _chain
		drop_t = 0.0
	_chain = g.chain
	if g.lives < _lives:
		hit_t = 0.5
		lost_t = 0.0
		grit_t = 2.4
		ship_t = 0.0
	elif g.lives > _lives and playing(): ship_in = 0.0
	_lives = g.lives
	var ti: int = g.weapons.tier()
	if ti > _tier: mult_k = 1.0
	_tier = ti
	if g.plate_count() >= 30 or g.heat > 0.66: grit_t = maxf(grit_t, 1.0)
	var nm: String = str(g.atk.name) if not g.atk.is_empty() else ""
	if nm != _atk:
		_atk = nm
		atk_t = 0.0
	top_a = move_toward(top_a, 0.3 if g.pos.y < 118.0 else 1.0, dt * 4.0)
	low_a = move_toward(low_a, 0.25 if g.pos.y > g.H - 62.0 else 1.0, dt * 4.0)

# what locked in and what left since the last frame
func _step_plates(dt: float) -> void:
	for q in off: q[2] += dt
	off = off.filter(func(q): return q[2] < 0.5)
	for ri in 3:
		for si in g.RING_N[ri]:
			var pl = g.rings[ri][si]
			var on: bool = pl != null and pl.fly <= 0.0
			var key: int = ri * 100 + si
			if on: seat[key] = seat.get(key, -dt) + dt
			elif seat.has(key):
				seat.erase(key)
				if off.size() < 40: off.append([ri, si, 0.0])

# which face he has, most urgent first
func _step_face(dt: float, fighting: bool) -> void:
	lost_t += dt
	face_t += dt
	spent = maxf(0.0, spent - dt)
	var hot: bool = fv >= (36.0 if _hot else 40.0)
	if _hot and not hot and fv < 20.0: spent = 2.2
	elif _duel and not fighting and g.alive: spent = 4.0
	_hot = hot
	_duel = fighting
	var want := ""
	if not g.alive or lost_t < 0.9: want = "hit"
	elif lost_t < 3.4: want = "after_hit"
	elif hot: want = "grit"      # at full Fever he keeps his teeth set; the Graft shows as a red pulse on him, not a shocked face (Pat, Dec 27)
	elif spent > 0.0: want = "after"
	elif g.plate_count() >= 30 or fv >= (26.0 if face == "grit" else 30.0): want = "grit"
	if want != face and (face_t > 0.35 or want == "hit"):      # never a flutter
		face_was = face
		face = want
		face_t = 0.0

func _step_score(dt: float) -> void:
	var up: float = g.score - _score
	_score = g.score
	score_k = maxf(0.0, score_k - dt / 0.3)
	if up >= maxf(8000.0, g.score * 0.01) and score_k < 0.3: score_k = 1.0
	slip_t += dt
	for h in g.fv_live:
		if h.paid < 20000: continue
		if not is_same(h, pay):
			pay = h
			slip_t = 0.0
		if is_same(h, pay):
			slip = h.get("shown", 0.0)
			slip_t = minf(slip_t, 0.6)      # it stands while it counts
	if pay != null and pay.left <= 0: slip = pay.paid

static func commas(n: int) -> String:
	var s := str(absi(n))
	var out := ""
	while s.length() > 3:
		out = "," + s.right(3) + out
		s = s.left(-3)
	return ("-" if n < 0 else "") + s + out

# ---------------------------------------------------------------- drawing helpers, all in the layout's own units
func _at(x: float, y: float) -> Vector2: return o + Vector2(x, y) * k

func _box(x: float, y: float, w: float, h: float, c: Color) -> void:
	ci.draw_rect(Rect2(_at(x, y), Vector2(w, h) * k), c)

func _poly(p: Array, c: Color) -> void:
	var v := PackedVector2Array()
	for q in p: v.append(_at(q[0], q[1]))
	ci.draw_colored_polygon(v, c)

func _w(f: Font, s: String, size: float) -> float:
	return f.get_string_size(s, HORIZONTAL_ALIGNMENT_LEFT, -1, maxi(1, roundi(size * k))).x / k

# al: 0 from x on, 1 centred on x, 2 ending at x. edge: a black outline that many units wide
func _txt(f: Font, s: String, x: float, y: float, size: float, c: Color, al := 0, edge := 0.0) -> void:
	var sz := maxi(1, roundi(size * k))
	var p := _at(x, y)
	if al > 0: p.x -= f.get_string_size(s, HORIZONTAL_ALIGNMENT_LEFT, -1, sz).x * (0.5 if al == 1 else 1.0)
	p = p.round()
	if edge > 0.0: ci.draw_string_outline(f, p, s, HORIZONTAL_ALIGNMENT_LEFT, -1, sz, maxi(1, roundi(edge * 2.0 * k)), Color(INK, c.a))
	ci.draw_string(f, p, s, HORIZONTAL_ALIGNMENT_LEFT, -1, sz, c)

# numbers that change every frame: every digit in the same width, so the row never shivers
func _num(s: String, x: float, y: float, size: float, c: Color, al := 0, edge := 0.0) -> float:
	var d := _w(big, "0", size)
	var w := 0.0
	for ch in s: w += d if ch.is_valid_int() else _w(big, ch, size)
	var q := x - (w if al == 2 else (w / 2.0 if al == 1 else 0.0))
	for pas in (2 if edge > 0.0 else 1):
		var at := q
		var sz := maxi(1, roundi(size * k))
		for ch in s:
			var cw := d if ch.is_valid_int() else _w(big, ch, size)
			var p := _at(at + (cw - _w(big, ch, size)) / 2.0, y).round()
			if edge > 0.0 and pas == 0: ci.draw_string_outline(big, p, ch, HORIZONTAL_ALIGNMENT_LEFT, -1, sz, maxi(1, roundi(edge * 2.0 * k)), Color(INK, c.a))
			else: ci.draw_string(big, p, ch, HORIZONTAL_ALIGNMENT_LEFT, -1, sz, c)
			at += cw
	return w

func _ships(x: float, y: float, s: float, n: int, c: Color, edge: Color, live := true) -> void:
	var wh := Vector2(39.0, 39.0 * ship.get_height() / ship.get_width()) * s
	var gap := 45.0 * s
	if live and ship_t < 0.7 and n < 5:
		# the lost one: cut in two along the covers' slant, the halves sliding apart
		var u := ship_t / 0.7
		var ax := x + n * gap
		for half in 2:
			var v := PackedVector2Array()
			var uv := PackedVector2Array()
			for q in ([[0, 0], [1, 0], [1, 0.4], [0, 0.65]] if half == 0 else [[0, 0.65], [1, 0.4], [1, 1], [0, 1]]):
				uv.append(Vector2(q[0], q[1]))
				v.append(_at(ax + q[0] * wh.x + (1.0 if half == 0 else -1.0) * 13.0 * u, y + q[1] * wh.y + (u * u * 26.0 if half == 1 else -u * 5.0) * s))
			ci.draw_colored_polygon(v, Color(RED, 1.0 - u * u), uv, ship)
	for i in mini(n, 5):
		if live and i == n - 1 and ship_in < 0.35: y += pow(1.0 - ship_in / 0.35, 2.0) * 90.0
		if edge.a > 0.0:
			for d in 8: ci.draw_texture_rect(ship, Rect2(_at(x + i * gap, y) + Vector2.from_angle(d * PI / 4.0) * 3.0 * k, wh * k), false, edge)
		ci.draw_texture_rect(ship, Rect2(_at(x + i * gap, y), wh * k), false, c)
	if n > 5: _num("×%d" % n, x + 5 * gap + 6.0, y + 34.0 * s, 34.0 * s, c)

# slanted cells, in thirds: the fever's climb. The last lit one is the hot edge
func _cells(x: float, y: float, w: float, h: float, n: int, frac: float, on: Color, dark: Color, tip: Color, was := 0.0, ghost := Color.WHITE) -> void:
	var gap := 4.0
	var third := 12.0
	var cw := (w - third * 2.0 - gap * (n - 1)) / n
	var lit := roundi(clampf(frac, 0.0, 1.0) * n)
	var old := roundi(clampf(was, 0.0, 1.0) * n)
	var at := x
	for i in n:
		if i > 0 and i % (n / 3) == 0: at += third
		var sl := h * 0.2
		_poly([[at + sl, y], [at + cw + sl, y], [at + cw - sl * 0.2, y + h], [at - sl * 0.2, y + h]], (tip if i == lit - 1 else on) if i < lit else (ghost if i < old else dark))
		at += cw + gap

# The fever's corner (Pat, Dec 26): the number rolls up in tenths and throbs with a heartbeat that quickens as it climbs; from ×4 on it
# doubles, blurs and flickers, critical and hard to read. The bar is now the line of that heartbeat.
const FV_N := 163
func _fever_v() -> float:      # the Dare is in the number: it climbs past x6 while you hold, MAX at the top (Pat, Dec 28)
	return (g.fever_base() if g.FV.dare_release > 0.0 else g.fever_mult()) if g.fever_on else g.heat_score()
func _fever_rise() -> float: return clampf((fv - 10.0) / 50.0, 0.0, 1.0)
func _critical() -> float: return smoothstep(37.5, 52.0, fv)
# THE DARE (finisher, Dec 28): how far it has climbed, 0 to 1 (0 unless --fv=preset:dare). Its one picture is gold on the outer ring:
# 3 of its 18 plates for each step, so a red that takes 3 plates and a step takes the gold you see go
func _dare_k() -> float: return clampf(g.dare / maxf(1.0, float(g.FV.dare_max)), 0.0, 1.0) if g.FV.dare > 0.0 else 0.0
func _gilt(i: int) -> float:      # i: 0..17 round the outer ring. 1 = gold, between = the step still climbing
	if g.FV.dare <= 0.0 or g.dare <= 0.0 or float(g.FV.get("dare_gold", 0.0)) <= 0.0: return 0.0      # Pat, Dec 28: no gold plates ("a new confusing layer")
	var each: float = 18.0 / maxf(1.0, float(g.FV.dare_max))
	return clampf(g.dare * each - i, 0.0, 1.0)
func _dare_top() -> bool: return g.fever_on and g.FV.dare > 0.0 and g.dare >= float(g.FV.dare_max) - 0.001
func _beat(p: float) -> float: return exp(-p * 7.0) + (0.55 * exp(-(p - 0.27) * 7.0) if p > 0.27 else 0.0)

func _step_fever(dt: float) -> void:
	var to: float = roundf(_fever_v() * 10.0)
	var before := floorf(fv / 10.0)
	fv = move_toward(fv, to, dt * maxf(9.0, absf(to - fv) * 7.0))
	fv_up = 1.0 if floorf(fv / 10.0) > before else maxf(0.0, fv_up - dt * 1.8)
	if fv_was - g.heat > 0.15: fv_flat = 0.8
	fv_was = g.heat
	fv_flat = maxf(0.0, fv_flat - dt)
	var rate := (1.05 + 1.95 * _fever_rise()) * (1.0 + _dare_k())
	var tall := 0.28 + 0.72 * _fever_rise()
	fv_due += dt
	while fv_due >= 1.0 / 60.0:
		fv_due -= 1.0 / 60.0
		fv_ph = fposmod(fv_ph + rate / 60.0, 1.0)
		var q := fv_ph / rate                      # seconds into this beat: the spike keeps its width however fast the heart goes
		var up := -0.2 if q < 0.03 else (1.0 if q < 0.065 else (-0.42 if q < 0.1 else (0.2 * sin(PI * (q - 0.17) / 0.1) if q > 0.17 and q < 0.27 else 0.0)))
		fv_line.append(0.0 if fv_flat > 0.0 or not playing() else up * tall)
	if fv_line.size() > FV_N: fv_line = fv_line.slice(fv_line.size() - FV_N)

# one setting of the number, its right edge at x
func _reading(x: float, y: float, size: float, c: Color, edge := 0.0) -> float:
	var d := _w(big, "0", size)
	var dot := _w(big, ".", size)
	var ones := fposmod(fv, 10.0)
	var tens := floorf(fv / 10.0) + maxf(0.0, ones - 9.0)
	_roll(tens, x - d * 1.5 - dot, y, size, c, edge)
	_glyph(".", x - d - dot * 0.5, y, size, c, edge)
	_roll(ones, x - d * 0.5, y, size, c, edge)
	# the Dare takes it past ×9.9: a second digit fades in as the first rolls over (×12.0, not ×2.0). Today's Fever never gets there
	var lead := clampf(tens - 9.0, 0.0, 1.0)
	if lead > 0.0: _glyph("1", x - d * 2.5 - dot, y, size, Color(c, c.a * lead), edge)
	var cross := _w(big, "×", size)
	_glyph("×", x - d * (2.0 + lead) - dot - cross * 0.5, y, size, c, edge)
	return d * (2.0 + lead) + dot + cross

func _roll(v: float, x: float, y: float, size: float, c: Color, edge: float) -> void:
	var e := v - floorf(v)
	var n := int(floorf(v))
	if e < 0.01 or e > 0.99:
		_glyph(str(posmod(roundi(v), 10)), x, y, size, c, edge)
		return
	_glyph(str(posmod(n, 10)), x, y - e * size * 0.3, size, Color(c, c.a * pow(1.0 - e, 1.5)), edge)
	_glyph(str(posmod(n + 1, 10)), x, y + (1.0 - e) * size * 0.16, size, Color(c, c.a * pow(e, 1.5)), edge)

func _glyph(ch: String, x: float, y: float, size: float, c: Color, edge: float) -> void:
	var sz := maxi(1, roundi(size * k))
	var p := _at(x - _w(big, ch, size) / 2.0, y)
	if edge > 0.0: ci.draw_string_outline(big, p, ch, HORIZONTAL_ALIGNMENT_LEFT, -1, sz, maxi(1, roundi(edge * 2.0 * k)), Color(INK, c.a))
	ci.draw_string(big, p, ch, HORIZONTAL_ALIGNMENT_LEFT, -1, sz, c)

func _fever_num(x: float, y: float, base: float, c: Color, edge := 0.0) -> float:
	var up := _fever_rise()
	var crit := _critical()
	var thump := _beat(fv_ph) if fv_flat <= 0.0 else 0.0
	var size := base * (1.0 + 0.30 * up + (0.035 + 0.10 * up) * thump + 0.10 * _swell())
	var one := base / 110.0
	if crit > 0.0:
		# what it was a moment ago runs on outward from every beat
		for j in 3:
			var u := fposmod(fv_ph + j / 3.0, 1.0)
			var s2 := size * (1.0 + 0.42 * u)
			_reading(x + (s2 - size) * 0.95, y + (s2 - size) * 0.36, s2, Color(RED, c.a * crit * 0.42 * pow(1.0 - u, 1.4)))
		# it comes apart to both sides, never quite in step with itself
		for j in 6:
			var side := -1.0 if j % 2 == 0 else 1.0
			var far := (6.0 + 11.0 * floorf(j / 2.0)) * one * crit * (0.65 + 0.55 * thump + 0.35 * sin(tt * (5.3 + j * 1.7)))
			_reading(x + side * far, y + sin(tt * (4.1 + j)) * 3.0 * one * crit, size, Color(RED if j % 2 == 0 else INK if edge <= 0.0 else PAPER, c.a * crit * (0.36 - 0.05 * j)))
	# the true number sinks into its own echoes and comes back, under three times a second; softer with FLASHES SOFT
	var sink := crit * (0.35 if g.menus != null and g.menus.soft_flash else 0.8) * pow(0.5 + 0.5 * sin(tt * 15.0), 2.0)
	var slip_x := 0.0
	if crit > 0.4 and fposmod(tt * 1.7, 1.0) < 0.09: slip_x = (14.0 if int(tt * 1.7) % 2 == 0 else -14.0) * one * crit
	return _reading(x + slip_x, y, size, Color(c, c.a * (1.0 - sink)), edge)

func _fever_line(x: float, y: float, w: float, h: float) -> void:
	var sl := 10.0
	_poly([[x + sl, y], [x + w + sl, y], [x + w - sl, y + h], [x - sl, y + h]], INK)
	if g.fever_on: _fever_steps(x, y, w, h, sl)
	if fv_line.size() < 2: return
	var up := _fever_rise()
	var hot := PAPER.lerp(Color(1.0, 0.16, 0.18), smoothstep(34.0, 42.0, fv))
	var pts := PackedVector2Array()
	var cols := PackedColorArray()
	var dx := (w - 26.0) / (FV_N - 1)
	for i in fv_line.size():
		var back := fv_line.size() - 1 - i
		pts.append(_at(x + w - 13.0 - back * dx, y + h * 0.60 - fv_line[i] * h * 0.50))
		cols.append(Color(hot, pow(1.0 - float(back) / FV_N, 0.7)))
	ci.draw_polyline_colors(pts, cols, lerpf(3.0, 5.5, up) * k, true)
	ci.draw_circle(pts[-1], lerpf(4.0, 7.0, up) * k, hot)

# the strip is cut where each whole number begins, and stains red as far as the fever has come. The cut you have just crossed lights up
func _fever_steps(x: float, y: float, w: float, h: float, sl: float) -> void:
	var top: float = g.FV.top
	var each := w / (top - 1.0)
	var on := clampf((fv / 10.0 - 1.0) * each, 0.0, w)
	var now := int(floorf(fv / 10.0 + 0.001))
	var stain := Color(0.34, 0.035, 0.055)
	_poly([[x + sl, y], [x + on + sl, y], [x + on - sl, y + h], [x - sl, y + h]], stain)
	if fv_up > 0.0 and now > 1:      # the number just left behind fills with light and dies down
		var a := x + (now - 2) * each
		var lit: float = pow(fv_up, 1.6) * (0.35 if g.menus != null and g.menus.soft_flash else 0.8)
		_poly([[a + sl, y], [a + each + sl, y], [a + each - sl, y + h], [a - sl, y + h]], Color(RED, lit))
	for n in range(1, int(top) + 1):
		var cx := x + (n - 1) * each
		if n > 1 and n < top: _poly([[cx + sl - 3.0, y - 1], [cx + sl + 3.0, y - 1], [cx - sl + 3.0, y + h + 1], [cx - sl - 3.0, y + h + 1]], PAPER.darkened(0.2))
		var pop := 1.0 + (0.7 * fv_up * fv_up if n == now else 0.0)
		_txt(big, str(n), cx - sl - 4.0, y + h + 32.0 + (pop - 1.0) * 10.0, 28.0 * pop, RED if n == now and n > 1 else Color(INK, 1.0 if n <= now else 0.36), 1)

func _swell() -> float:
	return (1.0 if g.heat_beat_up else 0.5) * sin(PI * (1.0 - g.heat_beat_t / 0.4)) if g.heat_beat_t > 0.0 else 0.0

# a number that floats up in the fight, set at the screen's own pixels (at: game units; called inside the game's draw)
func pop(at: Vector2, s: String, size: float, c: Color) -> void:
	var out := PackedStringArray()
	for w in s.split(" ", false):
		if w.begins_with("+") and w.substr(1).is_valid_int(): w = "+" + commas(int(w.substr(1)))
		elif w.is_valid_int(): w = commas(int(w))
		elif w.begins_with("x") and w.substr(1).is_valid_float(): w = "×" + w.substr(1)
		out.append(w)
	var txt := "  ".join(out)
	ci = g
	k = 1.0
	var keep: Vector2 = Vector2(-round(g.pan), 0) + g.draw_sk
	o = Vector2.ZERO
	g.draw_set_transform(keep, 0.0, Vector2(0.5, 0.5))
	var px := size * 2.0 + 4.0
	var half := _w(big, txt, px) / 2.0
	var x := clampf(at.x * 2.0, (g.pan * 2.0) + half + 12.0, (g.pan + g.W) * 2.0 - half - 12.0)
	_txt(big, txt, x, at.y * 2.0, px, c, 1, 2.5)
	g.draw_set_transform(keep)

# ---------------------------------------------------------------- in the playfield (720 x 1280)
func draw_field() -> void:
	ci = g
	o = Vector2.ZERO
	k = 1.0
	g.draw_set_transform(Vector2.ZERO, 0.0, Vector2(0.5, 0.5))
	if not wide: _tall()
	_boss(16.0 if wide else 172.0)
	_chain_arc()
	g.draw_set_transform(Vector2(-round(g.pan), 0) + g.draw_sk)

func _tall() -> void:
	var a := top_a
	var P := Color(PAPER, a)
	_num(commas(int(round(shown))), 26, 96, 78, P, 0, 5.0)
	var sc := P
	if g.ship_t > 0.0: sc = P.lerp(Color(0.72, 1.0, 0.81, a), 0.5 + 0.5 * sin(g.ship_t * 14.0))
	_ships(28, 116, 1.05, maxi(g.lives, 0), sc, Color(INK, a))
	var mw := _fever_num(694, 66, 48, P, 4.0)
	_txt(lab, "Fever", 694.0 - mw - 14.0, 64, 20, P, 2, 3.0)
	if _dare_top(): _txt(lab, "MAX", 694.0 - mw - 14.0, 40, 20, RED, 2, 3.0)
	var sw := _swell() * 6.0
	_box(416, 80 - sw / 2.0, 282, 28 + sw, Color(INK, a))
	_cells(420, 84 - sw / 2.0, 270, 20 + sw, 24, g.heat, Color(RED, a), Color(0.23, 0.10, 0.12, a), P, heat_l, Color(0.62, 0.42, 0.40, a))
	if not g.fever_on: _txt(big, "Medal " + commas(g.pickups.BUD_V[g.medal_lv]), 694, 146, 32, Color(GOLD, a), 2, 3.5)
	if g.continues > 0: _txt(lab, "Continues %d" % g.continues, 694, 146, 18, P, 2, 3.0)
	# the plates along the bottom edge, broken where the gun grows a level
	var b := low_a
	var n: int = g.plate_count()
	_txt(lab, "Plates %d" % n, 30, 1226, 18, Color(PAPER, b), 0, 3.0)
	_txt(lab, _gun_line(", "), 690, 1226, 18, Color(PAPER, b), 2, 3.0)
	var x := 30.0
	for i in 36:
		if i in NEXT: x += 10.0
		_box(x - 2, 1236, 17.2, 18, Color(INK, b))
		var gi := _gilt(i - 18) if i >= 18 and i < n else 0.0
		_box(x, 1238, 13.2, 14, Color((PINK_L.lerp(GOLD, gi) if gi > 0.0 else PINK_L) if i < n else Color(0.24, 0.22, 0.26), b))
		x += 17.5

# MOCKUP (Dec 29, Pat: "that should be in the HUD... I'd need to see some mockups first"): where the next extra ship's score shows.
# FV.ship_ui 1: a line under the ships, like the gun's "next at 4"; 2: beside the word Ships; 3: no number, a faint ship that fills as you near it
func _next_ship(tx: float, n: int) -> void:
	var st: int = int(g.FV.get("ship_ui", 0.0))
	if st <= 0 or g.extra_i >= g._extra_n(): return
	var at: float = g._extra_at(g.extra_i)
	var was: float = g._extra_at(g.extra_i - 1) if g.extra_i > 0 else 0.0
	if st == 1: _txt(lab, "next at " + commas(int(at)), tx, 728, 19, INK)
	elif st == 2: _txt(lab, "next at %dM" % int(round(at / 1e6)), tx + _w(lab, "Ships", 24) + 18.0, 652, 19, Color(INK, 0.7))
	elif st == 3:
		var gap := 45.0
		var wh := Vector2(39.0, 39.0 * ship.get_height() / ship.get_width())
		var x0 := tx + mini(n, 5) * gap
		ci.draw_texture_rect(ship, Rect2(_at(x0, 664), wh * k), false, Color(INK, 0.16))
		var f := clampf((float(g.score) - was) / maxf(1.0, at - was), 0.0, 1.0)
		if f > 0.0:      # it fills from the tail up
			var src := Rect2(0, ship.get_height() * (1.0 - f), ship.get_width(), ship.get_height() * f)
			ci.draw_texture_rect_region(ship, Rect2(_at(x0, 664 + wh.y * (1.0 - f)), Vector2(wh.x, wh.y * f) * k), src, Color(INK, 0.75))

func _gun_line(sep: String) -> String:
	var ti: int = g.weapons.tier()
	return "Gun %d%s%s" % [ti, sep, "next at %d" % NEXT[ti] if ti < 3 else "full"]

func _boss(y: float) -> void:
	var b = g.boss
	if b == null or b.gone or b.d.get("bare", false) or (b.dead and not b.dying): return
	var a := top_a
	var e := 1.0 - pow(1.0 - boss_in, 3.0)
	_txt(big, str(b.d.get("name", "")), 26 - (1.0 - e) * 420.0, y + 52, 54, Color(PAPER, a), 0, 4.0)
	_box(22, y + 64, 676.0 * e, 24, Color(INK, a))
	_box(26, y + 68, 668.0 * clampf(bar_l, 0.0, 1.0) * e, 16, Color(PAPER, 0.8 * a))      # what the last hits took off, still falling
	_box(26, y + 68, 668.0 * clampf(b.d.get("bar", 0.0), 0.0, 1.0) * e, 16, Color(RED, a))
	var bf: float = g.boss_bonus_frac()
	if bf > 0.0:
		_box(22, y + 88, 676, 8, Color(INK, a))
		_box(26, y + 88, 668.0 * bf, 4, Color(GOLD, a))
	_attack(y + 130.0, a)

# the attack's name and what a clean run through it pays; the name lands as a paper slip, then stays quiet
func _attack(y: float, a: float) -> void:
	if not g.atk_done.is_empty():
		var d: Dictionary = g.atk_done
		var al := clampf(minf(d.t * 8.0, (1.8 - d.t) * 4.0), 0.0, 1.0) * a
		var s := "NO HIT  " + str(d.name)
		_box(26, y - 33, _w(big, s, 32) + 28, 42, Color(GOLD, al))
		_txt(big, s, 40, y, 32, Color(INK, al))
		_num("+" + commas(int(d.bonus)), 694, y, 36, Color(GOLD, al), 2, 3.5)
		return
	if g.atk.is_empty() or g.boss.dead: return
	var nm := str(g.atk.name)
	var off := -360.0 * pow(1.0 - minf(1.0, atk_t / 0.22), 3.0)
	if atk_t < 1.3:
		_box(26 + off, y - 33, _w(big, nm, 32) + 28, 42, Color(PAPER, a))
		_txt(big, nm, 40 + off, y, 32, Color(INK, a))
	else: _txt(big, nm, 26, y, 32, Color(PAPER, 0.62 * a) if g.atk.hit else Color(GOLD, a), 0, 3.5)
	if g.atk.hit:
		if g.atk.out < 1.2 and int(g.atk.out * 8.0) % 2 == 1: return
		_txt(big, "BONUS LOST", 694, y, 32, Color(0.95, 0.36, 0.36, a), 2, 3.5)
	else: _num(commas(g.atk_bonus(g.atk)), 694, y, 32, Color(GOLD, a), 2, 3.5)

# the chain, under the ship where you are looking: the arc is the time left to add to it. Under the one rule there is no time to keep
# (Pat, Dec 24 12:06 PM: "its making me feel like i need to keep releasing to not lose the chain"): the throw's own count is over the ship,
# and the panel keeps it until the next throw
func _chain_arc() -> void:
	if g.fever_on: return
	if g.chain <= 0 or not g.alive or g.clear_t >= 0.0 or g.boss != null and g.boss.d.get("bare", false): return
	var c: Vector2 = (g.pos + Vector2(-round(g.pan), 0) + g.draw_sk) * 2.0 + Vector2(0, 24)
	if c.y > 1050.0 and not wide or c.y > 1110.0: return
	var u := clampf(g.chain_t / g.CHAIN_TIME, 0.0, 1.0)
	var low: bool = g.chain_t < 2.0 and int(g.t * 8.0) % 2 == 0
	g.draw_arc(c, 118, 0.25 * PI, 0.75 * PI, 32, Color(INK, 0.6), 9.0)
	g.draw_arc(c, 118, 0.75 * PI - 0.5 * PI * u, 0.75 * PI, 32, Color.WHITE if low else Color(PAPER, 0.85), 4.0)
	_txt(big, "×%d" % g.chain, c.x, c.y + 160, 36.0 + 14.0 * chain_k, PAPER, 1, 3.5)

# ---------------------------------------------------------------- the side panels (cabinet.gd draws these over the window)
# field: the playfield on the window. Layout units are 1080 to the window's height, measured out from the field's edges
func draw_sides(node: CanvasItem, win: Vector2, field: Rect2) -> void:
	if show <= 0.0: return
	ci = node
	k = win.y / 1080.0
	var e := 1.0 - pow(1.0 - show, 3.0)
	var w := field.position.x / k
	_left(field.position.x, w, e)
	_right(field.end.x, w, e)
	if g.paused: node.draw_rect(Rect2(Vector2.ZERO, Vector2(field.position.x, win.y)), Color(INK, 0.5)); node.draw_rect(Rect2(field.end.x, 0, field.position.x + 1, win.y), Color(INK, 0.5))

func _grain(r: Rect2, c: Color) -> void:
	ci.draw_texture_rect(grain, r, true, c)

# the same grain inside a slanted shape; from: the window x its tiles are counted from, so it runs on without a seam
func _grain_poly(p: Array, from: float, c: Color) -> void:
	var pts := PackedVector2Array()
	var uv := PackedVector2Array()
	for v in p:
		var q := _at(v[0], v[1])
		pts.append(q)
		uv.append((q - Vector2(from, 0)) / grain.get_size())
	ci.draw_colored_polygon(pts, c, uv, grain)

func _left(edge: float, w: float, e: float) -> void:
	var slide := (1.0 - e) * w
	o = Vector2(edge, 0)
	_box(-w, 0, w, 1080, INK)
	# the red band leans, like the sheets behind the menus; it comes in first
	var b := (1.0 - clampf(e * 1.4, 0.0, 1.0)) * w
	_poly([[-w - b, 452], [-b, 420], [-b, 742], [-w - b, 774]], RED)
	o = Vector2(edge - slide * k, 0)
	var x := -48.0
	_txt(lab, "Score", x, 112, 25, PAPER, 2)
	var s := commas(int(round(shown)))
	var wide_s := s.count(",") * _w(big, ",", 100.0) + (s.length() - s.count(",")) * _w(big, "0", 100.0)      # as _num sets it
	_num(s, x, 256, minf(150.0, (w - 100.0) / wide_s * 100.0) * (1.0 + 0.05 * score_k), PAPER, 2)
	if g.front != null: _slip(x)
	var best := int(g.menus.top[0].s) if g.menus != null and not g.menus.top.is_empty() else 0
	var beat: bool = best > 0 and g.score > best
	var gun := str(g.weapons.gun().name)
	if best <= 0: _txt(lab, "First run with " + gun, x, 312, 25, PAPER, 2)      # nothing to beat yet, so no second number
	else:
		_txt(lab, ("New best with " if beat else "Best with ") + gun, x, 312, 25, PAPER, 2)
		_num(commas(maxi(best, g.score)), x, 382, 62, PAPER if beat else Color(PAPER, 0.62), 2)
	_txt(lab, "Chain", x, 492, 25, PAPER, 2)
	if drop_t < 0.45:
		var du := drop_t / 0.45
		_num(str(drop_n), x, 690.0 + du * du * 60.0, 172.0, Color(INK, 1.0 - du), 2)
	_num(str(g.chain), x, 690, 172.0 * (1.0 + 0.16 * chain_k), PAPER if g.chain > 0 else Color(PAPER, 0.45), 2)
	if not g.fever_on:
		var u := clampf(g.chain_t / g.CHAIN_TIME, 0.0, 1.0) if g.chain > 0 else 0.0
		_box(x - 300, 712, 300, 7, INK)
		var low: bool = g.chain > 0 and g.chain_t < 2.0 and int(g.t * 8.0) % 2 == 0
		_box(x - 300.0 * u, 709 if low else 712, 300.0 * u, 13 if low else 7, Color.WHITE if low else PAPER)
	if not g.fever_on:
		_txt(lab, "Next medal", x, 846, 25, PAPER, 2)
		_num(commas(g.pickups.BUD_V[g.medal_lv]), x, 940, 86, GOLD, 2)
	else:
		for i in 3: _txt(jp, "高軌道"[i], x, 838 + i * 65, 66, RED, 2)      # "high orbit", the way the covers carry their titles
	if g.continues > 0: _txt(lab, "Continues %d" % g.continues, -w + 48.0, 1036, 22, Color(PAPER, 0.7))
	_grain(Rect2(0, 0, edge, 1080.0 * k), Color(1, 1, 1, 0.05))

func _right(edge: float, w: float, e: float) -> void:
	o = Vector2(edge, 0)
	_box(0, 0, w + 2.0, 1080, INK)
	o = Vector2(edge + (1.0 - e) * w * k, 0)
	# paper, held a fifth under full so the bullets stay the brightest thing on screen
	_box(0, 0, w + 2.0, 1080, PAPER.darkened(0.2))
	_grain(Rect2(o.x, 0, (w + 2.0) * k, 1080.0 * k), Color(0, 0, 0, 0.05))
	var x := 56.0
	var r := minf(x + 500.0, w - 48.0)
	_txt(lab, "Fever", x, 184, 25, INK)
	if _dare_top(): _txt(lab, "MAX", x, 148, 30, RED)      # THE DARE at its top (Pat, Dec 28: above the word Fever)
	_fever_num(r, 184, 110.0, INK.lerp(RED, smoothstep(36.0, 41.0, fv)))
	_fever_line(x, 208, r - x, 84)
	_txt(lab, "Plates", x, 372, 25, INK)
	var c := Vector2(x + 165.0, 555.0)
	var q := 330.0 / 420.0
	for ri in 3:
		var n: int = g.RING_N[ri]
		for si in n:
			var pl = g.rings[ri][si]
			var dir := Vector2.from_angle(-PI / 2.0 + TAU * si / n)
			var sd := dir.orthogonal()
			var m: Vector2 = c + dir * RING_AT[ri] * q
			var pts := []
			for z in [[-9, 12], [9, 12], [13, -12], [-13, -12]]:
				var v: Vector2 = m + (sd * z[0] + dir * z[1]) * q
				pts.append([v.x, v.y])
			_poly(pts, Color(INK, 0.15))
			if pl != null and pl.fly <= 0.0:
				# it locks in from outside: large and dark, then down to size
				var lk := clampf(seat.get(ri * 100 + si, 1.0) / 0.16, 0.0, 1.0)
				var pc := INK.lerp(PINK, minf(1.0, 0.35 + lk))
				if ri == 2 and _gilt(si) > 0.0: pc = pc.lerp(GOLD, _gilt(si))      # the Dare, 3 plates a step
				_plate(m, dir, sd, q * (1.0 + 0.55 * pow(1.0 - lk, 2.0)), pc)
	for t0 in off:
		var od := Vector2.from_angle(-PI / 2.0 + TAU * t0[1] / g.RING_N[t0[0]])
		var ou: float = t0[2] / 0.5
		_plate(c + od * (RING_AT[t0[0]] * q + 64.0 * (1.0 - pow(1.0 - ou, 2.0))), od, od.orthogonal(), q * (1.0 - 0.5 * ou), Color(PINK, 1.0 - ou))
	_ships(c.x - 24, c.y - 27, 1.24, 1, INK, Color(0, 0, 0, 0), false)
	var tx := x + 352.0
	var np: int = g.plate_count()
	var nw := _num(str(np), tx, 516, 78.0 * (1.0 + 0.14 * mult_k), INK)
	_txt(big, "/ 36", tx + nw + 10.0, 516, 38, Color(0.294, 0.271, 0.247))
	var gl := _gun_line("|").split("|")
	_txt(lab, gl[0], tx, 556, 24, INK)
	_txt(lab, gl[1], tx, 588, 19, INK)
	_txt(lab, "Ships", tx, 652, 24, INK)
	var sc := INK
	if g.ship_t > 0.0 and int(g.ship_t * 7.0) % 2 == 0: sc = RED
	_ships(tx, 664, 1.0, maxi(g.lives, 0), sc, Color(0, 0, 0, 0))
	_next_ship(tx, maxi(g.lives, 0))
	_cockpit(w)
	if hit_t > 0.0: _box(0, 0, w + 2.0, 1080, Color(RED, 0.45 * hit_t))

# Wren at the controls, in a black block along the foot of the panel. The turn pushes him against it, the screens flicker, a lost ship shakes everything red
func _cockpit(w: float) -> void:
	var rough := maxf(grit_a, _critical())
	var pw := clampf(w - 10.0, 560.0, 780.0)
	var u := pw / pit.get_width()
	var ph := pit.get_height() * u
	var px := w - pw + 14.0 - lean * 9.0 + sin(hit_t * 90.0) * 18.0 * hit_t
	var py := 756.0 - 62.0 * pw / 640.0 + sin(tt * lerpf(1.7, 4.2, rough)) * 2.5 + cos(hit_t * 70.0) * 14.0 * hit_t
	_poly([[0, 768], [w + 2.0, 738], [w + 2.0, 1080], [0, 1080]], Color("0a0709"))
	var lit := Color.WHITE
	if g.front != null and g.front.who == "maro": lit = Color(0.42, 0.42, 0.42)
	if hit_t > 0.0: lit = lit.lerp(Color(1.0, 0.34, 0.30), minf(1.0, hit_t * 2.0))
	var at := Vector2(px, py)
	# the Graft in him: from x3 up he and the screens round him pulse red on the Fever number's own heartbeat; near the top the picture
	# doubles and smears like the number does (Pat, Dec 27: "a strobe effect, reddish in color, like the temperature number")
	var hk := smoothstep(30.0, 44.0, fv) if playing() else 0.0
	var pulse := _beat(fv_ph) * hk
	lit = lit.lerp(Color(1.0, 0.30, 0.26), 0.6 * pulse)
	_cut(pit, at, u, w, lit)
	# from one face to the next in three frames
	var fa := clampf(face_t / 0.1, 0.0, 1.0)
	if face_was != "" and fa < 1.0: _cut(faces[face_was], at + FACE_AT * u, u, w, Color(lit, 1.0 if face != "" else 1.0 - fa))
	if face != "": _cut(faces[face], at + FACE_AT * u, u, w, Color(lit, fa))
	var cr := _critical() * hk
	if cr > 0.0:      # the smear: a red ghost of him, jumping a little to the side on each beat
		var off := Vector2(5.0 + 6.0 * pulse, -1.0) * (1.0 if fmod(tt * 7.0, 1.0) < 0.5 else -1.0)
		_cut(pit, at + off, u, w, Color(1.0, 0.25, 0.22, (0.16 + 0.3 * pulse) * cr))
		if face != "": _cut(faces[face], at + FACE_AT * u + off, u, w, Color(1.0, 0.25, 0.22, (0.16 + 0.3 * pulse) * cr * fa))
	var fl := 0.10 + 0.08 * sin(tt * 2.3) + (0.35 if fmod(tt * 1.37, 1.0) < 0.05 else 0.0)
	if rough > 0.0: fl += rough * 0.45 * (0.5 + 0.5 * sin(tt * 31.0) * sin(tt * 17.0))
	fl += 0.55 * pulse
	_cut(pit_lit, at, u, w, Color(lit.lerp(RED, maxf(0.6 * rough, 0.85 * pulse)), clampf(fl, 0.0, 0.9)))

# a picture at p, u units to its pixel, cut along the black block's slanted edge
func _cut(tex: Texture2D, p: Vector2, u: float, w: float, c: Color) -> void:
	var s := tex.get_size() * u
	var a := p + Vector2(0.5, 0.5) * u
	var b := p + s - Vector2(0.5, 0.5) * u
	var block := PackedVector2Array([Vector2(0, 768), Vector2(w + 2.0, 738), Vector2(w + 2.0, 1080), Vector2(0, 1080)])
	for poly in Geometry2D.intersect_polygons(PackedVector2Array([a, Vector2(b.x, a.y), b, Vector2(a.x, b.y)]), block):
		var pts := PackedVector2Array()
		var uvs := PackedVector2Array()
		for q in poly:
			pts.append(_at(q.x, q.y))
			uvs.append((q - p) / s)
		ci.draw_colored_polygon(pts, c, uvs, tex)

func _plate(m: Vector2, dir: Vector2, sd: Vector2, q: float, c: Color) -> void:
	var pts := []
	for z in [[-9, 12], [9, 12], [13, -12], [-13, -12]]:
		var v: Vector2 = m + (sd * z[0] + dir * z[1]) * q
		pts.append([v.x, v.y])
	_poly(pts, c)

# what a big throw paid, on a gold slip over the score. Gold is only ever pay
func _slip(x: float) -> void:
	if slip_t > 1.9 or slip <= 0.0: return
	var u := 1.0 - pow(1.0 - clampf(slip_t / 0.2, 0.0, 1.0), 3.0)
	var a := clampf((1.9 - slip_t) / 0.25, 0.0, 1.0)
	var s := "+" + commas(int(slip))
	var w := _w(big, s, 50) + 40.0
	var y := (u - 1.0) * 90.0
	_poly([[x - w + 6, 18 + y], [x + 6, 18 + y], [x, 78 + y], [x - w, 78 + y]], Color(GOLD, a))
	_txt(big, s, x - 18, 67 + y, 50, Color(INK, a), 2)
