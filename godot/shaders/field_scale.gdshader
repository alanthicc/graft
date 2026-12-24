shader_type canvas_item;
// The playfield on the window: hard art pixels at any size. Each pixel stays flat and only the one-screen-pixel seam
// between two of them blends, so nothing is dropped or doubled when the window is not a whole number of times bigger.
uniform float zoom = 1.0;
void fragment() {
	vec2 sz = 1.0 / TEXTURE_PIXEL_SIZE;
	vec2 p = UV * sz;
	vec2 i = floor(p - 0.5) + 0.5;
	vec2 f = clamp((p - i - 0.5) * max(zoom, 1.0) + 0.5, 0.0, 1.0);
	COLOR = texture(TEXTURE, (i + f) / sz);
}
