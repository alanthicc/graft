// ---------- pixel mode: a 5x7 bitmap font ----------
// GRAFT's own pixel lettering, used for every line of text in pixel mode. Each glyph is 7 rows of 5 bits.
// Lower case is drawn as upper case. Bold (weight 700+) thickens each stroke by one font pixel to the right.
// Text gets a one-pixel dark drop shadow so it reads over the sky.
const GLYPH_SRC = {
  A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 10001 11110 10001 10001 11110', C: '01111 10000 10000 10000 10000 10000 01111',
  D: '11110 10001 10001 10001 10001 10001 11110', E: '11111 10000 10000 11110 10000 10000 11111', F: '11111 10000 10000 11110 10000 10000 10000',
  G: '01111 10000 10000 10011 10001 10001 01111', H: '10001 10001 10001 11111 10001 10001 10001', I: '11111 00100 00100 00100 00100 00100 11111',
  J: '00111 00001 00001 00001 00001 10001 01110', K: '10001 10010 10100 11000 10100 10010 10001', L: '10000 10000 10000 10000 10000 10000 11111',
  M: '10001 11011 10101 10101 10001 10001 10001', N: '10001 11001 10101 10011 10001 10001 10001', O: '01110 10001 10001 10001 10001 10001 01110',
  P: '11110 10001 10001 11110 10000 10000 10000', Q: '01110 10001 10001 10001 10101 10010 01101', R: '11110 10001 10001 11110 10100 10010 10001',
  S: '01111 10000 10000 01110 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100', U: '10001 10001 10001 10001 10001 10001 01110',
  V: '10001 10001 10001 10001 10001 01010 00100', W: '10001 10001 10001 10101 10101 10101 01010', X: '10001 10001 01010 00100 01010 10001 10001',
  Y: '10001 10001 01010 00100 00100 00100 00100', Z: '11111 00001 00010 00100 01000 10000 11111',
  0: '01110 10011 10101 10101 10101 11001 01110', 1: '00100 01100 00100 00100 00100 00100 01110', 2: '01110 10001 00001 00110 01000 10000 11111',
  3: '11110 00001 00001 01110 00001 00001 11110', 4: '00010 00110 01010 10010 11111 00010 00010', 5: '11111 10000 11110 00001 00001 10001 01110',
  6: '00110 01000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 01000 01000 01000', 8: '01110 10001 10001 01110 10001 10001 01110',
  9: '01110 10001 10001 01111 00001 00010 01100',
  '.': '00000 00000 00000 00000 00000 01100 01100', ',': '00000 00000 00000 00000 01100 00100 01000', ':': '00000 01100 01100 00000 01100 01100 00000',
  '!': '00100 00100 00100 00100 00100 00000 00100', '?': '01110 10001 00001 00110 00100 00000 00100', "'": '00100 00100 01000 00000 00000 00000 00000',
  '"': '01010 01010 00000 00000 00000 00000 00000', '-': '00000 00000 00000 11111 00000 00000 00000', '+': '00000 00100 00100 11111 00100 00100 00000',
  '/': '00001 00010 00010 00100 01000 01000 10000', '(': '00010 00100 01000 01000 01000 00100 00010', ')': '01000 00100 00010 00010 00010 00100 01000',
  '%': '11001 11010 00010 00100 01000 01011 10011', '#': '01010 11111 01010 01010 01010 11111 01010', '&': '01100 10010 10100 01000 10101 10010 01101',
  '*': '00000 10101 01110 11111 01110 10101 00000', '<': '00010 00100 01000 10000 01000 00100 00010', '>': '01000 00100 00010 00001 00010 00100 01000',
  '=': '00000 00000 11111 00000 11111 00000 00000', '_': '00000 00000 00000 00000 00000 00000 11111', '[': '01110 01000 01000 01000 01000 01000 01110',
  ']': '01110 00010 00010 00010 00010 00010 01110', '·': '00000 00000 00000 01100 01100 00000 00000', '×': '00000 10001 01010 00100 01010 10001 00000',
};
// each glyph as horizontal runs [row, x0, len], so a line of text is a handful of fillRects per letter
const GLYPHS = {};
for (const k in GLYPH_SRC) {
  const runs = []; GLYPH_SRC[k].split(' ').forEach((row, r) => { let x = 0; while (x < 5) { if (row[x] === '1') { let e = x; while (e < 5 && row[e] === '1') e++; runs.push([r, x, e - x]); x = e; } else x++; } });
  GLYPHS[k] = runs;
}
const fontPx = (size) => Math.max(1, Math.round(size * 0.74 * PXS / 7));   // screen pixels per font pixel
function pixTextWidth(s, size, bold) { const f = fontPx(size); return (String(s).length * 6 - 1 + (bold ? 1 : 0)) * f / PXS; }
function pixText(s, x, y, size, color, align, bold) {
  s = String(s).toUpperCase();
  const f = fontPx(size), u = f / PXS, w = pixTextWidth(s, size, bold);
  let x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  // land on the pixel grid (the current transform is the game's, scaled by sx and maybe shaken by whole pixels)
  x0 = Math.round(x0 * PXS) / PXS; const y0 = Math.round(y * PXS) / PXS - 7 * u;
  if (pixTextBaked(s, x0, y0, f, u, color, bold)) return;
  for (const pass of [0, 1]) {
    ctx.fillStyle = pass ? color : 'rgba(6,8,14,0.75)';
    const ox = pass ? 0 : u, oy = pass ? 0 : u;
    for (let i = 0; i < s.length; i++) {
      const g = GLYPHS[s[i]]; if (!g) continue;
      const gx = x0 + i * 6 * u + ox;
      for (const [r, c, n] of g) ctx.fillRect(gx + c * u, y0 + r * u + oy, (n + (bold ? 1 : 0)) * u, u);
    }
  }
}

// Dec 3 (phone speed): each letter used to be a handful of fillRects twice over (shadow, then colour), so the HUD
// alone sent hundreds a frame. Now each letter is baked once per size, colour and weight (shadow and colour as two
// stamps, in the same order as before) and drawn with drawImage on the same whole pixels. Only for the game's own
// unrotated pixel scale and a plain colour; anything else draws as before.
const GLYPH_C = new Map();
function pixTextBaked(s, x0, y0, f, u, color, bold) {
  const m = ctx.getTransform && ctx.getTransform();
  if (!m || m.a === undefined || m.b !== 0 || m.c !== 0 || Math.abs(m.a - PXS) > 1e-9 || Math.abs(m.d - PXS) > 1e-9) return false;
  const sc = solidCol(color); if (!sc) return false;
  const dx0 = Math.round(m.a * x0 + m.e), dy0 = Math.round(m.d * y0 + m.f), gw = (5 + (bold ? 1 : 0)) * f, gh = 7 * f;
  const glyph = (ch, col) => spriteCache(GLYPH_C, ch + '|' + f + '|' + (bold ? 1 : 0) + '|' + col, gw, gh, g => { g.fillStyle = col; for (const [r, c, n] of GLYPHS[ch]) g.fillRect(c * f, r * f, (n + (bold ? 1 : 0)) * f, f); });
  for (let i = 0; i < s.length; i++) if (GLYPHS[s[i]] && !glyph(s[i], sc[0])) return false;
  const a0 = ctx.globalAlpha;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (const pass of [0, 1]) {
    ctx.globalAlpha = a0 * (pass ? sc[1] : 0.75);
    for (let i = 0; i < s.length; i++) {
      if (!GLYPHS[s[i]]) continue;
      const c = glyph(s[i], pass ? sc[0] : 'rgb(6,8,14)'); if (!c) continue;
      ctx.drawImage(c, dx0 + i * 6 * f + (pass ? 0 : f), dy0 + (pass ? 0 : f));
    }
  }
  ctx.restore(); ctx.globalAlpha = a0;
  return true;
}
