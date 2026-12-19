shader_type spatial;
// The live infected planet (Pat picked "3D background", Dec 18 7:12 PM). Same look as the Blender steps it replaces
// (tools/art/blender/planet/render2.py): Pat's surface map, a low sun from the top left, the night side showing the
// amber infection speckle and the last settlement lights, a blue haze on the lit limb. Darkened to 72% and snapped to a
// few steps per channel like post_seq.py did, so it stays well under the bullets.
render_mode unshaded, cull_back;
uniform sampler2D alb : source_color, filter_linear_mipmap, repeat_enable;
uniform sampler2D inf : filter_linear_mipmap, repeat_enable;
uniform sampler2D lit : source_color, filter_linear_mipmap, repeat_enable;
uniform vec3 sun = vec3(-0.80, 0.45, -0.12);
uniform float gain = 0.72;
uniform float levels = 24.0;
varying vec3 wn;
varying vec3 op;
float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
void vertex() { wn = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz); op = VERTEX; }
void fragment() {
	vec3 n = normalize(wn);
	float d = dot(n, normalize(sun));
	vec3 c = texture(alb, UV).rgb * (0.03 + 1.05 * max(d, 0.0));
	float night = smoothstep(0.12, -0.10, d);
	float sp = step(0.62, hash(floor(op * 260.0)));
	c += vec3(1.0, 0.42, 0.12) * texture(inf, UV).r * sp * night * 0.7;
	c += texture(lit, UV).rgb * night * 1.8;
	float facing = 1.0 - max(n.z, 0.0);
	float hz = pow(facing, 3.0) * clamp((d + 0.2) / 0.9, 0.0, 1.0);
	c = mix(c, vec3(0.36, 0.38, 0.66) * 0.9, hz * 0.8);
	c *= gain;
	ALBEDO = floor(c * levels + 0.5) / levels;
}
