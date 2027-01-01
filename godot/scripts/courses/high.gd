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
	pilot("ho_pilot_01")]

# THE PILOT ENCOUNTER (issue #18, Claude, Jan 1): data/encounters/<id>.json, in the same event format as timeline.json. These few lines
# only hand its events to stage.run(); Codex's encounter runner takes their place. --encounter=PATH plays another file
func pilot(id: String) -> Dictionary:
	var path := "res://data/encounters/%s.json" % id
	for a in OS.get_cmdline_user_args(): if a.begins_with("--encounter="): path = a.substr(12)
	var d = JSON.parse_string(FileAccess.get_file_as_string(path))
	if not d is Dictionary or str(d.get("schema", "")) != "graft.encounter/0":
		push_error("encounter: %s is missing, broken or not graft.encounter/0" % path)
		return {"level": 3, "name": "ENCOUNTER NOT READ", "secs": 4.0, "go": func(): pass}
	return {"level": int(d.get("tier", 3)), "name": str(d.title), "secs": float(d.secs), "go": func():
		for ev in d.events:
			for s in ev.spawns:
				st.later(float(ev.t) + float(s.dt), func(): st.run(str(s.fn), s.args))}
