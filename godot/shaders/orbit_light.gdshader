shader_type canvas_item;
// TEST (--orbitlight, scripts/orbit_light.gd): the place the Hunter flies through lights its hull. Works on the finished picture of the ship,
// so the painted shading, the graft and the glowing seams stay as they are: light is added along the edges and planes that face it, and the
// side turned away sinks a little. Snapped to a few tones, like the paint.
uniform sampler2D pic : filter_nearest, repeat_disable;
uniform float k = 0.0;                     // 0 = the ship as painted
uniform float day = 1.0;                   // which side of the line between day and night it is on
uniform vec3 air : source_color = vec3(0.66, 0.05, 0.06);
uniform int n = 0;                         // blasts near it
uniform vec3 at[6];                        // x, y from the ship's middle in art pixels, strength
uniform vec3 tone[6];

float lum(vec2 uv) { vec4 c = texture(pic, uv); return dot(c.rgb, vec3(0.30, 0.55, 0.15)) * c.a; }

// how squarely this spot faces a light lying in direction l: the silhouette gives the big shape, the paint the small one
float face(vec2 uv, vec2 px, vec2 l) {
	float open = 0.0;
	for (int i = 1; i <= 5; i++) open += 1.0 - texture(pic, uv + l * px * float(i) * 2.6).a;
	float shape = open / 5.0;
	float relief = lum(uv - l * px * 1.5) - lum(uv + l * px * 1.5);
	return clamp(shape * 0.85 + relief * 1.1, 0.0, 1.0);
}
float cel(float v) { return floor(v * 4.0 + 0.5) / 4.0; }

void fragment() {
	vec4 c = texture(pic, UV);
	if (k > 0.001 && c.a > 0.02) {
		vec2 px = TEXTURE_PIXEL_SIZE;
		vec2 p = UV / px - vec2(73.0, 79.0);
		float heart = smoothstep(5.0, 13.0, length(p));          // the heart is never touched
		float own = smoothstep(0.10, 0.35, max(c.g, c.b) - c.r);  // nor its own cyan lights
		float paint = lum(UV);
		vec3 was = c.rgb;
		// turned away from the sun, over a black planet
		vec2 sun = normalize(vec2(-1.0, 0.25));
		float lee = smoothstep(-30.0, 26.0, p.x + p.y * 0.12);
		vec3 shade = mix(vec3(0.66, 0.73, 0.90), mix(vec3(0.96, 0.86, 0.74), vec3(0.34, 0.31, 0.38), lee), day);
		c.rgb *= mix(vec3(1.0), shade, k * smoothstep(0.08, 0.45, paint));      // the black graft has no dark left to lose
		// the red air on the sunny side; a thin cold edge from the dark
		float s = cel(clamp(face(UV, px, sun) * 1.25 + 0.30 * (1.0 - lee), 0.0, 1.0)) * (1.0 - 0.75 * lee);
		vec3 red = vec3(1.0, 0.36, 0.10);          // ember, never toward pink: pink is for bullets
		c.rgb += k * day * s * red * (0.40 + 0.75 * paint);
		float cold = cel(face(UV, px, normalize(vec2(0.8, -0.6))));
		c.rgb += k * (1.0 - day) * cold * vec3(0.26, 0.40, 0.62) * (0.35 + 0.9 * paint);
		for (int i = 0; i < n; i++) {
			vec2 d = at[i].xy - p;
			float f = cel(face(UV, px, normalize(d + vec2(0.001))));
			c.rgb += k * at[i].z * tone[i] * (f * (0.25 + 0.9 * paint) + 0.14 * paint);
		}
		float mx = max(c.r, max(c.g, c.b));
		if (mx > 0.92) c.rgb *= 0.92 / mx;
		c.rgb = mix(was, c.rgb, heart * (1.0 - own));
	}
	COLOR = c;
}
