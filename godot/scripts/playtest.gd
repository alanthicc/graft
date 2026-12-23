extends RefCounted
# The playtest diary (Pat, Dec 22 8:49 PM: "Create bots or agents that will play the game like a human and offer their feedback").
# --diary with --pilot and --who=beginner|careful|pat|expert. It writes what a person would have lived through, not what they felt:
#   D  once a second: time, section, plates, sickness, enemies up, bullets near, tightest gap, pink in reach, grafts, kills
#   T  a throw: plates, sickness, bullets wiped, kills in its window (1.2 s, cut short by the next throw so windows never
#      double-count; ordinary shot kills inside the window still count — release-owned accounting needs game.gd, Claude's lane),
#      how long a good throw had been continuously ready, was it a rescue
#   X  a death: the game's own death_by, how long the nearest shot had been on screen, plates and sickness lost
#   S  the run in numbers
# tools/agent/playtest.py runs the players and reads it. A bot cannot say if a game is fun; people read this and argue about it.
var g
var who := ""
var last := {"rel": 0, "thr": 0, "kill": 0, "graft": 0, "wiped": 0, "deaths": 0, "heat": 0.0, "n": 0, "danger": 0}
var born := {}
var next5 := 0.0
var next1 := 0.0
var gap := 99.0                        # tightest pass this second, past the kill radius
var ready_t := -1.0                    # since when a good throw has been there for the taking
var tempt := 0.0                       # seconds with a good throw ready AND more pink in reach: the pull
var ready_s := 0.0
var ready_gone := -1.0                 # when the good throw stopped being there; ready_t dies 0.6 s later
var clutch := 0                        # passes closer than 4 px that were lived through
var clutch_t := -9.0
var open: Array = []                   # throws whose kills are still being counted

func _init(game, w: String) -> void:
	g = game
	who = w

func sec() -> String: return str(g.stage.section).replace(" ", "_")

func tick() -> void:
	var t: float = g.t
	for b in g.shots:
		var id: int = b.get_instance_id()
		if not born.has(id): born[id] = t
		if g.alive: gap = minf(gap, Vector2(b.x, b.y).distance_to(g.pos) - (b.r * 0.55 + 1.6))
	if gap < 4.0 and g.alive and t - clutch_t > 0.5:
		clutch_t = t
		clutch += 1
	if g.stats.releases > last.rel:
		var n: int = g.stats.plates_thrown - last.thr
		open.append({"t": t, "n": n, "h": last.heat, "k": g.stats.kills, "w": int(last.wiped), "rel": g.stats.releases, "wait": t - ready_t if ready_t >= 0.0 else 0.0, "r": last.danger >= 9})
		ready_t = -1.0
	for o in open:
		var win: float = minf(1.2, t - o.t) if g.stats.releases > o.rel else 1.2
		if (t - o.t >= 1.2 or g.stats.releases > o.rel) and not o.has("done"):
			o.done = true
			print("T %.1f %s plates=%d sick=%d%% wiped=%d kills=%d waited=%.1f window=%.2f %s" % [o.t, sec(), o.n, int(o.h * 100.0), int(g.stats.get("wiped", 0)) - o.w, g.stats.kills - o.k, o.wait, win, "rescue" if o.r else "choice"])
	open = open.filter(func(o): return not o.has("done"))
	if g.stats.deaths > last.deaths:
		var near := 1e9
		var hit = null
		for b in g.shots_at_death:
			var d: float = Vector2(b.x, b.y).distance_to(g.pos)
			if d < near: near = d; hit = b
		var shown := t - float(born.get(hit.get_instance_id(), t)) if hit != null and near < 12.0 else -1.0
		var kill := "" if hit == null or near >= 12.0 else " look=%d red=%d pat=%s at=%d,%d" % [hit.look, int(hit.red), "ribbon" if hit.wv != 0.0 else ("bloom" if hit.av_t < 90.0 else ("stroke" if hit.hw != 0.0 else ("figure" if hit.fig != null else "straight %d" % int(Vector2(hit.vx, hit.vy).length())))), int(g.pos.x), int(g.pos.y)]
		print("X %.1f %s by=%s shown=%.1fs plates=%d sick=%d%%%s" % [t, sec(), g.death_by, shown, last.n, int(last.heat * 100.0), kill])
		ready_t = -1.0
	last.rel = g.stats.releases; last.thr = g.stats.plates_thrown; last.deaths = g.stats.deaths; last.heat = g.heat; last.n = g.plate_count(); last.wiped = int(g.stats.get("wiped", 0))
	if t >= next5:
		next5 = t + 0.2
		var near70 := 0
		var pink := 0
		for b in g.shots:
			var dx: float = b.x - g.pos.x
			var dy: float = b.y - g.pos.y
			if dx * dx + dy * dy < 4900.0: near70 += 1
			if not b.red and absf(dx) < 110.0 and dy > -190.0 and dy < 40.0: pink += 1
		last.danger = near70
		last.pink = pink
		last.crowd = _crowd()
		var good: bool = g.alive and last.n >= 8 and (last.crowd >= 5 or near70 >= 9)
		if good:
			ready_s += 0.2
			ready_gone = -1.0
			if ready_t < 0.0: ready_t = t
			if pink >= 8 and last.n < 36: tempt += 0.2
		elif ready_t >= 0.0:
			if ready_gone < 0.0: ready_gone = t
			if t - ready_gone > 0.6 or not g.alive or last.n < 8: ready_t = -1.0; ready_gone = -1.0
	if t >= next1 and born.size() > 400:
		var live := {}
		for b in g.shots: live[b.get_instance_id()] = true
		for id in born.keys():
			if not live.has(id): born.erase(id)
	if t >= next1:
		next1 = t + 1.0
		print("D %.0f %s n=%d sick=%d%% foes=%d near=%d gap=%s pink=%d graft+%d kill+%d%s x=%d y=%d score=%d" % [t, sec(), last.n, int(g.heat * 100.0), last.get("crowd", 0), last.danger, "%.0f" % gap if gap < 60.0 else "-", last.get("pink", 0), g.stats.grafts - last.graft, g.stats.kills - last.kill, "" if g.alive else " DEAD", int(g.pos.x), int(g.pos.y), int(g.score)])
		gap = 99.0
		last.graft = g.stats.grafts
		last.kill = g.stats.kills

func _crowd() -> int:
	var c := 0
	for f in g.foes:
		if not (f.dead or f.gone or f.invuln or f.dying) and f.y > 10.0 and f.y < 500.0 and f.x > 0.0 and f.x < g.W: c += 1
	return c

func report() -> String:
	return "S who=%s secs=%.0f score=%d deaths=%d grafts=%d shaves=%d throws=%d good_throw_ready=%.0fs tempted=%.0fs clutch=%d rotted=%d home=%d caught_back=%d medal_score=%d medals_out=%d medals_lost=%d medals_live=%d medal_goal=%.0fs medal_units=%.0f draws=%d drawn_deaths=%d" % [who, g.t, g.score, g.stats.deaths, g.stats.grafts, int(g.stats.get("shaves", 0)), g.stats.releases, ready_s, tempt, clutch, int(g.stats.get("rotted", 0)), int(g.stats.get("came_home", 0)), int(g.stats.get("caught_back", 0)), int(g.stats.medal_score), int(g.stats.get("medals_out", 0)), int(g.stats.get("medals_lost", 0)), int(g.stats.get("medals_live", 0)), float(g.stats.get("medal_goal", 0.0)), float(g.stats.get("medal_units", 0.0)), int(g.stats.get("draw_n", 0)), int(g.stats.get("drawn_deaths", 0))]
