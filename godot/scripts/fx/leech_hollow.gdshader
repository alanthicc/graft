shader_type canvas_item;
render_mode unshaded, blend_disabled;

// Local transparent render target. This shader never reads or displaces the game screen.
// Coordinates are nominal 360x640 game units, not monitor pixels.
uniform vec2 logical_size = vec2(240.0, 300.0);
uniform vec2 heart_uv = vec2(0.5, 0.56);
uniform vec2 screen_origin = vec2(0.0);
uniform float opening : hint_range(0.0, 1.0) = 0.0;
uniform float depth : hint_range(0.0, 3.0) = 0.0;
uniform float clock = 0.0;
uniform float intake : hint_range(0.0, 1.0) = 0.0;
uniform float flash_k : hint_range(0.0, 1.0) = 1.0;
uniform float drift : hint_range(-1.0, 1.0) = 0.0;

float hash21(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

// Sparse, stable star points. Cell hashing is independent of world-scroll/tick RNG.
// Broad enough for 2 screen pixels per unit. No random flashing.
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
	vec2 p = (UV - heart_uv) * logical_size;
	float f = smoothstep(0.0, 1.0, opening);
	// A pendant, asymmetrical opening; larger behind the craft than ahead.
	float grow = mix(0.42, 1.0, f);
	// Claude (Pat's flight scale, Dec 20): the first-pass pocket (56x68) sat almost entirely under the Hunter's own
	// hull, so it read as nothing; opened to about the concept's proportion, reaching up past the nose.
	vec2 q = p - vec2(drift * 6.0, -14.0 * grow);
	q.x -= drift * 0.16 * max(q.y, 0.0);
	vec2 radius = vec2(46.0 + depth * 5.0, 64.0 + depth * 6.0) * grow;
	vec2 n = q / radius;
	float angle = atan(n.y, n.x + 0.00001);
	float lobes = 1.0 + 0.105 * sin(angle * 3.0 + clock * 0.7)
		+ 0.075 * sin(angle * 5.0 - clock * 0.9 + depth * 0.35)
		+ 0.037 * sin(angle * 9.0 + clock * 1.2);
	float sd = (length(n) - lobes) * min(radius.x, radius.y);
	float core = 1.0 - smoothstep(-0.7, 0.6, sd);
	float outer = 1.0 - smoothstep(0.0, 3.0, max(sd, 0.0));
	// Stars are pinned to an independent screen coordinate field, masked to the void.
	// Moving the craft moves the mask, not the distant sky.
	vec2 sky = screen_origin + UV * logical_size;
	float stars = star_layer(sky, 10.0, 0.78, 1.7) + 0.45 * star_layer(sky * 1.35 + vec2(41.0, 76.0), 8.0, 0.83, 9.4);
	stars *= 1.0 - smoothstep(-3.0, -0.7, sd);
	// Broken rim, never a full luminous shield or a purple fog.
	float filament = exp(-pow(sd / 0.70, 2.0));
	float arc = smoothstep(-0.10, 0.82, sin(angle * 2.0 - 0.4 + sin(clock * 0.42) * 0.25));
	arc *= 0.68 + 0.32 * sin(angle * 5.0 + clock * 0.72);
	float rim = filament * max(0.08, arc) * (0.42 + depth * 0.11 + intake * 0.16 * flash_k);
	float fold = exp(-pow((sd - 1.5) / 0.8, 2.0)) * arc * 0.18;
	vec3 black = vec3(0.004, 0.003, 0.009);
	vec3 star_color = vec3(0.78, 0.83, 0.94);
	vec3 rim_color = mix(vec3(0.45, 0.35, 0.66), vec3(0.91, 0.91, 1.0), arc * 0.84);
	vec3 rgb = black + stars * star_color + rim * rim_color + fold * vec3(0.42, 0.30, 0.60);
	float alpha = max(core, max(outer * 0.22, rim + fold)) * f;
	COLOR = vec4(clamp(rgb, 0.0, 1.0), clamp(alpha, 0.0, 1.0));
}
