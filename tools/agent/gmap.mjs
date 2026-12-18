// Short digests of the Godot project (godot/), so an agent reads one screen instead of whole .gd files
// (token saver, the Godot twin of map.mjs; Dec 18). Run from the repo root.
//   node tools/agent/gmap.mjs                 every .gd file: lines, KB and its first comment line
//   node tools/agent/gmap.mjs files family    only files whose path holds "family"
//   node tools/agent/gmap.mjs outline stage   one file's sections, consts, funcs and fields with line numbers
//   node tools/agent/gmap.mjs find shell      where a func, const, var or class field is defined
//   node tools/agent/gmap.mjs tl [from] [to]  the High Orbit timeline (data/timeline.json): time, gate, section, spawns
//   node tools/agent/gmap.mjs art bio_os      art keys in art/manifest.json holding the text, with their sizes
import fs from 'node:fs';
import path from 'node:path';
const root = 'godot';
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e =>
  e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.gd') ? [path.join(d, e.name)] : []);
const files = walk(path.join(root, 'scripts')).sort();
const read = f => fs.readFileSync(f, 'utf8');
const rel = f => path.relative(root, f);
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1) + '~' : s);
const [cmd = 'files', a1 = '', a2 = ''] = process.argv.slice(2);
const pick = name => files.find(f => rel(f) === name) || files.find(f => path.basename(f, '.gd') === name) ||
  files.find(f => rel(f).includes(name));

if (cmd === 'files') {
  for (const f of files) {
    if (a1 && !rel(f).includes(a1)) continue;
    const src = read(f), lead = (src.match(/^#\s*(.+)$/m) || [, ''])[1];
    console.log(`${rel(f).padEnd(34)} ${String(src.split('\n').length).padStart(5)} ln ${(src.length / 1024).toFixed(0).padStart(3)}K  ${cut(lead, 80)}`);
  }
} else if (cmd === 'outline') {
  const f = pick(a1);
  if (!f) { console.log('no file like', a1); process.exit(1); }
  console.log(rel(f));
  read(f).split('\n').forEach((l, i) => {
    const n = String(i + 1).padStart(5);
    let m;
    if ((m = l.match(/^#\s*-{4,}\s*(.+?)\s*$/))) console.log(`${n}  == ${m[1]}`);
    else if ((m = l.match(/^(?:static\s+)?func\s+(\w+)\s*\(([^)]*)\)/))) console.log(`${n}  func ${m[1]}(${cut(m[2].replace(/\s+/g, ' '), 60)})`);
    else if ((m = l.match(/^const\s+(\w+)/))) console.log(`${n}  const ${m[1]}`);
    else if ((m = l.match(/^class\s+(\w+)/))) console.log(`${n}  class ${m[1]}`);
  });
} else if (cmd === 'find') {
  const re = new RegExp(`^\\s*(?:static\\s+)?(?:func|const|var|class|signal|enum)\\s+${a1}\\b`);
  for (const f of files) read(f).split('\n').forEach((l, i) => {
    if (re.test(l)) console.log(`${rel(f)}:${i + 1}  ${cut(l.trim(), 100)}`);
  });
} else if (cmd === 'tl') {
  const T = JSON.parse(fs.readFileSync(path.join(root, 'data/timeline.json'), 'utf8'));
  const from = a1 === '' ? -1 : +a1, to = a2 === '' ? 1e9 : +a2;
  console.log(`${T.name}: ${T.events.length} events; gate letters ${Object.keys(T.gates).filter(k => k.length === 1).join(' ')} (meanings: data/timeline.json "gates")`);
  for (const e of T.events) {
    if (e.t < from || e.t > to) continue;
    const sp = e.spawns.map(s => (s.dt ? `+${s.dt} ` : '') + s.fn + '(' + cut(JSON.stringify(s.args).slice(1, -1), 40) + ')').join('; ');
    console.log(`${String(e.t).padStart(6)} ${(e.gate || '').padEnd(2)} ${cut(e.section || '', 19).padEnd(19)} ${cut(sp, 80)}`);
  }
} else if (cmd === 'art') {
  const M = JSON.parse(fs.readFileSync(path.join(root, 'art/manifest.json'), 'utf8'));
  const ks = Object.keys(M).filter(k => k.includes(a1)).sort();
  for (const k of ks.slice(0, 80)) console.log(`${k.padEnd(24)} ${M[k].w}x${M[k].h}`);
  if (ks.length > 80) console.log(`... ${ks.length - 80} more`);
} else console.log('commands: files, outline, find, tl, art');
