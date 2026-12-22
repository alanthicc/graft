shader_type canvas_item;
// The scenery's own colour and light, by area (Pat, Dec 21 11:18 PM: "I want all of it", from the four-way mockup). Only the
// background goes through this; ships, shots and pickups are drawn over it untouched. Each area is a four-step colour
// ramp, a haze at the horizon and one low sun behind the planet. amt 0 = the paint as it is.
uniform float amt = 0.0;
uniform vec4 ramp[4];
uniform vec4 haze;            // colour, strength
uniform float haze_y = 0.36;
uniform float haze_w = 0.12;
uniform vec4 sun;             // colour, strength
uniform vec3 sun_at;          // x, y (0..1), reach in screen widths
uniform float gain = 1.5;
uniform float soft = 1.2;     // screen pixels

float lum(vec3 c) { return dot(c, vec3(0.30, 0.59, 0.11)); }

uniform int nw = 0;
uniform vec4 wave[4];         // x, y, how far out, how strong

void fragment() {
	vec2 px = TEXTURE_PIXEL_SIZE;
	// a boss's shockwave: the air bends the scenery as it passes, squeezed bright at the front, thin and dark behind
	vec2 uv = UV;
	float press = 0.0;
	for (int i = 0; i < nw; i++) {
		vec2 d = (UV / px * 0.5 + 0.5);
		d = floor(d) - wave[i].xy;                                   // in the game's own pixels
		float r = length(d);
		float an = atan(d.y, d.x);
		float q = (r - wave[i].z - 3.0 * sin(an * 5.0 + wave[i].z * 0.05) - 2.0 * sin(an * 11.0 - wave[i].z * 0.08)) / 30.0;
		if (abs(q) < 1.0 && r > 1.0) {
			float f = sin(3.14159 * q) * (1.0 - abs(q)) * wave[i].w;
			uv -= floor(d / r * f * 26.0 + 0.5) * 2.0 * px;
			press += f;
		}
	}
	uv = clamp(uv, px, vec2(1.0) - px);
	vec3 raw = texture(TEXTURE, uv).rgb;
	if (amt > 0.001) {
		vec3 c = raw * 0.36;
		c += (texture(TEXTURE, uv + vec2(soft, 0.0) * px).rgb + texture(TEXTURE, uv - vec2(soft, 0.0) * px).rgb
			+ texture(TEXTURE, uv + vec2(0.0, soft) * px).rgb + texture(TEXTURE, uv - vec2(0.0, soft) * px).rgb) * 0.16;
		float l = clamp(lum(c) * gain, 0.0, 1.0);
		float wide = 0.0;
		for (int i = 0; i < 8; i++) {
			float a = float(i) * 0.7854;
			wide += lum(texture(TEXTURE, uv + vec2(cos(a), sin(a)) * px * (i % 2 == 0 ? 30.0 : 16.0)).rgb);
		}
		float v = clamp(l + 0.6 * (l - clamp(wide * 0.125 * gain, 0.0, 1.0)), 0.0, 1.0) * 3.0;
		vec3 t = mix(ramp[0].rgb, ramp[1].rgb, clamp(v, 0.0, 1.0));
		t = mix(t, ramp[2].rgb, clamp(v - 1.0, 0.0, 1.0));
		t = mix(t, ramp[3].rgb, clamp(v - 2.0, 0.0, 1.0));
		vec3 o = mix(c * gain * 0.6, t, 0.85);
		vec2 d = (uv - sun_at.xy) * vec2(1.0, 1.78 * 1.2);
		float s = exp(-pow(length(d) / sun_at.z, 1.25)) * sun.a;
		o += sun.rgb * s * (0.28 + 0.72 * clamp(1.0 - lum(c) * 4.2, 0.0, 1.0));
		float h = (uv.y - haze_y) / haze_w;
		o = mix(o, haze.rgb, haze.a * exp(-h * h));
		// small fires keep their own colour: embers, the eyes in the bones
		float mx = max(max(raw.r, raw.g), raw.b);
		float mn = min(min(raw.r, raw.g), raw.b);
		float keep = smoothstep(0.55, 0.8, (mx - mn) / max(mx, 0.001)) * smoothstep(0.30, 0.55, mx);
		o = mix(o, raw, keep);
		// a grain of one art pixel breaks up the banding in the dark
		vec2 cell = floor(uv / (px * 2.0));
		o += (fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 160.0;
		raw = mix(raw, o, amt);
	}
	raw = raw * (1.0 + press * (press > 0.0 ? 0.9 : 0.6)) + max(press, 0.0) * vec3(0.035, 0.04, 0.05);
	COLOR = vec4(raw, 1.0);
}
