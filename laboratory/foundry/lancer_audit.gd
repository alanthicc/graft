# Fixed 36 s rendered replay, including live Lancer warning and burning beams.
var audit_frame := 0
var audit_prev := 0
var audit_times: Array[int] = []
var audit_banks := {}
var audit_phases := {}
var audit_trace := HashingContext.new()
var audit_busy := false

func _process(_delta: float) -> void:
	if audit_busy or audit_frame >= 2160: return
	audit_busy = true
	var now := Time.get_ticks_usec()
	if audit_frame > 60: audit_times.append(now-audit_prev)
	audit_prev = now
	if audit_frame == 0: audit_trace.start(HashingContext.HASH_SHA256)
	var capture := ""
	for step in 2:
		_bot_input()
		sim(STEP)
		var state := [pos,score,stats,lives,chain,rng.state,mrng.state,stage.stage_t,stage.ev_i,pan]
		for f in foes:
			state.append([f.key,f.x,f.y,f.hp,f.boxes,f.bk,f.d.get("charge",-9)])
			if f.key != "bio_lc_k": continue
			audit_banks[f.bk] = true
			assert(f.boxes == [Vector3(0,-38,28),Vector3(-19,18,11),Vector3(19,18,11),Vector3(-19,55,11),Vector3(19,55,11),Vector3(-19,80,11),Vector3(19,80,11)])
			assert(stage.at(f,"bio_lc_k3",47,66).distance_to(Vector2(f.x,f.y-38.5)) < 0.001)
			var charge := lancer_charge(f)
			if charge == 0 and f.y > 60 and not audit_phases.has("idle"):
				audit_phases["idle"] = true
				capture = "idle"
		for h in lasers:
			state.append([h.src.x,h.src.y,h.ox,h.oy,h.a,h.av,h.warn,h.burn,h.w,h.red,h.t,h.skim,h.sap_t])
			if h.src.key != "bio_lc_k": continue
			assert(h.ox in [-19.0,18.0] and h.oy == 84.5 and h.warn == 1.0 and h.burn == 1.9 and not h.red)
			assert(beam_ends(h)[0].distance_to(Vector2(h.src.x+h.ox,h.src.y+84.5)) < 0.001)
			var phase := "warning" if h.t < h.warn else "burn"
			var sample_ready := h.t > .6 if phase == "warning" else h.t > h.warn + h.burn*.35
			if sample_ready and not audit_phases.has(phase):
				audit_phases[phase] = true
				capture = phase
		for s in shots: state.append([s.x,s.y,s.vx,s.vy,s.red])
		audit_trace.update(var_to_bytes(state))
	audit_frame += 1
	diver_overlay = capture == "warning"
	queue_redraw()
	await RenderingServer.frame_post_draw
	if capture != "":
		var path := ProjectSettings.globalize_path("res://../m%d-%s.png" % [diver_mode,capture])
		get_viewport().get_texture().get_image().save_png(path)
	if audit_frame == 2160:
		audit_times.sort()
		print("AUDIT ",diver_mode," ",audit_trace.finish().hex_encode()," banks=",audit_banks," phases=",audit_phases," frame_us ",audit_times[audit_times.size()/2]," ",audit_times[int(audit_times.size()*0.95)])
		get_tree().quit()
	audit_busy = false

func _draw() -> void:
	audit_draw()
