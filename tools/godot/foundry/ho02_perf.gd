extends SceneTree
## Windows rendered performance probe. Loads an actual exported High Orbit PCK
## without editing the production project. Invoke with Godot --main-pack and --script.

const STEP := 1.0 / 120.0
const CAP := 900
var g
var params := {}
var spawn_attempts := 0
var spawn_rejected := 0

func _initialize() -> void:
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--ho-"):
			var pieces := arg.substr(5).split("=",false,1)
			params[pieces[0]] = pieces[1] if pieces.size()>1 else "1"
	call_deferred("run")

func boot() -> void:
	g = load("res://main.tscn").instantiate()
	root.add_child(g)
	g.set_process(false)
	if params.has("fxseed"): g.fxr.seed=int(params["fxseed"])

func bot_step() -> void:
	g._bot_input()
	g.sim(STEP)

func snapshot() -> Dictionary:
	return {"t":g.t,"stage_t":g.stage.stage_t,"section":g.stage.section,"boss":g.song_boss,
		"shots":g.shots.size(),"parts":g.parts.size(),"lasers":g.lasers.size(),"foes":g.foes.size(),
		"bolts":g.bolts.size(),"medals":g.medals.size(),"score":g.score,"ships":g.lives}

func finish() -> void:
	g.queue_free()
	g=null
	await process_frame
	quit()

func scan() -> void:
	var best := {}
	var best_weight := -1
	var best_any := {}
	var any_weight := -1
	var live_boss := {}
	var live_weight := -1
	for i in range(39600):
		bot_step()
		if i%120 != 119: continue
		var s := snapshot()
		var weight: int = s.shots+2*s.parts+20*s.lasers
		if weight>any_weight:
			any_weight=weight
			best_any=s
		if s.boss and weight>best_weight:
			best_weight=weight
			best=s
		if s.boss and s.shots>0 and weight>live_weight:
			live_weight=weight
			live_boss=s
	print("HO02_SCAN ",JSON.stringify({"boss":best,"live_boss":live_boss,"overall":best_any,"end":snapshot()}))
	await finish()

func fill_stress() -> void:
	# Visible synthetic particles, deterministic positions. Only the isolated
	# benchmark invokes this; no changes to gameplay or cap rules are committed.
	while g.shots.size()<CAP:
		var i := spawn_attempts
		spawn_attempts+=1
		var x: float = g.pan + 7.0 + fmod(i*83.0,346.0)
		var y := 8.0+fmod(i*131.0,620.0)
		var b = g.fire(x,y,PI/2.0+sin(i*.17)*.8,30.0+fmod(i*7.0,90.0),i%7==0)
		if b==null:
			spawn_rejected+=1
			break
	# One explicit cap attempt per step demonstrates saturation; this is
	# harness telemetry, not a count of all the game's rejected spawn attempts.
	if g.shots.size()==CAP:
		spawn_attempts+=1
		if g.fire(180.0,10.0,PI/2.0,60.0,false)==null: spawn_rejected+=1

func percentile(sorted: Array[int],p: float) -> float:
	return float(sorted[clampi(ceili(sorted.size()*p)-1,0,sorted.size()-1)])/1000.0

func run() -> void:
	boot()
	if params.has("scan"):
		scan()
		return
	var kind: String = params.get("case","normal")
	var start := float(params.get("start","0"))
	var frames := int(params.get("frames","720"))
	var cap := int(params.get("cap","0"))
	var warm := int(params.get("warm","120"))
	var output: String = params.get("output","")
	Engine.max_fps=cap
	var vsync := int(params.get("vsync","0"))!=0
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_ENABLED if vsync else DisplayServer.VSYNC_DISABLED)
	var glow_available: bool = g.menus.get("glow") != null
	var crt_available: bool = g.has_method("set_crt")
	if glow_available: g.menus.glow = int(params.get("glow","1"))!=0
	if crt_available:
		g.menus.crt = int(params.get("crt","0"))!=0
		g.set_crt(g.menus.crt)
	if params.has("unlit"):
		g.material=null
	var preload_ms := 0.0
	if params.has("preload-kagura"):
		# Isolated A/B diagnosis for the first-encounter hitch. Production keeps
		# its existing behavior unless Claude chooses to adopt the mitigation.
		var before_preload := Time.get_ticks_usec()
		var family = load("res://scripts/family/kagura.gd").new()
		family._rig(g)
		preload_ms = (Time.get_ticks_usec()-before_preload)/1000.0
	for i in int(round(start/STEP)): bot_step()
	var initial := snapshot()
	var intervals: Array[int] = []
	var sim_times: Array[int] = []
	var draw_calls: Array[int] = []
	var samples: Array = []
	var previous := 0
	var peak_shots := 0
	var peak_parts := 0
	var peak_lasers := 0
	var peak_foes := 0
	var spikes := 0
	var over_20 := 0
	for i in range(warm+frames+1):
		await process_frame
		var now := Time.get_ticks_usec()
		if i>warm and previous>0:
			var elapsed := now-previous
			intervals.append(elapsed)
			if elapsed>16667: spikes+=1
			if elapsed>20000: over_20+=1
		previous=now
		if i==warm+frames: break
		var sim_start := Time.get_ticks_usec()
		for step in 2:
			if kind=="stress":
				g.inv=1000.0
				g.in_move=Vector2.ZERO
				g.in_focus=false
				g.in_release=false
				g.sim(STEP)
				fill_stress()
			else: bot_step()
		if kind=="stress" and i%60==0:
			g.explode(g.pan+100.0,120.0,2.0)
			g.explode(g.pan+260.0,210.0,1.2)
		var sim_end := Time.get_ticks_usec()
		g.queue_redraw()
		await RenderingServer.frame_post_draw
		if i>=warm:
			sim_times.append(sim_end-sim_start)
			var calls := int(Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME))
			draw_calls.append(calls)
			var counts:=snapshot()
			peak_shots=maxi(peak_shots,counts.shots)
			peak_parts=maxi(peak_parts,counts.parts)
			peak_lasers=maxi(peak_lasers,counts.lasers)
			peak_foes=maxi(peak_foes,counts.foes)
			samples.append([i-warm,counts.t,counts.shots,counts.parts,counts.lasers,counts.foes,sim_end-sim_start,calls])
	var raw:=intervals.duplicate()
	intervals.sort()
	sim_times.sort()
	draw_calls.sort()
	var report := {"build":FileAccess.get_file_as_string("res://data/build.txt").strip_edges(),"case":kind,"seed":g.run_seed,
		"engine":Engine.get_version_info().string,"renderer":RenderingServer.get_current_rendering_method(),
		"cpu":OS.get_processor_name(),"logical_cpus":OS.get_processor_count(),"gpu":RenderingServer.get_video_adapter_name(),
		"screen":DisplayServer.screen_get_size(),"refresh_hz":DisplayServer.screen_get_refresh_rate(),"window":DisplayServer.window_get_size(),
		"vsync":"on" if vsync else "off","fps_cap":cap,"lighting":not params.has("unlit"),"look":g.look,
		"glow":g.menus.glow if glow_available else "unavailable","crt":g.menus.crt if crt_available else "unavailable","fx_seed":params.get("fxseed","game-default"),"warmup":warm,"frames":intervals.size(),
		"kagura_preload_ms":preload_ms,
		"frame_p50_ms":percentile(intervals,.50),"frame_p95_ms":percentile(intervals,.95),"frame_p99_ms":percentile(intervals,.99),"frame_max_ms":intervals[-1]/1000.0,
		"above_16_67_ms":spikes,"above_20_ms":over_20,"sim_p50_ms":percentile(sim_times,.50),"sim_p95_ms":percentile(sim_times,.95),
		"draw_calls_p95":draw_calls[clampi(ceili(draw_calls.size()*.95)-1,0,draw_calls.size()-1)],
		"peak_shots":peak_shots,"peak_parts":peak_parts,"peak_lasers":peak_lasers,"peak_foes":peak_foes,
		"synthetic_attempts":spawn_attempts,"synthetic_rejected":spawn_rejected,"initial":initial,"end":snapshot()}
	if kind=="normal" and g.alive:
		var pos_before: Vector2 = g.pos
		g.in_move=Vector2.RIGHT
		g.in_focus=false
		var input_start:=Time.get_ticks_usec()
		g.sim(STEP)
		report["scripted_input"]={"tick_ms":STEP*1000.0,"movement":str(g.pos-pos_before),"step_cpu_ms":(Time.get_ticks_usec()-input_start)/1000.0}
	if output!="":
		var data:=FileAccess.open(output,FileAccess.WRITE)
		data.store_string(JSON.stringify(report,"  "))
		var csv:=FileAccess.open(output.trim_suffix(".json")+".csv",FileAccess.WRITE)
		csv.store_line("frame,sim_time,shots,parts,lasers,foes,sim_us,draw_calls,frame_us")
		for i in samples.size():
			var row: Array=samples[i].duplicate()
			row.append(raw[i])
			csv.store_csv_line(PackedStringArray(row.map(func(v):return str(v))))
	print("HO02 ",JSON.stringify(report))
	await finish()
