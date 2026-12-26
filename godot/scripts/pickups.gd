extends RefCounted
# HO-09 (#17): the pickups, moved out of game.gd unchanged (Dec 19, Pat "Move the pickups"): gold coins from wiped
# bullets, graft cores, star medals. game.gd keeps one-line forwards with the old names (g.drop_core, g.drop_medals,
# g.coins, g.cores, g.medals ...); medal_lv, the medal dice (mrng) and the stage dice (rng) stay on the game, so every
# test run draws the same numbers in the same order.
var g
var coins: Array = []
var coin_n := 0                        # coins paid in this pour: the tick climbs with it
var cores: Array = []                  # graft cores dropped by vaults and core pods (pickup gold)
var medals: Array = []                 # star medals (buds in the HTML): the risky half of the score
var reset_cue_at := -10.0              # last MEDALS RESET cue (game time): one consolidated cue, never a stack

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
				g.add_score(c.v)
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
# it comes within 64 (94 once pulling). Catching it grafts up to 12 plates and scores 5000, or 10000 into a full
# shell. Uncaught, it falls off the bottom and is lost. Gold: pickup language.
const CORE_GIFT := 12
const CORE_PTS := 5000.0
const BUD_MAG := 54.0
const BUD_GET := 16.0
const BUD_FALL := 58.0
const CORE_GOLD := Color8(255, 224, 96)

func drop_core(x: float, y: float) -> void:
	cores.append({"x": x, "y": y, "vx": 0.0, "vy": -95.0, "t": 0.0, "pull": 0.0, "spin": 0.0})

func _tick_cores(dt: float) -> void:
	_tick_scraps(dt)
	var keep := []
	for c in cores:
		c.t += dt
		c.spin += dt * (15.0 + 26.0 * c.pull)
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
	g.add_score((CORE_PTS + (0.0 if n > 0 else CORE_PTS)) * g.chain_mult())   # a full shell takes the core as g.score
	g.spark(c.x, c.y, 20, CORE_GOLD, 200.0)
	g.spark(g.pos.x, g.pos.y, 12, Color8(255, 215, 154), 160.0)
	g.flash = maxf(g.flash, 0.1)
	waves.append({"t": 0.0})
	g.sfx.play("bio_medal2", 0.9, 0.0, 1.0, 60)

# The pickup is what it gives you: a gold crest in two halves round a hot core, spinning like a coin (Pat, Dec 26: "makes you attracted to it").
# Soft light breathes round it, sparks circle it in depth and fall inward, and it burns brighter and spins faster as the ship comes near.
func _draw_cores() -> void:
	for c in cores:
		var p := Vector2(c.x, c.y)
		var d: float = p.distance_to(g.pos)
		var near: float = clampf(1.0 - (d - 40.0) / 130.0, 0.0, 1.0)
		var br := 0.5 + 0.5 * sin(c.t * 5.0)
		g.lamp(p, 54.0 + 5.0 * br + 14.0 * near, Color(1.0, 0.66, 0.18, 0.40 + 0.10 * br + 0.16 * near))
		for side in 2:      # sparks behind it, then the crest, then the sparks in front
			for i in 7:
				var u := fmod(c.t * 0.55 + i / 7.0, 1.0)
				var a: float = i * 2.4 + c.t * 2.2
				if (sin(a) > 0.0) != (side == 1): continue
				var r := 38.0 * (1.0 - u * u) + 6.0
				var q := (p + Vector2(cos(a) * r, sin(a) * r * 0.38 + (0.5 - u) * 16.0)).round()
				var k := minf(1.0, minf(u * 5.0, (1.0 - u) * 4.0)) * (1.0 if side == 1 else 0.55)
				g.draw_rect(Rect2(q, Vector2.ONE * (2.0 if side == 1 and u < 0.6 else 1.0)), Color(1.0, 0.92, 0.62, k))
			if side == 0: g.strip("st_mail", int(c.spin), 24, p, Color(1.0, 1.0, 1.0) * (1.12 + 0.12 * near) + Color(0, 0, 0, 1))
		# a glint as each face comes round to you
		var f := fposmod(c.spin, 24.0)
		var gl := maxf(0.0, 1.0 - absf(f - 2.0) / 2.0)
		if gl > 0.0:
			var o := (p + Vector2(-11, -15)).round()
			var L := int(round(7.0 * gl))
			g.draw_rect(Rect2(o.x - L, o.y, L * 2 + 1, 1), Color(1, 0.98, 0.88, gl))
			g.draw_rect(Rect2(o.x, o.y - L, 1, L * 2 + 1), Color(1, 0.98, 0.88, gl))
			g.lamp(o, 9.0 * gl, Color(1, 0.95, 0.75, 0.8 * gl))
	for w in waves:
		var u: float = w.t / 0.42
		g.lamp(g.pos, 34.0 + 60.0 * u, Color(1.0, 0.78, 0.32, 0.8 * (1.0 - u) * (1.0 - u)))

# ---------------------------------------------------------------- a supply crate bursting: lid and walls tumble off, light gets out
var scraps: Array = []
var waves: Array = []                  # the catch: gold light opening round the ship
var srng := RandomNumberGenerator.new()      # looks only: never the stage's dice

func break_crate(x: float, y: float, lit: bool) -> void:
	for q in [["st_lid", 0.0, -14.0, 20.0, -165.0], ["st_side", -22.0, 2.0, -120.0, -48.0], ["st_side", 22.0, 2.0, 124.0, -66.0], ["st_side", -8.0, 12.0, -52.0, 34.0], ["st_side", 12.0, 12.0, 60.0, 22.0]]:
		scraps.append({"k": q[0] + ("" if lit else "_b"), "x": x + q[1], "y": y + q[2], "vx": q[3] * srng.randf_range(0.85, 1.15), "vy": q[4], "f": srng.randf_range(0.0, 16.0), "vf": srng.randf_range(13.0, 21.0) * (1.0 if q[3] > 0.0 else -1.0), "t": 0.0, "lit": lit})
	for i in 16:
		var a := srng.randf_range(0.0, TAU)
		var v := srng.randf_range(50.0, 190.0)
		g.part(x, y, cos(a) * v, sin(a) * v, srng.randf_range(0.3, 0.7), srng.randf_range(1.0, 2.2), "ember", CORE_GOLD if lit else Color8(200, 196, 184))

func _tick_scraps(dt: float) -> void:
	for q in scraps:
		q.t += dt
		q.vx *= 1.0 - dt * 0.9
		q.vy += 150.0 * dt
		q.x += q.vx * dt
		q.y += q.vy * dt
		q.f += q.vf * dt
	scraps = scraps.filter(func(q): return q.t < 1.6 and q.y < g.H + 40.0)
	for w in waves: w.t += dt
	waves = waves.filter(func(w): return w.t < 0.42)

func draw_scraps() -> void:
	for q in scraps:
		var p := Vector2(q.x, q.y)
		if q.lit and q.t < 0.35: g.lamp(p, 26.0, Color(1.0, 0.7, 0.25, 0.7 * (1.0 - q.t / 0.35)))
		g.strip(q.k, int(q.f), 16, p, Color(1, 1, 1, minf(1.0, (1.6 - q.t) * 2.5)))

# ---------------------------------------------------------------- star medals
# (HTML 08c-buds.js) Shot-down heavies, wiped formations, pods, the vault and the bosses shed star medals on ribbons
# that burst out, then drift down swaying. Fly within 54 and they pull in; each catch pays more than the last
# (BUD_V, 50 up to 2000, no chain multiplier); let one fall off the bottom and the climb starts over at 50. The metal
# is set when a medal drops: bronze, silver from the 5th catch in a row, gold from the 9th. Gold rims and white
# corner brackets: pickup language. No "MEDAL LOST" popup (no text during fights).
const BUD_V := [50, 100, 150, 200, 300, 400, 600, 800, 1000, 1500, 2000]
const MEDAL_FACE := [Color8(240, 138, 60), Color8(228, 237, 246), Color8(255, 204, 34)]
const MEDAL_SPIN := 16

func medal_tier(lv: int) -> int: return 2 if lv >= 8 else (1 if lv >= 4 else 0)

# Fever without medals (Pat, Dec 23): the kill pays what its medals would have, at once. A boss's 22 come through drop_medals
func bank_medals(n: int, k: float = 1.0) -> int:
	if n <= 0: return 0
	var v: int = g.add_score(g.FV.medal_pay * n * k)
	g.stats.medals += n
	g.stats.medal_score += v
	g.stats["medal_units"] = float(g.stats.get("medal_units", 0.0)) + n * k
	if g._hv != null: g._hv.paid += v      # a throw's number over the ship counts it, and its kills already climb in sound
	elif n >= 2: g.sfx.play("bio_medal%d" % (2 if n >= 14 else (1 if n >= 4 else 0)), 0.7, 0.0, pow(2.0, minf(10.0, g.chain) / 12.0), 60)      # the medal's chime, rising with the Chain
	return v

func drop_medals(x: float, y: float, n: int, spd: float = 110.0) -> void:
	if g.fever_on:
		var v := bank_medals(n)
		if v > 0: g.popup(x - 40.0, y - 26.0, str(v), Color8(255, 204, 34))
		return
	g.stats["medals_out"] = int(g.stats.get("medals_out", 0)) + n
	for i in n:
		var a = g.mrng.randf_range(-PI * 0.95, -PI * 0.05)
		var s = g.mrng.randf_range(40.0, spd) if n > 1 else g.mrng.randf_range(10.0, 40.0)
		medals.append({"x": x + g.mrng.randf_range(-6, 6), "y": y + g.mrng.randf_range(-6, 6), "vx": cos(a) * s,
			"vy": sin(a) * s, "t": g.mrng.randf_range(0, 6), "r": g.mrng.randf_range(0, TAU), "pull": 0.0,
			"tier": medal_tier(g.medal_lv)})

func _tick_medals(dt: float) -> void:
	if medals.is_empty(): return
	var home: bool = g.clear_t >= 0.0          # the stage is won: every medal left flies home
	g.stats["medals_live"] = maxi(int(g.stats.get("medals_live", 0)), medals.size())
	var keep := []
	for b in medals:
		b.t += dt
		b.r += dt * 1.6
		var dv: Vector2 = Vector2(g.pos.x - b.x, g.pos.y - b.y)
		var d := maxf(1.0, dv.length())
		if home or (g.alive and d < BUD_MAG + (30.0 if b.pull > 0.0 else 0.0)):
			b.pull = minf(1.0, b.pull + dt * 3.0)
			var acc: float = (900.0 if home else 700.0) * (0.4 + b.pull)
			b.vx += dv.x / d * acc * dt
			b.vy += dv.y / d * acc * dt
			b.vx *= 1.0 - dt * 3.0
			b.vy *= 1.0 - dt * 3.0
			if d < BUD_GET and (g.alive or home):
				_catch_medal(b)
				continue
		else:
			b.pull = 0.0
			b.vx += (sin(b.t * 2.1) * 14.0 - b.vx) * minf(1.0, dt * 2.0)
			b.vy += (BUD_FALL - b.vy) * minf(1.0, dt * 1.6)
		b.x += b.vx * dt
		b.y += b.vy * dt
		if b.x < 6.0:
			b.x = 6.0
			b.vx = absf(b.vx)
		elif b.x > g.W - 6.0:
			b.x = g.W - 6.0
			b.vx = -absf(b.vx)
		if b.y > g.H + 10.0:
			# One consolidated cue (Dec 19 director review): a fast refill-and-lose loop used to stack
			# MEDALS RESET popups near the ship. Show it once under the MEDAL HUD line (top-right, away from
		# the ship at centre-bottom), then stay quiet for 4 s;
			# the reset itself still happens every time a medal is lost.
			# (Claude review: t restarts on a new run, so a cue time from the last run must not mute this one; and the
			# x is the view's, which pans with the ship; y 88 rises to 70, below the attack row)
			if g.medal_lv >= 2 and (g.t - reset_cue_at > 4.0 or g.t < reset_cue_at):
				reset_cue_at = g.t
				g.popup(g.pan + g.W - 88.0, 88.0, "MEDALS RESET", Color8(0xff, 0x80, 0x80))
			g.stats["medals_lost"] = int(g.stats.get("medals_lost", 0)) + 1
			g.medal_lv = 0                    # one lost: the climb starts over
			continue
		keep.append(b)
	medals = keep

func _catch_medal(b: Dictionary) -> void:
	var v := int(BUD_V[g.medal_lv] * float(b.get("k", 1.0)))
	var s0 = g.score
	g.popup(b.x - 40.0, b.y - 8.0, str(g.add_score(v)), MEDAL_FACE[b.tier])
	g.stats.medals += 1
	g.stats.medal_score += g.score - s0
	g.sfx.play("bio_medal%d" % b.tier, 0.95, 0.02, pow(2.0, minf(10, g.medal_lv) / 36.0), 40)
	for i in 5:
		var a = g.mrng.randf() * TAU
		g.part(b.x, b.y, cos(a) * 60.0, sin(a) * 60.0, 0.25, 1.0, "spark", MEDAL_FACE[b.tier])
	g.medal_lv = mini(BUD_V.size() - 1, g.medal_lv + 1)
	g.stats.medal_best = maxi(g.stats.medal_best, g.medal_lv)

func _draw_medals() -> void:
	var ink := Color8(12, 14, 18)
	for b in medals:
		var p := Vector2(b.x, b.y)
		# white corner brackets breathe round it over a dark rim, like the core: pickup language, not a bullet
		var pulse := 0.75 + 0.25 * sin(b.t * 7.0)
		var q := roundf(12.0 + 1.2 * pulse)
		var al := 0.55 + 0.35 * pulse
		for sx in [-1.0, 1.0]:
			for sy in [-1.0, 1.0]:
				var o := (p + Vector2(sx * q, sy * q)).round()
				g.draw_rect(Rect2(o.x - (3.0 if sx > 0 else 0.0) - 1.0, o.y - 1.0, 6, 3), Color(ink, al))
				g.draw_rect(Rect2(o.x - 1.0, o.y - (3.0 if sy > 0 else 0.0) - 1.0, 3, 6), Color(ink, al))
		for sx in [-1.0, 1.0]:
			for sy in [-1.0, 1.0]:
				var o := (p + Vector2(sx * q, sy * q)).round()
				g.draw_rect(Rect2(o.x - (3.0 if sx > 0 else 0.0), o.y, 4, 1), Color(1, 1, 1, al))
				g.draw_rect(Rect2(o.x, o.y - (3.0 if sy > 0 else 0.0), 1, 4), Color(1, 1, 1, al))
		var k := posmod(int(floor(b.r * 1.8 / TAU * MEDAL_SPIN)), MEDAL_SPIN)
		g._spr("bm_%d_%d" % [b.tier, k], p)
