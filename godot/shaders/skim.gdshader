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
// light from the fight (scripts/orbit_light.gd); lit 0 = as before
uniform float lit = 0.0;
uniform float alt = 205.0;                          // how high over the storm's floor the fight is
uniform int blast_n = 0;
uniform vec3 blasts[6];
const vec2 VIEW = vec2(360.0, 640.0);
const float TOP = 200.0;

float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }

// where something at height z over the storm is, for a point on the screen
vec4 over(vec2 p, float z) {
	float e = max(40.0, disc.z - length(p - disc.xy)) / focal;
	vec3 r = normalize(vec3((p.x - 180.0) / focal + roll * e, -1.0, -e));
	float far = (high - z) / -r.z;
	return vec4(vec3(cam, high) + r * far, far);
}

void fragment() {
	vec2 px = floor(UV * VIEW) + 0.5;
	vec2 rel = px - disc.xy;
	float edge = disc.z - length(rel);                         // pixels in from the planet's edge
	if (edge < 0.0) discard;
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
	vec3 sun = mix(vec3(0.030, 0.008, 0.016), vec3(0.23, 0.048, 0.045), smoothstep(0.0, 0.4, s));
	sun = mix(sun, vec3(0.50, 0.15, 0.095), smoothstep(0.35, 0.8, s));
	sun = mix(sun, vec3(0.66, 0.31, 0.21), smoothstep(0.75, 1.05, s));
	vec3 cold = mix(vec3(0.008, 0.010, 0.022), vec3(0.115, 0.150, 0.225), smoothstep(0.15, 1.0, floor((c.b * 0.55 + c.r * 0.45 + c.g * 0.35 + by) * 6.0) / 6.0));
	vec3 col = mix(cold, sun, day);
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
	if (lit > 0.001 && hit) {
		// blasts light the cloud under them
		vec3 nrm = normalize(vec3((tall - textureLod(deck, (w.xy + vec2(7.0, 0.0)) / 1024.0, lod).r * TOP) / 7.0,
			(tall - textureLod(deck, (w.xy + vec2(0.0, 7.0)) / 1024.0, lod).r * TOP) / 7.0, 0.8));
		for (int i = 0; i < blast_n; i++) {
			vec3 l = over(blasts[i].xy, alt).xyz - w;
			float r = length(l);
			float b = blasts[i].z * max(0.0, dot(nrm, l / r)) * smoothstep(330.0, 20.0, r);
			b = floor((b + by) * 5.0 + 0.3) / 5.0;
			col += lit * max(0.0, b) * vec3(0.56, 0.23, 0.08) * (0.35 + 0.9 * c.g);
		}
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
	float mx = max(col.r, max(col.g, col.b));
	if (mx > 0.50) col *= (0.50 + (mx - 0.50) * 0.25) / mx;    // under every bullet
	COLOR = vec4(col, a);
}
