shader_type canvas_item;
render_mode unshaded, blend_disabled;

// The Hollow: authored dark aperture; slowly moving folds and local star lens.
// No screen/backbuffer read. Only the stars inside the aperture are lensed.
// Keep the warp/span equations synchronized with ribbon_root() in leech_hollow_fx.gd.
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
uniform vec2 mantle_size = vec2(136.0, 190.0);
uniform float fold_gain : hint_range(0.5, 2.0) = 1.28;

float hash21(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

vec2 warp_uv(vec2 u, float soft) {
	float y = u.y;
	float side = smoothstep(0.36, 0.64, u.x);
	float a = sin(y * 7.0 - clock * (0.32 + 0.04 * depth));
	float b = sin(y * 9.0 + clock * (0.27 + 0.04 * depth) + 1.6);
	u.x += (mix(a, b, side) * (0.020 + depth * 0.003)
		+ 0.007 * sin(y * 14.0 - clock * 0.26 + side * 2.1)) * soft;
	u.x -= drift * (0.014 + 0.075 * max(y - 0.46, 0.0));
	u.y += 0.010 * soft * sin(u.x * 4.0 + y * 6.0 + clock * 0.30);
	u.y -= 0.018 * soft * (1.0 - smoothstep(0.0, 0.35, y)) * sin(clock * 0.38);
	return u;
}

vec4 sample_mantle(vec2 u) {
	float safe = step(0.0, u.x) * step(u.x, 1.0) * step(0.0, u.y) * step(u.y, 1.0);
	vec4 art = texture(mantle_art, clamp(u, vec2(0.0), vec2(1.0)));
	art.a *= safe;
	return art;
}

// Sparse pinpoints become short, curved silver arcs in the optical field.
// Stretch is bounded within the cell margin; no long lines or ring particles.
float star_layer(vec2 p, float cell_size, float rarity, float salt, vec2 tangent, float lens) {
	vec2 c = floor(p / cell_size);
	vec2 u = fract(p / cell_size);
	float h = hash21(c + vec2(salt, -salt));
	vec2 loc = vec2(0.30) + vec2(hash21(c + 21.7 + salt), hash21(c - 13.3 + salt)) * 0.40;
	vec2 q = (u - loc) * cell_size;
	vec2 normal = vec2(tangent.y, -tangent.x);
	float along = dot(q, tangent);
	float across = dot(q, normal) - 0.10 * lens * along * along;
	float stretch = 1.0 + 3.5 * lens;
	float radius = mix(0.45, 0.85, hash21(c + 83.2));
	// Bound the length by the cell margin (especially the smaller parallax layer).
	float d = length(vec2(along / min(stretch, cell_size * 0.28 / radius), across));
	float point = 1.0 - smoothstep(radius * 0.30, radius, d);
	return step(rarity, h) * point * mix(0.25, 0.95, h) * mix(1.0, 0.80, lens);
}

void fragment() {
	float f = smoothstep(0.0, 1.0, opening);
	float soft = mix(0.40, 1.0, flash_k);
	float grow = mix(0.38, 1.0, f);
	// Slow breathing: 3.8 seconds, no large change to the approved silhouette.
	float breath = sin(clock * 1.6534698) * soft * f;
	vec2 p = (UV - heart_uv) * logical_size;
	vec2 span = (mantle_size + vec2(6.0, 7.0) * depth) * grow * (vec2(1.0) + vec2(0.022, 0.017) * breath);
	vec2 raw = p / span + vec2(0.5, 0.46);
	vec2 u = warp_uv(raw, soft);
	vec4 art = sample_mantle(u);

	// Measure local rim, including the asymmetric silhouette rather than a circular halo.
	vec2 radial = p / max(length(p), 0.001);
	vec2 offset = radial / span;
	float outside = sample_mantle(u + offset * 13.0).a;
	float inside = sample_mantle(u - offset * 4.0).a;
	float edge_value = max(art.r, max(art.g, art.b));
	float dark_interior = smoothstep(0.86, 0.99, art.a) * (1.0 - smoothstep(0.035, 0.16, edge_value));
	float lens = (1.0 - smoothstep(0.06, 0.96, outside)) * dark_interior;
	// A weak elliptical near-rim pull gets even the narrow upper/lower folds;
	// the interior stays still. No instant displacement on graft.
	float r = length((raw - vec2(0.5, 0.46)) * vec2(2.0, 2.2));
	lens = clamp(max(lens, 0.18 * smoothstep(0.42, 0.94, r)), 0.0, 1.0) * mix(0.65, 1.0, flash_k);
	vec2 ellipse_normal = p / (span * span);
	vec2 tangent = vec2(-ellipse_normal.y, ellipse_normal.x) / max(length(ellipse_normal), 0.000001);
	if (length(tangent) < 0.5) { tangent = vec2(1.0, 0.0); }

	// Pat note86 (Dec 21): no stretching of the stars inside; the field moves instead. Plain round stars in three
	// layers drifting down at different speeds (flying through open space), still a window onto its own sky.
	vec2 sky = screen_origin + UV * logical_size;
	vec2 no_t = vec2(1.0, 0.0);
	float stars = star_layer(sky + vec2(0.0, -clock * 16.0), 10.0, 0.78, 1.7, no_t, 0.0)
		+ 0.45 * star_layer(sky * 1.35 + vec2(41.0, 76.0 - clock * 30.0), 8.0, 0.83, 9.4, no_t, 0.0)
		+ 0.60 * star_layer(sky * 0.8 + vec2(17.0, 39.0 - clock * 7.0), 13.0, 0.84, 6.3, no_t, 0.0);
	// Slow glints confined to existing folds; same pigment and silver-violet ramp.
	float side = smoothstep(0.36, 0.64, raw.x);
	float flow = 0.5 + 0.5 * sin(u.y * 10.0 + clock * (0.63 + depth * 0.05) + side * 2.8);
	float light = smoothstep(0.035, 0.36, edge_value);
	float response = intake * flash_k * (0.10 + 0.15 * flow);
	float gain = mix(1.0, fold_gain + 0.14 * flow * soft + response, light);
	vec3 silver = mix(art.rgb * gain, vec3(edge_value) * gain, light * 0.14);
	// Pat note86: light stretched along the edges of the folds: long hot streaks running round the rim
	float ang = atan(p.x, -p.y);
	float streak = pow(0.5 + 0.5 * sin(ang * 5.0 - clock * 1.9 + side * 1.3 + u.y * 9.0), 14.0)
		+ 0.7 * pow(0.5 + 0.5 * sin(ang * 3.0 + clock * 1.35 + 2.0 - u.y * 6.0), 16.0);
	float edge_light = smoothstep(0.10, 0.45, edge_value);
	silver += vec3(0.93, 0.91, 1.0) * streak * edge_light * (0.55 + 0.35 * depth / 3.0) * soft;
	vec3 rgb = clamp(silver + stars * dark_interior * vec3(0.78, 0.83, 0.94), 0.0, 1.0);
	// Pat note86: the soft optical echo outside the rim is gone (it read as stray lines round the Hollow)
	float alpha = smoothstep(0.025, 0.98, art.a) * f;
	COLOR = vec4(rgb, alpha);
}
