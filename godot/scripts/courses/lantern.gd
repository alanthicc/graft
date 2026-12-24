extends "res://scripts/courses/course.gd"

func beats() -> Array:
	return [
		[0.0, "OPENING", func(): st.fighter_snake("both", 6) if st.has_method("fighter_snake") else st.spear_row(4)],
		[8.0, "BOSS", _boss],
	]

func _boss() -> void:
	hold = true
	var e = g.new_foe("bio_r1", 180.0, -100.0, 60.0, 5000)
	e.big = true
	g.boss = e
	e.upd = func(f, dt): f.y = minf(130.0, f.y + 90.0 * dt)
	e.on_die = func(f): finish(f.x, f.y)
