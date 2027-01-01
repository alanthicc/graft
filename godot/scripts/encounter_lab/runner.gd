extends "res://scripts/courses/course.gd"
# Time is the game clock. Never schedule free-floating callbacks for named sources.
const Foundry=preload("res://scripts/encounter_lab/foundry.gd")
var foundry=Foundry.new()
const Editor=preload("res://scripts/encounter_lab/editor_v1.gd")
var clock:Dictionary={}
const HZ := 120
const CALLS := {"diverV":3, "sweepLine":3, "feederPair":1, "fenceGunship":1, "flier":1}
var agenda := []
var actors := {}
var trace := []
var phase := ""
var elapsed_ticks := 0
var duration := 0
var finished := false
var emitted := 0
var rejected := 0
var trace_enabled := false
var lost_bursts := 0

static func number(x, lo:float, hi:float) -> bool:
	return (x is float or x is int) and is_finite(x) and x >= lo and x <= hi

static func point(p, size:int) -> bool:
	return p is Array and p.size()==size and p.all(func(v): return number(v,-4096,4096))

static func check_actor(actor, ids:Dictionary) -> String:
	if not actor is Dictionary or not actor.get("id") is String or actor.id.is_empty() or ids.has(actor.id):
		return "Missing or duplicate actor ID"
	ids[actor.id]=true
	if not number(actor.get("hp"),.01,100000) or not actor.get("path") is Array or actor.path.size()<2:
		return "Expected positive hp and two or more waypoints"
	var last := -1.
	for p in actor.path:
		if not point(p,3) or p[0]<=last or (last<0 and p[0]!=0):
			return "Path must start at zero, with strictly increasing times"
		last=p[0]
	if not actor.get("emitters") is Array or actor.emitters.size()>512:
		return "Missing emitters"
	for e in actor.emitters:
		if not e is Dictionary or not point(e.get("offset"),2):
			return "Missing emitter offset"
		if not number(e.get("at"),0,last) or not number(e.get("every"),1./HZ,600):
			return "Invalid emitter time"
		for key in ["count","bursts"]:
			if not number(e.get(key),1,900) or floorf(e[key])!=e[key]:
				return "Invalid "+key
		if not number(e.get("angle"),-TAU*10,TAU*10) or not number(e.get("spread"),0,TAU) or not number(e.get("speed"),1,2000):
			return "Invalid geometry"
		if not e.get("sequence") is Array or e.sequence.is_empty():
			return "Expected a compatibility sequence"
		for color in e.sequence:
			if color not in ["pink","red"]: return "Unknown compatibility"
	return ""

static func validate(data) -> String:
	if data is Dictionary and data.get("schema")=="graft.encounter":
		return Editor.validate(data)
	if not data is Dictionary or data.get("version",0)!=0 or data.get("schema")!="graft.encounter/0":
		return "Expected graft.encounter/0 or editor v1"
	if not data.get("id") is String or data.id.is_empty() or not data.get("title") is String or not number(data.get("secs"),.1,600):
		return "Expected id, title, secs"
	if not data.get("events") is Array or data.events.is_empty() or not data.get("phases",[]) is Array:
		return "Expected events and optional phases"
	if data.has("seed") and not number(data.seed,0,2147483647):
		return "Invalid seed"
	var ids := {}
	var volume:=0
	for marker in data.get("phases",[]):
		if not marker is Dictionary or not number(marker.get("t"),0,data.secs) or not marker.get("name") is String:
			return "Bad phase"
	if data.events.size()>1024: return "Too many events"
	for event in data.events:
		if not event is Dictionary or not number(event.get("t"),0,data.secs) or not event.get("group") is String or not event.get("spawns") is Array:
			return "Bad event"
		volume+=event.spawns.size()*120
		if volume>200000: return "Too many spawns"
		for item in event.spawns:
			if not item is Dictionary or not item.get("fn") is String or not number(item.get("dt"),0,data.secs-event.t):
				return "Bad spawn offset"
			var fn=item.get("fn")
			if not fn in CALLS or not item.get("args") is Array or item.args.size()!=CALLS[fn]:
				return "Unknown spawn or bad args: "+str(fn)
			if fn=="flier":
				var error=check_actor(item.args[0],ids)
				if error!="": return error
				for gun in item.args[0].emitters:
					volume+=int(gun.count)*int(gun.bursts)
				if volume>200000: return "Too many projectiles"
			elif fn in ["diverV","sweepLine"]:
				if not point(item.args,3) or not number(item.args[1],1,64) or floorf(item.args[1])!=item.args[1]: return "Bad formation"
			else:
				if not ResourceLoader.exists("res://scripts/family/"+fn+".gd"):
					return "Missing Claude pilot dependency: "+fn
				if not item.args[0] is Dictionary: return "Expected named pilot arguments"
				for key in item.args[0]:
					var v=item.args[0][key]
					if not number(v,-4096 if key in ["x","y","x0","x1","sway","turn","sweep"] else .02,4096):
						return "Bad family argument "+key
					if key in ["n","ring","fan","file","door","loose_file","loose_door","arms_one","arms_none"] and (v<1 or v>64 or floorf(v)!=v):
						return "Invalid family count"
	return ""

func schedule(time:float, payload:Dictionary):
	payload.tick=ceili(time*HZ-.000001)
	payload.order=agenda.size()
	agenda.append(payload)

func configure(stage, data:Dictionary):
	st=stage
	g=stage.g
	foundry.bind(g,data.get("projectile_profiles",{}))
	if data.get("schema")=="graft.encounter":
		Editor.compile_events(self,data)
	else:
		name=data.title
		duration=ceili(data.secs*HZ)
		for p in data.get("phases",[]): schedule(p.t,{"phase":p.name})
		for event in data.events:
			for item in event.spawns:
				var origin:float=event.t+item.dt
				schedule(origin,{"group":event.group,"spawn":item})
				if item.fn!="flier": continue
				var actor=item.args[0]
				for emitter in actor.emitters:
					for n in int(emitter.bursts):
						var age:float=emitter.at+n*emitter.every
						if age>=actor.path[-1][0] or origin+age>=data.secs: break
						schedule(origin+age,{"source":actor.id,"gun":emitter,"burst":n,"age":age})
	agenda.sort_custom(func(a,b): return a.tick < b.tick or (a.tick==b.tick and a.order<b.order))
	st.course=self
	st.picked=true
	st.enabled=true

static func waypoint(path:Array, age:float) -> Vector2:
	var prev=path[0]
	for i in range(1,path.size()):
		var p=path[i]
		if age<=p[0]:
			var u=clampf((age-prev[0])/(p[0]-prev[0]),0.,1.)
			return Vector2(prev[1],prev[2]).lerp(Vector2(p[1],p[2]),u)
		prev=p
	return Vector2(prev[1],prev[2])

func spawn_item(event):
	var item=event.spawn
	if trace_enabled: trace.append([elapsed_ticks,event.group,item.fn])
	if item.fn!="flier":
		st.run(item.fn,item.args)
		return
	var actor=item.args[0]
	var fly=func(age): return waypoint(actor.path,age)
	var foe=st.flier(fly,actor.path[-1][0],0.,-1.,Callable(),actor.hp)
	actors[actor.id]={"foe":foe,"path":actor.path}

func burst(event):
	var a=actors[event.source]
	if a.foe.dead or a.foe.gone:
		lost_bursts+=1
		return
	var e=event.gun
	var muzzle=waypoint(a.path,event.age)+Vector2(e.offset[0],e.offset[1])
	if not st.in_view(muzzle.x,muzzle.y): return
	for j in int(e.count):
		var lane:float=j/(e.count-1.)-.5 if e.count>1 else 0.
		var angle:float=e.angle+lane*e.spread
		var index:int=(int(event.burst)*int(e.count)+j)%e.sequence.size()
		var red:bool=e.sequence[index]=="red"
		var shot=g.fire(muzzle.x,muzzle.y,angle,e.speed,red,3 if red else 0)
		if shot==null: rejected+=1
		else: emitted+=1
		if trace_enabled: trace.append([elapsed_ticks,event.source,muzzle,angle,red,shot!=null])

func tick(_dt:float):
	if finished: return
	foundry.step(elapsed_ticks)
	ct=elapsed_ticks/float(HZ)
	st.stage_t=ct
	if not clock.is_empty():
		phase=Editor.phase_at(clock,ct)
		st.section=phase
	while bi<agenda.size() and agenda[bi].tick<=elapsed_ticks:
		var e=agenda[bi]
		bi+=1
		if e.has("member"):
			Editor.spawn(self,e)
			if trace_enabled: trace.append([elapsed_ticks,e.group,e.key])
		elif e.has("emitter"): Editor.emit(self,e)
		elif e.has("phase"):
			phase=e.phase
			st.section=phase
		elif e.has("spawn"): spawn_item(e)
		else: burst(e)
	elapsed_ticks+=1
	finished=elapsed_ticks>=duration

func draw_back() -> void:
	foundry.draw_back()
