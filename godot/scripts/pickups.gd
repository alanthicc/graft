extends RefCounted
# HO-09 (#17): the pickups, moved out of game.gd unchanged (Dec 19, Pat "Move the pickups"): gold coins from wiped
# bullets and graft cores. game.gd keeps one-line forwards with the old names (g.drop_core, g.coins, g.cores ...);
# the stage dice (rng) stay on the game, so every test run draws the same numbers in the same order.
# The star medals were removed with the old non-Fever rules (Pat, Dec 28: "remove it"; Dec 29 "Do all four").
var g
var coins: Array = []
var coin_n := 0                        # coins paid in this pour: the tick climbs with it
var cores: Array = []                  # graft cores dropped by vaults and core pods (pickup gold)

func _init(game) -> void:
	g = game

# ---------------------------------------------------------------- gold coins from wiped bullets
const COIN_COL := {"o": Color8(0x5a, 0x32, 0x08), "d": Color8(0xb8, 0x76, 0x1e), "g": Color8(0xe8, 0xb2, 0x4c),
	"l": Color8(0xff, 0xe4, 0x8a), "w": Color8(0xff, 0xf6, 0xdc)}
const COIN_FR := [
	["..ooo..", ".ollgo.", "olggggo", "olgddgo", "olggddo", ".oggdo.", "..ooo.."],
	[".ooo.", "ollgo", "olggo", "olgdo", "oggdo", "ogddo", ".ooo."],
	[".o.", "olo", "olo", "ogo", "ogo", "odo", ".o."],
	["o", "l", "g", "g", "g", "d", "o"]]
const COIN_SEQ := [0, 1, 2, 3, 2, 1]

func _tick_coins(dt: float) -> void:
	if coins.is_empty():
		coin_n = 0
		return
	var keep := []
	var tx: float = g.pos.x
	var ty: float = g.pos.y - 4.0
	for c in coins:
		c.t += dt
		if c.t < c.hov or not g.alive:
			c.vx *= 1.0 - dt * 5.0
			c.vy *= 1.0 - dt * 5.0
		else:
			var dx: float = tx - c.x
			var dy: float = ty - c.y
			var d := maxf(1.0, sqrt(dx * dx + dy * dy))
			if d < 12.0:
				g._ec("s_coin", g.add_score(c.v))
				coin_n += 1
				g.stats.gold += 1
				g.sfx.play("bio_coin", 0.45, 0.0, pow(2.0, minf(coin_n >> 3, 10) / 12.0), 35)
				continue
			var acc := 1500.0 + 2600.0 * minf(1.0, (c.t - c.hov) * 2.0)
			c.vx = (c.vx + dx / d * acc * dt) * (1.0 - dt * 4.0)
			c.vy = (c.vy + dy / d * acc * dt) * (1.0 - dt * 4.0)
		c.x += c.vx * dt
		c.y += c.vy * dt
		if c.t > 6.0: continue
		keep.append(c)
	coins = keep

func _draw_coins() -> void:
	for c in coins:
		var stream: bool = c.t >= c.hov
		var f: int = COIN_SEQ[int(floor(c.ph + c.t * (16.0 if stream else 7.0))) % COIN_SEQ.size()]
		var rows: Array = COIN_FR[f]
		var w: int = rows[0].length()
		var ox := roundf(c.x) - floorf(w / 2.0)
		var oy := roundf(c.y) - 3.0
		for yy in rows.size():
			var row: String = rows[yy]
			for xx in w:
				var ch := row[xx]
				if ch == ".": continue
				g.draw_rect(Rect2(ox + xx, oy + yy, 1, 1), COIN_COL[ch])
		if stream and f == 0:
			g.draw_rect(Rect2(ox + 2, oy + 1, 1, 1), COIN_COL["w"])


# ---------------------------------------------------------------- the graft core
# (HTML 09c-caches.js) in every vault and in a core pod: it pops up, drifts down, and pulls toward the ship once
# it comes within 64 (94 once pulling). Catching it grafts up to 12 plates, each a Fever step like any other; the ones a
# full shell can't take climb the number. Uncaught, it falls off the bottom and is lost. Gold: pickup language.
const CORE_GIFT := 12
const BUD_MAG := 54.0
const BUD_GET := 16.0
const BUD_FALL := 58.0
const CORE_GOLD := Color8(255, 224, 96)

func drop_core(x: float, y: float) -> void:
	cores.append({"x": x, "y": y, "vx": 0.0, "vy": -95.0, "t": 0.0, "pull": 0.0})

func _tick_cores(dt: float) -> void:
	var keep := []
	for c in cores:
		c.t += dt
		var dv: Vector2 = Vector2(g.pos.x - c.x, g.pos.y - c.y)
		var d := maxf(1.0, dv.length())
		if g.alive and d < BUD_MAG + 10.0 + (30.0 if c.pull > 0.0 else 0.0):
			c.pull = minf(1.0, c.pull + dt * 3.0)
			var acc: float = 700.0 * (0.4 + c.pull)
			c.vx += dv.x / d * acc * dt
			c.vy += dv.y / d * acc * dt
			c.vx *= 1.0 - dt * 3.0
			c.vy *= 1.0 - dt * 3.0
			if d < BUD_GET + 4.0:
				_catch_core(c)
				continue
		else:
			c.pull = 0.0
			c.vx += (sin(c.t * 1.7) * 10.0 - c.vx) * minf(1.0, dt * 2.0)
			c.vy += (BUD_FALL * 0.8 - c.vy) * minf(1.0, dt * 1.4)
		c.x = clampf(c.x + c.vx * dt, 8.0, g.W - 8.0)
		c.y += c.vy * dt
		if g.rng.randf() < dt * 14.0:
			g.part(c.x + g.rng.randf_range(-5, 5), c.y + g.rng.randf_range(-5, 5), 0.0, -14.0, 0.3, 1.0, "spark", CORE_GOLD)
		if c.y <= g.H + 14.0: keep.append(c)
	cores = keep

func _catch_core(c: Dictionary) -> void:
	var n := 0
	for i in CORE_GIFT:
		if not g.add_plate(c.x, c.y, false): break
		n += 1
	g._graft_heat(n, false, true)      # a core's plates are a step each, like any other
	# a core is its plates (Dec 28): the ones a full shell can't take climb the number, as grazes do; no hidden points
	if g.plate_count() >= 36 and n < CORE_GIFT: g._dare_add(float(CORE_GIFT - n) * g.FV.dare_max / 36.0)
	g._ec("cores"); g._ec("core_plates", n)
	g.spark(c.x, c.y, 20, CORE_GOLD, 200.0)
	g.spark(g.pos.x, g.pos.y, 12, Color8(255, 215, 154), 160.0)
	g.flash = maxf(g.flash, 0.1)

func _draw_cores() -> void:
	for c in cores:
		var k := "st_core%d" % (int(c.t * 6.0) % 4)
		var p := Vector2(c.x, c.y)
		# white corner brackets breathe round it, like every pickup
		var pulse := 0.75 + 0.25 * sin(c.t * 7.0)
		var q := roundf(20.0 + 2.0 * pulse)   # brackets round the 2x core
		var col := Color(1, 1, 1, 0.6 + 0.35 * pulse)
		for sx in [-1.0, 1.0]:
			for sy in [-1.0, 1.0]:
				var o := (p + Vector2(sx * q, sy * q)).round()
				g.draw_rect(Rect2(o.x - (3.0 if sx > 0 else 0.0), o.y, 4, 1), col)
				g.draw_rect(Rect2(o.x, o.y - (3.0 if sy > 0 else 0.0), 1, 4), col)
		# drawn 2x, a whole-pixel scale (Pat's play note, Dec 19: "too small compared to the medals")
		g._spr(k, p, 2.0)
		g._spr(k + "_glow", p, 2.0, Color(1, 1, 1, 0.45 + 0.3 * pulse))
