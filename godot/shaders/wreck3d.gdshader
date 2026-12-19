shader_type spatial;
// 3D hull wreckage drifting past at different depths: faceted (flat normals from the screen-space slope), lit by the
// planet's sun, fading into the deep-space colour with distance, darkened and snapped to a few steps so it sits
// behind everything that matters and stays far under the bullets.
render_mode unshaded, cull_disabled;
uniform vec3 col : source_color = vec3(0.52, 0.50, 0.55);
uniform vec3 sun = vec3(-0.80, 0.45, -0.12);
uniform vec3 deep = vec3(0.016, 0.02, 0.047);
uniform float gain = 0.62;
uniform float levels = 20.0;
uniform float near_z = 6.0;
uniform float far_z = 34.0;
varying vec3 wp;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	vec3 n = normalize(cross(dFdx(wp), dFdy(wp)));
	if (n.z < 0.0) n = -n;
	float d = dot(n, normalize(sun));
	vec3 c = col * (0.28 + 0.85 * max(d, 0.0)) * gain;
	float depth = clamp((-wp.z - near_z) / (far_z - near_z), 0.0, 1.0);
	c = mix(c, deep, depth * 0.7);
	ALBEDO = floor(c * levels + 0.5) / levels;
}
