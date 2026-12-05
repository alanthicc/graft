// ---------- Stage 4 seen at an angle (Dec 5, Pat: "Strong angle", so you see the flesh cliffs as you fly over) ----------
// The land is drawn in perspective from an eye above and behind the ship: a ground point at height h lies on the line
// from the eye's ground point E = (ANG.ex, ANG.ey) through where it would be seen from straight above, pushed out by
// k = D / (D - z), z = h * HS - ZR. Land at the low mesa's height stays put; the high mesa leans out toward the top
// and sides, the canyon floors and the sea sink in toward the ship, and the faces of the cliffs that look toward you
// show between them. A WebGL2 shader on its own small canvas draws it per pixel: it walks out along the line from E
// through the pixel and stops at the first ground that reaches the pixel (a voxel landscape on radial lines).
// The tops come from s4t_ (the land without baked faces, wreckage stamped in by s4_wreck.py) and s4h_ (heights), both
// from flesh_cliffs.py --angled; the faces wear s4face, Pat's Gemini cliff wall, rows by depth below the rim.
// Without WebGL2, or with ?flat=1, Stage 4 keeps its flat look. Ground units ride the same perspective (angGround).
const ANG = { hs: 1.5, zr: 120, d: 340, ex: 180, ey: 950 };
const ANG_H = [0, 40, 48, 80, 104];            // the height of each code of the gameplay grid: sea, river, floor, low, high
const ANG_OFF = (() => { try { return /[?&]flat=1\b/.test(location.search || ''); } catch (e) { return false; } })();
const ANGS = { cv: null, gl: null, tried: false, ok: false, prog: null, u: {}, tex: [], done: null, need: 0, have: 0, face: null, faceOk: false };
const angK = (h) => ANG.d / (ANG.d - (h * ANG.hs - ANG.zr));
// where a ground point at height h, seen from straight above at (x, y), shows on screen
function angProj(x, y, h) { const k = angK(h); return [ANG.ex + (x - ANG.ex) * k, ANG.ey + (y - ANG.ey) * k, k]; }
const angHt = (x, y) => ANG_H[s4At(x, s4M(y))] || 0;
const angOn = () => s4On() && ANGS.ok && !ANG_OFF;

const ANG_VS = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;
const ANG_FS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray;
uniform sampler2DArray uTop, uHgt, uGlow;
uniform sampler2D uFace;
uniform float uD, uT, uBeat, uHS, uZR, uDD, uEY, uFW, uFH;
uniform int uN, uHasFace;
out vec4 o;
const float EX = 180.0, CW = 360.0, CHH = 640.0;
const vec3 FACE[8] = vec3[8](vec3(18.,3.,10.), vec3(30.,6.,16.), vec3(42.,10.,22.), vec3(56.,14.,28.), vec3(72.,20.,36.), vec3(90.,26.,44.), vec3(108.,34.,52.), vec3(128.,44.,62.));
const vec3 FAT[4] = vec3[4](vec3(58.,32.,24.), vec3(82.,48.,30.), vec3(106.,68.,40.), vec3(126.,86.,50.));
ivec3 cellAt(vec2 q) {
  float m = uD + (CHH - q.y);
  int mi = int(floor(m));
  int x = int(clamp(floor(q.x), 0.0, CW - 1.0));
  if (mi < 0) return ivec3(x, 0, -1);
  int c = mi / 640;
  if (c >= uN) return ivec3(x, 0, -1);
  return ivec3(x, (c + 1) * 640 - 1 - mi, c);
}
float hAt(ivec3 c) { return c.z < 0 ? 0.0 : floor(texelFetch(uHgt, c, 0).r * 255.0 + 0.5); }
void main() {
  vec2 E = vec2(EX, uEY);
  vec2 px = vec2(gl_FragCoord.x, CHH - gl_FragCoord.y);
  vec2 v = px - E; float R = max(length(v), 1.0); vec2 dir = v / R;
  float zmax = 104.0 * uHS - uZR;
  float s0 = max(0.02, 1.0 - zmax / uDD), s1 = 1.0 + uZR / uDD;
  float rS = s0 * R, rE = s1 * R, r = rS, hv = 0.0, t = -uZR;
  bool hit = false;
  for (int i = 0; i < 600; i++) {
    hv = hAt(cellAt(E + dir * r)); t = hv * uHS - uZR;
    if (uDD * r / (uDD - t) >= R) { hit = true; break; }
    if (r >= rE) break;
    r = min(r + 2.0, rE);
  }
  if (hit && r - 1.0 > rS) {
    float rb = r - 1.0; float hb = hAt(cellAt(E + dir * rb)); float tb = hb * uHS - uZR;
    if (uDD * rb / (uDD - tb) >= R) { r = rb; hv = hb; t = tb; }
  }
  vec2 q = E + dir * r; ivec3 c = cellAt(q);
  float hp = hAt(cellAt(E + dir * (r - 1.0))), tp = hp * uHS - uZR;
  float P = uDD * r / (uDD - t), m = uD + (CHH - q.y), qx = q.x;
  vec3 col;
  vec4 top = c.z < 0 ? vec4(0.0) : texelFetch(uTop, c, 0);
  if (r - 1.0 > rS && t > tp + 0.5 && R < P - 1.2) {
    // a cliff face: strata by height, lit toward its top, foam where it meets the sea
    float z = uDD * (1.0 - r / R), za = (z + uZR) / uHS, f = clamp((z - tp) / (t - tp), 0.0, 1.0);
    if (hp < 20.0 && f < 0.05) col = vec3(200.0, 220.0, 140.0);
    else if (uHasFace == 1) {
      // the Gemini wall: rows by depth below the rim, columns along the ground; darker on faces turned aside
      float dep = (t - z) / uHS;
      int row = int(clamp(floor(dep * uFH / 104.0), 0.0, uFH - 1.0));
      int u = int(clamp(floor(mod(qx * 1.25 + m * 0.9, uFW)), 0.0, uFW - 1.0));
      col = texelFetch(uFace, ivec2(u, row), 0).rgb * 255.0 * (1.0 - abs(dir.x) * 0.3 - (1.0 - f) * 0.15);
    } else {
      float vv = clamp(0.06 + 0.62 * f * f - abs(dir.x) * 0.35, 0.0, 0.999);
      float band = mod(floor((za + 4.0 * sin(qx * 0.07 + za * 0.2)) / 7.0), 6.0);
      float fib = sin(qx * 1.7 + R * 0.05) > 0.6 ? 0.82 : 1.0;
      col = (band > 1.5 && band < 2.5 ? FAT[int(vv * 4.0)] * 0.7 : FACE[int(vv * 8.0)]) * fib;
    }
  } else if (top.a > 0.5) {
    vec4 g = texelFetch(uGlow, c, 0);
    col = top.rgb * 255.0 + g.rgb * 255.0 * g.a * uBeat;
  } else if (hv < 20.0) {
    // the bile sea, drifting
    float n = sin(qx * 0.09 + uT * 0.6 + m * 0.03) + sin(qx * 0.023 - m * 0.07 + uT * 0.4) + sin((qx + m) * 0.15 - uT);
    col = n > 1.6 ? vec3(64.0, 96.0, 50.0) : n > 0.6 ? vec3(30.0, 52.0, 32.0) : vec3(20.0, 38.0, 24.0);
  } else {
    // a river of blood, rushing
    float mm = m + uT * 70.0;
    float n = sin(qx * 0.4 + mm * 0.18) + sin(qx * 0.13 - mm * 0.31);
    col = n > 1.4 ? vec3(150.0, 36.0, 48.0) : n > 0.0 ? vec3(104.0, 18.0, 30.0) : vec3(80.0, 12.0, 24.0);
  }
  o = vec4(clamp(col, 0.0, 255.0) / 255.0, 1.0);
}`;

function angFail(why) { ANGS.ok = false; ANGS.gl = null; if (typeof console !== 'undefined') console.warn('Stage 4 angled view off:', why); }
function angInit() {
  if (ANGS.tried) return; ANGS.tried = true;
  if (ANG_OFF || typeof document === 'undefined' || typeof S4MAP === 'undefined' || !PIX) return;
  try {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: false });
    if (!gl) return angFail('no webgl2');
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, ANG_VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, ANG_FS));
    gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    for (const n of ['uTop', 'uHgt', 'uGlow', 'uFace', 'uD', 'uT', 'uBeat', 'uHS', 'uZR', 'uDD', 'uEY', 'uFW', 'uFH', 'uN', 'uHasFace']) ANGS.u[n] = gl.getUniformLocation(pr, n);
    const N = S4MAP.N;
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    ANGS.tex = ['s4t_', 's4h_', 's4g_'].map((pre, j) => {
      const tx = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + j); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tx);
      gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, W, S4MAP.CH, N);
      for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, p, gl.NEAREST);
      for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, p, gl.CLAMP_TO_EDGE);
      return { tx, pre, unit: j };
    });
    // the cliff wall on unit 3; until it loads the faces keep their plain strata
    ANGS.face = gl.createTexture(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, ANGS.face);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
    gl.uniform1i(ANGS.u.uTop, 0); gl.uniform1i(ANGS.u.uHgt, 1); gl.uniform1i(ANGS.u.uGlow, 2); gl.uniform1i(ANGS.u.uFace, 3); gl.uniform1i(ANGS.u.uHasFace, 0);
    gl.uniform1f(ANGS.u.uHS, ANG.hs); gl.uniform1f(ANGS.u.uZR, ANG.zr); gl.uniform1f(ANGS.u.uDD, ANG.d); gl.uniform1f(ANGS.u.uEY, ANG.ey);
    gl.uniform1i(ANGS.u.uN, N);
    gl.viewport(0, 0, W, H);
    cv.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); angFail('context lost'); });
    ANGS.cv = cv; ANGS.gl = gl; ANGS.prog = pr; ANGS.done = new Uint8Array(N * 3); ANGS.need = N * 3; ANGS.have = 0;
  } catch (e) { angFail(e && e.message || e); }
}
// the tiles arrive as the art loads; the view turns on once every one is in
function angLoad() {
  const gl = ANGS.gl; if (!gl || ANGS.ok) return;
  try {
    for (const T of ANGS.tex) {
      gl.activeTexture(gl.TEXTURE0 + T.unit); gl.bindTexture(gl.TEXTURE_2D_ARRAY, T.tx);
      for (let c = 0; c < S4MAP.N; c++) {
        const i = T.unit * S4MAP.N + c; if (ANGS.done[i]) continue;
        const key = T.pre + c; if (!artOk(key)) continue;
        gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, c, W, S4MAP.CH, 1, gl.RGBA, gl.UNSIGNED_BYTE, SPR[key].im);
        ANGS.done[i] = 1; ANGS.have++;
      }
    }
    if (!ANGS.faceOk && artOk('s4face')) {
      const im = SPR.s4face.im; gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, ANGS.face);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, im.naturalWidth || im.width, im.naturalHeight || im.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, im);
      gl.useProgram(ANGS.prog); gl.uniform1f(ANGS.u.uFW, im.naturalWidth || im.width); gl.uniform1f(ANGS.u.uFH, im.naturalHeight || im.height); gl.uniform1i(ANGS.u.uHasFace, 1);
      ANGS.faceOk = true;
    }
    if (gl.getError() !== gl.NO_ERROR) return angFail('texture upload');
    if (ANGS.have >= ANGS.need) ANGS.ok = true;
  } catch (e) { angFail(e && e.message || e); }
}
function angTick() { if (!s4On()) return; angInit(); if (ANGS.gl && !ANGS.ok) angLoad(); }
// draw the land, the sea and the rivers onto the screen
function angDraw(b) {
  const gl = ANGS.gl, u = ANGS.u;
  for (const T of ANGS.tex) { gl.activeTexture(gl.TEXTURE0 + T.unit); gl.bindTexture(gl.TEXTURE_2D_ARRAY, T.tx); }
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, ANGS.face);
  gl.useProgram(ANGS.prog);
  gl.uniform1f(u.uD, S4.d); gl.uniform1f(u.uT, t % 1000); gl.uniform1f(u.uBeat, b);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  ctx.drawImage(ANGS.cv, 0, 0, W, H);
  ctx.imageSmoothingEnabled = sm;
}

// what the eye sees at a screen point: walk out along the line from E as the shader does, on the gameplay grid.
// Returns the flat point and height of the first ground that reaches it, for hiding things behind the cliffs.
function angSee(x, y) {
  const dx = x - ANG.ex, dy = y - ANG.ey, R = Math.max(1, Math.hypot(dx, dy)), cx = dx / R, cy = dy / R;
  const s0 = Math.max(0.02, 1 - (104 * ANG.hs - ANG.zr) / ANG.d), s1 = 1 + ANG.zr / ANG.d;
  for (let r = s0 * R, rE = s1 * R; ; r = Math.min(r + 2, rE)) {
    const qx = ANG.ex + r * cx, qy = ANG.ey + r * cy, h = angHt(qx, qy), z = h * ANG.hs - ANG.zr;
    if (ANG.d * r / (ANG.d - z) >= R || r >= rE) return [qx, qy, h];
  }
}
// true when the ground point (x, y) at height h is in plain view
function angShows(x, y, h) {
  const [px, py] = angProj(x, y, h), [qx, qy] = angSee(px, py);
  return Math.abs(qx - x) + Math.abs(qy - y) < 7;
}

// Ground units ride the land in perspective. Each one moves and aims on the flat map as before (so the waves and the
// spots on the map still line up); after its update it is moved to where its ground shows, and whatever it fired
// this frame moves with it and turns to keep its aim on the ship.
function angGround(e, run) {
  if (!angOn() || !e.ground || e.wall || e.boss || e.part || e.type === 'valve' || (typeof vCovers === 'function' && vCovers(e.fy ?? e.y))) {
    if (e.fx !== undefined && !angOn()) { e.x = e.fx; e.y = e.fy; e.fx = e.fy = undefined; }
    run(); return;
  }
  if (e.fx !== undefined) { e.x = e.fx; e.y = e.fy; }
  const nb = eBullets.length, nh = hazards.length, np = parts.length;
  run();
  e.fx = e.x; e.fy = e.y;
  const [px, py] = angProj(e.x, e.y, angHt(e.x, e.y)), dx = px - e.x, dy = py - e.y;
  if (!dx && !dy) return;
  const turn = player ? Math.atan2(player.y - py, player.x - px) - Math.atan2(player.y - e.y, player.x - e.x) : 0;
  const cs = Math.cos(turn), sn = Math.sin(turn);
  const move = (q) => {
    q.x += dx; q.y += dy;
    if (q.vx !== undefined) { const vx = q.vx, vy = q.vy; q.vx = vx * cs - vy * sn; q.vy = vx * sn + vy * cs; }
    if (q.a !== undefined) q.a += turn;
    if (q.trail) for (const s of q.trail) { s.x += dx; s.y += dy; }
  };
  for (let i = nb; i < eBullets.length; i++) move(eBullets[i]);
  for (let i = nh; i < hazards.length; i++) move(hazards[i]);
  for (let i = np; i < parts.length; i++) { parts[i].x += dx; parts[i].y += dy; }
  e.x = px; e.y = py;
}

// a ground point at height h as it shows on screen, or null when a nearer cliff hides it
function s4Pt(x, y, h) {
  if (!angOn()) return [x, y, 1];
  if (!angShows(x, y, h)) return null;
  return angProj(x, y, h);
}
// the sea wrecks bob at sea level, so they sink in toward the ship and shrink a little
function angSeaWrecks(b) {
  const list = (S4MAP.seaWrecks || []).filter(w => artOk(w.k)); if (!list.length) return;
  const m0 = s4M(H + 160), m1 = s4M(-380);
  for (let slot = Math.floor(m0 / S4_SEAW_STEP); slot <= Math.floor(m1 / S4_SEAW_STEP); slot++) {
    const hs = hash(slot * 7 + 3); if (hs < 0.35) continue;
    const m = slot * S4_SEAW_STEP + hash(slot * 5 + 1) * S4_SEAW_STEP * 0.6, x = 40 + hash(slot * 11 + 2) * (W - 80);
    if (s4At(x, m) !== 0 || s4At(x, m + 30) !== 0 || s4At(x, m - 30) !== 0) continue;
    const at = s4Pt(x, s4Y(m), 0); if (!at) continue;
    const [px, py0, k] = at, wk = list[Math.abs(slot) % list.length], py = py0 + Math.sin(t * 0.9 + slot) * 1.2 * k;
    if (py < -60 || py > H + 60) continue;
    ctx.strokeStyle = 'rgba(190,220,130,1)';
    for (let q = 0; q < 2; q++) { const a = ((t * 0.35 + q / 2 + hs) % 1); ctx.globalAlpha = 0.35 * (1 - a); if (PIX) pxRing(px, py + 4 * k, (16 + a * 22) * k, 1); }
    ctx.globalAlpha = 1;
    const s = SPR[wk.k], w = s.w * k, hh = s.h * k;
    ctx.drawImage(s.im, Math.round((px - w / 2) * PXS) / PXS, Math.round((py - hh / 2) * PXS) / PXS, w, hh);
    for (const [lx, ly] of wk.lamps || []) { ctx.globalAlpha = 0.25 + 0.6 * b; glowDot(px + lx * k, py + ly * k, 3 * k, 'rgba(255,170,80,0.8)'); }
    ctx.globalAlpha = 1;
  }
}

// a river pouring off a sea cliff: the fall runs down the face from the river's level to the sea, foams at the foot
// and spreads a red plume out into the bile, all in the same perspective as the land
function angFalls(r, b) {
  const x = r.fx, hw = r.mhw, y0 = s4Y(r.mb); if (y0 < -420 || y0 > H + 160) return;
  const up = r.dir > 0 ? -1 : 1, k0 = angK(0);
  if (r.dir < 0 && angShows(x, y0 + 3, 0)) {
    const T = angProj(x, y0 - 1, 40), B = angProj(x, y0, 0), w = hw * T[2], fh = B[1] - T[1];
    if (fh > 1) {
      ctx.fillStyle = RIV_MID; ctx.fillRect(T[0] - w, T[1], w * 2, fh);
      for (let i = 0; i < 14; i++) {
        const lx = T[0] + (hash(i * 5 + 1) - 0.5) * w * 2.1, sp = 70 + 50 * hash(i * 3), u = ((t * sp + hash(i) * fh) % fh);
        ctx.fillStyle = i % 3 ? RIV_CELL[1] : '#ffb0a0'; ctx.globalAlpha = 0.8;
        if (PIX) pxLine(lx, T[1] + u, lx, Math.min(B[1], T[1] + u + 6), 0.7);
      }
      ctx.globalAlpha = 1;
    }
  }
  for (let k = 0; k < 4; k++) {
    const a = ((t * 0.25 + k / 4) % 1), rr = hw * (1.2 + a * 3.2), fx = x + Math.sin(k * 1.7) * 4 * a, fy = y0 + up * (rr * 0.6 + a * 26);
    const q = s4Pt(fx, fy, 0); if (!q) continue;
    ctx.globalAlpha = 0.45 * (1 - a); ctx.fillStyle = '#6a1018';
    if (PIX) pxDisc(q[0], q[1], rr * k0);
  }
  if (angShows(x, y0 + up * 2, 0)) {
    ctx.globalAlpha = 0.7; ctx.fillStyle = '#d8e8a0';
    for (let i = 0; i < 8; i++) { const fx = x + (hash(i * 9) - 0.5) * hw * 2.6, fy = y0 + up * (1 + Math.abs(Math.sin(t * 6 + i)) * 2), [px, py] = angProj(fx, fy, 0); if (PIX) pxDisc(px, py, 0.8); }
  }
  ctx.globalAlpha = 1;
}
