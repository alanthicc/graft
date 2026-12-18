# Presentation-only Gunship v02. All timing and weapon coordinates come from stage.gd.
const GUNSHIP_SIZE := Vector2(144,200)
const GUNSHIP_THRESHOLDS := [7,13,19,25,31,37,43,49]
var gunship_modes: Array[Dictionary] = []
var gunship_core_mask: Texture2D

func gunship_init() -> void:
	var layout := {"rear":Vector2i(1,1),"armor":Vector2i(8,1),"turrets":Vector2i(7,4),"cloth_left":Vector2i(7,1),"cloth_right":Vector2i(7,1),"falls":Vector2i(8,1)}
	for mode_name in ["classic","neo","modern"]:
		var textures := {}
		for key in layout:
			var file := ProjectSettings.globalize_path("res://gunship/%s/%s.png" % [mode_name,key])
			var image := Image.load_from_file(file)
			assert(image != null and image.get_size() == Vector2i(GUNSHIP_SIZE)*layout[key])
			textures[key] = ImageTexture.create_from_image(image)
		gunship_modes.append(textures)
	var core := Image.load_from_file(ProjectSettings.globalize_path("res://gunship/core.png"))
	assert(core != null and core.get_size() == Vector2i(144,200))
	gunship_core_mask = ImageTexture.create_from_image(core)

func gunship_cell(texture: Texture2D, origin: Vector2, column: int, row: int = 0, modulate := Color.WHITE) -> void:
	var cell := Rect2(Vector2(column,row)*GUNSHIP_SIZE,GUNSHIP_SIZE)
	draw_texture_rect_region(texture,Rect2(origin,GUNSHIP_SIZE),cell,modulate)

func gunship_removed(plate_count: int) -> int:
	var result := 0
	for threshold in GUNSHIP_THRESHOLDS:
		if plate_count < threshold: break
		result += 1
	return mini(result,7)

func gunship_draw(f: Foe, center: Vector2) -> void:
	var art: Dictionary = gunship_modes[diver_mode-1]
	var origin := center.round()-GUNSHIP_SIZE/2
	var q: float = stage.mg_phase(f)
	var charge: float = 0.0 if q<0.0 else stage.mg_charge(q)
	var thr: float = f.d.thr
	var removed := gunship_removed(int(f.d.pl))
	# Engine streaks are attached to the actual legacy exhaust positions.
	for engine in stage.MG.engines:
		var gp: Vector2 = stage.mg_pt(f,engine[0],engine[1])
		var trail := 8.0+thr*14.0
		for k in 5:
			var u := k/4.0
			var drift := .85+.3*sin(f.t*31.0+k*1.7+engine[0])
			glow(gp-Vector2(0,1.0+u*trail*drift),(6.5-u*3.5)*.7,Color(1.0,.84,.63,.5*(1.0-u*.6)*minf(1.0,thr)))
	gunship_cell(art.rear,origin,0)
	# The precomputed cloth poses share fixed roots. Motion is purely presentation from existing thrust and age.
	var amplitude := minf(1.0,.35+thr*.5)
	var phase := f.t*(3.6+thr*1.5)
	var cloth_l := clampi(roundi(3.0+3.0*amplitude*sin(phase)),0,6)
	var cloth_r := clampi(roundi(3.0+3.0*amplitude*sin(phase+.9)),0,6)
	gunship_cell(art.cloth_left,origin,cloth_l)
	gunship_cell(art.cloth_right,origin,cloth_r)
	gunship_cell(art.armor,origin,removed)
	var core_alpha := .30+.10*sin(f.t*3.2)+.35*charge
	draw_texture_rect(gunship_core_mask,Rect2(origin,GUNSHIP_SIZE),false,Color(1.0,.62,.22,core_alpha))
	# Iris doors are drawn on actual ports; the lower edge is the authentic seed origin.
	for i in 3:
		var port: Array = stage.MG.ports[i]
		var p: Vector2 = stage.mg_pt(f,port[0],port[1])
		var open: float = 0.0 if q<0.0 else stage.mg_port(q,i)
		var r := roundf(1.0+open*2.0)
		draw_rect(Rect2(p.round()-Vector2(r+1,r),Vector2(r*2+2,r*2+1)),Color8(77,48,37))
		draw_rect(Rect2(p.round()-Vector2(r,r-1),Vector2(r*2,r*2)),Color8(25,12,14))
		if open>0.0:
			glow(p+Vector2(0,3),2.0+open*3.5,Color(1.0,.61,.24,open*.6))
	# A brief amber cue on the two new nose fittings, before the existing red dart pair.
	if q>=3.02 and q<3.25:
		for u in [51,63]:
			var p: Vector2 = stage.mg_pt(f,u,150)
			glow(p,2.5,Color(1.0,.63,.24,smoothstep(3.02,3.25,q)*.72))
	for i in f.d.tur.size():
		var tu = f.d.tur[i]
		if tu.dead or tu.gone: continue
		var state: String = tu.d.st
		var k: int = tu.d.k
		gunship_cell(art.turrets,origin,k,i*2+(1 if state=="o" else 0))
		if tu.d.ch>0.0:
			var mz: Array = stage.MG.muz[state][k]
			var p := Vector2(tu.x,tu.y-10.0)+Vector2(mz[0],mz[1])
			glow(p,2.0+tu.d.ch*3.0,Color(1.0,.62,.24,.25+.4*tu.d.ch))
	# Only existing legacy fall events at visual group thresholds draw the coarser plate fragments.
	for fl in f.d.falls:
		var index := int(String(fl.key).trim_prefix("bio_mg_p"))
		var group: int = GUNSHIP_THRESHOLDS.find(index+1)
		if group>=0:
			var fall_origin := Vector2(round(fl.x),round(fl.y))-GUNSHIP_SIZE/2
			gunship_cell(art.falls,fall_origin,group,0,Color(1,1,1,minf(1.0,fl.life*2.5)))
	if diver_overlay:
		gunship_diagnostics(f,center)

func gunship_diagnostics(f: Foe, center: Vector2) -> void:
	for box in f.boxes:
		draw_arc(center+Vector2(box.x,box.y),box.z,0,TAU,48,Color.LIME_GREEN,1)
	for tu in f.d.tur:
		if tu.dead or tu.gone: continue
		draw_arc(Vector2(tu.x,tu.y),11,0,TAU,32,Color.LIME_GREEN,1)
		var mz: Array = stage.MG.muz[tu.d.st][tu.d.k]
		var p := Vector2(tu.x,tu.y-10.0)+Vector2(mz[0],mz[1])
		draw_rect(Rect2(p-Vector2(2,2),Vector2(4,4)),Color.WHITE,false,1)
	for port in stage.MG.ports:
		var p: Vector2 = stage.mg_pt(f,port[0],port[1])+Vector2(0,3)
		draw_rect(Rect2(p-Vector2(1.5,1.5),Vector2(3,3)),Color.WHITE,false,1)
	for u in [51,63]:
		var p: Vector2 = stage.mg_pt(f,u,150)
		draw_rect(Rect2(p-Vector2(1.5,1.5),Vector2(3,3)),Color.WHITE,false,1)
