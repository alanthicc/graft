extends RefCounted
# The held breath (Pat, Dec 22): the showpiece's own hold and drop, brought into the stage whole, in the lull before the
# Ossuary when the screen is already clear. The flower opens, a swarm takes the shape of a full shell (6, 12, 18), and the
# fire hangs in the air while the song pulls back. YOU end it: any throw is the drop, at any moment. Wait too long and
# the swarm comes for you. Nothing here reads the song. --nohang = skipped, the stage as it was.
const C := Vector2(180.0, 172.0)
const HANG_AT := 4.0
const HANG_MAX := 3.0

func spawn(st, _a: Array) -> void:
	var g = st.g
	if not g.hang_on: return
	st.hold_timeline = true
	st.pop_quiet = maxf(st.pop_quiet, HANG_AT + HANG_MAX + 3.0)
	var s := {"go": false, "t0": g.t}
	for k in 13:
		st.later(k * 0.2, func():
			for i in 8: g.fire(180.0, 215.0, k * 0.1 + i * TAU / 8.0, 104.0, false, 0))
	st.later(1.6, func(): _ring(st, s, 6, 46.0, 1.0))
	st.later(2.4, func(): _ring(st, s, 12, 92.0, -1.0))
	st.later(3.2, func(): _ring(st, s, 18, 138.0, 1.0))
	st.later(HANG_AT, func(): g.hang(HANG_MAX))
	st.later(HANG_AT + HANG_MAX + 0.4, func(): s.go = true)
	st.later(HANG_AT + HANG_MAX + 3.0, func(): st.hold_timeline = false)

func _ring(st, s: Dictionary, n: int, r: float, way: float) -> void:
	var g = st.g
	for i in n:
		var a0 := TAU * i / n
		var f = g.new_foe(st.DIVER_KEY, 180.0 + cos(a0) * 420.0, -120.0, 16.0, 200)
		f.banked = true
		f.boxes = [Vector3(0, 0, 15)]
		f.d = {"shot": true, "nodrop": true}
		f.upd = func(e, dt):
			var k := 1.0 - pow(1.0 - minf(1.0, e.t / 0.75), 3.0)
			var a: float = a0 + (g.t - s.t0) * 0.34 * way
			var q := C + Vector2(cos(a), sin(a)) * (r + (1.0 - k) * 330.0)
			e.bk = clampi(int(round(-cos(a) * 2.0)), -3, 3)
			if s.go: e.y += 330.0 * dt
			else:
				e.x = q.x
				e.y = q.y
			if e.y > g.H + 60.0: e.gone = true
