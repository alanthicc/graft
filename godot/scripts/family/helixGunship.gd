extends RefCounted
# The writers' pen (Pat, Dec 22: written bullets, "thats the intent and design that im looking for more of"). It was made for the
# Gunship's first duel, which now lives in commit b2fa4744; its fight today is gunshipStorm.gd.
#   PINK IS INK    one unbroken stroke, thick on the outside of a bend and thin where it crosses. You ride it.
#   RED IS THE BLADE   straight, cuts across the ink, always with one door. You go through the door, or stay out.

# one touch of the brush: w 0..1 is how hard it presses, dir the way the stroke runs
func ink(g, x: float, y: float, a: float, spd: float, w: float, dir: float):
	var b = g.fire(x, y, a, spd, false, 20 if w > 0.70 else (21 if w > 0.30 else 22))
	if b != null:
		b.face = dir
		b.wt = w
		b.r = 4.4 if w > 0.70 else (3.6 if w > 0.30 else 2.8)
	return b
