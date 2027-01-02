extends RefCounted
# Lab-only projection. Source textures and campaign compatibility are immutable.
const OPTIONS=["bloom","molt","incubator"]
const STYLES=["A  native","B  electric blue"]
const BACKS=["game","dark study","dawn study","industrial study"]
const LENSES=["normal","gray","deutan","protan"]
var game
var profiles={}
var pending={}
var native_sheet
var trial_sheet
var palette:=0
var lavender:=false
var bounds:=false
var frame_cues:=false
var background:=0
var optics:=0
var split_count:=0
var small_count:=0
var filter_rect:ColorRect

static func mode_of(profile) -> String:
	return str(profile.get("mode","articulated" if profile.has("reaction") else "native"))

static func validate(data) -> String:
	var catalog=data.get("projectile_profiles",{})
	if not catalog is Dictionary or catalog.size()>32: return "Bad projectile catalogue"
	for key in catalog:
		var profile=catalog[key]
		# The editor may leave origin out (it is then the encounter's own) and mode too (a reaction says articulated by itself)
		if not profile is Dictionary or not profile.get("origin","encounter") is String or profile.get("origin","encounter").is_empty():
			return "Bad projectile provenance "+str(key)
		if not mode_of(profile) in ["native","articulated"]: return "Unsupported projectile mode"
		if profile.get("collision","native")!="native": return "Only native collision is supported"
		if not profile.get("family","conventional") in ["conventional","biological","hybrid","incomprehensible"]: return "Unknown physical family"
		if mode_of(profile)=="native":
			if profile.has("reaction"): return "Native projectile cannot transform"
			continue
		var q=profile.get("reaction")
		if not q is Dictionary or not q.get("kind") in OPTIONS or not q.get("result") in ["pink","red"]:
			return "Invalid reaction on "+str(key)
		var delay=q.get("after_s")
		if not (delay is int or delay is float) or not is_finite(delay) or delay<.65 or delay>3.0:
			return "Telegraph must be .65 to 3 seconds"
		if q.kind=="incubator" and delay<1.5: return "Incubator needs 1.5 s"
	for emitter in data.get("emitters",[]):
		for entry in emitter.pattern.sequence:
			if mode_of(catalog.get(entry.ammo,{}))=="articulated" and entry.compatibility!="red":
				return "Only a non-graftable seed can transform"
	return ""

func bind(g,defs):
	game=g
	profiles=defs

func set_palette(index):
	palette=index
	if game.sheet==null: game._sheet_build()
	if native_sheet==null: native_sheet=game.sheet
	if palette==0:
		game.sheet=native_sheet
		return
	if trial_sheet==null:
		var atlas=native_sheet.get_image()
		# Body regions only. Keep native dark rims, silhouette, alpha, pulse and aim.
		for key in game.sheet_at:
			if not (key.begins_with("pb_thorn") or key.begins_with("pb_lance") or key.begins_with("pb_blade")): continue
			var rect=Rect2i(game.sheet_at[key][0])
			for x in range(rect.position.x,rect.end.x):
				for y in range(rect.position.y,rect.end.y):
					var c=atlas.get_pixel(x,y)
					if c.a<=0. or c.r<=c.b: continue
					atlas.set_pixel(x,y,Color(c.g*.8,c.b+.53*(c.r-c.b),c.r,c.a))
		trial_sheet=ImageTexture.create_from_image(atlas)
	game.sheet=trial_sheet

func track(b,key,tick):
	if b==null or not b.red: return
	var p=profiles.get(key,{})
	if mode_of(p)!="articulated": return
	# Compatibility stays red throughout incubation. A graftable result is a
	# freshly admitted shot. A cleared carrier never leaves a pending hazard.
	pending[b]={"born":tick,"rule":p.reaction,"next":0,"ammo":key}

func step(tick:int):
	if pending.is_empty(): return
	# A snapshot permits removal inside this loop; in-flight state is local.
	var active={}
	for live in game.shots: active[live]=true
	for b in pending.keys():
		var state=pending[b]
		if not active.has(b):
			pending.erase(b)
			continue
		var q=state.rule
		var n=roundi(q.after_s*120.)
		var age=tick-state.born
		if age<n: continue
		if q.kind=="incubator" and state.next<2:
			release(b,q.kind,state.next==1,1)
			state.next+=1
			state.born+=60
			continue
		game.shots.erase(b)
		pending.erase(b)
		release(b,q.kind,q.result=="red",3 if q.kind=="bloom" else 1)
		split_count+=1

func release(b,kind,hostile:bool,count:int):
	var angle=atan2(b.vy,b.vx)
	var speed=Vector2(b.vx,b.vy).length()
	if kind=="incubator": angle+=.38 if hostile else -.38
	for j in count:
		var spread=(j-(count-1)*.5)*.42
		var child=game.fire(b.x,b.y,angle+spread,speed,hostile,3 if hostile else 0)
		if child!=null: small_count+=1

func draw_back():
	# Value studies only. Keep the ordinary moving Orbit sky as the default.
	if background==0: return
	var tint=[Color.TRANSPARENT,Color("#0c0c19"),Color("#776966"),Color("#394751")][background]
	var x=game.cam_x()
	game.draw_rect(Rect2(x,0,360,640),tint)
	if background==2:
		for i in 18:
			game.draw_rect(Rect2(x,240+i*10,360,10),Color(.82,.79,.68,(18-i)*.025))
	elif background==3:
		for i in range(-1,7):
			var y=fposmod(game.t*35.,112.)+i*112
			game.draw_rect(Rect2(x,y,360,22),Color("#24333e"))
			for j in 6: game.draw_rect(Rect2(x+j*65,y,6,90),Color("#4b5355"))

func draw(canvas,tick):
	if pending.is_empty() and not bounds and not frame_cues: return
	var drift=game.draw_sk-Vector2(roundf(game.cam_x()),0)
	for b in game.shots:
		var xy=Vector2(b.x,b.y)+drift
		if b.wait>0.: continue
		if bounds and not pending.has(b):
			if b.red and game.plate_count()>0:
				canvas.draw_arc(xy,game._red_edge(b),0,TAU,24,Color(1,.53,.26,.5),.55)
			canvas.draw_arc(xy,b.r*.55+1.6,0,TAU,16,Color.WHITE,.62)
		if pending.has(b):
			var st=pending[b]
			var t=clampf((tick-st.born)/(120.*st.rule.after_s),0.,1.)
			var dark=Color("#230e41")
			var core=Color("#f4e7ff") if lavender else Color("#ead3ff")
			var shell=Color("#c2a3ff") if lavender else Color("#8739ff")
			canvas.draw_circle(xy,6,dark)
			var facets={"bloom":3,"molt":4,"incubator":6}[st.rule.kind]
			for j in facets:
				var v=Vector2.from_angle(TAU*j/facets+tick*.023)
				canvas.draw_line(xy+v*2.,xy+v*(5.+t*3.),shell,2.)
			canvas.draw_arc(xy,6,-PI*.5,TAU*t-PI*.5,24,core,1.)
			canvas.draw_circle(xy,2.2,core)
			if st.rule.kind=="incubator" and st.next<2:
				var direction=Vector2(b.vx,b.vy).normalized().rotated(-.38 if st.next==0 else .38)
				canvas.draw_line(xy+direction*5.,xy+direction*11.,core,1.1)
			if st.rule.result=="red":
				canvas.draw_line(xy-Vector2(0,2),xy+Vector2(0,2),dark,1.)
			else: canvas.draw_circle(xy,.9,dark)
			if bounds: canvas.draw_arc(xy,b.r*.55+1.6,0,TAU,16,Color.WHITE,.62)
		elif frame_cues:
			if b.red:
				var v=Vector2(b.vx,b.vy).normalized()
				canvas.draw_polyline(PackedVector2Array([xy-v.rotated(.7)*6.,xy-v*2.,xy-v.rotated(-.7)*6.]),Color.WHITE,.8)
			else:
				canvas.draw_arc(xy,4.7,0,TAU,16,Color(1,1,1,.72),.5)
	if bounds:
		canvas.draw_circle(game.pos+drift,1.6,Color.WHITE)
		if game.plate_count()>0:
			canvas.draw_arc(game.pos+drift,game.FV.red_in,0,TAU,36,Color(1,.65,.2,.78),.65)
		canvas.draw_arc(game.pos+drift,game.graze_r(),0,TAU,36,Color(1,.5,.83,.7),.65)

func set_lens(view,mode):
	optics=mode
	if filter_rect==null:
		filter_rect=ColorRect.new()
		filter_rect.mouse_filter=Control.MOUSE_FILTER_IGNORE
		filter_rect.size=Vector2(720,1280)
		var fx=ShaderMaterial.new()
		fx.shader=preload("res://scripts/encounter_lab/sight.gdshader")
		filter_rect.material=fx
		view.add_child(filter_rect)
	filter_rect.material.set_shader_parameter("lens",mode)
	filter_rect.visible=mode!=0
