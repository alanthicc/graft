extends RefCounted
# Bounties (Pat Dec 21: "Bring back Bounties", from the HTML Bio Armor test, 12i-goals.js BIO_GOALS).
# The five bounties on Wren's contract for High Orbit. A met bounty is a star, kept for good in
# user://bounties.json with the best progress seen; no mid-fight text (Pat, "I dont want chat spam") —
# the pause BOUNTIES page lists them, and meeting one only sounds the one-up.
# Tracking reads existing game state and touches no shared-runtime file. poll(g) covers what state
# alone can prove; the two timed boss bounties take explicit hooks (listed on #12 for Claude):
#   note_warden_arms(t)   both Bone Warden arms off, t = seconds since the Warden fight began
#   note_ossuary_down(t)  Ossuary brought down, t = seconds the fight lasted
# Bots, the attract demo and frame checks never earn stars: poll() only runs in a real play run,
# and the hooks check the same gate through live().

const SAVE := "user://bounties.json"
const GOALS := [
	{"id": "b2_arms", "name": "DISARMED", "desc": "Tear both arms off the Bone Warden inside 9 seconds"},
	{"id": "b2_pod", "name": "SUPPLY RUN", "desc": "Crack the supply pod on the edge before it drifts past"},
	{"id": "b2_oss", "name": "OSSUARY RUN", "desc": "Bring down the Ossuary inside 36 seconds"},
	{"id": "b2_sweep", "name": "CLEAN SWEEP", "desc": "Wipe 38 squadrons whole", "need": 38},
	{"id": "b2_clean", "name": "UNTOUCHED", "desc": "Clear the stage without losing a ship"},
]

var save_path := SAVE   # fixtures point this at a scratch file; Pat's stars are never touched
var done := {}                 # id -> true, stars earned for good
var best := {}                 # id -> best progress (squadrons wiped, fastest Ossuary, quickest disarm)
var fresh: Array = []          # ids met this run, for the pause page to light
var _pods: Array = []          # supply pods (cache foes) seen this run; held so a kill still reads after the
                               # pod leaves g.foes (dead and gone foes drop out on the next foe tick)

func _init(path: String = SAVE) -> void:
	save_path = path
	if FileAccess.file_exists(save_path):
		var v = JSON.parse_string(FileAccess.get_file_as_string(save_path))
		if v is Dictionary:
			for id in v.get("done", []): done[str(id)] = true
			if v.get("best", {}) is Dictionary: best = v.best

func _save() -> void:
	var f := FileAccess.open(save_path, FileAccess.WRITE)
	if f: f.store_string(JSON.stringify({"done": done.keys(), "best": best}))

# a new run (hangar fly / continue) forgets this run's sightings; stars and bests stay
func reset_run() -> void:
	fresh.clear()
	_pods.clear()

func has(id: String) -> bool: return done.has(id)
func stars() -> int: return GOALS.filter(func(g): return done.has(g.id)).size()

# is this a play the bounties count? A bot run, autoplay and frame checks are not (HTML goalLive)
func live(g) -> bool:
	return g != null and g.mode == "play" and not g.autoplay and g.show == null and g.course_id == ""      # nor a new stage's bones, nor the showpiece, a test entry on the title

# meet a bounty: keep the star, sound the one-up, no text. Returns true when newly met.
func meet(g, id: String) -> bool:
	if not live(g) or done.has(id): return false
	done[id] = true
	fresh.append(id)
	_save()
	g.sfx.play("bio_medal2", 0.9, 0.0)   # the HTML one-up; the gold medal chime is its Godot voice
	return true

func _best_low(id: String, v: float) -> void:
	if v > 0.0 and (not best.has(id) or v < float(best[id])):
		best[id] = v
		_save()

# hooks for the timed boss bounties (game.gd / family scripts call these; see #12)
func note_warden_arms(g, t: float) -> void:
	if not live(g): return
	_best_low("b2_arms", t)
	if t < 9.0: meet(g, "b2_arms")

func note_ossuary_down(g, t: float) -> void:
	if not live(g): return
	_best_low("b2_oss", t)
	if t > 0.0 and t < 36.0: meet(g, "b2_oss")

# what state alone can prove, called once a frame of play (one line in game.gd; see #12)
func poll(g) -> void:
	if not live(g): return
	# CLEAN SWEEP: squadrons wiped whole, the tally's own counter
	var wipes: int = int(g.stats.get("wipes", 0))
	if wipes > int(best.get("b2_sweep", 0)):
		best["b2_sweep"] = wipes
		_save()
	if wipes >= 38: meet(g, "b2_sweep")
	# SUPPLY RUN: only the tagged edge pod (HTML supplyPod bounty), not the other two; seen alive, then dead rather than drifted past (gone)
	for f in g.foes:
		if f.cache and f.d.get("bounty", "") == "b2_pod" and not f.dead and not f.gone and not _pods.has(f): _pods.append(f)
	for f in _pods:
		if f.dead and not f.gone:          # shot open (kill sets dead); drifting off sets gone only
			meet(g, "b2_pod")
			break
	# UNTOUCHED: the stage is clear and no ship was lost
	if g.clear_t >= 0.0 and not g.slice and int(g.stats.get("deaths", 0)) == 0: meet(g, "b2_clean")

# one progress line for the pause page: best seen, or this run's count where that reads better
func progress(g, id: String) -> String:
	match id:
		"b2_sweep":
			var now: int = int(g.stats.get("wipes", 0)) if g != null else 0
			return "%d / 38 wiped" % maxi(now, int(best.get(id, 0)))
		"b2_arms":
			return "best %.1fs" % float(best[id]) if best.has(id) else "inside 9s"
		"b2_oss":
			return "best %.1fs" % float(best[id]) if best.has(id) else "inside 36s"
	return ""
