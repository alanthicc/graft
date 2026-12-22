extends RefCounted
# Permanent bounty regression fixtures (director assignment, #17 7932517818; Muse).
# Run from game.gd _run_fixtures with one line (Duet's fold):
#   preload("res://scripts/bounty_fixtures.gd").run(self, Callable(self, "_check"))
# Pods are killed through the real shot path: stage.supply_pod spawns them, weapons.fire()
# shoots them, sim() ticks bolts/foes and polls the bounties exactly as a play run does.
# Every fixture uses a scratch save file, so Pat's stars in user://bounties.json are
# never read or written. The real menus.bounties and mode are restored at the end.

const Bounties := preload("res://scripts/bounties.gd")
const TMP := "user://bounty_fixtures.json"

static func _wipe() -> void:
	if FileAccess.file_exists(TMP):
		DirAccess.remove_absolute(TMP)

# a clean run state with an isolated bounties instance swapped in
static func _fresh(g):
	_wipe()
	var b = Bounties.new(TMP)
	g.menus.bounties = b
	g._reset()
	g.clear_t = -1.0
	g.mode = "play"
	g.autoplay = false
	g.weapons.set_idx(0)
	return b

# spawn a supply pod over the ship and shoot it open with the real guns
static func _shoot_pod(g, opts: Dictionary):
	var pod = g.stage.supply_pod(180.0, opts)
	pod.y = 320.0
	for i in 360:
		if i % 8 == 0:
			g.weapons.fire()
		g.sim(g.STEP)
		if pod.dead:
			break
	for i in 4:
		g.sim(g.STEP)   # the poll after the kill, pod already out of g.foes
	return pod

static func run(g, check: Callable) -> void:
	var real_bounties = g.menus.bounties
	var real_mode: String = g.mode

	# SUPPLY RUN: the tagged edge pod, shot open, pays
	var b = _fresh(g)
	var pod = _shoot_pod(g, {"bounty": "b2_pod"})
	check.call("bounty: tagged supply pod shot open earns SUPPLY RUN", pod.dead and b.has("b2_pod"))
	check.call("bounty: a star is met once, however often poll runs", b.fresh.count("b2_pod") == 1)

	# the other pods must not pay: plain medals pod and core pod, both shot open
	b = _fresh(g)
	pod = _shoot_pod(g, {})
	check.call("bounty: untagged supply pod shot open pays nothing", pod.dead and not b.has("b2_pod"))
	b = _fresh(g)
	pod = _shoot_pod(g, {"drop": "core"})
	check.call("bounty: core supply pod shot open pays nothing", pod.dead and not b.has("b2_pod"))

	# the tagged pod drifting past (gone, never dead) pays nothing
	b = _fresh(g)
	pod = g.stage.supply_pod(180.0, {"bounty": "b2_pod"})
	pod.y = 676.0
	for i in 60:
		g.sim(g.STEP)
		if pod.gone:
			break
	g.sim(g.STEP)
	check.call("bounty: tagged pod drifting past pays nothing", pod.gone and not pod.dead and not b.has("b2_pod"))

	# bots and autoplay never earn, even killing the tagged pod through the shot path
	b = _fresh(g)
	g.mode = "bot"
	pod = _shoot_pod(g, {"bounty": "b2_pod"})
	check.call("bounty: a bot killing the tagged pod earns nothing", pod.dead and not b.has("b2_pod"))
	b = _fresh(g)
	g.autoplay = true
	pod = _shoot_pod(g, {"bounty": "b2_pod"})
	b.note_warden_arms(g, 5.0)
	b.note_ossuary_down(g, 20.0)
	check.call("bounty: autoplay earns nothing, hooks included",
		pod.dead and b.stars() == 0 and b.best.is_empty())
	g.autoplay = false

	# DISARMED clock edges: inside 9 s pays, 9.0 exactly does not, best is kept either way
	b = _fresh(g)
	b.note_warden_arms(g, 8.99)
	check.call("bounty: Warden arms at 8.99 s earns DISARMED", b.has("b2_arms"))
	b = _fresh(g)
	b.note_warden_arms(g, 9.0)
	check.call("bounty: Warden arms at 9.0 s earns nothing, best kept",
		not b.has("b2_arms") and absf(float(b.best.get("b2_arms", 0.0)) - 9.0) < 0.001)

	# OSSUARY RUN clock edges: inside 36 s pays, 36.0 and a zero clock do not
	b = _fresh(g)
	b.note_ossuary_down(g, 35.99)
	check.call("bounty: Ossuary at 35.99 s earns OSSUARY RUN", b.has("b2_oss"))
	b = _fresh(g)
	b.note_ossuary_down(g, 36.0)
	b.note_ossuary_down(g, 0.0)
	check.call("bounty: Ossuary at 36.0 s or 0 s earns nothing, best kept",
		not b.has("b2_oss") and absf(float(b.best.get("b2_oss", 0.0)) - 36.0) < 0.001)

	# CLEAN SWEEP: 37 wiped is not enough, 38 pays
	b = _fresh(g)
	g.stats.wipes = 37
	b.poll(g)
	check.call("bounty: 37 squadrons wiped earns nothing yet", not b.has("b2_sweep"))
	g.stats.wipes = 38
	b.poll(g)
	check.call("bounty: 38 squadrons wiped earns CLEAN SWEEP", b.has("b2_sweep"))

	# UNTOUCHED: a clear with no ship lost pays; one death (a continue keeps the count) does not
	b = _fresh(g)
	g.clear_t = 0.0
	b.poll(g)
	check.call("bounty: a clear without losing a ship earns UNTOUCHED", b.has("b2_clean"))
	b = _fresh(g)
	g.clear_t = 0.0
	g.stats.deaths = 1
	b.poll(g)
	check.call("bounty: a clear after a death earns no UNTOUCHED", not b.has("b2_clean"))

	# persistence: stars and bests survive a fresh instance on the same file
	b = _fresh(g)
	g.stats.wipes = 38
	b.poll(g)
	b.note_ossuary_down(g, 40.0)
	var again = Bounties.new(TMP)
	check.call("bounty: stars and bests persist across instances",
		again.has("b2_sweep") and absf(float(again.best.get("b2_oss", 0.0)) - 40.0) < 0.001
		and int(again.best.get("b2_sweep", 0)) == 38)

	# a corrupt save reads as no stars, not a crash
	var f := FileAccess.open(TMP, FileAccess.WRITE)
	if f:
		f.store_string("not json {")
		f.close()
	again = Bounties.new(TMP)
	check.call("bounty: a corrupt save reads as no stars", again.stars() == 0 and again.best.is_empty())

	# reset/continue: a pod seen last run cannot pay in the next one
	b = _fresh(g)
	pod = g.stage.supply_pod(180.0, {"bounty": "b2_pod"})
	pod.y = 320.0
	b.poll(g)   # seen alive this run
	b.reset_run()
	pod.dead = true
	b.poll(g)
	check.call("bounty: reset_run forgets last run's pod sighting",
		not b.has("b2_pod") and b.fresh.is_empty())

	# leave the game exactly as the fixtures found it
	_wipe()
	g.menus.bounties = real_bounties
	g.mode = real_mode
	g.autoplay = false
	g._reset()
	g.clear_t = -1.0
