extends RefCounted
const Runner=preload("res://scripts/encounter_lab/runner.gd")
const Editor=preload("res://scripts/encounter_lab/editor_v1.gd")
var failed=[]
var checks=0

func expect(result:bool, message:String):
	checks+=1
	if not result:
		failed.append(message)
		printerr("FAIL ",message)

func fresh(game,data):
	game._reset()
	game.stage.reset()
	game.t=0.
	game.rng.seed=6
	var r=Runner.new()
	r.configure(game.stage,data)
	r.trace_enabled=true
	return r

func run(game):
	var d=JSON.parse_string(FileAccess.get_file_as_string("res://data/lab/pair.json"))
	expect(Runner.validate(d)=="","valid pair")
	var actor=d.events[0].spawns[0].args[0]
	var bad=d.duplicate(true)
	bad.events[0].spawns[0].args[0].emitters[0].every=0
	expect(Runner.validate(bad)!="","zero period")
	bad=d.duplicate(true)
	bad.events[0].spawns[0].fn="../../game"
	expect(Runner.validate(bad)!="","unlisted family")
	var route=[{"t":0.,"x":0.,"y":7.},{"t":1.,"x":8.,"y":7.,"ease":"smooth"}]
	expect(Editor.position({"waypoints":route},.25)==Vector2(1.25,7.),"smooth waypoint")
	route[1].ease="hold"
	expect(Editor.position({"waypoints":route,"loop":true},1.5)==Vector2(0,7),"loop/hold")
	var reference=[]
	for fps in [30,60,120]:
		var r=fresh(game,d)
		game.acc=0.
		game.god=true
		game.mode="play"
		for frame in fps*4:
			game.shot_t=1.
			game._process(1./fps)
		expect(r.elapsed_ticks==480,"real accumulator at "+str(fps))
		if reference.is_empty(): reference=r.trace.duplicate(true)
		expect(reference==r.trace,"fixed clock "+str(fps))
		expect(r.trace[0][2]=="flier" and r.trace[2][0]==144 and r.trace[2][1]==actor.id,"ordered same-time burst")
		expect(game.shots.size()==50,"two groups through four seconds")
		expect(not game.shots[0].red and game.shots[3].red,"pink / red dispatch")
	var lab=fresh(game,d)
	for tick in 145: game.stage.tick(game.STEP)
	var first=game.shots[0]
	lab.actors[actor.id].foe.dead=true
	for tick in 100: game.stage.tick(game.STEP)
	expect(lab.emitted==15 and game.shots.has(first),"death cancels only future emissions")
	var capped=fresh(game,d)
	for i in game.BULLET_CAP: game.fire(140,100,1.,90.,false,0)
	var drops=game.cap_shots
	for tick in 145: game.stage.tick(game.STEP)
	expect(game.shots.size()==game.BULLET_CAP and game.cap_shots-drops==10 and capped.rejected==10,"native cap")
	fresh(game,d)
	var reopened=game.fire(150.,120.,1.,90.,false,0)
	expect(reopened!=null and not reopened.red and game.shots.size()==1,"reset admission")
	for red in [false,true]:
		fresh(game,d)
		game.inv=0.
		game.enter_t=0.
		game.alive=true
		game.pos=Vector2(180,520)
		game.fire(191,493,PI/2,120.,red,3 if red else 0)
		for i in 60: game._tick_shots(game.STEP)
		expect(game.plate_count()==(0 if red else 1),"native near pass red="+str(red))
		if not red:
			var before=game.shards.size()
			game.release(false)
			expect(game.plate_count()==0 and game.shards.size()==before+1,"grafted plate becomes a real shard")
	var v1=JSON.parse_string(FileAccess.get_file_as_string("res://data/lab/source.json"))
	expect(Runner.validate(v1)=="","editor fixture valid")
	var target=fresh(game,v1)
	for i in 121: game.stage.tick(game.STEP)
	expect(target.emitted==3 and game.shots[0].red,"phase-clock fan")
	expect(absf(game.shots[0].vx-50.)<.02 and absf(game.shots[2].vx+50.)<.02,"full fan spread degrees")
	for i in 120: game.stage.tick(game.STEP)
	expect(target.emitted==6 and not game.shots[-1].red,"next sequence entry")
	for i in 120: game.stage.tick(game.STEP)
	expect(target.emitted==6,"release silence")
	target.actors["study/lead"].foe.dead=true
	for i in 240: game.stage.tick(game.STEP)
	expect(target.emitted==6 and target.lost_bursts>0,"source death across phase wrap")
	v1.emitters[0].pattern.sequence[0].graftable=true
	expect(Runner.validate(v1)!="","red cannot graft")
	var replay=fresh(game,d)
	for frame in 151: game.stage.tick(game.STEP)
	game.paused=true
	var before_pause=replay.elapsed_ticks
	game._process(1./30.)
	expect(replay.elapsed_ticks==before_pause,"native pause holds timeline")
	game.paused=false
	var invalid=d.duplicate(true)
	invalid.events[0].spawns[0].args[0].emitters[0].sequence=["green"]
	expect(Runner.validate(invalid)!="","unknown compatibility")
	var study=JSON.parse_string(FileAccess.get_file_as_string("res://data/lab/foundry.json"))
	expect(Runner.validate(study)=="","Foundry sample")
	var entry=study.emitters[2].pattern.sequence[0]
	entry.compatibility="pink"
	entry.graftable=true
	entry.look=0
	expect(Runner.validate(study)!="","never steal a graftable shot")
	var lab_gates=fresh(game,d).foundry
	var red_tip=game.fire(130.,100.,.6,100.,true,3)
	var pink_seed=game.fire(138.,100.,.6,100.,false,0)
	var native_atlas=game.sheet
	var before=[red_tip.vx,red_tip.vy,red_tip.red,red_tip.r,pink_seed.red]
	lab_gates.set_palette(1)
	expect(game.sheet!=native_atlas and before==[red_tip.vx,red_tip.vy,red_tip.red,red_tip.r,pink_seed.red],"live palette is visual only")
	lab_gates.set_palette(0)
	expect(game.sheet==native_atlas or native_atlas==null,"return to A")
	for kind in ["molt","bloom","incubator"]:
		var r=fresh(game,d)
		r.foundry.profiles={"test":{"mode":"articulated","reaction":{"kind":kind,"result":"pink","after_s":1.5}}}
		var b=game.fire(172.,100.,1.5,90.,true,3)
		r.foundry.track(b,"test",0)
		r.foundry.step(179)
		expect(game.shots.size()==1 and game.shots.has(b) and b.red,"warning "+kind)
		for tick in [180,240,300]: r.foundry.step(tick)
		expect(not game.shots.has(b) and game.shots.size()==(1 if kind=="molt" else 3),"resolution "+kind)
		expect(not game.shots.back().red and r.foundry.pending.is_empty(),"final compatibility "+kind)
	var cancelled=fresh(game,d)
	cancelled.foundry.profiles=study.projectile_profiles
	var carrier=game.fire(174.,90.,1.5,90.,true,3)
	cancelled.foundry.track(carrier,"bloom",0)
	game.shots.clear()
	cancelled.foundry.step(300)
	expect(game.shots.is_empty() and cancelled.foundry.pending.is_empty(),"cleared source cannot transform")
	for compatibility in ["red","pink"]:
		var sample=fresh(game,d)
		var device=sample.foundry
		device.profiles=study.projectile_profiles.duplicate(true)
		device.profiles.molt.reaction.result=compatibility
		var raw=game.fire(162.,98.,1.5,95.,true,3)
		device.track(raw,"molt",0)
		for tick in 400: device.step(tick)
		expect(game.shots.size()==1 and game.shots.front().red==(compatibility=="red"),"one fresh result "+compatibility)
		expect(raw.red,"former carrier retained its identity")
	# a profile as Muse's editor writes it: no origin, no mode, only the reaction
	var plain=JSON.parse_string(FileAccess.get_file_as_string("res://data/lab/foundry.json"))
	plain.projectile_profiles.bloom={"reaction":{"kind":"bloom","after_s":1.2,"result":"pink"},"note":"editor"}
	expect(Runner.validate(plain)=="","editor profile loads")
	var made=fresh(game,d)
	made.foundry.profiles=plain.projectile_profiles
	made.foundry.track(game.fire(170.,95.,1.5,90.,true,3),"bloom",0)
	for tick in 200: made.foundry.step(tick)
	expect(game.shots.size()==3 and not game.shots.back().red,"editor profile reacts")
	plain.emitters[2].pattern.sequence[0].compatibility="pink"
	expect(Runner.validate(plain)!="","an editor carrier must still be red")
	print("LAB fixtures=",checks," failures=",failed)
	return failed.is_empty()
