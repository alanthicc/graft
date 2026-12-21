extends SceneTree
const FX = preload("res://scripts/fx/leech_hollow_mantle_fx.gd")
func _initialize():
	call_deferred("go")
func go():
	var fx := FX.new()
	root.add_child(fx)
	await process_frame
	fx.step_visual(0.16, 1.0, true, 3, Vector2(180, 500), 0.5)
	assert(is_equal_approx(fx.openness, 1.0))
	assert(fx.bounds(Vector2(180, 500)).size == FX.LOGICAL_SIZE)
	assert(fx.render_target_update_mode == SubViewport.UPDATE_ALWAYS)
	fx.step_visual(0.22, 2.0, false, 0, Vector2(180,500))
	assert(is_zero_approx(fx.openness))
	assert(fx.render_target_update_mode == SubViewport.UPDATE_DISABLED)
	fx.reset_visual()
	print("HOLLOW MANTLE SMOKE OK: art, resource load, open, bounds, close, reset")
	quit()
