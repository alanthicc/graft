# Fixed-step rendered audit on the real Gunship stage encounter. Stage-only instrumentation
# records the actual returned Shot objects at the three unchanged firing call sites.
var audit_frame := 0
var audit_prev := 0
var audit_times: Array[int] = []
var audit_trace := HashingContext.new()
var audit_turret_states := {}
var audit_shots := {"turret":0,"iris":0,"face":0}
var audit_damage := {}
var audit_captures := {}
var audit_pending := ""
var audit_busy := false

func gunship_audit_shot(shot: Shot, kind: String, origin: Vector2, red: bool) -> void:
	if shot == null: return
	assert(Vector2(shot.x,shot.y).distance_to(origin)<0.001 and shot.red==red)
	audit_shots[kind] += 1
	if not audit_captures.has(kind):
		audit_pending = kind

func _process(_delta: float) -> void:
	if audit_busy or audit_frame>=3360: return
	audit_busy = true
	var now := Time.get_ticks_usec()
	if audit_frame>60: audit_times.append(now-audit_prev)
	audit_prev = now
	if audit_frame==0: audit_trace.start(HashingContext.HASH_SHA256)
	var capture := ""
	for step in 2:
		_bot_input()
		sim(STEP)
		var state := [pos,score,stats,lives,chain,rng.state,mrng.state,stage.stage_t,stage.ev_i,pan]
		for f in foes:
			state.append([f.key,f.x,f.y,f.hp,f.boxes,f.bk])
			if f.key!="bio_mg": continue
			assert(f.boxes == [Vector3(0,-18,40),Vector3(0,22,30),Vector3(0,54,15)])
			var damage := gunship_removed(int(f.d.pl))
			audit_damage[damage] = true
			state.append([f.d.pl,f.d.thr,f.d.fan,f.d.dart,f.d.falls])
			var lost := false
			for i in f.d.tur.size():
				var tu = f.d.tur[i]
				if tu.dead or tu.gone:
					lost = true
					continue
				var key := "%d-%s-%d" % [i,tu.d.st,tu.d.k]
				audit_turret_states[key] = true
				assert(tu.boxes == [Vector3(0,0,11)])
				var socket: Array = stage.MG.sockets[i]
				var p: Vector2 = stage.mg_pt(f,socket[0],socket[1])+Vector2(0,10)
				if tu.y>-70.0: assert(Vector2(tu.x,tu.y).distance_to(p)<0.001)
				state.append([tu.x,tu.y,tu.hp,tu.d.st,tu.d.k,tu.d.ch,tu.d.cyc])
			if f.y>65 and not audit_captures.has("intact"):
				capture = "intact"
			if damage>=3 and not audit_captures.has("damage"):
				capture = "damage"
			if lost and not audit_captures.has("turret_off"):
				capture = "turret_off"
		for h in lasers: state.append([h.src.x,h.src.y,h.ox,h.oy,h.a,h.av,h.warn,h.burn,h.w,h.red,h.t,h.skim,h.sap_t])
		for s in shots: state.append([s.x,s.y,s.vx,s.vy,s.red])
		audit_trace.update(var_to_bytes(state))
	audit_frame += 1
	if audit_pending!="":
		capture = audit_pending
		audit_pending = ""
	diver_overlay = capture in ["turret","iris","face"]
	queue_redraw()
	await RenderingServer.frame_post_draw
	if capture!="" and not audit_captures.has(capture):
		audit_captures[capture] = true
		var path := ProjectSettings.globalize_path("res://../m%d-%s.png" % [diver_mode,capture])
		get_viewport().get_texture().get_image().save_png(path)
	if audit_frame==3360:
		audit_times.sort()
		print("AUDIT ",diver_mode," ",audit_trace.finish().hex_encode()," states=",audit_turret_states," damage=",audit_damage," shots=",audit_shots," captures=",audit_captures," frame_us ",audit_times[audit_times.size()/2]," ",audit_times[int(audit_times.size()*0.95)])
		get_tree().quit()
	audit_busy = false

func _draw() -> void:
	audit_draw()
