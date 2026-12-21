extends SceneTree
const FX = preload("res://scripts/fx/leech_filaments.gd")
class Shot:
	var kind := "leech"
	var depth := 1
	var braid := false
	var age := 0.016
	var focus_flag := true
	var x := 100.0
	var y := 80.0
	var x0 := 99.0
	var vx := 90.0
	var vy := -880.0
	var sd := 1.0
	var ph := 1.7
class Harness extends Node2D:
	var visuals = FX.new()
	var frames := 0
	func _draw():
		for d in 3:
			for b in [false,true]:
				var s := Shot.new()
				s.depth = d+1
				s.braid = b
				s.x += d*60
				s.y += 80 if b else 0
				var old := [s.x,s.y,s.vx,s.vy,s.age,s.depth]
				visuals.draw_shot(self,s,Vector2.ZERO,true,0.65)
				assert(old == [s.x,s.y,s.vx,s.vy,s.age,s.depth])
				visuals.note_hit(s,0.0)
		visuals.draw_hits(self,0.04,Vector2.ZERO,1.0)
		visuals.draw_hits(self,1.0,Vector2.ZERO,1.0)
		assert(visuals.hits.is_empty())
		frames += 1
func _initialize():
	assert(FX.ATLAS.get_size()==Vector2(1280,1152))
	var s := Shot.new()
	for d in range(1,4):
		s.depth=d
		s.braid=false
		assert(FX.row_for(s)==d)
		s.braid=true
		assert(FX.row_for(s)==d+3)
	s.kind="main"
	assert(FX.row_for(s)==0)
	s.kind="leechmaw"
	assert(FX.row_for(s)==7)
	for i in 100:
		var f=FX.frame_for(i*0.013,-2.6,7)
		assert(f>=0 and f<FX.FRAMES)
	var h := Harness.new()
	root.add_child.call_deferred(h)
	await process_frame
	await process_frame
	# dummy rendering may skip _draw; explicit draw methods tested in render-capable harness.
	print("filament resource, depth/frame mapping OK; draw callbacks: ",h.frames)
	quit()
