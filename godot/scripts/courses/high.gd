extends "res://scripts/courses/course.gd"
# High Orbit's own set pieces, to be flown one at a time beside the new stages' (Pat, Dec 24: difficulty 1 to 5). The stage itself never
# loads this; only a pick on the title or --craft=N does. Easiest first. Levels are measured (12 bot runs each,
# Dec 24): only the held breath killed anybody, 6 deaths; the gates broke plates in nearly every run; the rest hurt nobody. It has no 5
func crafted() -> Array: return [
	{"level": 1, "name": "THE BEAMS", "secs": 16.0, "go": func():
		st.lancer(85.0, {"hold": 9.0})
		st.lancer(275.0, {"hold": 9.0})},
	{"level": 1, "name": "THE ZIPPER", "secs": 12.0, "go": func(): st.zipper(5, true)},
	{"level": 2, "name": "THE VICE", "secs": 13.0, "go": func(): st.vice()},
	{"level": 3, "name": "THE GATES", "secs": 18.0, "go": func(): st.gates()},
	{"level": 4, "name": "THE HELD BREATH", "secs": 21.0, "go": func(): load("res://scripts/family/heldBreath.gd").new().spawn(st, [])},
	{"level": 3, "name": "THE RACE", "secs": 24.0, "go": func(): load("res://scripts/family/spearRace.gd").new().spawn(st, [])}]
