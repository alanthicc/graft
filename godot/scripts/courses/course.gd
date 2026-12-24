extends RefCounted
# A NEW STAGE'S BONES (Pat, Dec 24 3:59 PM: "use placeholders where you need to thats fine, lets whip up the bones of some new stages").
# One file per stage in scripts/courses/, extending this one. While g.stage.course is set the main stage's timeline and popcorn stand still
# and the course runs instead: its own clock, waves and boss. The main stage never sees any of it.
#
# Override what you need:
#   beats()            -> [[seconds, section or "", Callable], ...]  the running order; the clock runs ahead 5x when the screen is empty
#   step(dt)           every sim step, for the rule of this place
#   on_throw(n, og, hv)  the player lets go of n plates, before the wave clears anything; og = Overgrowth
#   on_wiped(b, hv)    a throw cleared this bullet (b.tag tells you what it was)
#   on_graft(b)        this bullet became a plate
#   draw_back(), draw_front()   under the enemies / over the enemies, under the player's shots and every bullet
# Use: st.spear(), st.fighter() and the rest of stage.gd's cast, g.new_foe, g.fire(x, y, angle, speed, red, r100), st.later(dt, fn).
var g
var st
var ct := 0.0                          # this stage's clock
var bi := 0
var list: Array = []
var hold := false                      # true: the clock waits (the boss, or a set piece that must finish)
var idle := 0.0
var done := false
var name := "NEW STAGE"

func begin(stage) -> void:
	st = stage
	g = stage.g
	list = beats()
	ready()
	if g.craft_n > 0: _solo(g.craft_n)

func ready() -> void: pass

# THE CRAFTED ENCOUNTERS (Pat, Dec 24: "unique patterns and not repeats", "of escalating difficulty 1 - 5 so we can craft the stages around
# them"). Five for each stage, easiest first: {"level": 1, "name": "THE COMB", "secs": 24.0, "go": Callable}. go() starts it and owns
# everything in it; secs is how long it lasts. beats() calls the same go. --course=ID --craft=N flies one by itself
func crafted() -> Array: return []

var solo_end := -1.0
func _solo(n: int) -> void:
	var all := crafted()
	if n > all.size(): return
	var c: Dictionary = all[n - 1]
	solo_end = 3.0 + float(c.secs)
	list = [[0.0, "LEAD-IN", func(): g.drop_core(180.0, 330.0)],
		[0.6, "", func(): for k in 12: g.fire(70.0 + k * 20.0, -10.0, PI / 2.0, 95.0, false, 0)],      # something to graft first
		[3.0, str(c.name), c.go]]

func beats() -> Array: return []
func step(_dt: float) -> void: pass
func on_throw(_n: int, _og: bool, _hv) -> void: pass
func on_wiped(_b, _hv) -> void: pass
func on_graft(_b) -> void: pass
func draw_back() -> void: pass
func draw_front() -> void: pass

func busy() -> bool:
	for f in g.foes:
		if not f.dead and not f.gone and not f.cache and not f.invuln: return true
	var ink := 0
	for b in g.shots:
		if b.y < 560.0 and b.y > 0.0: ink += 1
	return ink >= 12

func tick(dt: float) -> void:
	if done: return
	step(dt)
	if solo_end > 0.0:                     # by the game's own seconds: the clock never runs ahead of a crafted encounter
		ct += dt if not hold else 0.0
		solo_end -= dt
		if solo_end <= 0.0:
			hold = true
			if g.mode == "bot":
				print("CRAFT %s deaths=%d grafts=%d thrown=%d broken=%d" % [name, g.stats.deaths, g.stats.grafts, g.stats.plates_thrown, g.stats.broken])
			for f in g.foes: f.gone = true
			g.boss = null
			done = true
			if g.mode == "bot": st.over = true
			else: g._again()
			return
		while bi < list.size() and list[bi][0] <= ct:
			bi += 1
			if list[bi - 1][1] != "": st.section = list[bi - 1][1]
			list[bi - 1][2].call()
		return
	if g.boss != null: g.song_boss = true
	if hold: return
	idle = 0.0 if busy() else idle + dt
	ct += dt * (6.0 if idle > 0.15 else 1.0)
	st.stage_t = minf(88.0, ct * 0.5)        # only the scenery reads this here
	while bi < list.size() and list[bi][0] <= ct and not hold:
		var b: Array = list[bi]
		bi += 1
		if b[1] != "":
			st.section = b[1]
			if g.mode == "bot": print("COURSE %s t=%.1f beat=%s deaths=%d" % [name, g.t, b[1], g.stats.deaths])
		if b[2].is_valid(): b[2].call()

# the boss has fallen at x, y: the same ending as the main stage
func finish(x: float, y: float, fight: float = 60.0) -> void:
	if done: return
	done = true
	g.clear_shots()
	g.explode(x, y, 3.0)
	st.later(0.02, func(): g.boss = null)      # a step later, or the kill is paid as an ordinary one
	g.drop_medals(x, y, 22, 170.0)
	st.over = true
	if g.mode == "bot": print("COURSE %s CLEAR t=%.1f deaths=%d" % [name, g.t, g.stats.deaths])
	g.start_victory(x, y, fight)
