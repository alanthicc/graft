shader_type canvas_item;
// Lit hulls (Pat, Dec 18 6:39 PM: "batch that in"). Enemy bullets and blasts light the enemy art around them,
// through each sprite's normal map (tools/godot/normal_maps.py). Only sprites drawn with a normal map carry the mark
// (specular shininess 0, set in game.gd _lit_wrap); bullets, the background, the player and the HUD pass through
// untouched, so bullets stay the brightest thing on screen. No light from the top left: the paint is as painted until
// something glows near it. The light snaps to a few bands, like the glows, so it never looks airbrushed.
uniform int n = 0;
uniform vec4 lp[24];          // x, y on screen (game units), reach, strength
uniform vec4 lc[24];          // colour
uniform vec2 view = vec2(360.0, 640.0);
uniform float steps = 4.0;
uniform float lift = 12.0;    // how high above the hull a light sits (lower = more raking, more relief)

void fragment() {
	if (n > 0 && SPECULAR_SHININESS.a < 0.5) {
		vec2 p = SCREEN_UV * view;
		vec3 sum = vec3(0.0);
		for (int i = 0; i < n; i++) {
			vec2 d = lp[i].xy - p;
			float dist = length(d);
			if (dist >= lp[i].z) continue;
			float at = 1.0 - dist / lp[i].z;
			vec3 L = normalize(vec3(d, lift));
			sum += lc[i].rgb * (max(dot(NORMAL, L), 0.0) * at * lp[i].w);
		}
		float m = max(max(sum.r, sum.g), sum.b);
		if (m > 0.001) {
			float q = floor(m * steps + 0.35) / steps;
			COLOR.rgb += sum * (q / m) * COLOR.rgb;
		}
	}
}
