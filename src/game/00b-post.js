// ---------- GPU post: bloom, shockwaves, colour aberration and grade ----------
// The game still draws with Canvas 2D. This pass uploads that frame to WebGL2 every frame and:
//   1. pulls out the bright parts and blurs them at 1/4 and 1/8 size (two-layer bloom),
//   2. bends the picture around shockwave rings from explosions and releases,
//   3. splits colour channels a little on hits and big flashes,
//   4. grades the result (vignette, fine grain; Dec 11: the teal shadows and highlight roll-off are off).
// It works on its own canvas, swapped into the page only once every shader has compiled. If WebGL2 is
// missing or fails, it returns null and the game draws straight to the original canvas.
const waves = []; // { x, y, t, life, s } in game units
function wave(x, y, s, life) {
  if (RM) return;
  if (waves.length >= 8) waves.shift();
  waves.push({ x, y, t: 0, life: life || 0.5, s: s || 1 });
}
function createPost(orig) {
  if (typeof WebGL2RenderingContext === 'undefined' || !orig || !document.createElement) return null;
  const view = document.createElement('canvas');
  try { if (/[?&]gl=0\b/.test(location.search || '')) return null; } catch (e) {}
  let gl = null;
  try { gl = view.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: 'high-performance' }); } catch (e) { return null; }
  if (!gl) return null;

  const VS = `#version 300 es
in vec2 p; out vec2 uv;
void main() { uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;
  // soft-threshold bright pass with a small box downsample
  const FS_BRIGHT = `#version 300 es
precision mediump float;
in vec2 uv; uniform sampler2D s; uniform vec2 px; out vec4 o;
void main() {
  vec3 c = texture(s, uv + px * vec2(-1.5, -1.5)).rgb + texture(s, uv + px * vec2(1.5, -1.5)).rgb
         + texture(s, uv + px * vec2(-1.5, 1.5)).rgb + texture(s, uv + px * vec2(1.5, 1.5)).rgb;
  c *= 0.25;
  float l = max(c.r, max(c.g, c.b));
  o = vec4(c * smoothstep(0.7, 1.0, l), 1.0);   // Dec 11 (Pat: enemies looked washed out): only the brightest things glow (bullets, fire, cores); was 0.38-0.92, which hazed steel, clouds and enemies too
}`;
  // 9-tap gaussian using linear filtering (5 fetches)
  const FS_BLUR = `#version 300 es
precision mediump float;
in vec2 uv; uniform sampler2D s; uniform vec2 dir; out vec4 o;
void main() {
  vec3 c = texture(s, uv).rgb * 0.2270270;
  c += (texture(s, uv + dir * 1.3846154).rgb + texture(s, uv - dir * 1.3846154).rgb) * 0.3162162;
  c += (texture(s, uv + dir * 3.2307692).rgb + texture(s, uv - dir * 3.2307692).rgb) * 0.0702703;
  o = vec4(c, 1.0);
}`;
  const FS_COMP = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D s, b0, b1;
uniform vec4 wv[8]; uniform int nw;
uniform float ab, t, bloomK, aspect, grain, pk;
uniform vec2 tsz;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
// pixel mode: keep each art pixel square and hard-edged at any screen size, blending only the one screen
// pixel where two art pixels meet (pk = screen pixels per art pixel; 0 = ordinary smooth sampling)
vec2 sharp(vec2 u) {
  if (pk <= 0.0) return u;
  vec2 p = u * tsz, i = floor(p) + 0.5;
  return (i + clamp((p - i) * max(pk, 1.0), -0.5, 0.5)) / tsz;
}
void main() {
  vec2 u = uv;
  for (int i = 0; i < 8; i++) {
    if (i >= nw) break;
    vec4 w = wv[i];                 // xy: centre in uv, z: ring radius (height units), w: strength
    vec2 d = u - w.xy; d.x *= aspect;
    float r = length(d);
    float q = (r - w.z) / 0.045;
    float f = exp(-q * q) * w.w;
    if (r > 0.0001) u -= vec2(d.x / aspect, d.y) / r * f * 0.022;
  }
  vec2 cd = u - 0.5;
  vec3 c = vec3(texture(s, sharp(u + cd * ab)).r, texture(s, sharp(u)).g, texture(s, sharp(u - cd * ab)).b);
  vec3 bl = texture(b0, u).rgb * 0.85 + texture(b1, u).rgb * 1.25;
  c += bl * bloomK;
  // Dec 11: the teal shadow lift and the highlight roll-off are off: both flattened the darks and lights, the
  // greyed-out look, and the higher bloom threshold no longer needs the roll-off to keep from clipping
  float v = 1.0 - smoothstep(0.32, 1.2, length(cd * vec2(1.0, 0.82)));
  c *= mix(0.8, 1.0, v);   // Dec 11: a lighter vignette (was 0.6)
  c += (hash((pk > 0.0 ? floor(uv * tsz) / tsz : uv) * 977.0 + fract(t)) - 0.5) * grain;
  o = vec4(c, 1.0);
}`;

  // The Stage 1 sky, seen from above: an ocean far below, a sunlit cloud deck that scrolls with the stage,
  // the shadows of high wisps on it, and thin speed-stretched wisps on top. mood turns the dawn light to the
  // hive's red and lets its glow show up through the gaps. Rendered at half size; the game is laid over it.
  const FS_SKY = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform vec2 res, off; uniform float t, sc, mood, calm;
float h12(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h12(i), h12(i + vec2(1.0, 0.0)), f.x), mix(h12(i + vec2(0.0, 1.0)), h12(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p, int n) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 5; i++) { if (i >= n) break; s += a * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.13; a *= 0.5; }
  return s;
}
void main() {
  vec2 g = vec2(uv.x * res.x, (1.0 - uv.y) * res.y) - off;     // game units, y down
  vec3 sunC = mix(vec3(1.0, 0.78, 0.56), vec3(1.0, 0.38, 0.6), mood);
  vec3 skyC = mix(vec3(0.2, 0.3, 0.46), vec3(0.26, 0.12, 0.3), mood);
  float top = 1.0 - g.y / res.y;
  // ocean far below, with sun glints on the swell
  vec2 q = vec2(g.x, g.y - sc * 0.1) / 26.0;
  float sw = vn(q * vec2(1.0, 2.4) + vec2(0.0, t * 0.35)) * vn(q * 1.7 - vec2(t * 0.22, 0.0));
  vec3 col = mix(vec3(0.016, 0.05, 0.09), vec3(0.035, 0.016, 0.06), mood) + sunC * pow(sw, 5.0) * 0.28 * (0.4 + 0.6 * top);
  float hl = smoothstep(0.55, 0.85, vn(vec2(g.x, g.y - sc * 0.1) / 150.0 + 3.0));
  col += vec3(0.42, 0.06, 0.26) * hl * mood * (0.7 + 0.3 * sin(t * 2.1));
  col = mix(col, skyC * 0.45, 0.22);
  // the low deck, lit from the upper left
  vec2 lp = vec2(g.x, g.y - sc * 0.38) / 110.0 + vec2(t * 0.012, 0.0);
  float d = fbm(lp, 5);
  float cov = smoothstep(0.43, 0.6, d);
  float lit = clamp((d - fbm(lp + vec2(0.05, 0.07), 4)) * 7.0 + 0.55, 0.0, 1.0);
  float hsh = smoothstep(0.5, 0.75, fbm(vec2((g.x - 24.0) / 70.0, (g.y - 34.0 - sc * 0.95) / 210.0), 3));
  vec3 cl = mix(skyC * 0.5, skyC * 0.75 + sunC * 0.22 * (0.75 + 0.25 * top), lit) * (1.0 - hsh * 0.35);
  cl += sunC * 0.05 * (1.0 - smoothstep(0.45, 0.6, d)) * cov;              // a little light through thin edges
  col = mix(col, cl, cov);
  // high wisps, stretched by speed
  float w = fbm(vec2(g.x / 70.0, (g.y - sc * 0.95) / 210.0), 4);
  col = mix(col, skyC * 0.8 + sunC * 0.2, smoothstep(0.52, 0.8, w) * 0.45);
  // kept quiet so bullets own the screen: some colour out, a little toward a dim midtone
  col = mix(col, vec3(dot(col, vec3(0.3, 0.59, 0.11))), 0.25 * calm);
  col = mix(col, vec3(0.2, 0.19, 0.235), 0.08 * calm);
  o = vec4(col, 1.0);
}`;
  // lays the game's 2D frame (transparent where the sky shows) over the sky
  const FS_MIX = `#version 300 es
precision mediump float;
in vec2 uv; uniform sampler2D s, k; out vec4 o;
void main() { vec4 a = texture(s, uv); o = vec4(mix(texture(k, uv).rgb, a.rgb, a.a), 1.0); }`;

  let progs, vao, scene, A, B, K = null, S = null, sw = 1, sh = 1, dead = false;
  const loc = new Map();
  function compile(type, src) {
    const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) || 'shader failed');
    return sh;
  }
  function program(fs) {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, VS)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link failed');
    return p;
  }
  function U(p, name) {
    let m = loc.get(p); if (!m) loc.set(p, m = {});
    if (!(name in m)) m[name] = gl.getUniformLocation(p, name);
    return m[name];
  }
  function tex(w, h) {
    const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    return tx;
  }
  function target(w, h) {
    const t = tex(w, h), f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, f, w, h };
  }
  function freeTarget(r) { if (r) { gl.deleteTexture(r.t); gl.deleteFramebuffer(r.f); } }
  function init() {
    loc.clear();
    progs = { bright: program(FS_BRIGHT), blur: program(FS_BLUR), comp: program(FS_COMP), sky: null, mix: null };
    try { progs.sky = program(FS_SKY); progs.mix = program(FS_MIX); } catch (e) { progs.sky = null; try { console.warn('GRAFT: GPU sky off,', e.message); } catch (e2) {} }
    vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    scene = tex(0, 0); A = null; B = null;
    resize(sw, sh);
  }
  function resize(w, h) {
    sw = Math.max(1, w | 0); sh = Math.max(1, h | 0);
    if (!progs || dead) return;
    [A, B].forEach(pair => pair && pair.forEach(freeTarget));
    const aw = Math.max(1, sw >> 2), ah = Math.max(1, sh >> 2), bw = Math.max(1, sw >> 3), bh = Math.max(1, sh >> 3);
    A = [target(aw, ah), target(aw, ah)]; B = [target(bw, bh), target(bw, bh)]; bClear = false;
    freeTarget(K); freeTarget(S); K = S = null;
    if (progs.sky && !PIX) { K = target(Math.max(1, sw >> 1), Math.max(1, sh >> 1)); S = target(sw, sh); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  function pass(p, dst, srcTex, setU) {
    gl.useProgram(p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.f : null);
    gl.viewport(0, 0, dst ? dst.w : sw, dst ? dst.h : sh);
    if (srcTex) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, srcTex); gl.uniform1i(U(p, 's'), 0); }
    if (setU) setU(p);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function blur(src, dst, tmp, scaleK) {
    // src -> tmp horizontally, tmp -> dst vertically (src and dst may be the same target)
    pass(progs.blur, tmp, src.t, p => gl.uniform2f(U(p, 'dir'), scaleK / src.w, 0));
    pass(progs.blur, dst, tmp.t, p => gl.uniform2f(U(p, 'dir'), 0, scaleK / tmp.h));
  }
  const wvBuf = new Float32Array(32); let bClear = false;
  function frame(canvas, dt) {
    if (dead || !progs) return;
    gl.bindVertexArray(vao);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, scene);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    // sky under the game, then everything below works on the combined frame
    let src = scene;
    if (progs.sky && K) {
      pass(progs.sky, K, null, p => {
        gl.uniform2f(U(p, 'res'), W, H); gl.uniform2f(U(p, 'off'), shX, shY);
        gl.uniform1f(U(p, 't'), t); gl.uniform1f(U(p, 'sc'), scroll % 40000); gl.uniform1f(U(p, 'mood'), skyMood); gl.uniform1f(U(p, 'calm'), onTitle() ? 0 : 1);
      });
      pass(progs.mix, S, scene, p => { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, K.t); gl.uniform1i(U(p, 'k'), 1); });
      src = S.t;
    }
    // bloom: bright pass to 1/4, blur; downsample-blur to 1/8 twice for the wide halo
    pass(progs.bright, A[0], src, p => gl.uniform2f(U(p, 'px'), 1 / sw, 1 / sh));
    blur(A[0], A[0], A[1], 1);
    if (PERF.lite < 2) { blur(A[0], B[0], B[1], 1.4); blur(B[0], B[0], B[1], 2.2); }
    else if (!bClear) { gl.bindFramebuffer(gl.FRAMEBUFFER, B[0].f); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); bClear = true; }
    // composite to the screen
    let n = 0;
    for (const w of waves) {
      const k = w.t / w.life, fade = Math.pow(1 - k, 1.6);
      wvBuf[n * 4] = w.x / W; wvBuf[n * 4 + 1] = 1 - w.y / H;
      wvBuf[n * 4 + 2] = (14 + k * 150 * w.s) / H; wvBuf[n * 4 + 3] = w.s * fade;
      if (++n >= 8) break;
    }
    const fl = Math.min(1, flash * flashK() * 2);
    pass(progs.comp, null, src, p => {
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, A[0].t); gl.uniform1i(U(p, 'b0'), 1);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, B[0].t); gl.uniform1i(U(p, 'b1'), 2);
      gl.uniform4fv(U(p, 'wv'), wvBuf); gl.uniform1i(U(p, 'nw'), n);
      gl.uniform1f(U(p, 'ab'), RM ? 0 : Math.min(1, shake) * 0.014 + fl * 0.01);   // Dec 11: no colour split at rest (was 0.002 all the time), only on shakes and flashes
      gl.uniform1f(U(p, 'bloomK'), 0.5 + fl * 0.5);   // Dec 11: was 0.62
      gl.uniform1f(U(p, 'aspect'), W / H);
      gl.uniform1f(U(p, 't'), t);
      gl.uniform1f(U(p, 'grain'), RM ? 0 : PIX ? 0.014 : 0.022);
      gl.uniform1f(U(p, 'pk'), PIX ? sw / canvas.width : 0); gl.uniform2f(U(p, 'tsz'), canvas.width, canvas.height);
    });
    gl.activeTexture(gl.TEXTURE0);
  }
  try { init(); } catch (e) { try { console.warn('GRAFT: GPU effects off,', e.message); } catch (e2) {} return null; }
  // take the original canvas's place; it stays alive off-page as the 2D drawing surface
  view.id = orig.id; view.className = orig.className; view.setAttribute('aria-label', orig.getAttribute('aria-label') || 'game screen');
  orig.replaceWith(view);
  // if the GPU drops out, put the 2D canvas back on screen until it returns
  view.addEventListener('webglcontextlost', (e) => { e.preventDefault(); dead = true; view.replaceWith(orig); }, false);
  view.addEventListener('webglcontextrestored', () => { try { init(); dead = false; orig.replaceWith(view); } catch (e) { dead = true; } }, false);
  return { frame, resize, canvas: view, get live() { return !dead; }, get sky() { return !dead && !PIX && !!(progs && progs.sky); } };
}

