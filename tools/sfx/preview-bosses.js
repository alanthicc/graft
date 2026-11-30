// renders every boss's roar, cue and break-apart to WAV for listening: node tools/sfx/preview-bosses.js OUTDIR
const fs = require('fs'), vm = require('vm'), path = require('path');
const root = path.join(__dirname, '..', '..'), out = process.argv[2] || '.';
// (renders the break-apart then the critical whine back to back, as they play in a staged death)
const ctx = { Math, Float32Array, Int8Array, console, W: 360, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), setTimeout, BANK: {}, enemies: [] };
vm.createContext(ctx);
const bank = fs.readFileSync(path.join(root, 'src/game/03a-sfx-bank.js'), 'utf8');
const pick = (src, name) => { const i = src.indexOf('function ' + name + '('); let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && !--d) break; } return src.slice(i, j + 1); };
vm.runInContext(['mulberry', 'svf', 'wobble'].map(n => pick(bank, n)).join('\n') + '\n' + fs.readFileSync(path.join(root, 'src/game/03c-boss-voice.js'), 'utf8') + '\nthis.BV = { BOSS_VOICE, renderBossRoar, renderBossCue, renderBossBreak, renderBossCrit };', ctx);
const sr = 44100;
function wav(file, chunks) {
  const n = chunks.reduce((s, c) => s + c[0].length, 0), b = Buffer.alloc(44 + n * 4); let o = 44;
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  for (const [l, r] of chunks) for (let i = 0; i < l.length; i++) { b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, l[i])) * 32000), o); b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, r[i])) * 32000), o + 2); o += 4; }
  fs.writeFileSync(file, b);
}
const gap = (s) => [new Float32Array(Math.floor(s * sr)), new Float32Array(Math.floor(s * sr))];
const reel = [];
const only = process.argv[3] ? process.argv[3].split(',') : Object.keys(ctx.BV.BOSS_VOICE);
for (const name of only) {
  const r = ctx.BV.renderBossRoar(name, sr), c = ctx.BV.renderBossCue(name, sr), k = ctx.BV.renderBossBreak(name, sr), q = ctx.BV.renderBossCrit(name, sr);
  const set = [r, gap(0.8), c, gap(0.8), k, q];
  wav(path.join(out, 'boss-' + name + '.wav'), set);
  reel.push(...set, gap(1.5));
  console.log(name, 'ok');
}
if (only.length > 1) wav(path.join(out, 'boss-all.wav'), reel);
