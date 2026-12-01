// renders the Stage 2 regulars' sounds to WAV: node tools/sfx/preview-enemies.js OUTDIR
const fs = require('fs'), vm = require('vm'), path = require('path');
const root = path.join(__dirname, '..', '..'), out = process.argv[2] || '.';
const ctx = { Math, Float32Array, console };
vm.createContext(ctx);
const pick = (src, name) => { const i = src.indexOf('function ' + name + '('); let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && !--d) break; } return src.slice(i, j + 1); };
const bank = fs.readFileSync(path.join(root, 'src/game/03a-sfx-bank.js'), 'utf8');
const bv = fs.readFileSync(path.join(root, 'src/game/03c-boss-voice.js'), 'utf8');
const bvLines = bv.split('\n').filter(l => /^const bv(F|Env) =/.test(l)).join('\n');
vm.runInContext(['mulberry', 'svf', 'wobble'].map(n => pick(bank, n)).join('\n') + '\n' + ['bvOsc', 'bvNoise', 'bvAdd', 'bvHit'].map(n => pick(bv, n)).join('\n') + '\n' + bvLines + '\n' +
  fs.readFileSync(path.join(root, 'src/game/03d-enemy-voice.js'), 'utf8') + '\nthis.EV = ENEMY_VOICE; this.st = evStereo;', ctx);
const sr = 44100;
function wav(file, chunks) {
  const n = chunks.reduce((s, c) => s + c[0].length, 0), b = Buffer.alloc(44 + n * 4); let o = 44;
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  for (const [l, r] of chunks) for (let i = 0; i < l.length; i++) { b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, l[i])) * 32000), o); b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, r[i])) * 32000), o + 2); o += 4; }
  fs.writeFileSync(file, b);
}
const gap = (s) => [new Float32Array(Math.floor(s * sr)), new Float32Array(Math.floor(s * sr))];
const S = (k) => ctx.st(ctx.EV[k](sr), 0);
const sets = {
  mite: [S('miteDie'), gap(0.25), S('miteDie'), gap(0.08), S('miteDie'), gap(0.05), S('miteDie')],
  leech: [S('leechLatch'), gap(0.7), S('leechRing'), gap(0.7), S('leechDie')],
  lamprey: [S('lampreyRib'), gap(0), S('lampreyRib'), gap(0), S('lampreyRib'), gap(0.6), S('lampreyDie')],
  nautilus: [S('nautSpin'), gap(0.7), S('nautWell'), gap(0.3), S('nautGulp'), gap(0.15), S('nautGulp'), gap(0.6), S('nautDie')],
};
for (const [k, v] of Object.entries(sets)) { wav(path.join(out, 'enemy-' + k + '.wav'), v); console.log(k, 'ok'); }
