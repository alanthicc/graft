extends "res://scripts/cabinet.gd"
# Separate entry point. Campaign never loads this script or the lab data.
const Runner=preload("res://scripts/encounter_lab/runner.gd")
const DEFAULT_PATH="res://data/lab/pair.json"
static var seed_offset := 0
static var debug_view := true
static var palette:=0
static var lavender:=false
static var lens:=0
static var backdrop:=0
static var rings_on:=false
static var extra_cues:=false
var cues:=Node2D.new()
var lab
var observe:=false
var break_at:=[]
var fixtures:=false
var proof_at:=0.
var proof_path:=""
static var selected_file:=""
var file_path := DEFAULT_PATH
var status_line := Label.new()
var marks := Node2D.new()
var flight_seed := 6
var testing := false
var parity:=false

func _ready():
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--encounter="): file_path=arg.trim_prefix("--encounter=")
		if arg.begins_with("--seed="): flight_seed=int(arg.trim_prefix("--seed="))
		if arg=="--lab-check" or arg=="--lab-screen": testing=true
		if arg=="--lab-blue": palette=1
		if arg=="--foundry":
			file_path="res://data/lab/foundry.json"
			if selected_file=="" and seed_offset==0: debug_view=false
		if arg=="--lab-lavender": lavender=true
		if arg=="--lab-cues": extra_cues=true
		if arg=="--lab-bounds": rings_on=true
		if arg.begins_with("--lab-lens="): lens=clampi(int(arg.get_slice("=",1)),0,3)
		if arg.begins_with("--lab-sky="): backdrop=clampi(int(arg.get_slice("=",1)),0,3)
		if arg=="--lab-parity":
			testing=true
			observe=true
			parity=true
		if arg=="--lab-observe": observe=true
		if arg.begins_with("--lab-break="):
			for seconds in arg.trim_prefix("--lab-break=").split(","):
				break_at.append(roundi(seconds.to_float()*Runner.HZ))
		if arg=="--lab-fixtures":
			fixtures=true
			testing=true
		if arg.begins_with("--lab-shot="): proof_path=arg.trim_prefix("--lab-shot=")
		if arg.begins_with("--lab-at="): proof_at=float(arg.trim_prefix("--lab-at="))
		if arg=="--lab-clean" and selected_file=="": debug_view=false
	if selected_file!="": file_path=selected_file
	if DisplayServer.get_name()=="headless" and proof_path!="":
		printerr("LAB screenshots need a rendering device")
		get_tree().quit(2)
		return
	var input=FileAccess.open(file_path,FileAccess.READ)
	var data=JSON.parse_string(input.get_as_text()) if input!=null and input.get_length()<=2097152 else null
	var error=Runner.validate(data)
	if error!="":
		printerr("LAB invalid: ",error)
		add_child(status_line)
		status_line.text=error+"   F5: retry"
		if testing or DisplayServer.get_name()=="headless": get_tree().quit(2)
		return
	if data.has("seed") and not Array(OS.get_cmdline_user_args()).any(func(arg):return arg.begins_with("--seed=")):
		flight_seed=int(data.seed)
	super._ready()
	flight_seed+=seed_offset
	g.rng.seed=flight_seed
	g.run_seed=flight_seed
	g.craft_n=1 # short practice: no leaderboard entries
	g.mode="play"
	g.stage.reset()
	lab=Runner.new()
	lab.configure(g.stage,data)
	view.add_child(cues)
	cues.scale=Vector2(2,2)
	cues.draw.connect(func(): lab.foundry.draw(cues,lab.elapsed_ticks))
	lab.foundry.background=backdrop
	lab.foundry.frame_cues=extra_cues
	lab.foundry.bounds=rings_on
	lab.foundry.lavender=lavender
	if palette>0: lab.foundry.set_palette(palette)
	if lens>0: lab.foundry.set_lens(view,lens)
	view.add_child(marks)
	marks.scale=Vector2(2,2)
	marks.draw.connect(draw_marks)
	status_line.position=Vector2(10,6)
	status_line.add_theme_font_size_override("font_size",18)
	status_line.add_theme_constant_override("outline_size",6)
	view.add_child(status_line)
	if proof_path!="" and (proof_at<0 or roundi(proof_at*Runner.HZ)>=lab.duration):
		printerr("LAB screenshot outside run")
		get_tree().quit(2)
		return
	if testing:
		g.set_process(false)
		call_deferred("checks")

func _input(event):
	if not event is InputEventKey or not event.pressed or event.echo: return
	match event.keycode:
		KEY_F1:
			if lab==null: return
			lavender=not lavender
			lab.foundry.lavender=lavender
		KEY_F3: debug_view=not debug_view
		KEY_F8:
			if lab==null: return
			palette=1-palette
			lab.foundry.set_palette(palette)
			g.queue_redraw()
		KEY_F9:
			if lab==null: return
			lens=(lens+1)%4
			lab.foundry.set_lens(view,lens)
		KEY_F10:
			if lab==null: return
			rings_on=not rings_on
			lab.foundry.bounds=rings_on
		KEY_F11:
			if lab==null: return
			extra_cues=not extra_cues
			lab.foundry.frame_cues=extra_cues
		KEY_F12:
			if lab==null: return
			backdrop=(backdrop+1)%4
			lab.foundry.background=backdrop
			g.queue_redraw()
		KEY_F4:
			var picker=FileDialog.new()
			picker.access=FileDialog.ACCESS_FILESYSTEM
			picker.file_mode=FileDialog.FILE_MODE_OPEN_FILE
			picker.filters=PackedStringArray(["*.json ; Encounter"])
			add_child(picker)
			var running=g!=null and g.is_processing()
			if g!=null: g.set_process(false)
			picker.canceled.connect(func():
				if running: g.set_process(true)
				picker.queue_free())
			picker.file_selected.connect(func(path):
				selected_file=path
				get_tree().reload_current_scene())
			picker.popup_centered_ratio(.8)
		KEY_F5: get_tree().reload_current_scene()
		KEY_F6:
			seed_offset+=1
			get_tree().reload_current_scene()
		KEY_F7:
			if g!=null: g.set_process(not g.is_processing())
		_: return
	get_viewport().set_input_as_handled()

func _process(delta):
	if g==null or lab==null: return
	super._process(delta)
	cues.queue_redraw()
	if testing: return
	if lab.finished or g.mode=="title": g.set_process(false)
	status_line.visible=debug_view or lab.finished or not g.is_processing()
	status_line.text="%s  %.2f  seed %d   %d/%d   F4 load  F5 retry  F6 seed"%[
		"END" if lab.finished else lab.phase,lab.ct,flight_seed,g.shots.size(),g.BULLET_CAP]
	status_line.text+="\n%s    %s    %s    F8 A/B    F9 lens    F10 circles"%[
		lab.foundry.STYLES[palette],lab.foundry.LENSES[lens],lab.foundry.BACKS[backdrop]]
	if not lab.foundry.profiles.is_empty():
		status_line.text+="\nF1 %s    F11 cues    F12 sky    F7 freeze"%["lavender" if lavender else "violet"]
	marks.visible=debug_view
	if debug_view: marks.queue_redraw()

func draw_marks():
	if lab==null: return
	for id in lab.actors:
		var actor=lab.actors[id]
		if actor.foe.gone or actor.foe.dead: continue
		var points=PackedVector2Array()
		if actor.path is Dictionary:
			for p in actor.path.waypoints: points.append(Vector2(p.x-g.cam_x(),p.y))
		else:
			for p in actor.path: points.append(Vector2(p[1]-g.cam_x(),p[2]))
		if points.size()>1: marks.draw_polyline(points,Color(1,1,1,.25),.55)
		for box in actor.foe.boxes:
			var center=Vector2(actor.foe.x-g.cam_x()+box.x,actor.foe.y+box.y)
			marks.draw_arc(center,box.z,0,TAU,28,Color(1,1,1,.45),.6)
	# Only show anchors for actors still in the field, in native art coordinates.
	for index in range(lab.bi,lab.agenda.size()):
		var e=lab.agenda[index]
		if e.tick>lab.elapsed_ticks+lab.HZ: break
		if not e.has("source") or not lab.actors.has(e.source): continue
		var actor=lab.actors[e.source]
		if actor.foe.dead or actor.foe.gone: continue
		var offset=Vector2.ZERO
		if e.has("emitter"):
			var o=e.emitter.get("offset",{})
			offset=Vector2(o.get("x",0),o.get("y",0))
		else: offset=Vector2(e.gun.offset[0],e.gun.offset[1])
		var pt=Vector2(actor.foe.x-g.cam_x(),actor.foe.y)+offset
		marks.draw_line(pt-Vector2(3,0),pt+Vector2(3,0),Color.WHITE,.65)
		marks.draw_line(pt-Vector2(0,3),pt+Vector2(0,3),Color.WHITE,.65)

func checks():
	if OS.get_cmdline_user_args().has("--lab-screen"):
		print("SCREEN ",JSON.stringify(preload("res://scripts/encounter_lab/screen.gd").new(g,lab).run()))
		get_tree().quit(0)
		return
	if fixtures:
		var suite=preload("res://scripts/encounter_lab/fixtures.gd").new()
		get_tree().quit(0 if suite.run(g) else 1)
		return
	g.god=true
	lab.trace_enabled=true
	var start=Time.get_ticks_usec()
	var signature=HashingContext.new()
	signature.start(HashingContext.HASH_SHA256)
	var render_us:=0
	var pressure_samples:=0
	var corridor:=0
	var field_samples:=0
	var peak:=0
	var pink:=0
	var red:=0
	var groups={}
	var dropped=0
	var last_weapons=-1
	var red_totals={}
	for i in lab.duration:
		# Controlled ablation, test mode only. Use native damage/on_die on Claude's real children.
		if i in break_at:
			for f in g.foes:
				if f.dead or f.gone or not f.d.has("tur"): continue
				for turret in f.d.tur:
					if turret.dead or turret.gone: continue
					g.damage(turret,turret.hp+1.)
					if turret.dead: dropped+=1
					break
				break
		if parity: g.pos=Vector2(180,545)
		if observe: g.shot_t=1.
		else: g._bot_input()
		g.sim(g.STEP)
		peak=maxi(peak,g.shots.size())
		if i%12==0:
			var guns=-1
			for f in g.foes:
				if f.dead or f.gone or not f.d.has("tur"): continue
				guns=0
				for turret in f.d.tur:
					if not turret.dead and not turret.gone: guns+=1
			if guns!=last_weapons:
				print("LAB weapon count ",guns," at ",i/120.)
				last_weapons=guns
			if guns>=0:
				if not red_totals.has(guns): red_totals[guns]=[0,0]
				red_totals[guns][0]+=1
				for b in g.shots:
					if b.red: red_totals[guns][1]+=1
		if proof_path!="" and i==roundi(proof_at*120.):
			var drawing=Time.get_ticks_usec()
			marks.hide()
			cues.queue_redraw()
			status_line.hide()
			g.queue_redraw()
			await get_tree().process_frame
			await RenderingServer.frame_post_draw
			if view.get_texture().get_image().save_png(proof_path)!=OK:
				get_tree().quit(3)
				return
			render_us+=Time.get_ticks_usec()-drawing
		if i%12==0:
			var openings=PackedByteArray()
			openings.resize(33)
			for b in g.shots:
				if absf(b.y-g.pos.y)<15.:
					for lane in 33:
						if absf(b.x-g.cam_x()-(20.+lane*10.))<b.r*.55+6.:
							openings[lane]=1
				if b.red: red+=1
				else: pink+=1
			if parity:
				var sample=[i,g.pos,g.plate_count(),g.cap_shots]
				for b in g.shots: sample.append([b.x,b.y,b.vx,b.vy,b.red,b.r])
				signature.update(var_to_bytes(sample))
			field_samples+=1
			if openings.has(0): corridor+=1
			if openings.has(1): pressure_samples+=1
	if parity: print("LAB flight signature ",signature.finish().hex_encode())
	print("LAB Foundry palette=",palette," resolved=",lab.foundry.split_count," children=",lab.foundry.small_count)
	print("LAB weapon states [samples,total live red]=",red_totals," forced losses=",dropped)
	print("LAB open row samples=",corridor,"/",field_samples," occupied samples=",pressure_samples)
	if parity:
		for row in lab.trace:
			if row.size()==8:
				print("AUTHORED ",JSON.stringify(row))
	for entry in lab.trace:
		if entry.size()==3: groups[entry[1]]=true
	print("LAB queued=",lab.agenda.size()," cancelled=",lab.lost_bursts," grafts=",g.stats.grafts," emitted=",lab.emitted," rejected=",lab.rejected," dead=",lab.actors.values().map(func(a):return a.foe.dead))
	print("LAB id=",lab.name," seed=",flight_seed," groups=",groups.keys()," steps=",lab.elapsed_ticks,
		" peak=",peak," pink/red samples=",pink,"/",red," cap=",g.cap_shots,
		" us/step=",(Time.get_ticks_usec()-start-render_us)/lab.duration," skipped=",g.stage.skipped)
	if lab.actors.size()>0 and observe and lab.agenda.any(func(event):return event.has("emitter") or event.has("gun")) and lab.emitted==0:
		get_tree().quit(1)
		return
	var ok=(proof_path=="" or FileAccess.file_exists(proof_path)) and break_at.size()==dropped and lab.finished and g.stage.skipped.is_empty() and not groups.is_empty() and peak<=g.BULLET_CAP
	get_tree().quit(0 if ok else 1)
