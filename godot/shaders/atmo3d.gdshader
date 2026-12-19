shader_type spatial;
// the atmosphere's rim, lit side only (render2.py's shell)
render_mode unshaded, cull_back, blend_add, depth_draw_never;
uniform vec3 sun = vec3(-0.80, 0.45, -0.12);
uniform float gain = 0.72;
varying vec3 wn;
void vertex() { wn = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz); }
void fragment() {
	vec3 n = normalize(wn);
	float day = clamp((dot(n, normalize(sun)) + 0.25) / 0.85, 0.0, 1.0);
	float f = pow(1.0 - max(n.z, 0.0), 5.0) * day;
	ALBEDO = vec3(0.42, 0.44, 0.78) * 1.6 * f * gain;
}
