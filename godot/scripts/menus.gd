extends RefCounted
# High Orbit menus (Dec 18): the title menu, the hangar, the pause menu, options, the top ten and name entry.
# Ported from the HTML build (claude/s1-newlook 12b-options.js, 12d-scores.js, 12h-hangar.js), cut to this stage:
#   hangar    the weapon select between title and run: the hunter ship big, firing at two practice targets on
#             a loop (bare, armour growing on, open fire, Focus, open again); left/right pick, Start flies,
#             Back returns to the title; the pick is kept between runs
#   options   music and effects volume (0-10), flashes FULL or SOFT (the white flash drawn at half strength; the rule
#             that bullets clear only under a full white flash is game logic and does not change), story ON or OFF
#   top ten   each weapon keeps its own: ten best runs, three initials each, in user://top10.json
#             (Windows: %APPDATA%/Godot/app_userdata); left/right on the scores screen turn the page
#   names     after a run that makes the top ten: up and down turn a letter, left and right move, release goes to the
#             next letter and keeps the name on the last; on a keyboard, type the letters and press Enter
# Settings, the last initials and the weapon pick are kept in user://settings.cfg.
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

var view := ""                 # "", "boot", "hangar", "options", "scores", "names", "bounties"
var bounties                   # scripts/bounties.gd: the five contract bounties and their stars
var back_to := ""              # where options and scores return: "title" or "pause"
var row := 0                   # the selected row of the title, pause or options menu
var vt := 0.0                  # seconds in the current view
var top: Array = []            # the picked weapon's [{n, s, c}], best first; c = true for a cleared run
var tops := {}                 # every weapon's top ten, by gun index as a string
var weapon := 0                # the picked gun (weapons.gd idx), kept between runs
var view_weapon := 0           # whose top ten the scores screen is showing
var mark := -1                 # the row just entered, lit on the scores view
var names := {}                # {ch: [3 ints], i, s, c}
var initials := "AAA"
var then_reload := false       # leave the scores view by reloading (after a run), not back to a menu

# The browser preview (export preset "Itch Preview", feature "preview") flies High Orbit only: no rough stages, no notes, nothing to quit to
static var PREVIEW := OS.has_feature("preview")
static var TITLE_ROWS: Array = _rows_for(["START", "STAGE", "HIGH SCORES", "OPTIONS", "QUIT"])
const OVER_ROWS := ["FLY AGAIN", "LET IT END"]   # the CONTINUE screen
static var PAUSE_ROWS: Array = _rows_for(["GO ON", "RETRY", "TAKE A NOTE", "BOUNTIES", "OPTIONS", "MAIN MENU", "QUIT"])   # BOUNTIES: Pat Dec 21, back from the HTML   # MAIN MENU: Pat Dec 20 9:57 AM   # RETRY: Pat Dec 25
# Dec 18 8:19 PM (Pat's picks): bullet glow, controller rumble and a CRT filter, each with its switch here
var glow := true
var rumble := true
var look := 0                 # which of game.gd LOOKS it was left on
var crt := false
var hit_light := true   # note 24 light proof (Dec 19): your hits light the hull; a switch so Pat can compare in play
const OPT_ROWS := ["MUSIC", "EFFECTS", "FLASHES", "GLOW", "HIT LIGHT", "CRT", "STORY", "RUMBLE", "BACK"]   # sound, picture, play
# Blackened Bronze (Pat, Dec 17; HO-08 #17): bronze hairlines and the spinning token cursor,
# quiet bone rows, no wine highlight bars. Gold stays pickups only, so scores/CLEAR read bronze.
const C_BRONZE := Color8(176, 124, 74)
const C_BRONZE_DK := Color8(92, 64, 40)

static func _rows_for(rows: Array) -> Array:
	return rows.filter(func(r): return not (PREVIEW and r in ["STAGE", "TAKE A NOTE", "QUIT"]))

func _init(game) -> void:
	g = game
	var c := ConfigFile.new()
	if c.load(CFG) == OK:
		music_vol = clampi(int(c.get_value("audio", "music", music_vol)), 0, 10)
		sfx_vol = clampi(int(c.get_value("audio", "effects", sfx_vol)), 0, 10)
		soft_flash = bool(c.get_value("view", "soft_flash", soft_flash))
		story = bool(c.get_value("play", "story", story))
		glow = bool(c.get_value("view", "glow", glow))
		crt = bool(c.get_value("view", "crt", crt))
		hit_light = bool(c.get_value("view", "hit_light", hit_light))
		rumble = bool(c.get_value("play", "rumble", rumble))
		look = clampi(int(c.get_value("play", "look", look)), 0, g.LOOKS.size() - 1)
		var named: int = g.LOOKS.find(str(c.get_value("play", "look_name", "")))      # by name first, so a new filter in the list never moves your pick
		var was := str(c.get_value("play", "look_name", ""))
		if named >= 0: look = named
		elif g.LOOK_WAS.has(was): look = g.LOOK_WAS[was]
		initials = str(c.get_value("play", "initials", initials)).to_upper().rpad(3, "A").substr(0, 3)
		weapon = clampi(int(c.get_value("play", "weapon", weapon)), 0, 5)
	if FileAccess.file_exists(TOP):
		var v = JSON.parse_string(FileAccess.get_file_as_string(TOP))
		if v is Array:
			tops["0"] = _clean_top(v)   # the old single top ten becomes SPREAD's
		elif v is Dictionary:
			for k in v:
				if v[k] is Array: tops[str(k)] = _clean_top(v[k])
	bounties = preload("res://scripts/bounties.gd").new()
	top = _top_for(weapon)
	view_weapon = weapon
	if g.weapons != null: g.weapons.set_idx(weapon)

func _clean_top(v: Array) -> Array:
	var out := []
	for r in v:
		if r is Dictionary and r.has("s") and r.has("n"):
			out.append({"n": str(r.n).substr(0, 3), "s": int(r.s), "c": bool(r.get("c", false))})
	out.sort_custom(func(a, b): return a.s > b.s)
	return out.slice(0, 10)

func _top_for(i: int) -> Array:
	if not tops.has(_key(i)): tops[_key(i)] = []
	return tops[_key(i)]

# Fever runs pay more, so they keep their own top tens (the "o" tables; the old rules' plain ones are no longer written)
func _key(i: int) -> String:
	if g.tour: return "tour_%d" % i
	if g.course_id != "": return "c_%s_%d" % [g.course_id, i]      # a new stage keeps its own top tens
	return str(i) + "o"

func use_table() -> void:
	top = _top_for(weapon)

# pick a gun: the weapons, its top ten and the saved pick all follow
func set_weapon(i: int, keep: bool = true) -> void:
	weapon = posmod(i, 6)
	view_weapon = weapon
	if g.weapons != null: g.weapons.set_idx(weapon)
	top = _top_for(weapon)
	mark = -1
	if keep: save()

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
	c.set_value("view", "glow", glow)
	c.set_value("view", "crt", crt)
	c.set_value("view", "hit_light", hit_light)
	c.set_value("play", "rumble", rumble)
	c.set_value("play", "look", look)
	c.set_value("play", "look_name", g.LOOKS[look])
	c.set_value("play", "initials", initials)
	c.set_value("play", "weapon", weapon)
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
	tops[_key(weapon)] = top
	view_weapon = weapon
	mark = top.find(r)
	var f := FileAccess.open(TOP, FileAccess.WRITE)
	if f != null: f.store_string(JSON.stringify(tops))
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
	view_weapon = weapon
	mark = -1
	then_reload = false
	_open("scores")

func open_options(from: String) -> void:
	back_to = from
	_open("options")

func open_bounties(from: String) -> void:
	back_to = from
	_open("bounties")

func _close() -> void:
	var was := view
	view = ""
	vt = 0.0
	row = PAUSE_ROWS.find("BOUNTIES" if was == "bounties" else "OPTIONS") if back_to == "pause" else (TITLE_ROWS.find("HIGH SCORES" if was == "scores" else "OPTIONS") if back_to == "title" else 0)

# PRESS START, once each time the game is opened, before the title menu (scripts/front.gd draws it; wide windows only)
static var booted := false
var boot_go := false
func open_boot() -> void:
	booted = true
	_open("boot")

# Enter picks a row on every menu, as release does
var enter_at := -9
func _entered() -> bool:
	if Engine.get_process_frames() - enter_at > 1: return false
	enter_at = -9
	return true

# a press that came from a keyboard letter types on the name screen and does not count as a pad or arrow press
func _act(a: String) -> bool:
	if a == "release" and view != "names" and _entered(): return true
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
		"boot":
			if boot_go or _act("release") or _act("pause"):
				boot_go = false
				view = ""
				vt = 0.0
				row = 0
				g.sfx.play("bio_coin", 0.5, 0.0)
		"hangar":
			_hangar_tick(dt)
			if _act("left"): _hangar_pick(-1)
			elif _act("right"): _hangar_pick(1)
			elif _act("back"): _hangar_leave("back")
			elif _act("pause"):
				# Esc and P go back; the pad's Start flies (HTML hangarKey)
				if Input.is_physical_key_pressed(KEY_ESCAPE) or Input.is_physical_key_pressed(KEY_P):
					_hangar_leave("back")
				else:
					_hangar_leave("fly")
			elif _act("release"): _hangar_leave("fly")
		"options":
			if _act("up"): _step(-1, OPT_ROWS.size())
			elif _act("down"): _step(1, OPT_ROWS.size())
			elif _act("left"): _change(-1)
			elif _act("right"): _change(1)
			elif _act("release"):
				if OPT_ROWS[row] == "BACK": _close()
				else: _change(1)
			elif _act("pause") or _act("back"): _close()
		"scores":
			if _act("left"): view_weapon = posmod(view_weapon - 1, 6)
			elif _act("right"): view_weapon = posmod(view_weapon + 1, 6)
			elif vt > 0.5 and (_act("release") or _act("pause") or _act("back")):
				if then_reload: g.get_tree().reload_current_scene()
				else: _close()
		"bounties":
			if vt > 0.5 and (_act("release") or _act("pause") or _act("back")): _close()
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
	if not ev.pressed or ev.echo: return false
	var kc := ev.physical_keycode
	if view != "names":
		if (kc == KEY_ENTER or kc == KEY_KP_ENTER) and not ev.alt_pressed and (view != "" or g.mode == "title" or g.paused or g.over_t >= 0.0):
			if view == "boot": boot_go = true
			else: enter_at = Engine.get_process_frames()
			return true
		if view == "boot" and kc == KEY_SPACE: boot_go = true
		return false
	if kc == KEY_ENTER or kc == KEY_KP_ENTER: _name_keep()
	elif kc == KEY_BACKSPACE: _move(-1)
	elif kc >= KEY_A and kc <= KEY_Z: _type(char(kc))
	elif kc >= KEY_0 and kc <= KEY_9: _type(char(kc))
	elif kc == KEY_PERIOD: _type(".")
	elif kc == KEY_MINUS: _type("-")
	elif kc == KEY_SPACE: _type(" ")
	else: return false
	return true

func _step(d: int, n: int) -> void:
	row = posmod(row + d, n)
	g.sfx.play("bio_coin", 0.3, 0.0, 1.2)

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
		"GLOW": glow = not glow
		"HIT LIGHT": hit_light = not hit_light
		"RUMBLE":
			rumble = not rumble
			if rumble: g.rumble(0.5, 0.3, 0.2)   # a short buzz so you feel it's on
		"CRT":
			crt = not crt
			g.set_crt(crt or g.look in g.LOOK_CRT)
	_apply_audio()
	save()

func _value(r: String) -> String:
	match r:
		"MUSIC": return str(music_vol)
		"EFFECTS": return str(sfx_vol)
		"FLASHES": return "SOFT" if soft_flash else "FULL"
		"STORY": return "ON" if story else "OFF"
		"GLOW": return "ON" if glow else "OFF"
		"HIT LIGHT": return "ON" if hit_light else "OFF"
		"RUMBLE": return "ON" if rumble else "OFF"
		"CRT": return "ON" if crt else "OFF"
	return ""

# the title and pause menus: up and down pick a row, release takes it
func menu_tick(rows: Array) -> String:
	if _act("up"): _step(-1, rows.size())
	elif _act("down"): _step(1, rows.size())
	elif _act("release"):
		# BOUNTIES opens here, inside menus, so game.gd's pause match needs no new arm
		if rows[row] == "BOUNTIES":
			open_bounties("pause")
			return ""
		return rows[row]
	return ""

# ---------------------------------------------------------------- drawing

func _font() -> Font:
	return ThemeDB.fallback_font

# HO-08 typography: tracked caps drawn glyph by glyph (draw_string has no tracking).
# Barlow Condensed + IBM Plex Mono are Pat's pick (Dec 17) but no font files are in godot/ yet;
# that embedding is a binary handoff, so this shapes the fallback font and does not fake metrics.
func _caps_w(s: String, size: int, track: float) -> float:
	var f := _font()
	var w := 0.0
	for i in s.length():
		w += f.get_string_size(s[i], HORIZONTAL_ALIGNMENT_LEFT, -1, size).x + track
	return w - track if s.length() > 0 else 0.0

func _caps_left(x: float, y: float, s: String, size: int, col: Color, track: float = 2.0) -> void:
	var f := _font()
	var cx := x
	for i in s.length():
		g.draw_string(f, Vector2(cx, y), s[i], HORIZONTAL_ALIGNMENT_LEFT, -1, size, col)
		cx += f.get_string_size(s[i], HORIZONTAL_ALIGNMENT_LEFT, -1, size).x + track

func _caps(y: float, s: String, size: int, col: Color, track: float = 2.0) -> void:
	_caps_left((g.W - _caps_w(s, size, track)) / 2.0, y, s, size, col, track)

# the spinning bronze token: a diamond turning on its vertical axis, the menu cursor
func _token(cx: float, cy: float, a: float) -> void:
	var w := 5.0 * absf(cos(vt * 3.2)) + 1.0
	g.draw_colored_polygon(PackedVector2Array([Vector2(cx, cy - 7), Vector2(cx + w, cy), Vector2(cx, cy + 7), Vector2(cx - w, cy)]), Color(C_BRONZE, a))
	g.draw_circle(Vector2(cx, cy), 1.4, Color(g.C_BONE, a))

func _hairline(cx: float, y: float, half: float, a: float) -> void:
	g.draw_rect(Rect2(cx - half, y, half * 2.0, 1), Color(C_BRONZE_DK, a))
	g.draw_rect(Rect2(cx - half, y, 14, 1), Color(C_BRONZE, a))
	g.draw_rect(Rect2(cx + half - 14, y, 14, 1), Color(C_BRONZE, a))

# HO-08 Blackened Bronze frame: quiet side rails and corner ticks, bronze never gold.
func _frame(a: float, top: float = 108.0, bottom: float = 470.0, inset: float = 28.0) -> void:
	var x0 := inset
	var x1: float = g.W - inset
	for x in [x0, x1]:
		g.draw_rect(Rect2(x, top, 1, bottom - top), Color(C_BRONZE_DK, a * 0.55))
	for pair in [[x0, top, 1.0, 1.0], [x1, top, -1.0, 1.0], [x0, bottom, 1.0, -1.0], [x1, bottom, -1.0, -1.0]]:
		var cx: float = pair[0]
		var cy: float = pair[1]
		g.draw_rect(Rect2(minf(cx, cx + pair[2] * 16.0), cy, 16, 1), Color(C_BRONZE, a * 0.9))
		g.draw_rect(Rect2(cx, minf(cy, cy + pair[3] * 16.0), 1, 16), Color(C_BRONZE, a * 0.9))

func draw_rows(rows: Array, y0: float, a: float) -> void:
	for i in rows.size():
		var on := i == row
		var y := y0 + i * 22.0
		if on:
			_token(g.W / 2.0 - 62, y - 4, a)
			_hairline(g.W / 2.0, y + 5, 56, a * 0.8)
		_caps(y, rows[i], 12, Color(g.C_BONE if on else g.C_HUD, a * (1.0 if on else 0.65)), 3.0)

func draw() -> void:
	if view == "": return
	var f := _font()
	var W: float = g.W
	g.draw_rect(Rect2(0, 0, W, g.H), Color(0.02, 0.02, 0.04, 0.82))
	var a := minf(1.0, vt * 4.0)
	match view:
		"hangar":
			_draw_hangar(a)
		"options":
			_frame(a, 108.0, 410.0)
			_head("OPTIONS", a)
			for i in OPT_ROWS.size():
				var r: String = OPT_ROWS[i]
				var on := i == row
				var y := 186.0 + i * 19.0 # 10 rows end at 357, clear of the instructions at 372 (HO-08)
				if on:
					_token(64, y - 4, a)
					_hairline(W / 2.0, y + 6, 118, a * 0.8)
				var col := Color(g.C_BONE if on else g.C_HUD, a * (1.0 if on else 0.65))
				if r == "BACK":
					_caps(y, r, 12, col, 3.0)
					continue
				_caps_left(76, y, r, 12, col, 2.0)
				var v := _value(r)
				if r == "MUSIC" or r == "EFFECTS":
					var n: int = music_vol if r == "MUSIC" else sfx_vol
					for k in 10:
						g.draw_rect(Rect2(196 + k * 8, y - 9, 6, 8), Color(g.C_BONE if k < n else g.C_HUD, a * (0.9 if k < n else 0.18)))
				else:
					_caps_left(196, y, ("<  %s  >" % v) if on else v, 12, col, 2.0)
			g.draw_string(f, Vector2(0, 372), "UP / DOWN TO PICK  ·  LEFT / RIGHT TO CHANGE", HORIZONTAL_ALIGNMENT_CENTER, W, 9, Color(g.C_HUD, a * 0.5))
			g.draw_string(f, Vector2(0, 388), "START / ESC TO GO BACK", HORIZONTAL_ALIGNMENT_CENTER, W, 9, Color(g.C_HUD, a * 0.5))
		"scores":
			_frame(a, 108.0, 470.0)
			_head("TOP TEN", a)
			var shown := _top_for(view_weapon)
			_caps(186, g.weapons.WPN[view_weapon].name + ("  FEVER" if _key(0) == "0f" else ""), 11, Color(g.weapons.WPN[view_weapon].ramp[1], a), 3.0)
			if shown.is_empty():
				g.draw_string(f, Vector2(0, 260), "NO RUNS YET", HORIZONTAL_ALIGNMENT_CENTER, W, 12, Color(g.C_HUD, a * 0.6))
			for i in shown.size():
				var r: Dictionary = shown[i]
				var y := 206.0 + i * 21.0
				var on := i == mark and view_weapon == weapon
				if on:
					_token(56, y - 4, a)
					_hairline(W / 2.0, y + 5, 124, a * (0.6 + 0.3 * sin(vt * 5.0)))
				var col := Color(g.C_BONE if on or i == 0 else g.C_HUD, a * (1.0 if on or i < 3 else 0.7))
				if i > 0: g.draw_rect(Rect2(64, y - 16, W - 128, 1), Color(C_BRONZE_DK, a * 0.28))
				g.draw_string(f, Vector2(64, y), "%2d" % (i + 1), HORIZONTAL_ALIGNMENT_LEFT, -1, 11, Color(C_BRONZE if i < 3 else C_BRONZE_DK, a * (1.0 if i < 3 else 0.8)))
				g.draw_string(f, Vector2(96, y), r.n, HORIZONTAL_ALIGNMENT_LEFT, -1, 12, col)
				g.draw_string(f, Vector2(0, y), _commas(r.s), HORIZONTAL_ALIGNMENT_RIGHT, W - 104, 12, col)
				if r.c: g.draw_string(f, Vector2(W - 100, y), "CLEAR", HORIZONTAL_ALIGNMENT_LEFT, -1, 8, Color(C_BRONZE, a * 0.95))
			var pa := (0.75 + 0.25 * sin(vt * 4.0)) * a
			g.draw_string(f, Vector2(0, 446), "LEFT / RIGHT: WEAPON  ·  PRESS RELEASE", HORIZONTAL_ALIGNMENT_CENTER, W, 10, Color(g.C_HUD, pa))
		"bounties":
			_frame(a, 108.0, 470.0)
			_head("BOUNTIES", a)
			_caps(186, "%d OF 5 STARS" % bounties.stars(), 11, Color(C_BRONZE, a), 3.0)
			for i in bounties.GOALS.size():
				var gl: Dictionary = bounties.GOALS[i]
				var y: float = 224.0 + i * 44.0
				var on: bool = bounties.has(gl.id)
				if i > 0: g.draw_rect(Rect2(64, y - 19, W - 128, 1), Color(C_BRONZE_DK, a * 0.28))
				_star(74, y - 4, 7, on, a)
				_caps_left(88, y, gl.name, 12, Color(g.C_BONE if on else g.C_HUD, a * (1.0 if on else 0.75)), 2.0)
				var pr: String = bounties.progress(g, gl.id)
				if pr != "": g.draw_string(f, Vector2(W - 164, y), pr, HORIZONTAL_ALIGNMENT_RIGHT, 100, 9, Color(C_BRONZE, a * 0.9))
				g.draw_string(f, Vector2(88, y + 15), gl.desc, HORIZONTAL_ALIGNMENT_LEFT, W - 140, 8, Color(g.C_HUD, a * 0.6))
			var pa2 := (0.75 + 0.25 * sin(vt * 4.0)) * a
			g.draw_string(f, Vector2(0, 446), "PRESS RELEASE TO GO BACK", HORIZONTAL_ALIGNMENT_CENTER, W, 10, Color(g.C_HUD, pa2))
		"names":
			_frame(a, 108.0, 410.0)
			_head("NEW HIGH SCORE", a)
			_caps(202, _commas(names.s), 20, Color(C_BRONZE, a), 2.0)
			g.draw_string(f, Vector2(0, 222), "ENTER YOUR INITIALS", HORIZONTAL_ALIGNMENT_CENTER, W, 10, Color(g.C_HUD, a * 0.7))
			for k in 3:
				var x := W / 2.0 - 60.0 + k * 60.0
				var on: bool = k == names.i
				if on:
					g.draw_rect(Rect2(x - 22, 252, 44, 1), Color(C_BRONZE, a * (0.7 + 0.3 * sin(vt * 6.0))))
					g.draw_rect(Rect2(x - 22, 303, 44, 1), Color(C_BRONZE, a * (0.7 + 0.3 * sin(vt * 6.0))))
					var tc := Color(g.C_HUD, a * 0.6)
					g.draw_colored_polygon(PackedVector2Array([Vector2(x, 240), Vector2(x + 6, 247), Vector2(x - 6, 247)]), tc)
					g.draw_colored_polygon(PackedVector2Array([Vector2(x, 316), Vector2(x + 6, 309), Vector2(x - 6, 309)]), tc)
				g.draw_string(f, Vector2(x - 22, 292), NAME_CH[names.ch[k]], HORIZONTAL_ALIGNMENT_CENTER, 44, 34, Color(g.C_BONE, a))
			g.draw_string(f, Vector2(0, 360), "UP / DOWN: LETTER  ·  RELEASE: NEXT, THEN KEEP", HORIZONTAL_ALIGNMENT_CENTER, W, 9, Color(g.C_HUD, a * 0.55))
			g.draw_string(f, Vector2(0, 376), "KEYBOARD: TYPE THE LETTERS, ENTER TO KEEP", HORIZONTAL_ALIGNMENT_CENTER, W, 9, Color(g.C_HUD, a * 0.55))

# a five-point star: bronze when the bounty is met (gold stays pickups only), dim when it is not
func _star(cx: float, cy: float, r: float, on: bool, a: float) -> void:
	var pts := PackedVector2Array()
	for i in 10:
		var ang := -PI / 2.0 + i * PI / 5.0
		var rr := r * 0.45 if i % 2 else r
		pts.append(Vector2(cx + cos(ang) * rr, cy + sin(ang) * rr))
	g.draw_colored_polygon(pts, Color(C_BRONZE if on else C_BRONZE_DK, a * (1.0 if on else 0.45)))

func _head(s: String, a: float) -> void:
	var hw := _caps_w(s, 24, 4.0)
	_caps_left((g.W - hw) / 2.0 + 1.0, 151, s, 24, Color(g.C_WINE, a), 4.0)
	_caps_left((g.W - hw) / 2.0, 150, s, 24, Color(g.C_BONE, a), 4.0)
	_hairline(g.W / 2.0, 162, 110, a)

static func _commas(n: int) -> String:
	var s := str(n)
	var out := ""
	while s.length() > 3:
		out = "," + s.substr(s.length() - 3) + out
		s = s.substr(0, s.length() - 3)
	return s + out

# ---------------------------------------------------------------- the hangar (weapon select)
# HTML 12h-hangar.js: the show loops in 9.5 s — bare 0-0.8, armour growing on to 3.2, open fire to 5.2,
# Focus to 7.6, open to the end — firing at two practice targets drifting above, off to each side, so the
# lock-on darts have somewhere to go. The demo flies the real gun (weapons.gd) at real target foes with
# endless health; nothing here scores or sounds, and leaving puts every borrowed thing back.
const HANGAR_LEN := 9.5
const HANGAR_Y := 400.0          # low, so the shots have room to show (Pat, Dec 23)
const HANGAR_SC := 1.4          # the hunter ship shown big
var hangar_result := ""         # "fly" or "back", read by game.gd's title tick
var hg_t := 0.0
var hg_n := 0                   # plates grown on so far in the show
var hg_fire := 0.0
var hg_targets: Array = []

func open_hangar() -> void:
	hangar_result = ""
	_open("hangar")
	_hangar_reset()

func _hangar_reset() -> void:
	g.bolts.clear()
	g.parts.clear()
	for e in hg_targets:
		g.foes.erase(e)
	hg_targets.clear()
	for i in 3:
		g.rings[i].fill(null)
	g.pos = Vector2(g.W / 2.0, HANGAR_Y)
	g.focus = false
	g.hvk = 0.0
	g.shell_k = 1.0
	g.bank = 0.0
	g.weapons.demo = true
	g.weapons.reset_run()
	hg_t = 0.0
	hg_n = 0
	hg_fire = 0.3
	for pair in [[-1.0, 0.0], [1.0, 1.7]]:
		var e = g.new_foe("", g.W / 2.0 + pair[0] * 50.0, HANGAR_Y - 258.0, 1.0e9, 0)
		e.boxes = [Vector3(0, 0, 7)]
		e.touch = false
		e.draw_kind = "none"
		e.upd = func(f, dt): pass
		e.d = {"sd": pair[0], "ph": pair[1], "t": 0.0}
		hg_targets.append(e)

func _hangar_pick(d: int) -> void:
	set_weapon(weapon + d)
	g.sfx.play("bio_coin", 0.5, 0.0, 0.9 + weapon * 0.08)
	_hangar_reset()

func _hangar_leave(result: String) -> void:
	if g.front != null: g.front.keep_show()
	for e in hg_targets:
		g.foes.erase(e)
	hg_targets.clear()
	g.bolts.clear()
	g.parts.clear()
	for i in 3:
		g.rings[i].fill(null)
	g.pos = g.START
	g.focus = false
	g.hvk = 0.0
	g.shell_k = 1.0
	g.bank = 0.0
	g.weapons.demo = false
	g.weapons.reset_run()
	_ship_leave()
	view = ""
	vt = 0.0
	hangar_result = result

# the ship's own clock runs on hg_clock while the show is up: the game's clock stands still on the title
var hg_clock := 0.0
func _hangar_tick(dt: float) -> void:
	var t0: float = g.t
	hg_clock += dt
	g.t = hg_clock
	_show_tick(dt)
	g.t = t0

func _show_tick(dt: float) -> void:
	hg_t += dt
	if hg_t >= HANGAR_LEN:
		_hangar_reset()
		return
	for i in 3:
		g.ring_rot[i] = fmod(g.ring_rot[i] + g.RING_SPIN[i] * dt, TAU)
	# the armour grows on in the order a run grows it: ring by ring, slot by slot
	var want := clampi(int(floor((hg_t - 0.8) / 2.4 * 36.0)), 0, 36)
	while hg_n < want:
		var k := hg_n
		hg_n += 1
		var ri := 0
		while k >= g.RING_N[ri]:
			k -= g.RING_N[ri]
			ri += 1
		g.rings[ri][k] = g.new_plate(ri, k)
	g.focus = hg_t > 5.2 and hg_t < 7.6
	g.hvk = move_toward(g.hvk, 1.0 if g.focus else 0.0, dt / 0.2)
	g.shell_k += ((0.74 if g.focus else 1.0) - g.shell_k) * minf(1.0, 10.0 * dt)
	# the ship sways gently so its bank shows; it holds still in Focus
	var x0: float = g.pos.x
	g.pos = Vector2(g.W / 2.0 + 22.0 * sin(hg_t * TAU * 2.0 / HANGAR_LEN) * (1.0 - 0.7 * smoothstep(5.0, 5.9, hg_t) + 0.7 * smoothstep(7.6, 8.5, hg_t)), HANGAR_Y)
	g.bank += (clampf((g.pos.x - x0) / maxf(dt, 0.001) / 60.0, -1.0, 1.0) - g.bank) * minf(1.0, 11.0 * dt)
	_ship_tick(dt)
	for e in hg_targets:
		e.d.t += dt
		e.x = g.W / 2.0 + e.d.sd * (34.0 + 16.0 * sin(e.d.t * 0.9 + e.d.ph))
		e.y = HANGAR_Y - 250.0 + 10.0 * sin(e.d.t * 1.3 + e.d.ph)
	# LEECH has no grafts to wake it here, so the show cycles its frenzy depth instead of leaving it bare
	if weapon == 5:
		g.weapons.leech_depth = 1 + int(hg_t / 2.2) % 3
		g.weapons.leech_t = 1.0
	g.weapons.tick(dt)
	hg_fire -= dt
	if hg_t > 0.3 and hg_fire <= 0.0:
		hg_fire = 0.07
		g.weapons.fire()
	g._tick_bolts(dt)
	g._tick_parts(dt)
	# shots that climb past the targets leave the show
	g.bolts.assign(g.bolts.filter(func(b): return b.y > HANGAR_Y - (420.0 if g.hud != null and g.hud.wide else 280.0)))

# the whole ship as it flies: bank frames, both sash tails, the trinket chain, engine fire and the seam pulse in the
# picked gun's colour (Pat, Dec 23), without the graft pearls. hunter.gd's own pieces, stepped and drawn from here
const SHOW_HEAT := 0.575                # how hard the heart beats in the show: a mid-run infection
func _ship_tick(dt: float) -> void:
	var u = g.hunter
	if u == null or not u.ok() or dt <= 0.0: return
	u.vx = clampf((g.pos.x - u.x0) / dt, -600, 600)
	u.ax = clampf((u.vx - u.vx0) / dt, -3000, 3000)
	u.x0 = g.pos.x
	u.y0 = g.pos.y
	u.vx0 = u.vx
	u.bank_imp = (u.bank_v() - u.bank0) / dt
	u.bank0 = u.bank_v()
	u.fwd += (0.0 - u.fwd) * minf(1.0, dt * 12.0)
	u.side += (clampf(u.vx / 260.0, -1, 1) - u.side) * minf(1.0, dt * 12.0)
	var r: Dictionary = u.rg()
	for i in 2: u._chain_step(r.cl, r.cr, u.ax / 2.0, dt / 2.0)
	u._sash_step("hv_tl", r.tl, u.rig.tail.l, 0.0, dt)
	u._sash_step("hv_tr", r.tr, u.rig.tail.r, 1.9, dt)
	if u.graft != null: u.graft.tick(dt)

func _ship_draw(at: Vector2, sc: float) -> void:
	var u = g.hunter
	if u == null or not u.ok() or not g.tex.has(u.key()): return
	var t0: float = g.t
	var ht0: float = g.heat
	g.t = hg_clock
	g.heat = SHOW_HEAT
	g.draw_set_transform(at, 0.0, Vector2(sc, sc))
	if u.graft != null: u.body(0.0, 0.0)
	else:
		u._sash_draw("hv_tl", 0.0, 0.0)
		u._sash_draw("hv_tr", 0.0, 0.0)
		u._engines(0.0, 0.0, u.rg())
		g._spr(u.key(), Vector2.ZERO)
	u._pulse(0.0, 0.0, u.key())
	u._chain_draw(0.0, 0.0)
	g.draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
	g.t = t0
	g.heat = ht0

func _ship_leave() -> void:
	var u = g.hunter
	if u == null: return
	u.reset()
	u.x0 = g.pos.x
	u.vx0 = 0.0
	u.bank0 = 0.0
	u.fwd = 0.0
	u.side = 0.0

# the show alone, on black: front.gd sets it into the hangar's dark stripe
func draw_show() -> void:
	g.draw_rect(Rect2(0, 0, g.W, g.H), Color(0.039, 0.027, 0.035))
	_draw_demo(1.0)

func _draw_hangar(a: float) -> void:
	var f := _font()
	var W: float = g.W
	var gun: Dictionary = g.weapons.gun()
	var r: Array = gun.ramp
	g.draw_string(f, Vector2(24, 36), "HANGAR", HORIZONTAL_ALIGNMENT_LEFT, -1, 12, Color(g.C_BONE, a * 0.9))
	var prev: String = g.weapons.WPN[posmod(weapon - 1, 6)].name
	var next: String = g.weapons.WPN[posmod(weapon + 1, 6)].name
	g.draw_string(f, Vector2(8, 82), prev, HORIZONTAL_ALIGNMENT_CENTER, 100, 10, Color(g.C_HUD, a * 0.45))
	g.draw_string(f, Vector2(W - 108, 82), next, HORIZONTAL_ALIGNMENT_CENTER, 100, 10, Color(g.C_HUD, a * 0.45))
	for pair in [[22.0, -1.0], [W - 22.0, 1.0]]:
		var cx: float = pair[0]
		var sd: float = pair[1]
		g.draw_polyline(PackedVector2Array([Vector2(cx - sd * 5, 68), Vector2(cx + sd * 5, 76), Vector2(cx - sd * 5, 84)]),
			Color(r[1], a), 2.0)
	g.draw_string(f, Vector2(1, 89), gun.name, HORIZONTAL_ALIGNMENT_CENTER, W, 34, Color(r[2], a))
	g.draw_string(f, Vector2(0, 88), gun.name, HORIZONTAL_ALIGNMENT_CENTER, W, 34, Color(Color.WHITE, a))
	_hairline(W / 2.0, 98, 95, a)
	# hangar hero treatment: a dark bronze-railed stage behind the ship, gun-colour hairline
	g.draw_rect(Rect2(36, 118, W - 72, 392), Color(0.03, 0.03, 0.05, a * 0.55))
	_frame(a, 118.0, 510.0, 36.0)
	g.draw_rect(Rect2(36, 118, W - 72, 1), Color(r[1], a * 0.5))
	_draw_demo(a)
	g.draw_string(f, Vector2(0, 532), gun.a, HORIZONTAL_ALIGNMENT_CENTER, W, 10, Color(Color.WHITE, a))
	g.draw_string(f, Vector2(0, 547), gun.b, HORIZONTAL_ALIGNMENT_CENTER, W, 9, Color(r[1], a))
	var hi := 0
	if not top.is_empty():
		hi = top[0].s
	var focus_word := "SLOW" if gun.focus_k < 0.4 else ("FAST" if gun.focus_k > 0.5 else "MEDIUM")
	g.draw_string(f, Vector2(0, 568), "%d / 6   FOCUS %s   HI %08d" % [weapon + 1, focus_word, hi],
		HORIZONTAL_ALIGNMENT_CENTER, W, 9, Color(g.C_BONE, a * 0.85))
	g.draw_string(f, Vector2(0, 590), "LEFT / RIGHT: WEAPON  ·  RELEASE / START: FLY  ·  ESC: BACK",
		HORIZONTAL_ALIGNMENT_CENTER, W, 8, Color(g.C_HUD, a * 0.7))

func _draw_demo(a: float) -> void:
	# the two practice targets: a turning hexagon and a cross, in player cyan
	for e in hg_targets:
		var col := Color(Color8(0x9f, 0xd8, 0xff), (0.55 + 0.25 * sin(hg_t * 6.0 + e.d.ph)) * a)
		var pts := PackedVector2Array()
		for k in 7:
			var q = k / 6.0 * TAU + e.d.t * 0.6
			pts.append(Vector2(e.x + cos(q) * 7.0, e.y + sin(q) * 7.0))
		g.draw_polyline(pts, col, 1.0)
		g.draw_line(Vector2(e.x - 3, e.y), Vector2(e.x + 3, e.y), col, 1.0)
		g.draw_line(Vector2(e.x, e.y - 3), Vector2(e.x, e.y + 3), col, 1.0)
	g._draw_parts()
	g.weapons.draw_bolts()
	_ship_draw(g.pos, HANGAR_SC)
	g.weapons.draw_muzzle(g.pos, HANGAR_SC)
