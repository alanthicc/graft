shader_type canvas_item;
// CRT filter (Pat picked it, Dec 18 8:19 PM; Options > CRT, off by default): dark scanlines between the art rows (one
// art pixel is two screen pixels, so every second screen row), a faint red-green-blue aperture mask across the
// columns, and a soft vignette into the corners. No curvature, so the hit areas you see are where they are.
uniform sampler2D screen : hint_screen_texture, filter_nearest;
uniform float scan = 0.24;
uniform float mask = 0.10;
uniform float vig = 0.32;
void fragment() {
	vec3 c = texture(screen, SCREEN_UV).rgb;
	if (mod(floor(FRAGCOORD.y), 2.0) >= 1.0) c *= 1.0 - scan;
	int k = int(mod(floor(FRAGCOORD.x), 3.0));
	vec3 m = vec3(1.0 - mask);
	if (k == 0) m.r = 1.0; else if (k == 1) m.g = 1.0; else m.b = 1.0;
	c *= m * (1.0 + mask * 0.6);
	vec2 d = (SCREEN_UV - 0.5) * vec2(1.0, 0.8);
	c *= 1.0 - vig * smoothstep(0.25, 0.75, length(d));
	COLOR = vec4(c, 1.0);
}
