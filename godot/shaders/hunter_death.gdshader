shader_type canvas_item;
// The Hunter going (hunter_death.gd): a black shape against the white flash, then light in its seams, then it burns away from the
// tips inward. Works on its own art, one art pixel at a time.
uniform float dark = 1.0;       // 1 = the black shape
uniform float k = 0.0;          // 0 whole .. 1 gone
uniform vec2 heart = vec2(59.5, 79.0);
uniform vec3 hot;
uniform vec3 mid;
uniform vec3 deep;

float h1(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float nz(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
	return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
void fragment() {
	vec2 a = floor(UV / TEXTURE_PIXEL_SIZE) + 0.5;
	vec4 c = texture(TEXTURE, a * TEXTURE_PIXEL_SIZE);
	if (c.a < 0.45) discard;
	float d = distance(a, heart);
	float lum = dot(c.rgb, vec3(0.333));
	vec3 o = c.rgb * (1.0 - 0.4 * k);
	float seam = clamp((0.36 - lum) / 0.16, 0.0, 1.0) * step(d, 10.0 + 130.0 * k);
	if (seam > 0.35) o = mix(mid, hot, clamp(seam - d / 90.0 + 0.3, 0.0, 1.0));
	float f = d / 88.0 + 0.36 * (0.6 * nz(a / 8.0) + 0.4 * nz(a / 3.0) - 0.5);
	float g = 1.2 - 1.22 * k;
	if (f > g) discard;
	// the burning edge: a charred band, the gun's colour, then white at the lip
	float e = (f - g + 0.17) / 0.17;
	if (e > 0.0 && k > 0.02) o = e < 0.4 ? o * (1.0 - 1.5 * e) : (e < 0.7 ? mix(deep, mid, (e - 0.4) / 0.3) : mix(mid, hot, (e - 0.7) / 0.2));
	COLOR = vec4(mix(min(o, vec3(1.0)), vec3(0.035, 0.05, 0.08), dark), 1.0);
}
