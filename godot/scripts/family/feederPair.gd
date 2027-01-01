extends RefCounted
# TWO FEEDER GROUPS THAT WORK TOGETHER (issue #18, Claude, Jan 1; from Muse's PAT-002 Ribbon Lesson). Divers fly in two files, mirrored.
# Each file keeps ONE pink stroke going: its ships take turns on a clock both files share, and hand the stroke to the next ship in line.
# Shoot a ship down and its turn stays empty: a hole in that ribbon, nowhere else. All numbers come from args[0] (data/encounters/*.json):
#   n ships a file, y height, x0 and x1 where each file swings between (left file; the right one is its mirror), period, secs, turn, gap, speed
var st
var g
var hand
var link := [null, null]
var seq := [0, 0]
var clock := [0.0, 0.0]
var t0 := 0.0

func spawn(stage, a: Array) -> void:
	st = stage
	g = st.g
	hand = load("res://scripts/family/helixGunship.gd").new()
	var o: Dictionary = a[0] if not a.is_empty() and a[0] is Dictionary else {}
	var n := int(o.get("n", 3))
	var y := float(o.get("y", 96.0))
	var x0 := float(o.get("x0", 40.0))
	var x1 := float(o.get("x1", 150.0))
	var per := float(o.get("period", 4.0))
	var secs := float(o.get("secs", 7.0))
	var turn := float(o.get("turn", 0.7))
	var gap := float(o.get("gap", 0.1))
	var spd := float(o.get("speed", 96.0))
	var hp := float(o.get("hp", 5.0))
	t0 = g.t
	for sd in 2:
		var fm: Dictionary = st.form(n, "SQUADRON")
		for i in n:
			var lag := i * 0.24
			# in from its own side, along the swing, and out over the same side
			var path := func(s: float) -> Vector2:
				var w := 0.5 - 0.5 * cos(s * TAU / per)
				var px: float = lerpf(x0, x1, w)
				var py: float = y + 14.0 * sin(s * TAU / per * 2.0) - i * 5.0
				var inn := clampf(s / 0.9, 0.0, 1.0)
				px = lerpf(-60.0, px, 1.0 - pow(1.0 - inn, 3.0))
				var off := maxf(0.0, s - secs)
				px -= 150.0 * off * off + 30.0 * off
				return Vector2(px if sd == 0 else 360.0 - px, py)
			var f = st._join(st.flier(path, secs + 1.4, lag, -1.0, Callable(), hp), fm)
			var fly: Callable = f.upd
			f.upd = func(e, dt):
				fly.call(e, dt)
				if e.gone: return
				var s: float = g.t - t0
				if s < 1.0 or s > secs or int(floorf(s / turn)) % n != i: return
				clock[sd] -= dt
				if clock[sd] > 0.0: return
				clock[sd] += gap
				if not st.in_view(e.x, e.y): return
				var w := 0.5 + 0.5 * absf(sin(s * TAU / per))
				var ramp: bool = g._no_ramp
				g._no_ramp = true
				var b = hand.ink(g, e.x, e.y + 14.0, PI / 2.0, spd, w, PI / 2.0)
				g._no_ramp = ramp
				if b == null: return
				var was = link[sd]
				# joined to the last touch unless a turn was missed or the swing carried the next ship too far along
				if was != null and Vector2(was.x - b.x, was.y - b.y).length_squared() < 900.0: b.link = was
				b.life = 12.0
				b.seq = seq[sd]
				seq[sd] += 1
				link[sd] = b
