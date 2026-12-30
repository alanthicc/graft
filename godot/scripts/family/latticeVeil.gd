extends RefCounted
# Lattice veil (HTML latticeVeil in 11a7-bio-waves.js, lattice in 07e-patterns.js).
# Two counter-turning seed sheets cross into travelling diamonds in the run-in.
# Sparse and slow on purpose: three veils, 8 seeds a sheet, so the gaps stay
# threadable and grazable. All pink seeds at low Fever (red sheet below).

func spawn(st, _a: Array) -> void:
	for i in 3:
		st.later(i * 0.6, func():
			var k: int = st.rk()
			_lattice(st, 96.0, 64.0, 8, 74.0, i * 0.42, 0.34, k >= 5)
			_lattice(st, 264.0, 64.0, 8, 74.0, -i * 0.42 + 0.4, -0.34, k >= 3))

# half the ring turns one way, half the other, so the two spirals cross into a mesh. THE RED SHEET (red team, Dec 30): from x4 the right
# veil's second half is red blades, and from x6 the left's too: one sheet of the mesh is red, the other pink to graze
func _lattice(st, x: float, y: float, n: int, spd: float, off: float, av: float, red: bool = false) -> void:
	var g = st.g
	var h: int = maxi(1, roundi(n / 2.0))
	for i in h:
		for side in [[0.0, av], [0.5, -av]]:
			var a: float = off + (i + side[0]) * TAU / h
			var rd: bool = red and side[0] > 0.0
			if rd and not st.red_ok(x, y): continue
			var b = st.blade(x, y, a, spd) if rd else g.fire(x, y, a, spd, false, 0)
			if b != null:
				if rd: b.face = NAN      # the blade points the way it turns
				b.av = side[1]
				b.av_t = 3.0
