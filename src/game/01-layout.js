// ---------- layout ----------
let scale = 1, sx = 1, sy = 1, touchMode = false;
function layout() {
  const r = wrap.getBoundingClientRect();
  const reserve = touchMode ? 120 : 0;
  scale = Math.max(0.2, Math.min(r.width / W, (r.height - reserve) / H));
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  const cw = Math.floor(W * scale), ch = Math.floor(H * scale);
  frame.style.width = cw + 'px'; frame.style.height = ch + 'px';
  cvs.width = Math.max(1, Math.round(cw * dpr)); cvs.height = Math.max(1, Math.round(ch * dpr));
  if (GL) { GL.canvas.width = cvs.width; GL.canvas.height = cvs.height; GL.resize(cvs.width, cvs.height); }
  sx = cvs.width / W; sy = cvs.height / H;
  wrap.classList.toggle('touch', touchMode);
}
window.addEventListener('resize', layout);
if (window.matchMedia && matchMedia('(pointer: coarse)').matches) { touchMode = true; touchUI.hidden = false; }
layout();

