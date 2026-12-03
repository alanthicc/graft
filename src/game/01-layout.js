// ---------- layout ----------
let scale = 1, sx = 1, sy = 1, touchMode = false;
// Dec 3 (Pat: the game stutters on his old phone, "if you can do that and the PC won't have to suffer for it"):
// lite steps up only when frames keep coming slow (see the loop); a device that keeps up never leaves 0.
const PERF = { lite: 0, slow: 0, ema: 1 / 60 };
function layout() {
  const r = wrap.getBoundingClientRect();
  const reserve = touchMode ? 120 : 0;
  scale = Math.max(0.2, Math.min(r.width / W, (r.height - reserve) / H));
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  const cw = Math.floor(W * scale), ch = Math.floor(H * scale);
  frame.style.width = cw + 'px'; frame.style.height = ch + 'px';
  const bw = Math.max(1, Math.round(cw * dpr)), bh = Math.max(1, Math.round(ch * dpr));
  // pixel mode draws at a fixed 2 pixels per unit; the GPU pass (or the browser, without one) scales it up
  if (PIX) { cvs.width = W * PXS; cvs.height = H * PXS; if (cvs.style) cvs.style.imageRendering = 'pixelated'; }
  else { cvs.width = bw; cvs.height = bh; }
  // Dec 3: on a device that can't keep up (PERF.lite, set by the loop), the GPU pass runs at the art's own size at most
  if (GL) { const k = PERF.lite && PIX ? Math.min(1, (W * PXS) / bw) : 1, gw = Math.max(1, Math.round(bw * k)), gh = Math.max(1, Math.round(bh * k)); GL.canvas.width = gw; GL.canvas.height = gh; GL.resize(gw, gh); }
  sx = cvs.width / W; sy = cvs.height / H;
  wrap.classList.toggle('touch', touchMode);
}
window.addEventListener('resize', layout);
if (window.matchMedia && matchMedia('(pointer: coarse)').matches) { touchMode = true; touchUI.hidden = false; }
layout();

