extends RefCounted
# Lattice veil (HTML latticeVeil in 11a7-bio-waves.js, lattice in 07e-patterns.js).
# Two counter-turning seed sheets cross into travelling diamonds in the run-in.
# Sparse and slow on purpose: three veils, 8 seeds a sheet, so the gaps stay
# threadable and grazable. All pink seeds, no red.

func spawn(st, _a: Array) -> void:
	for i in 3:
		st.later(i * 0.6, func():
			_lattice(st.g, 96.0, 64.0, 8, 74.0, i * 0.42, 0.34)
			_lattice(st.g, 264.0, 64.0, 8, 74.0, -i * 0.42 + 0.4, -0.34))

# half the ring turns one way, half the other, so the two spirals cross into a mesh
func _lattice(g, x: float, y: float, n: int, spd: float, off: float, av: float) -> void:
	var h: int = maxi(1, roundi(n / 2.0))
	for i in h:
		for side in [[0.0, av], [0.5, -av]]:
			var b = g.fire(x, y, off + (i + side[0]) * TAU / h, spd, false, 0)
			if b != null:
				b.av = side[1]
				b.av_t = 3.0
