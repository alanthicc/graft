// Short digests so an agent reads one screen instead of whole files (token saver, Dec 17).
//   node tools/agent/map.mjs            every src/game file: size in KB and its first comment line
//   node tools/agent/map.mjs files bio  only files whose name holds "bio"
//   node tools/agent/map.mjs tl TL2B    a stage timeline: time, spawn call, start of its comment
//   node tools/agent/map.mjs find name  where a function or const is defined
import fs from 'node:fs';
import path from 'node:path';
const dir = 'src/game';
const files = fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort();
const read = f => fs.readFileSync(path.join(dir, f), 'utf8');
const [cmd = 'files', arg = ''] = process.argv.slice(2);
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1) + '~' : s);
if (cmd === 'files') {
  for (const f of files) {
    if (arg && !f.includes(arg)) continue;
    const src = read(f);
    const first = (src.match(/^\s*\/\/\s*(.+)$/m) || [, ''])[1];
    const lead = first.replace(/^-+\s*|\s*-+$/g, '');
    console.log(`${f.padEnd(28)} ${(src.length / 1024).toFixed(0).padStart(4)}K  ${cut(lead, 90)}`);
  }
} else if (cmd === 'tl') {
  const re = new RegExp(`const ${arg} = \\[`);
  const f = files.find(f => re.test(read(f)));
  if (!f) { console.log('no timeline named', arg); process.exit(1); }
  const lines = read(f).split('\n');
  let i = lines.findIndex(l => re.test(l));
  console.log(`${arg} in ${f}:${i + 1}`);
  for (i++; i < lines.length && !/^\];/.test(lines[i]); i++) {
    const m = lines[i].match(/^\s*\[\s*([\d.]+)\s*,\s*(.*?)\s*\]?,?\s*(?:\/\/\s*(.*))?$/);
    if (m) console.log(`${m[1].padStart(6)}  ${cut(m[2].replace(/\s+/g, ' '), 70).padEnd(70)} ${cut(m[3] || '', 50)}`);
    else if (/^\s*\/\/\s*\d+\s*·/.test(lines[i])) console.log('  ' + cut(lines[i].trim(), 110));
  }
} else if (cmd === 'find') {
  const re = new RegExp(`^\\s*(?:async\\s+)?(?:function\\s+${arg}\\b|(?:const|let|var)\\s+${arg}\\b)`);
  for (const f of files) read(f).split('\n').forEach((l, i) => { if (re.test(l)) console.log(`${dir}/${f}:${i + 1}  ${cut(l.trim(), 100)}`); });
}
