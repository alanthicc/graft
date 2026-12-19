shader_type spatial;
// the planet's cloud shell: banded east-west noise, lit by the same sun, gone on the night side (render2.py's clouds)
render_mode unshaded, cull_back, blend_mix, depth_draw_never;
uniform vec3 sun = vec3(-0.80, 0.45, -0.12);
uniform float gain = 0.72;
uniform float levels = 24.0;
varying vec3 wn;
varying vec3 op;
float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn(vec3 p) {
	vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
	return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y),
		mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { float s = 0.0; float a = 0.5; for (int i = 0; i < 6; i++) { s += a * vn(p); p *= 2.03; a *= 0.55; } return s; }
void vertex() { wn = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz); op = VERTEX; }
void fragment() {
	vec3 n = normalize(wn);
	float d = dot(n, normalize(sun));
	float k = fbm(op * vec3(2.6, 8.3, 2.6)) + 0.35 * vn(op * 1.1);
	float cov = clamp((k - 0.70) / 0.16, 0.0, 1.0) * 0.9;
	vec3 c = vec3(0.70, 0.68, 0.70) * (0.02 + max(d, 0.0)) * gain;
	ALBEDO = floor(c * levels + 0.5) / levels;
	ALPHA = cov * smoothstep(-0.15, 0.1, d);
}
