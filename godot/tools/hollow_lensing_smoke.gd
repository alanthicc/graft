extends SceneTree
const FX = preload("res://scripts/fx/leech_hollow_fx.gd")

func _initialize() -> void:
	call_deferred("run")

func run() -> void:
	var fx := FX.new()
	root.add_child(fx)
	await process_frame
	var heart := Vector2(180,500)
	var count := 0
	var worst := 0.0
	for depth in range(4):
		for flash in [0.32,1.0]:
			for lean in [-1.0,0.0,1.0]:
				fx.reset_visual()
				for i in range(60):
					fx.step_visual(0.05,i*0.05,true,depth,heart,0.0,flash,lean)
					for side in [-1.0,0.0,1.0]:
						var q := fx.ribbon_root(heart,side)
						assert(q.is_finite())
						assert(fx.bounds(heart).has_point(q))
						if fx.use_mantle:
							var target := FX.ROOT_TIP if side == 0.0 else (FX.ROOT_LEFT if side < 0.0 else FX.ROOT_RIGHT)
							var uv := (q-heart)/fx._span_for_root()+FX.ART_ORIGIN
							var err := (fx._warp_for_root(uv)-target).length()
							worst = maxf(worst,err)
							assert(err < 0.0005)
						count += 1
				assert(fx.openness > 0.999)
				assert(fx.render_target_update_mode == SubViewport.UPDATE_ALWAYS)
				# Camera origins don't shift WORLD roots; pause preserves the same state.
				var before := fx.ribbon_root(heart,-1.0)
				fx.step_visual(0.0,2.95,true,depth,heart+Vector2(40,-3),0.0,flash,lean)
				assert(fx.ribbon_root(heart,-1.0).distance_to(before)<0.001)
				fx.step_visual(0.22,3.17,false,depth,heart,0.0,flash,lean)
				assert(is_zero_approx(fx.openness))
				assert(fx.render_target_update_mode == SubViewport.UPDATE_DISABLED)
	assert(fx.bounds(heart).size==FX.LOGICAL_SIZE)
	print("HOLLOW LENSING SMOKE OK: ",count," roots, max UV residual ",worst,"; pause, pan, open/close, reset; mantle=",fx.use_mantle," lensing=",fx.use_lensing)
	quit()
