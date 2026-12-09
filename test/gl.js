// Runs the game with a mock WebGL2 context: checks the GPU pass sets up, swaps canvases,
// draws every frame with finite uniforms, and that every uniform it sets exists in its shader.
const fs = require('fs'), vm = require('vm');
const html = fs.readFileSync(process.argv[2], 'utf8');
const js = html.match(/<script>([\s\S]*)<\/script>/)[1];
const noop = () => {};
const grad = { addColorStop: noop };
const ctx2d = new Proxy({}, { get(o, k) { if (k in o) return o[k]; if (/^create/.test(k)) return () => grad; if (k === 'getTransform') return () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }); return (...a) => { for (const v of a) if (typeof v === 'number' && !isFinite(v)) throw new Error('non-finite arg to ' + k); }; }, set(o, k, v) { o[k] = v; return true; } });
const shaders = new Map(), progs = new Map(); let draws = 0, texUploads = 0; const errors = [];
class WebGL2RenderingContext {}
const gl = Object.assign(new WebGL2RenderingContext(), {
  VERTEX_SHADER: 1, FRAGMENT_SHADER: 2, COMPILE_STATUS: 3, LINK_STATUS: 4, TEXTURE_2D: 5, FRAMEBUFFER: 6, ARRAY_BUFFER: 7, STATIC_DRAW: 8, FLOAT: 9, TRIANGLES: 10,
  TEXTURE0: 100, TEXTURE1: 101, TEXTURE2: 102, RGBA8: 11, RGBA: 12, UNSIGNED_BYTE: 13, LINEAR: 14, CLAMP_TO_EDGE: 15, TEXTURE_MIN_FILTER: 16, TEXTURE_MAG_FILTER: 17, TEXTURE_WRAP_S: 18, TEXTURE_WRAP_T: 19, COLOR_ATTACHMENT0: 20, UNPACK_FLIP_Y_WEBGL: 21,
  createShader: (type) => { const s = { type }; return s; }, shaderSource: (s, src) => (s.src = src), compileShader: noop, getShaderParameter: () => true, getShaderInfoLog: () => '',
  createProgram: () => ({ sh: [] }), attachShader: (p, s) => p.sh.push(s), bindAttribLocation: noop, linkProgram: noop, getProgramParameter: () => true, getProgramInfoLog: () => '',
  getUniformLocation: (p, name) => { const fsrc = p.sh.find(s => s.type === 2).src; if (!new RegExp('uniform[^;]*\\b' + name + '\\b').test(fsrc)) errors.push('uniform ' + name + ' not in shader'); return { name }; },
  useProgram: noop, bindFramebuffer: noop, viewport: (...a) => a.forEach(v => { if (!(v > 0) && v !== 0) errors.push('bad viewport'); }), activeTexture: noop, bindTexture: noop, drawArrays: () => draws++,
  uniform1i: noop, uniform1f: (l, v) => { if (!isFinite(v)) errors.push('non-finite ' + l.name); }, uniform2f: (l, a, b) => { if (!isFinite(a) || !isFinite(b)) errors.push('non-finite ' + l.name); },
  uniform4fv: (l, arr) => { for (const v of arr) if (!isFinite(v)) errors.push('non-finite ' + l.name); },
  createVertexArray: () => ({}), bindVertexArray: noop, createBuffer: () => ({}), bindBuffer: noop, bufferData: noop, enableVertexAttribArray: noop, vertexAttribPointer: noop,
  createTexture: () => ({}), texParameteri: noop, texImage2D: (...a) => { if (a.length === 6) texUploads++; }, pixelStorei: noop, createFramebuffer: () => ({}), framebufferTexture2D: noop, deleteTexture: noop, deleteFramebuffer: noop,
});
let swapped = 0;
function el(tag) { const e = { tag, style: {}, hidden: false, textContent: '', classList: { toggle: noop, add: noop, remove: noop }, addEventListener: noop, setAttribute: noop, getAttribute: () => 'GRAFT', setPointerCapture: noop, blur: noop, replaceWith: () => swapped++,
  getContext: (k) => k === 'webgl2' ? gl : ctx2d, getBoundingClientRect: () => ({ width: 400, height: 720, top: 0, left: 0 }), width: 0, height: 0 }; return e; }
const els = {}, listeners = {};
const win = { devicePixelRatio: 2, addEventListener: (t, f) => (listeners[t] = listeners[t] || []).push(f), matchMedia: () => ({ matches: false }) };
// a stand-in Image that 'loads' at once, so the sprite path is drawn too
class Image { set src(v) { this._s = v; this.naturalWidth = this.width = 64; this.naturalHeight = this.height = 64; if (this.onload) this.onload(); } get src() { return this._s; } }
const sandbox = { window: win, WebGL2RenderingContext, location: { search: '' }, document: { getElementById: id => (els[id] = els[id] || el('canvas')), createElement: el, addEventListener: noop, fonts: { load: () => Promise.resolve() }, hidden: false },
  localStorage: { getItem: (k) => (k === 'graft.story' ? '0' : k === 'graft.lesson' ? '1' : null), setItem: noop }, performance: { now: () => Date.now() }, requestAnimationFrame: noop, matchMedia: win.matchMedia, Image, console, Math, Object, Array, String, parseInt, Promise, Float32Array, Map, RegExp };
win.window = win; vm.createContext(sandbox);
vm.runInContext(js.replace(/window\.__graft = \{/, 'globalThis.__graft = { GL, loop, wave,'), sandbox);
const g = sandbox.__graft;
console.log('GL active', !!g.GL, 'canvas swapped', swapped);
let now = 0; for (let i = 0; i < 30; i++) { now += 16.7; g.loop(now); }
g.startGame(); for (let i = 0; i < 600; i++) { now += 16.7; if (i % 50 === 0) g.wave(180, 300, 1.2, 0.6); g.loop(now); }
console.log('frames drawn', texUploads, 'draw calls', draws, 'errors', errors.length, [...new Set(errors)].slice(0, 5));
