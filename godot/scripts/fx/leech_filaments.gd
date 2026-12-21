extends RefCounted
## LEECH / THE HOLLOW: animated spatial ribbons (visual only).
## A baked procedural flipbook: one normal-alpha atlas draw per live shot, no simulation, RNG, or new nodes.
const ATLAS = preload("res://art/fx_leech_filament_atlas.png")
const CELL := Vector2(80, 144)
const ANCHOR := Vector2(40, 12)
const FRAMES := 16
const HIT_LIFE := 0.105
var hits: Array = []

static func row_for(s) -> int:
	if s.kind == "main": return 0
	if s.kind == "leechmaw": return 7
	return clampi(s.depth, 1, 3) + (3 if s.braid else 0)

static func frame_for(age: float, phase: float, row: int) -> int:
	# 2 complete twisting cycles/sec, smooth 32 frames/sec. Phase offsets break uniform motion.
	return posmod(int(floor(age * 32.0 + phase * 2.55 + row * 2.0)), FRAMES)

static func heading(s) -> float:
	# Retain the actual swept x motion. Only the sprite leans; positions never change.
	if s.kind != "leech": return atan2(s.vx, -s.vy)
	var amp := 6.0 if s.braid else (3.0 if s.focus_flag else 8.0)
	var grow := minf(1.0, s.age * 5.0)
	var dx: float = s.vx * (0.55 if s.focus_flag else 0.25) + amp * (11.0 * cos(s.age * 11.0 + s.ph) * grow + (5.0 * sin(s.age * 11.0 + s.ph) if s.age < 0.2 else 0.0))
	return atan2(dx, -s.vy)

func draw_shot(node: CanvasItem, s, transform_origin: Vector2, focus_now: bool, flash_k: float) -> void:
	var row := row_for(s)
	var head := Vector2(s.x, s.y)
	var scale_x := 0.82 if s.focus_flag and not s.braid else 1.0
	# The tail unspools from the hit point in the first few frames.
	var stretch := lerpf(0.32, 1.0, smoothstep(0.0, 0.062, s.age))
	var phase: float = s.ph + (PI if s.sd < 0.0 else 0.0)
	var mirror := -1.0 if s.sd < 0.0 else 1.0
	if row == 0:
		scale_x = 0.86
		# Twin base bolts remain recognizable and narrow; offset animation by their lane.
		phase = fposmod(s.x * 0.21, TAU)
	# Short-lived flank-to-tail connection on only the two inner side threads,
	# only while the aura is open. It snaps free, never becomes a continuous beam.
	# Pat note85 (Dec 21): "grey curves near the shoulders... should be gone": the flank tether is off.
	if false and focus_now and s.focus_flag and row >= 1 and row <= 3 and absf(s.ph) < 2.0 and s.age < 0.055:
		var root := Vector2(s.x0 + s.sd * 27.0, s.y - s.vy * s.age + 5.0)
		var end := head + Vector2(0, minf(21.0, s.age * 440.0))
		var u := smoothstep(0.0, 0.055, s.age)
		root = root.lerp(end, u * u)
		var pts := PackedVector2Array()
		for j in 8:
			var q := j / 7.0
			pts.append(root.lerp(end, q) + Vector2(s.sd * sin(q * PI) * 5.0, 0))
		node.draw_polyline(pts, Color(0.02, 0.008, 0.04, (1.0-u)*0.86), 2.0, true)
		node.draw_polyline(pts, Color(0.75, 0.67, 0.92, (1.0-u)*0.65*flash_k), 0.8, true)
	# All shots including the braid use NORMAL alpha; black is pigment, never additive.
	var fr := frame_for(s.age, phase, row)
	node.draw_set_transform(transform_origin + head, heading(s), Vector2(mirror * scale_x, stretch))
	var alpha := 0.84 if row == 6 else 1.0
	node.draw_texture_rect_region(ATLAS, Rect2(-ANCHOR * 0.5, CELL * 0.5), Rect2(Vector2(fr, row) * CELL, CELL), Color(1, 1, 1, alpha), false, true)
	node.draw_set_transform(transform_origin)

func note_hit(s, clock: float) -> void:
	# Small supplementary contraction. Existing impact/RNG calls remain untouched.
	if hits.size() >= 32: hits.pop_front()
	hits.append({"p":Vector2(s.x,s.y), "a":heading(s), "row":row_for(s), "fr":frame_for(s.age,s.ph,row_for(s)), "t":clock})

func draw_hits(node: CanvasItem, clock: float, transform_origin: Vector2, flash_k: float) -> void:
	var keep: Array = []
	for h in hits:
		var u := clampf((clock - float(h.t)) / HIT_LIFE, 0.0, 1.0)
		if u >= 1.0: continue
		keep.append(h)
		var k := 1.0-u
		node.draw_set_transform(transform_origin + h.p, h.a, Vector2(k*0.64+0.12, k*k*0.36+0.03))
		node.draw_texture_rect_region(ATLAS, Rect2(-ANCHOR*0.5, CELL*0.5), Rect2(Vector2(h.fr,h.row)*CELL,CELL),Color(1,1,1,k*flash_k),false,true)
	node.draw_set_transform(transform_origin)
	hits = keep
