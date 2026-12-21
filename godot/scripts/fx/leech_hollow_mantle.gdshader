shader_type canvas_item;
render_mode unshaded, blend_disabled;

// One authored alpha mantle + procedural stable starfield. No screen read.
// New candidate; keep the first Hollow shader intact for A/B.
uniform sampler2D mantle_art : source_color, filter_linear, repeat_disable;
uniform vec2 logical_size = vec2(240.0, 300.0);
uniform vec2 heart_uv = vec2(0.5, 0.56);
uniform vec2 screen_origin = vec2(0.0);
uniform float opening : hint_range(0.0, 1.0) = 0.0;
uniform float depth : hint_range(0.0, 3.0) = 0.0;
uniform float clock = 0.0;
uniform float intake : hint_range(0.0, 1.0) = 0.0;
uniform float flash_k : hint_range(0.0, 1.0) = 1.0;
uniform float drift : hint_range(-1.0, 1.0) = 0.0;
// Tuning values in logical draw units: core actual width about 90% of texture width.
uniform vec2 mantle_size = vec2(136.0, 190.0);
uniform float fold_gain : hint_range(0.5, 2.0) = 1.28;

float hash21(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float star_layer(vec2 p, float cell_size, float rarity, float salt) {
	vec2 c = floor(p / cell_size);
	vec2 u = fract(p / cell_size);
	float h = hash21(c + vec2(salt, -salt));
	vec2 loc = vec2(0.23) + vec2(hash21(c + 21.7 + salt), hash21(c - 13.3 + salt)) * 0.54;
	float d = length((u - loc) * cell_size);
	float radius = mix(0.45, 0.85, hash21(c + 83.2));
	return step(rarity, h) * (1.0 - smoothstep(radius * 0.30, radius, d)) * mix(0.25, 0.95, h);
}
void fragment() {
	float f = smoothstep(0.0, 1.0, opening);
	float grow = mix(0.38, 1.0, f);
	vec2 p = (UV - heart_uv) * logical_size;
	vec2 span = (mantle_size + vec2(6.0, 7.0) * depth) * grow;
	vec2 u = p / span + vec2(0.5, 0.46);
	// Warp the two edges and tip regions separately, retaining the authored tapered shape.
	// Motion is in texture coordinates, sky coordinates remain independent.
	float y = u.y;
	float side = smoothstep(0.36, 0.64, u.x);
	float a = sin(y * 13.0 - clock * (1.0 + 0.13 * depth));
	float b = sin(y * 18.0 + clock * (0.8 + 0.12 * depth) + 1.6);
	u.x += mix(a, b, side) * (0.014 + depth * 0.003)
		+ 0.009 * sin(y * 29.0 - clock * 0.82 + side * 2.1);
	u.x -= drift * (0.019 + 0.12 * max(y - 0.46, 0.0));
	u.y += 0.011 * sin(u.x * 8.0 + y * 11.0 + clock * 0.9);
	// Taper slight extra travel into upper tip rather than connect it to outgoing shots.
	u.y -= 0.025 * (1.0 - smoothstep(0.0, 0.35, y)) * sin(clock * 1.3);
	float safe = step(0.0, u.x) * step(u.x, 1.0) * step(0.0, u.y) * step(u.y, 1.0);
	vec4 art = texture(mantle_art, clamp(u, vec2(0.0), vec2(1.0)));
	art.a *= safe;
	// Quiet black center; stars only in near-opaque dark interior, never along translucent rim.
	float edge_value = max(art.r, max(art.g, art.b));
	float star_mask = smoothstep(0.86, 0.99, art.a) * (1.0 - smoothstep(0.035, 0.16, edge_value));
	vec2 sky = screen_origin + UV * logical_size;
	float stars = star_layer(sky, 10.0, 0.78, 1.7) + 0.45 * star_layer(sky * 1.35 + vec2(41.0, 76.0), 8.0, 0.83, 9.4);
	// Traveling silver glints run along the authored striations, not over the black field.
	// Left/right phases differ so the mantle isn't a ring pulsing uniformly.
	float flow = 0.5 + 0.5 * sin(y * 17.0 + clock * (2.1 + depth * 0.16) + side * 2.8);
	float light = smoothstep(0.035, 0.36, edge_value);
	float response = intake * flash_k * (0.12 + 0.20 * flow);
	float gain = mix(1.0, fold_gain + 0.20 * flow + response, light);
	vec3 silver = art.rgb * gain;
	// Preserve near-black pigment; desaturate only the hot tips toward silver.
	silver = mix(silver, vec3(edge_value) * gain, light * 0.14);
	vec3 rgb = silver + stars * star_mask * vec3(0.78, 0.83, 0.94);
	// Suppress wispy low-alpha haze, retain narrow transparent filaments.
	float alpha = smoothstep(0.025, 0.98, art.a) * f;
	COLOR = vec4(clamp(rgb, 0.0, 1.0), alpha);
}
