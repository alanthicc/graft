shader_type canvas_item;
// OVA (Pat, Dec 23: "the style and look of a 90s OVA ... the dark and gritty kind, the Akira kind, or Cyber City Oedo", then "what about an
// OVA filter as well so i can switch between"). F2 cycles to it. A look only, over the finished picture; the art files are untouched.
//   cel     light falls in hard steps like painted cels, the bottom one near black
//   night   blue-green in the blacks, sodium street light on what is lit
//   bullets pink, red and cyan pass through as they are: what can hurt you reads the same in every look
//   tape    film grain on twos, brights that bleed warm, a dirty glow from a city below
uniform sampler2D screen : hint_screen_texture, filter_nearest;
uniform sampler2D soft : hint_screen_texture, filter_linear;
uniform float tape = 0.0;
uniform float tick = 0.0;
uniform float cold = 0.0;                // Pat, Dec 24: the tape "without whatever is making things yellowish": no street light, no warm bleed

// the scenery keeps its colour (Pat, Dec 27: the filter "leeches all the color out of the background ... return it but keep the look of
// everything else"). areas.gd draws it by itself, so what matches that picture is background, and what does not is a ship, a shot or a light
uniform sampler2D scenery : filter_nearest;
uniform float paint = 0.0;               // how much of its colour comes back
uniform vec4 veil = vec4(0.0);           // the dark that dim lays over it, and how much

const vec3 LUM = vec3(0.299, 0.587, 0.114);

float hash(vec2 p) {
	vec3 q = fract(vec3(p.xyx) * 0.1031);
	q += dot(q, q.yzx + 33.33);
	return fract((q.x + q.y) * q.z);
}

// how much a pixel is a bullet or your own light: pink, red and cyan, strong and bright
float keep(vec3 c) {
	float mx = max(c.r, max(c.g, c.b));
	float mn = min(c.r, min(c.g, c.b));
	float s = (mx - mn) / max(mx, 0.001);
	float pink = step(c.g, c.b) * step(c.b, c.r + 0.02) * smoothstep(0.14, 0.26, s) * smoothstep(0.02, 0.10, c.b - c.g);
	float red = step(c.b, c.r) * smoothstep(0.52, 0.66, s) * smoothstep(0.62, 0.78, c.r) * (1.0 - smoothstep(0.42, 0.56, c.g / max(c.r, 0.001)));
	float cyan = step(c.r, c.g) * step(c.r + 0.08, c.b) * smoothstep(0.24, 0.38, s);
	return clamp(max(max(pink, red), cyan) * smoothstep(0.42, 0.56, mx), 0.0, 1.0);
}

void fragment() {
	vec2 px = SCREEN_PIXEL_SIZE;
	vec3 c = texture(screen, SCREEN_UV).rgb;
	float k = keep(c);
	// a bullet's white heart belongs to the bullet
	float near = 0.0;
	for (int i = 0; i < 4; i++) {
		vec2 d = vec2(float(i == 0) - float(i == 1), float(i == 2) - float(i == 3));
		near = max(near, max(keep(texture(screen, SCREEN_UV + d * px * 4.0).rgb), keep(texture(screen, SCREEN_UV + d * px * 9.0).rgb)));
	}
	float white = smoothstep(0.80, 0.92, min(c.r, min(c.g, c.b)));
	k = max(k, white * near);

	float L = dot(c, LUM);
	float t = clamp((L - 0.09) / 0.62, 0.0, 1.0);
	float steps = mix(4.0, 3.0, tape);
	float st = floor(t * steps + 0.5) / steps;
	float v = mix(t, st, 0.55);
	vec3 g = c * clamp(v * 0.94 / (L + 0.02), 0.0, 2.1);
	// flesh and cloth keep their red: the grade only drains what had little colour to begin with
	float sat = (max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b))) / max(max(c.r, max(c.g, c.b)), 0.001);
	g = mix(vec3(dot(g, LUM)), g, mix(0.80, 1.12, smoothstep(0.25, 0.55, sat)));
	g += (1.0 - clamp(v * 2.2, 0.0, 1.0)) * vec3(0.0, 0.016, 0.026);
	float hi = clamp((v - 0.45) * 1.8, 0.0, 1.0) * (1.0 - smoothstep(0.86, 1.0, L));
	g *= 1.0 + hi * mix(vec3(0.13, 0.0, -0.17), vec3(-0.02, 0.0, 0.05), cold);
	if (tape > 0.0) {
		vec2 d = (SCREEN_UV - vec2(0.15, 1.02)) / vec2(0.75, 0.42);
		g += tape * exp(-dot(d, d)) * mix(vec3(0.20, 0.085, 0.05), vec3(0.05, 0.07, 0.13), cold) * (1.0 - clamp(L * 3.0, 0.0, 0.7));
	}
	if (paint > 0.0) {
		vec3 s = mix(texture(scenery, SCREEN_UV).rgb, veil.rgb, veil.a);
		float back = paint * (1.0 - smoothstep(0.03, 0.14, distance(c, s)));
		// the light, the ink and the cold dark stay as the tape made them; the hue is laid back over them, the greyest paint most of all,
		// and what glows in a colour of its own (the air round the planet) keeps its soft edge
		float own = smoothstep(0.30, 0.60, sat);
		g = max(g + (c - vec3(L)) * mix(1.6, 0.3, own) * back, 0.0);
		g = mix(g, c * 1.15, 0.85 * own * back * smoothstep(0.03, 0.12, L));
	}
	g = mix(g, c, smoothstep(0.93, 0.995, L));      // white is white: hearts of light, and every full flash
	vec3 o = mix(g, c, k);
	if (tape > 0.0) {
		vec3 b = vec3(0.0);
		for (int i = 0; i < 12; i++) {
			float a = float(i) * 0.5236;
			float r = (i % 2 == 0) ? 7.0 : 15.0;
			b += max(texture(soft, SCREEN_UV + vec2(cos(a), sin(a)) * px * r).rgb - 0.62, 0.0);
		}
		o += tape * b / 12.0 * mix(vec3(0.85, 0.42, 0.36), vec3(0.50, 0.50, 0.58), cold);
		vec2 cell = floor(FRAGCOORD.xy * 0.5);
		o += tape * (hash(cell + vec2(tick * 37.0, tick * 91.0)) - 0.5) * 0.075;
	}
	COLOR = vec4(o, 1.0);
}
