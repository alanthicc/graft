# QA copy only. Run each mode against identical bot input at 120 simulation Hz.
var audit_frame := 0
var audit_times: Array[int] = []
var audit_prev := 0
var audit_families := {}
var audit_trace := HashingContext.new()
var audit_busy := false
var audit_draws: Array[int] = []

func _process(_delta: float) -> void:
	if audit_busy or audit_frame >= 720: return
	audit_busy = true
	var now := Time.get_ticks_usec()
	if audit_frame == 0: audit_trace.start(HashingContext.HASH_SHA256)
	if audit_frame > 60: audit_times.append(now-audit_prev)
	audit_prev = now
	for step in 2:
		_bot_input()
		sim(STEP)
		var state := [pos,score,stats,lives,chain,rng.state,stage.stage_t,stage.ev_i,pan]
		for f in foes:
			state.append([f.key,f.x,f.y,f.hp,f.boxes,f.bk])
			if f.has_meta("diver_v1"):
				var family: String = f.get_meta("diver_v1")
				audit_families[family] = true
				assert(f.boxes == [Vector3(0,12,15),Vector3(-22,-8,8),Vector3(22,-8,8)])
				assert(stage.ff_muzzle(f).distance_to(Vector2(f.x,f.y+34)) < 0.001)
		for s in shots: state.append([s.x,s.y,s.vx,s.vy,s.red])
		audit_trace.update(var_to_bytes(state))
	audit_frame += 1
	diver_overlay = audit_frame == 126
	queue_redraw()
	await RenderingServer.frame_post_draw
	if audit_frame in [124,126,244,505,678]:
		var path := ProjectSettings.globalize_path("res://../m%d-%d.png" % [diver_mode,audit_frame])
		get_viewport().get_texture().get_image().save_png(path)
		audit_prev = Time.get_ticks_usec()
	if audit_frame == 720:
		audit_times.sort()
		audit_draws.sort()
		print("AUDIT ",diver_mode," ",audit_trace.finish().hex_encode()," ",audit_families," frame_us ",audit_times[329]," ",audit_times[626]," ",audit_times.max()," draw_us ",audit_draws[audit_draws.size()/2]," ",audit_draws[int(audit_draws.size()*0.95)])
		get_tree().quit()
	audit_busy = false

func _draw() -> void:
	var begin := Time.get_ticks_usec()
	audit_draw()
	if audit_frame > 60: audit_draws.append(Time.get_ticks_usec()-begin)
