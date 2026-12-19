extends SceneTree
## Native rendered proof of the isolated v03 drawing hook.

var g
var out := ""

func _initialize() -> void:
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--proof-dir="): out = arg.substr(12)
	call_deferred("run")

func capture(label: String) -> void:
	g.queue_redraw()
	await process_frame
	await RenderingServer.frame_post_draw
	var frame := root.get_texture().get_image()
	frame.save_png(out.path_join(label + ".png"))

func run() -> void:
	if out.is_empty():
		quit(1)
		return
	g = load("res://main.tscn").instantiate()
	root.add_child(g)
	g.set_process(false)
	g._reset()
	g.mode = "play"
	g.pos = Vector2(180, 340)
	g.hunter.reset()
	for pose in range(4):
		g.hvk = float(pose) / 3.0
		for bank in [-1.0, 0.0, 1.0]:
			g.bank = bank
			g.hunter.tick(1.0 / 120.0)
			assert(g.tex.has(g.hunter.key()))
			assert(g.hunter.rg().has("nl"))
			await capture("pose-%d-bank-%d" % [pose, int(bank)])
	g.hvk = 0.0
	g.bank = 0.0
	for i in range(70):
		g.pos.x += 1.4 if i < 35 else -1.4
		g.t += 1.0 / 120.0
		g.hunter.tick(1.0 / 120.0)
		if i in [34, 42, 69]: await capture("sash-reversal-%d" % i)
	for angle in range(-165, 181, 15):
		if angle == 0: continue
		g.victory = {"roll": deg_to_rad(angle), "done": false, "t": 4.0}
		g.hunter.tick(1.0 / 120.0)
		assert(g.tex.has(g.hunter.key()))
		assert(g.hunter.rg().has("nl"))
		await capture("roll-%d" % angle)
	g.victory = {}
	g.hunter.rip()
	g.alive = false
	for i in range(24): g.hunter.tick(1.0 / 120.0)
	await capture("death-cloth")
	print("HUNTER V03 PROOF OK")
	g.queue_free()
	await process_frame
	quit()
