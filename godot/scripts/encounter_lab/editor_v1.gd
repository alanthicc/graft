extends RefCounted
# Muse's graft.encounter v1. Compile its clock once, using absolute times rather
# than adding fractional periods every tick. No simulation or file writes here.
const TYPES=["fan","ring","aimed","stream","spiral"]
const KINDS=["diver","loop","gunship","spear","shell","lancer","pod"]
const MUTE={"hold":9999.,"hand":{"at":-1.}}   # stays until the JSON says so, and writes nothing of its own

static func num(x, low=-10000., high=10000.) -> bool:
	return (x is int or x is float) and is_finite(x) and low<=x and x<=high

static func named(v) -> bool:
	return v is String and v.is_valid_identifier() or (v is String and v.replace("-","_").is_valid_identifier())

static func validate(d) -> String:
	if d.get("schema")!="graft.encounter" or d.get("version")!=1 or not num(d.get("duration_s"),.1,600):
		return "Unknown format or duration"
	if d.has("seed") and not num(d.seed,0,2147483647): return "Bad seed"
	if not d.get("id") is String or d.id.is_empty() or not d.get("groups") is Array or d.groups.is_empty() or not d.get("emitters",[]) is Array:
		return "Missing encounter id, groups or emitters"
	var clock=d.get("phase_clock")
	if not clock is Dictionary or not num(clock.get("period_s"),.001,3600) or not clock.get("phases",[]) is Array:
		return "Invalid phase clock"
	var phases=[]
	for phase in clock.get("phases",[]):
		if not phase is Dictionary or not named(phase.get("id")) or phase.id in phases:
			return "Duplicate or missing phase"
		if not num(phase.get("start_s"),0,clock.period_s) or not num(phase.get("end_s"),phase.start_s,clock.period_s) or phase.start_s==phase.end_s:
			return "Bad phase interval"
		phases.append(phase.id)
	var actors={}
	var groups=[]
	for group in d.groups:
		if not group is Dictionary or not named(group.get("id")) or group.id in groups:
			return "Bad group ID"
		groups.append(group.id)
		if not group.get("spawn") is Dictionary or not num(group.spawn.get("at_s"),0,d.duration_s) or not group.get("members") is Array or group.members.is_empty():
			return "Bad formation"
		for m in group.members:
			if not m is Dictionary or not named(m.get("id")) or not m.get("kind") in KINDS or not num(m.get("hp",2),.01,100000) or not num(m.get("lives_s",0),0,600):
				return "Unknown actor or hp"
			if actors.size()>=128: return "Too many actors"
			var key=group.id+"/"+m.id
			if actors.has(key) or not m.get("path") is Dictionary: return "Bad actor "+key
			actors[key]=true
			var path=m.path.get("waypoints")
			if not path is Array or path.is_empty() or path.size()>512 or not m.path.get("loop",false) is bool: return "Bad waypoints"
			var last=-1.
			for p in path:
				if not p is Dictionary or not num(p.get("x")) or not num(p.get("y")) or not num(p.get("t"),0,3600) or p.t<=last:
					return "Bad path for "+key
				if not p.get("ease","linear") in ["linear","smooth","hold"]: return "Bad easing"
				last=p.t
	var ids=[]
	var budget=0.
	for e in d.get("emitters",[]):
		if not e is Dictionary or not named(e.get("id")) or e.id in ids: return "Invalid emitter ID"
		ids.append(e.id)
		if not e.get("source") is Dictionary or not named(e.source.get("group")) or not named(e.source.get("member")) or not actors.has(str(e.source.get("group"))+"/"+str(e.source.get("member"))):
			return "Unknown emitter source"
		if e.get("stop_on_source_death",true)!=true: return "Source must own future fire"
		if not num(e.get("start_s"),0,d.duration_s) or not num(e.get("period_s"),1./120.,600) or not num(e.get("phase_offset_s",0),0,600):
			return "Bad emitter timing"
		if e.get("end_s")!=null and (not num(e.end_s,e.start_s,3600) or e.end_s==e.start_s): return "Bad end time"
		if not e.get("offset",{}) is Dictionary or not e.get("phases",[]) is Array: return "Bad emitter options"
		for axis in ["x","y"]:
			if not num(e.get("offset",{}).get(axis,0)): return "Bad emitter offset"
		for key in e.get("phases",[]):
			if key not in phases: return "Unknown phase"
		var p=e.get("pattern")
		if not p is Dictionary or not p.get("type") in TYPES or not num(p.get("count"),1,900) or int(p.count)!=p.count:
			return "Bad pattern type/count"
		for k in ["angle_deg","angle_step_deg","spread_deg","speed_step"]:
			if not num(p.get(k,null if k=="angle_deg" else 0)): return "Bad "+k
		if not num(p.get("speed"),.01,2000) or not num(p.speed+(p.count-1)*p.get("speed_step",0),.01,2000):
			return "Bad speed"
		if not p.get("sequence") is Array or p.sequence.is_empty() or p.sequence.size()>512: return "Missing sequence"
		for entry in p.sequence:
			if not entry is Dictionary or not entry.get("ammo") is String or entry.ammo.is_empty() or not entry.get("compatibility") in ["pink","red"]:
				return "Missing projectile identity or compatibility"
			var red=entry.compatibility=="red"
			if entry.get("graftable",not red)!=(not red): return "Compatibility contradiction"
			var look=entry.get("look",3 if red else 0)
			if not num(look) or int(look)!=look or not int(look) in ([3,11,30] if red else [0,1,2]):
				return "Look outside native palette"
		budget+=p.count*(1.+d.duration_s/e.period_s)
		if budget>200000: return "Emission budget exceeds preview limit"
	return preload("res://scripts/encounter_lab/foundry.gd").validate(d)

static func phase_at(clock, seconds:float):
	var t=fposmod(seconds,clock.period_s)
	for p in clock.get("phases",[]):
		if t>=p.start_s and t<p.end_s: return p.id
	return ""

static func position(path,age:float) -> Vector2:
	var points=path.waypoints
	var a=points[0]
	var span:float=points[-1].t-a.t
	if age<=a.t: return Vector2(a.x,a.y)
	if path.get("loop",false) and span>0: age=a.t+fposmod(age-a.t,span)
	for i in range(1,points.size()):
		var b=points[i]
		if age<=b.t:
			var u:float=(age-a.t)/(b.t-a.t)
			match b.get("ease","linear"):
				"smooth": u=smoothstep(0.,1.,u)
				"hold": u=1. if u>=1. else 0.
			return Vector2(a.x,a.y).lerp(Vector2(b.x,b.y),u)
		a=b
	return Vector2(a.x,a.y)

static func compile_events(r,d):
	r.name=str(d.get("name",d.id))
	r.duration=ceili(d.duration_s*r.HZ)+1
	r.clock=d.phase_clock
	var starts={}
	for group in d.groups:
		for m in group.members:
			var id=group.id+"/"+m.id
			starts[id]=group.spawn.at_s
			r.schedule(group.spawn.at_s,{"member":m,"key":id,"group":group.id})
	for e in d.get("emitters",[]):
		var source=e.source.group+"/"+e.source.member
		var end:float=d.duration_s if e.get("end_s")==null else minf(e.end_s,d.duration_s)
		var first:float=e.start_s+e.get("phase_offset_s",0.)
		for k in range(1+floori((end-first)/e.period_s+.0000001)):
			var at:float=first+k*e.period_s
			if at<starts[source] or at>end+.0000001: continue
			if not e.get("phases",[]).is_empty() and not phase_at(r.clock,at) in e.phases: continue
			r.schedule(at,{"source":source,"emitter":e,"n":k,"age":at-starts[source]})

static func spawn(r,event):
	var m=event.member
	var path=m.path
	var follow=func(age): return position(path,age)
	var ship
	if m.kind=="gunship":
		var p=follow.call(0.)
		ship=r.st.gunship(p.x,{"mute":true,"hp":m.get("hp",70),"hold":r.duration/120.+1.})
		# Keep hull, health, sockets and children; the JSON owns translation and shots.
		var original=ship.upd
		ship.upd=func(f,dt):
			original.call(f,dt)
			var pt=follow.call(f.t)
			f.x=pt.x
			f.y=pt.y
	elif m.kind in ["spear","shell","lancer","pod"]:
		ship=other(r,m.kind,follow,m.get("hp",20))
	else:
		ship=r.st.flier(follow,r.duration/120.+1.,0.,-1.,Callable(),m.get("hp",2))
	# "lives_s": it can be worn down but not killed before that age, so a fight never loses its lead half way
	if m.get("lives_s",0.)>0.:
		var moves=ship.upd
		ship.upd=func(f,dt):
			moves.call(f,dt)
			if f.t<m.lives_s: f.hp=maxf(f.hp,f.hp0*lerpf(1.,.15,f.t/m.lives_s))
	r.actors[event.key]={"foe":ship,"path":path}

# The other High Orbit ships with their own paint, hit circles, parts and explosion. Only their movement and fire are the JSON's.
static func other(r,kind,follow,hp):
	var st=r.st
	var p=follow.call(0.)
	var opt=MUTE.merged({"hp":hp})
	var ship
	match kind:
		"spear": ship=st.spear(p.x,opt)
		"shell": ship=st.shell(p.x,opt)
		"lancer": ship=st.lancer(p.x,opt)
		"pod":
			ship=st.pod(p.x,1.,0.,0.,9999.)
			ship.hp=hp
			ship.hp0=hp
	ship.x=p.x
	ship.y=p.y
	ship.upd=func(f,dt):
		var pt=follow.call(f.t)
		var vx=(pt.x-f.x)/maxf(dt,.001)
		f.x=pt.x
		f.y=pt.y
		f.bk=st.bank_idx(f,vx if absf(vx)<500. else 0.,{"spear":.05,"shell":.032,"lancer":.04,"pod":.05}[kind],3,dt)
		if kind=="shell":      # its armour slides open while it fires
			f.tt+=dt
			f.d.op=move_toward(f.d.op,1. if f.t-f.d.get("lab_shot",-9.)<.5 else 0.,dt*3.)
	return ship

static func emit(r,event):
	var actor=r.actors[event.source]
	if actor.foe.dead or actor.foe.gone:
		r.lost_bursts+=1
		return
	actor.foe.d["lab_shot"]=actor.foe.t
	var e=event.emitter
	var p=e.pattern
	var off=e.get("offset",{})
	var xy=position(actor.path,event.age)+Vector2(off.get("x",0),off.get("y",0))
	var item=p.sequence[event.n%p.sequence.size()]
	var red=item.compatibility=="red"
	var base:float=deg_to_rad(p.angle_deg+event.n*p.get("angle_step_deg",0.))
	if p.type=="aimed": base=r.g.aim(xy.x,xy.y)+deg_to_rad(p.angle_deg-90.)
	for i in int(p.count):
		var a=base
		match p.type:
			"fan":
				if p.count>1: a+=deg_to_rad(p.get("spread_deg",0.))*(i/(p.count-1.)-.5)
			"ring": a+=TAU*i/p.count
			"stream","spiral": a+=deg_to_rad(i*p.get("spread_deg",0.))
		var speed=p.speed+i*p.get("speed_step",0.)
		var shot=r.g.fire(xy.x,xy.y,a,speed,red,int(item.get("look",3 if red else 0)))
		r.foundry.track(shot,item.ammo,r.elapsed_ticks)
		if shot==null: r.rejected+=1
		else: r.emitted+=1
		if r.trace_enabled:
			r.trace.append([r.elapsed_ticks,e.id,xy.x,xy.y,cos(a)*speed,sin(a)*speed,red,shot!=null])
