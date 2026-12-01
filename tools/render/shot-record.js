// usage: node tools/render/shot-record.js dist/graft.html "$(cat tools/render/shot-scene.js)" ops.json && python3 tools/render/shot-paint.py ops.json shot.png 720 1280
// record canvas calls (with full transforms) while drawing chosen enemies, for rast.py to paint
const fs = require('fs'), vm = require('vm');
const html = fs.readFileSync(process.argv[2], 'utf8'), js = html.match(/<script>([\s\S]*)<\/script>/)[1];
const noop = () => {}, ops = [], srcs = [];
function mkctx(main) {
  let m = [1, 0, 0, 1, 0, 0]; const st = []; let path = [];
  const S = { fillStyle: '#000', globalAlpha: 1, globalCompositeOperation: 'source-over', lineWidth: 1, strokeStyle: '#000' };
  const mul = (n) => { const [a, b, c, d, e, f] = m; m = [a * n[0] + c * n[1], b * n[0] + d * n[1], a * n[2] + c * n[3], b * n[2] + d * n[3], a * n[4] + c * n[5] + e, b * n[4] + d * n[5] + f]; };
  const o = Object.assign(S, {
    save() { st.push([m.slice(), S.fillStyle, S.globalAlpha, S.globalCompositeOperation]); },
    restore() { const s = st.pop(); if (s) [m, S.fillStyle, S.globalAlpha, S.globalCompositeOperation] = s; },
    translate(x, y) { mul([1, 0, 0, 1, x, y]); }, rotate(r) { const c = Math.cos(r), s = Math.sin(r); mul([c, s, -s, c, 0, 0]); },
    scale(x, y) { mul([x, 0, 0, y, 0, 0]); }, transform(...a) { mul(a); }, setTransform(...a) { m = a.length === 6 ? a : [1, 0, 0, 1, 0, 0]; },
    getTransform() { return { a: m[0], b: m[1], c: m[2], d: m[3], e: m[4], f: m[5] }; },
    fillRect(x, y, w, h) { if (main && typeof S.fillStyle === 'string') ops.push(['r', m, x, y, w, h, S.fillStyle, S.globalAlpha, S.globalCompositeOperation]); },
    drawImage(im, x, y, w, h, ...rest) { if (!main) return; const src = im._tintOf || im; if (src._id === undefined) return; let cut = null; if (rest.length === 4) { cut = [x, y, w, h]; [x, y, w, h] = rest; } const op = ['i', m, src._id, x, y, w ?? im.width, h ?? im.height, S.globalAlpha, S.globalCompositeOperation, im._tint || null]; if (cut) op.push(cut); ops.push(op); },
    beginPath() { path = []; },
    arc(x, y, r) { path.push([m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5], r * Math.hypot(m[0], m[1])]); },
    fill() { if (main && path.length && typeof S.fillStyle === 'string') ops.push(['c', path.slice(), S.fillStyle, S.globalAlpha, S.globalCompositeOperation]); },
    createRadialGradient: () => ({ addColorStop: noop }), createLinearGradient: () => ({ addColorStop: noop }),
    getImageData: () => ({ data: new Uint8ClampedArray(4) }), putImageData: noop, measureText: () => ({ width: 5 }),
  });
  return new Proxy(o, { get(t, k) { if (k in t) return t[k]; return noop; }, set(t, k, v) { t[k] = v; return true; } });
}
const main = mkctx(true);
function el(isMain) { return { style: {}, classList: { toggle: noop, add: noop, remove: noop }, addEventListener: noop, setAttribute: noop, getContext: () => isMain ? main : mkctx(false), getBoundingClientRect: () => ({ width: 360, height: 640 }), width: 0, height: 0 }; }
class Image { set src(v) { this._s = v; this._id = srcs.length; srcs.push(v); let w = 64, h = 64; try { const m = /^data:image\/png;base64,(.{0,40})/.exec(v); if (m) { const b = Buffer.from(m[1], 'base64'); if (b.length >= 24) { w = b.readUInt32BE(16); h = b.readUInt32BE(20); } } } catch (e) {} this.width = this.naturalWidth = w; this.height = this.naturalHeight = h; if (this.onload) this.onload(); } get src() { return this._s; } }
const els = {};
const win = { devicePixelRatio: 1, addEventListener: noop, matchMedia: () => ({ matches: false }) };
const sb = { window: win, document: { getElementById: id => (els[id] = els[id] || el(true)), createElement: () => el(false), addEventListener: noop, fonts: { load: () => Promise.resolve() }, hidden: false },
  localStorage: { getItem: () => null, setItem: noop }, performance: { now: () => Date.now() }, requestAnimationFrame: noop, matchMedia: win.matchMedia, Image, console, Math, Object, Array, String, parseInt, Promise };
win.window = sb.window; vm.createContext(sb);
const k = js.lastIndexOf('})();');
vm.runInContext(js.slice(0, k) + '\nglobalThis.__scene = () => {' + process.argv[3] + '};\n' + js.slice(k), sb);
ops.length = 0;
sb.__scene();
fs.writeFileSync(process.argv[4], JSON.stringify({ ops, srcs }));
console.log('ops', ops.length);
