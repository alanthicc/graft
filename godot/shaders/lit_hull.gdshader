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

// Bullet light is capped (lc.a = 0 marks it): a dense ring fired off a pale hull used to stack two dozen pink lights and
// blow the bone out to bullet pink right where its own shots start. Blasts and your hits keep their full light.
uniform float shot_cap = 0.30;   // most that enemy bullets together may add to the paint (99 = no cap, as before)
uniform float ceil_v = 0.86;     // lit paint never passes this, unless it was painted brighter (99 = no ceiling)

// the area's sun: x, y toward it, strength (0 = none). It rims the side that faces it and lets the far side fall off
uniform vec3 key = vec3(0.0);
uniform vec3 key_c = vec3(1.0);
uniform vec3 amb = vec3(1.0);

void fragment() {
	if (key.z > 0.0 && SPECULAR_SHININESS.a < 0.5) {
		float kd = dot(NORMAL.xy, normalize(key.xy + vec2(0.0001)));
		float sh = smoothstep(0.15, 0.80, -kd);
		float rm = floor(smoothstep(0.30, 0.85, kd) * 5.0 + 0.5) / 5.0;
		float body = max(max(COLOR.r, COLOR.g), COLOR.b);
		COLOR.rgb = COLOR.rgb * amb * (1.0 - 0.42 * sh) + key_c * rm * key.z * (0.10 + 0.55 * body);
	}
	if (n > 0 && SPECULAR_SHININESS.a < 0.5) {
		vec2 p = SCREEN_UV * view;
		vec3 sum = vec3(0.0);
		vec3 shot = vec3(0.0);
		for (int i = 0; i < n; i++) {
			vec2 d = lp[i].xy - p;
			float dist = length(d);
			if (dist >= lp[i].z) continue;
			float at = 1.0 - dist / lp[i].z;
			vec3 L = normalize(vec3(d, lift));
			vec3 add = lc[i].rgb * (max(dot(NORMAL, L), 0.0) * at * lp[i].w);
			if (lc[i].a < 0.5) shot += add; else sum += add;
		}
		float sm = max(max(shot.r, shot.g), shot.b);
		if (sm > shot_cap) shot *= shot_cap / sm;
		sum += shot;
		float m = max(max(sum.r, sum.g), sum.b);
		if (m > 0.001) {
			float q = floor(m * steps + 0.35) / steps;
			float was = max(max(COLOR.r, COLOR.g), COLOR.b);
			COLOR.rgb += sum * (q / m) * COLOR.rgb;
			float now = max(max(COLOR.r, COLOR.g), COLOR.b);
			float top = max(was, ceil_v);
			if (now > top) COLOR.rgb *= top / now;
		}
	}
}
