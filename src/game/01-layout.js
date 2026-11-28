// ---------- layout ----------
let scale = 1, sx = 1, sy = 1, touchMode = false;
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
  if (GL) { GL.canvas.width = bw; GL.canvas.height = bh; GL.resize(bw, bh); }
  sx = cvs.width / W; sy = cvs.height / H;
  wrap.classList.toggle('touch', touchMode);
}
window.addEventListener('resize', layout);
if (window.matchMedia && matchMedia('(pointer: coarse)').matches) { touchMode = true; touchUI.hidden = false; }
layout();

