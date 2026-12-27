shader_type canvas_item;
// Racing low over the storm (scripts/skim.gd). A ray for every art pixel walks over the baked cloud (tools/godot/storm_deck.py).
// Painted like a cel: a few flat tones, ink in the folds, the sun's side in the red of the planet's air, the night side cold and nearly
// black, with the cities going by under the gaps.
render_mode unshaded;
uniform sampler2D deck : filter_linear_mipmap, repeat_enable;
uniform sampler2D cities : filter_nearest_mipmap, repeat_enable;
uniform vec3 disc = vec3(180.0, 600.0, 400.0);      // the edge of the planet on screen: middle x, y, radius, in art pixels
uniform vec3 paint = vec3(180.0, 600.0, 400.0);     // the painted planet's own edge, under this: what it does not reach is always storm
uniform vec2 cam = vec2(0.0);                       // how far it has flown
uniform float high = 330.0;                         // the ship's height over the ground
uniform float focal = 400.0;
uniform float roll = 0.0;
uniform float front = 0.0;                          // the storm has reached this far down the screen, 0..1
uniform float back = 0.0;                           // and is over down to here
uniform vec3 air : source_color = vec3(0.6, 0.08, 0.07);
uniform float veil = -1.0;                          // climbing out through a layer of cloud: 0 as it reaches us, 1 when it is past (Pat, Dec 27)
uniform float fade = 1.0;                           // the storm below, gone once the cloud has hidden it
uniform float under = 0.0;                          // 1 at the launch: low under the cloud ceiling, the land and its cities below
uniform float ceil_k = 0.0;
uniform float warm = 1.0;                           // 0 cold blue at the launch, 1 the full red of the sick air by the Ossuary                         // the ceiling's wisps thicken as we near it
const vec2 VIEW = vec2(360.0, 640.0);
const float TOP = 200.0;

float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }

// the layer we climb through: the same baked cloud, flat, coming at us and past, painted in the same few tones as the storm under it
vec4 veil_at(vec2 px) {
	if (veil < 0.0 || veil > 1.0) return vec4(0.0);
	float z = mix(0.45, 4.5, veil * veil);
	vec2 q = (px - vec2(180.0, 330.0)) / (z * 300.0) + vec2(0.37, 0.61);
	vec3 c = texture(deck, q).rgb;
	float thick = sin(veil * 3.14159);
	float th = mix(0.92, 0.16, thick);
	float a = smoothstep(th, th + 0.05, c.r + (c.b - 0.5) * 0.12);
	a *= smoothstep(0.0, 0.1, veil) * smoothstep(1.0, 0.8, veil);
	float day = smoothstep(330.0, 110.0, px.x + (px.y - 235.0) * 0.26);
	float s = floor((c.g * 1.2 + c.b * 0.25 + (hash(mod(px, 4.0)) - 0.5) * 0.05) * 4.0) / 4.0;
	vec3 lit = mix(mix(vec3(0.014, 0.018, 0.036), vec3(0.040, 0.010, 0.018), warm), air * 0.55, smoothstep(0.0, 0.5, s));
	lit = mix(lit, mix(vec3(0.30, 0.38, 0.50), vec3(0.50, 0.16, 0.10), warm), smoothstep(0.5, 1.0, s));
	vec3 cold = mix(vec3(0.010, 0.012, 0.026), vec3(0.12, 0.15, 0.22), smoothstep(0.25, 1.0, s));
	return vec4(mix(cold, lit, day), a);
}

// the launch: low over the land at night, under the clouds. Dark ground, the cities in cold white, wisps of the ceiling going over
vec4 ground_at(vec2 px) {
	vec2 w = vec2(px.x * 1.4 + cam.x, px.y * 1.4 + cam.y * 0.55);
	float lamp = textureLod(cities, w * 1.1 / 512.0, 0.0).r;
	float bloom = textureLod(cities, w * 1.1 / 512.0, 2.0).r;
	float lay = texture(deck, w / 2400.0).g;
	vec3 col = mix(vec3(0.016, 0.022, 0.040), vec3(0.060, 0.078, 0.115), floor(lay * 4.0) / 4.0);
	col += vec3(0.30, 0.36, 0.44) * min(1.0, bloom * 6.0);          // the glow of the towns on the ground round them
	col += vec3(0.66, 0.74, 0.80) * min(1.0, lamp * 2.6);
	vec2 q = vec2(px.x / 520.0 + cam.x / 900.0, px.y / 520.0 + cam.y * 0.0019);
	vec3 c = texture(deck, q).rgb;
	float th = mix(0.86, 0.52, ceil_k);
	float a = smoothstep(th, th + 0.07, c.r + (c.b - 0.5) * 0.1) * mix(0.5, 0.9, ceil_k);
	float s = floor((c.g * 1.1 + c.b * 0.3 + (hash(mod(px, 4.0)) - 0.5) * 0.05) * 3.0) / 3.0;
	vec3 wisp = mix(vec3(0.020, 0.026, 0.045), mix(vec3(0.12, 0.15, 0.22), air * 0.5, 0.35), smoothstep(0.2, 0.9, s));
	return vec4(mix(col, wisp, a), 1.0);
}

vec4 storm_at(vec2 px) {
	vec2 rel = px - disc.xy;
	float edge = disc.z - length(rel);                         // pixels in from the planet's edge
	if (edge < 0.0) return vec4(0.0);
	// the ground bends away with the planet: distance below its edge is how far down we look
	float down = edge / focal;
	float x = (px.x - 180.0) / focal + roll * edge / focal;
	vec3 d = normalize(vec3(x, -1.0, -down));                  // ahead is -y on the map
	float t0 = (high - TOP) / -d.z, t1 = high / -d.z;
	float t = t0, was = t0;
	bool hit = false;
	float lod = 0.0;
	if (t0 < 9000.0) {
		t1 = min(t1, 9000.0);
		for (int i = 1; i <= 44; i++) {
			float u = float(i) / 44.0;
			t = mix(t0, t1, u);
			lod = max(0.0, log2(t / focal));
			vec3 w = vec3(cam, high) + d * t;
			if (textureLod(deck, w.xy / 1024.0, lod).r * TOP > w.z) { hit = true; break; }
			was = t;
		}
		if (hit) for (int i = 0; i < 5; i++) {
			float m = (was + t) * 0.5;
			vec3 w = vec3(cam, high) + d * m;
			if (textureLod(deck, w.xy / 1024.0, lod).r * TOP > w.z) t = m; else was = m;
		}
	}
	vec3 w = vec3(cam, high) + d * t;
	vec3 c = textureLod(deck, w.xy / 1024.0, lod).rgb;
	float tall = c.r * TOP;
	float far = 1.0 - exp(-pow(t / 2600.0, 1.4));
	// day on the left, night on the right, as on the planet itself
	float day = smoothstep(330.0, 130.0, px.x + (px.y - 235.0) * 0.26 + 60.0 * (0.5 - c.g));
	float v = c.g * 1.25 + c.b * 0.22 + smoothstep(20.0, 150.0, tall) * 0.22;
	float by = (hash(mod(px, 4.0)) - 0.5) * 0.05;
	float s = floor((v + by) * 5.0) / 5.0;                     // cel paint
	// the sun's side: cold steel blue at the launch, reddening as the sick air thickens
	vec3 p0 = mix(vec3(0.012, 0.016, 0.034), vec3(0.030, 0.008, 0.016), warm);
	vec3 p1 = mix(vec3(0.075, 0.105, 0.17), vec3(0.23, 0.048, 0.045), warm);
	vec3 p2 = mix(vec3(0.20, 0.27, 0.38), vec3(0.50, 0.15, 0.095), warm);
	vec3 p3 = mix(vec3(0.36, 0.45, 0.56), vec3(0.66, 0.31, 0.21), warm);
	vec3 lit = mix(p0, p1, smoothstep(0.0, 0.4, s));
	lit = mix(lit, p2, smoothstep(0.35, 0.8, s));
	lit = mix(lit, p3, smoothstep(0.75, 1.05, s));
	vec3 cold = mix(vec3(0.008, 0.010, 0.022), vec3(0.115, 0.150, 0.225), smoothstep(0.15, 1.0, floor((c.b * 0.55 + c.r * 0.45 + c.g * 0.35 + by) * 6.0) / 6.0));
	vec3 col = mix(cold, lit, day);
	// the ground, far below the gaps
	float gap = hit ? smoothstep(34.0, 14.0, tall) : 1.0;
	if (gap > 0.0) {
		vec3 g = vec3(cam, high) + d * ((high + 260.0) / -d.z);
		float glod = max(0.0, log2(length(g.xy - cam) / focal * 0.36));
		float lamp = textureLod(cities, g.xy * 0.36 / 512.0, min(glod, 1.0)).r;
		vec3 land = mix(vec3(0.010, 0.012, 0.024), vec3(0.075, 0.020, 0.022), day);
		land += vec3(0.62, 0.70, 0.76) * min(1.0, lamp * 1.5) * (1.0 - 0.6 * day);
		col = mix(col, land, gap);
	}
	// the air thickens toward the edge
	vec3 haze = mix(vec3(0.020, 0.018, 0.034), air * 0.62, day);
	col = mix(col, haze, far * 0.92);
	col = mix(col, air * mix(0.10, 0.95, day), exp(-edge / 9.0) * 0.8);
	// the storm comes from ahead and pours toward us, ragged at its edge; and ends the same way
	float at = clamp(edge / (640.0 - (disc.y - disc.z)), 0.0, 1.0);
	float rag = (c.r - 0.45) * 0.34 + (c.b - 0.5) * 0.10;
	float a = smoothstep(-0.04, 0.04, front - at + rag * step(0.001, front) * smoothstep(0.0, 0.12, at)) * smoothstep(-0.04, 0.04, at - back + rag * smoothstep(0.0, 0.1, back));
	float past = length(px - paint.xy) - paint.z;
	a = max(a, smoothstep(-7.0, 0.0, past));
	col *= mix(1.0, smoothstep(-60.0, 70.0, past), smoothstep(0.02, 0.2, back) * step(0.0, past));      // climbing out: the air thins into the dark above the land
	return vec4(col, a * fade);
}

void fragment() {
	vec2 px = floor(UV * VIEW) + 0.5;
	vec4 st = under > 0.5 ? ground_at(px) : (fade > 0.0 ? storm_at(px) : vec4(0.0));
	vec4 v = veil_at(px);
	float a = v.a + st.a * (1.0 - v.a);
	if (a <= 0.001) discard;
	vec3 col = (v.rgb * v.a + st.rgb * st.a * (1.0 - v.a)) / a;
	float mx = max(col.r, max(col.g, col.b));
	if (mx > 0.50) col *= (0.50 + (mx - 0.50) * 0.25) / mx;    // under every bullet
	COLOR = vec4(col, a);
}
