# Deterministic rendered comparison. Two simulation ticks per displayed frame.
var audit_frame := 0
var audit_times: Array[int] = []
var audit_prev := 0
var audit_banks := {}
var audit_peak := 0
var audit_trace := HashingContext.new()
var audit_busy := false

func _process(_delta: float) -> void:
	if audit_busy or audit_frame >= 1440: return
	audit_busy = true
	var now := Time.get_ticks_usec()
	if audit_frame > 60: audit_times.append(now-audit_prev)
	audit_prev = now
	if audit_frame == 0: audit_trace.start(HashingContext.HASH_SHA256)
	for step in 2:
		_bot_input()
		sim(STEP)
		var state := [pos,score,stats,lives,chain,rng.state,mrng.state,stage.stage_t,stage.ev_i,pan]
		var count := 0
		for f in foes:
			state.append([f.key,f.x,f.y,f.hp,f.boxes,f.bk,f.d.get("darted",false)])
			if f.key == "bio_r4_k":
				count += 1
				audit_banks[f.bk] = true
				assert(f.boxes == [Vector3(0,-12,30),Vector3(0,-56,16),Vector3(0,30,18)])
				assert(stage.at(f,"bio_r4",48,166).distance_to(Vector2(f.x-1,f.y+82)) < 0.001)
				assert(stage.at(f,"bio_r4",10,122).distance_to(Vector2(f.x-39,f.y+38)) < 0.001)
				assert(stage.at(f,"bio_r4",89,122).distance_to(Vector2(f.x+40,f.y+38)) < 0.001)
		audit_peak = maxi(audit_peak,count)
		for s in shots: state.append([s.x,s.y,s.vx,s.vy,s.red])
		audit_trace.update(var_to_bytes(state))
	audit_frame += 1
	diver_overlay = audit_frame in [570,1190]
	queue_redraw()
	await RenderingServer.frame_post_draw
	if audit_frame in [540,570,600,1140,1190,1240]:
		var path := ProjectSettings.globalize_path("res://../m%d-%d.png" % [diver_mode,audit_frame])
		get_viewport().get_texture().get_image().save_png(path)
	if audit_frame == 1440:
		audit_times.sort()
		print("AUDIT ",diver_mode," ",audit_trace.finish().hex_encode()," banks=",audit_banks," peak=",audit_peak," frame_us ",audit_times[audit_times.size()/2]," ",audit_times[int(audit_times.size()*0.95)])
		get_tree().quit()
	audit_busy = false

func _draw() -> void:
	audit_draw()
