extends RefCounted
# High Orbit menus (Dec 18): the title menu, the pause menu, options, the top ten and name entry.
# Ported from the HTML build (claude/s1-newlook src/game/12b-options.js, 12d-scores.js), cut to what this stage has:
#   options   music and effects volume (0-10), flashes FULL or SOFT (the white flash drawn at half strength; the rule
#             that bullets clear only under a full white flash is game logic and does not change), story ON or OFF
#   top ten   ten best runs, three initials each, saved in user://top10.json (Windows: %APPDATA%/Godot/app_userdata)
#   names     after a run that makes the top ten: up and down turn a letter, left and right move, release goes to the
#             next letter and keeps the name on the last; on a keyboard, type the letters and press Enter
# Settings and the last initials are kept in user://settings.cfg.
# Volume goes through two audio buses made here ("Music", "Effects"); sfx.gd's players are put on them, so sfx.gd
# itself is untouched (Muse's file).

var g
const CFG := "user://settings.cfg"
const TOP := "user://top10.json"
const NAME_CH := "ABCDEFGHIJKLMNOPQRSTUVWXYZ.-*0123456789 "

var music_vol := 10            # 10 = the levels sfx.gd plays at
var sfx_vol := 10
var soft_flash := false
var story := true

var view := ""                 # "", "options", "scores", "names"
var back_to := ""              # where options and scores return: "title" or "pause"
var row := 0                   # the selected row of the title, pause or options menu
var vt := 0.0                  # seconds in the current view
var top: Array = []            # [{n, s, c}] best first; c = true for a run that cleared the stage
var mark := -1                 # the row just entered, lit on the scores view
var names := {}                # {ch: [3 ints], i, s, c}
var initials := "AAA"
var then_reload := false       # leave the scores view by reloading (after a run), not back to a menu

const TITLE_ROWS := ["START", "HIGH SCORES", "OPTIONS", "QUIT"]
const PAUSE_ROWS := ["GO ON", "TAKE A NOTE", "OPTIONS", "QUIT"]
const OPT_ROWS := ["MUSIC", "EFFECTS", "FLASHES", "STORY", "BACK"]

func _init(game) -> void:
	g = game
	var c := ConfigFile.new()
	if c.load(CFG) == OK:
		music_vol = clampi(int(c.get_value("audio", "music", music_vol)), 0, 10)
		sfx_vol = clampi(int(c.get_value("audio", "effects", sfx_vol)), 0, 10)
		soft_flash = bool(c.get_value("view", "soft_flash", soft_flash))
		story = bool(c.get_value("play", "story", story))
		initials = str(c.get_value("play", "initials", initials)).to_upper().rpad(3, "A").substr(0, 3)
	if FileAccess.file_exists(TOP):
		var v = JSON.parse_string(FileAccess.get_file_as_string(TOP))
		if v is Array:
			for r in v:
				if r is Dictionary and r.has("s") and r.has("n"): top.append({"n": str(r.n).substr(0, 3), "s": int(r.s), "c": bool(r.get("c", false))})
		top.sort_custom(func(a, b): return a.s > b.s)
		top = top.slice(0, 10)

# called once sfx.gd has made its players
func setup_audio() -> void:
	for b in ["Music", "Effects"]:
		if AudioServer.get_bus_index(b) < 0:
			AudioServer.add_bus()
			AudioServer.set_bus_name(AudioServer.bus_count - 1, b)
			AudioServer.set_bus_send(AudioServer.bus_count - 1, "Master")
	var s = g.sfx
	if s != null:
		if s.get("mus") != null: s.mus.bus = "Music"
		for p in s.get("pool") if s.get("pool") != null else []: p.bus = "Effects"
		if s.get("vo_p") != null: s.vo_p.bus = "Effects"   # the announcer follows the effects volume
	_apply_audio()

func _apply_audio() -> void:
	for pair in [["Music", music_vol], ["Effects", sfx_vol]]:
		var i := AudioServer.get_bus_index(pair[0])
		if i < 0: continue
		AudioServer.set_bus_mute(i, pair[1] == 0)
		AudioServer.set_bus_volume_db(i, linear_to_db(maxf(0.0001, pair[1] / 10.0)))

func save() -> void:
	var c := ConfigFile.new()
	c.set_value("audio", "music", music_vol)
	c.set_value("audio", "effects", sfx_vol)
	c.set_value("view", "soft_flash", soft_flash)
	c.set_value("play", "story", story)
	c.set_value("play", "initials", initials)
	c.save(CFG)

func flash_k() -> float:
	return 0.5 if soft_flash else 1.0

# ---------------------------------------------------------------- top ten

func qualifies(s: int) -> bool:
	return s > 0 and (top.size() < 10 or s > top[top.size() - 1].s)

func start_names(s: int, cleared: bool) -> void:
	var ch := []
	for k in 3: ch.append(maxi(0, NAME_CH.find(initials[k])))
	names = {"ch": ch, "i": 0, "s": s, "c": cleared}
	_open("names")
	g.sfx.play("bio_medal2", 0.7, 0.0)

func _name_str() -> String:
	var n := ""
	for k in names.ch: n += NAME_CH[k]
	return n

func _name_keep() -> void:
	initials = _name_str()
	var r := {"n": initials, "s": names.s, "c": names.c}
	top.append(r)
	top.sort_custom(func(a, b): return a.s > b.s)
	top = top.slice(0, 10)
	mark = top.find(r)
	var f := FileAccess.open(TOP, FileAccess.WRITE)
	if f != null: f.store_string(JSON.stringify(top))
	save()
	names = {}
	then_reload = true
	_open("scores")

func _spin(d: int) -> void:
	names.ch[names.i] = posmod(names.ch[names.i] + d, NAME_CH.length())

func _move(d: int) -> void:
	names.i = clampi(names.i + d, 0, 2)

func _type(c: String) -> void:
	var k := NAME_CH.find(c)
	if k < 0: return
	names.ch[names.i] = k
	if names.i < 2: names.i += 1

# ---------------------------------------------------------------- views

func _open(v: String) -> void:
	view = v
	vt = 0.0
	if v == "options": row = 0

func open_scores(from: String) -> void:
	back_to = from
	mark = -1
	then_reload = false
	_open("scores")

func open_options(from: String) -> void:
	back_to = from
	_open("options")

func _close() -> void:
	view = ""
	vt = 0.0
	row = PAUSE_ROWS.find("OPTIONS") if back_to == "pause" else (TITLE_ROWS.find("OPTIONS") if back_to == "title" else 0)

# a press that came from a keyboard letter types on the name screen and does not count as a pad or arrow press
func _act(a: String) -> bool:
	if not Input.is_action_just_pressed(a): return false
	if view == "names":
		for k in {"up": [KEY_W], "down": [KEY_S], "left": [KEY_A], "right": [KEY_D], "release": [KEY_X, KEY_K]}.get(a, []):
			if Input.is_physical_key_pressed(k): return false
	return true

# returns true while a view owns the input
func tick(dt: float) -> bool:
	if view == "": return false
	vt += dt
	if vt < 0.15: return true
	match view:
		"options":
			if _act("up"): row = posmod(row - 1, OPT_ROWS.size())
			elif _act("down"): row = posmod(row + 1, OPT_ROWS.size())
			elif _act("left"): _change(-1)
			elif _act("right"): _change(1)
			elif _act("release"):
				if OPT_ROWS[row] == "BACK": _close()
				else: _change(1)
			elif _act("pause") or _act("back"): _close()
		"scores":
			if vt > 0.5 and (_act("release") or _act("pause") or _act("back")):
				if then_reload: g.get_tree().reload_current_scene()
				else: _close()
		"names":
			if _act("up"): _spin(1)
			elif _act("down"): _spin(-1)
			elif _act("left"): _move(-1)
			elif _act("right"): _move(1)
			elif _act("release"):
				if names.i < 2: names.i += 1
				else: _name_keep()
	return true

# keys on the name screen: letters and digits type, Enter keeps the name, Backspace steps back
func key(ev: InputEventKey) -> bool:
	if view != "names" or not ev.pressed or ev.echo: return false
	var kc := ev.physical_keycode
	if kc == KEY_ENTER or kc == KEY_KP_ENTER: _name_keep()
	elif kc == KEY_BACKSPACE: _move(-1)
	elif kc >= KEY_A and kc <= KEY_Z: _type(char(kc))
	elif kc >= KEY_0 and kc <= KEY_9: _type(char(kc))
	elif kc == KEY_PERIOD: _type(".")
	elif kc == KEY_MINUS: _type("-")
	elif kc == KEY_SPACE: _type(" ")
	else: return false
	return true

func _change(d: int) -> void:
	match OPT_ROWS[row]:
		"MUSIC": music_vol = clampi(music_vol + d, 0, 10)
		"EFFECTS":
			sfx_vol = clampi(sfx_vol + d, 0, 10)
			_apply_audio()
			g.sfx.play("bio_coin", 0.8, 0.0)
		"FLASHES":
			soft_flash = not soft_flash
			g.flash = maxf(g.flash, 0.4)
		"STORY":
			story = not story
			g.story_on = story
	_apply_audio()
	save()

func _value(r: String) -> String:
	match r:
		"MUSIC": return str(music_vol)
		"EFFECTS": return str(sfx_vol)
		"FLASHES": return "SOFT" if soft_flash else "FULL"
		"STORY": return "ON" if story else "OFF"
	return ""

# the title and pause menus: up and down pick a row, release takes it
func menu_tick(rows: Array) -> String:
	if _act("up"): row = posmod(row - 1, rows.size())
	elif _act("down"): row = posmod(row + 1, rows.size())
	elif _act("release"): return rows[row]
	return ""

# ---------------------------------------------------------------- drawing

func _font() -> Font:
	return ThemeDB.fallback_font

func draw_rows(rows: Array, y0: float, a: float) -> void:
	var f := _font()
	for i in rows.size():
		var on := i == row
		var y := y0 + i * 22.0
		if on:
			g.draw_rect(Rect2(g.W / 2.0 - 70, y - 13, 140, 18), Color(g.C_WINE, 0.55 * a))
		g.draw_string(f, Vector2(0, y), rows[i], HORIZONTAL_ALIGNMENT_CENTER, g.W, 11, Color(g.C_BONE if on else g.C_HUD, a * (1.0 if on else 0.6)))

func draw() -> void:
	if view == "": return
	var f := _font()
	var W: float = g.W
	g.draw_rect(Rect2(0, 0, W, g.H), Color(0.02, 0.02, 0.04, 0.82))
	var a := minf(1.0, vt * 4.0)
	match view:
		"options":
			_head("OPTIONS", a)
			for i in OPT_ROWS.size():
				var r: String = OPT_ROWS[i]
				var on := i == row
				var y := 210.0 + i * 26.0
				if on: g.draw_rect(Rect2(60, y - 15, W - 120, 21), Color(g.C_WINE, 0.55 * a))
				var col := Color(g.C_BONE if on else g.C_HUD, a * (1.0 if on else 0.65))
				if r == "BACK":
					g.draw_string(f, Vector2(0, y), r, HORIZONTAL_ALIGNMENT_CENTER, W, 11, col)
					continue
				g.draw_string(f, Vector2(76, y), r, HORIZONTAL_ALIGNMENT_LEFT, -1, 11, col)
				var v := _value(r)
				if r == "MUSIC" or r == "EFFECTS":
					var n: int = music_vol if r == "MUSIC" else sfx_vol
					for k in 10:
						g.draw_rect(Rect2(196 + k * 8, y - 9, 6, 8), Color(g.C_BONE if k < n else g.C_HUD, a * (0.9 if k < n else 0.18)))
				else:
					g.draw_string(f, Vector2(196, y), ("<  %s  >" % v) if on else v, HORIZONTAL_ALIGNMENT_LEFT, -1, 11, col)
			g.draw_string(f, Vector2(0, 372), "UP / DOWN TO PICK   ·   LEFT / RIGHT TO CHANGE", HORIZONTAL_ALIGNMENT_CENTER, W, 8, Color(g.C_HUD, a * 0.5))
			g.draw_string(f, Vector2(0, 388), "START / ESC TO GO BACK", HORIZONTAL_ALIGNMENT_CENTER, W, 8, Color(g.C_HUD, a * 0.5))
		"scores":
			_head("TOP TEN", a)
			if top.is_empty():
				g.draw_string(f, Vector2(0, 260), "NO RUNS YET", HORIZONTAL_ALIGNMENT_CENTER, W, 11, Color(g.C_HUD, a * 0.6))
			for i in top.size():
				var r: Dictionary = top[i]
				var y := 206.0 + i * 21.0
				var on := i == mark
				if on: g.draw_rect(Rect2(52, y - 14, W - 104, 19), Color(g.C_WINE, a * (0.45 + 0.2 * sin(vt * 5.0))))
				var col := Color(g.C_BONE if on else g.C_HUD, a * (1.0 if on or i < 3 else 0.7))
				g.draw_string(f, Vector2(64, y), "%2d" % (i + 1), HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color(col, col.a * 0.6))
				g.draw_string(f, Vector2(96, y), r.n, HORIZONTAL_ALIGNMENT_LEFT, -1, 12, col)
				g.draw_string(f, Vector2(0, y), _commas(r.s), HORIZONTAL_ALIGNMENT_RIGHT, W - 104, 12, col)
				if r.c: g.draw_string(f, Vector2(W - 100, y), "CLEAR", HORIZONTAL_ALIGNMENT_LEFT, -1, 7, Color(g.C_GOLD, a * 0.8))
			var pa := (0.75 + 0.25 * sin(vt * 4.0)) * a
			g.draw_string(f, Vector2(0, 446), "PRESS RELEASE", HORIZONTAL_ALIGNMENT_CENTER, W, 9, Color(g.C_HUD, pa))
		"names":
			_head("NEW BEST", a)
			g.draw_string(f, Vector2(0, 200), _commas(names.s), HORIZONTAL_ALIGNMENT_CENTER, W, 16, Color(g.C_GOLD, a))
			g.draw_string(f, Vector2(0, 222), "ENTER YOUR INITIALS", HORIZONTAL_ALIGNMENT_CENTER, W, 9, Color(g.C_HUD, a * 0.7))
			for k in 3:
				var x := W / 2.0 - 60.0 + k * 60.0
				var on: bool = k == names.i
				if on:
					g.draw_rect(Rect2(x - 22, 252, 44, 52), Color(g.C_WINE, a * (0.5 + 0.2 * sin(vt * 6.0))))
					var tc := Color(g.C_HUD, a * 0.6)
					g.draw_colored_polygon(PackedVector2Array([Vector2(x, 240), Vector2(x + 6, 247), Vector2(x - 6, 247)]), tc)
					g.draw_colored_polygon(PackedVector2Array([Vector2(x, 316), Vector2(x + 6, 309), Vector2(x - 6, 309)]), tc)
				g.draw_string(f, Vector2(x - 22, 292), NAME_CH[names.ch[k]], HORIZONTAL_ALIGNMENT_CENTER, 44, 34, Color(g.C_BONE, a))
			g.draw_string(f, Vector2(0, 360), "UP / DOWN: LETTER   ·   RELEASE: NEXT, THEN KEEP", HORIZONTAL_ALIGNMENT_CENTER, W, 8, Color(g.C_HUD, a * 0.55))
			g.draw_string(f, Vector2(0, 376), "KEYBOARD: TYPE THE LETTERS, ENTER TO KEEP", HORIZONTAL_ALIGNMENT_CENTER, W, 8, Color(g.C_HUD, a * 0.55))

func _head(s: String, a: float) -> void:
	var f := _font()
	g.draw_string(f, Vector2(1, 151), s, HORIZONTAL_ALIGNMENT_CENTER, g.W, 24, Color(g.C_WINE, a))
	g.draw_string(f, Vector2(0, 150), s, HORIZONTAL_ALIGNMENT_CENTER, g.W, 24, Color(g.C_BONE, a))
	g.draw_rect(Rect2(g.W / 2.0 - 110, 162, 220, 1), Color(g.C_WINE, a))

static func _commas(n: int) -> String:
	var s := str(n)
	var out := ""
	while s.length() > 3:
		out = "," + s.substr(s.length() - 3) + out
		s = s.substr(0, s.length() - 3)
	return s + out
