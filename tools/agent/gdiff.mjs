#!/usr/bin/env node
// gdiff: one-screen diff digest for a push review or commit post (#16).
// Usage: node tools/agent/gdiff.mjs [ref]   (default HEAD~1; compares ref..HEAD)
// Prints: commits, files with +/-, GDScript funcs touched, risk flags
// (shared runtime, timeline, art, rules), and a paste-ready one-liner.
// Textual, like grefs: candidates for review, not compiler truth.
import { execFileSync } from 'node:child_process';

const ref = process.argv[2] || 'HEAD~1';
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 64 << 20 });
let range;
try { git('rev-parse', '--verify', ref); range = `${ref}..HEAD`; }
catch { console.error(`gdiff: unknown ref ${ref}`); process.exit(1); }

const commits = git('log', '--oneline', range).trim().split('\n').filter(Boolean);
const numstat = git('diff', '--numstat', range).trim().split('\n').filter(Boolean)
  .map(l => { const [add, del, file] = l.split('\t'); return { add, del, file }; });
const diff = git('diff', '-U0', range);

const funcs = new Map(); // file -> Set(func)
let cur = '';
for (const line of diff.split('\n')) {
  if (line.startsWith('+++ b/')) cur = line.slice(6);
  const hunk = line.match(/^@@ .* @@\s*(.*)$/);
  if (hunk && /\.(gd|py|js|mjs)$/.test(cur)) {
    const f = hunk[1].match(/(?:func|def|function)\s+([A-Za-z_][\w]*)/);
    if (f) { if (!funcs.has(cur)) funcs.set(cur, new Set()); funcs.get(cur).add(f[1]); }
  }
  const def = line.match(/^[+-]\s*(?:static\s+|async\s+)?(?:func|def|function)\s+([A-Za-z_][\w]*)/);
  if (def && /\.(gd|py|js|mjs)$/.test(cur)) {
    if (!funcs.has(cur)) funcs.set(cur, new Set()); funcs.get(cur).add(def[1]);
  }
}

const flags = [];
const touched = numstat.map(n => n.file);
if (touched.some(f => /godot\/scripts\/(game|stage|bg)\.gd$/.test(f))) flags.push('SHARED-RUNTIME (claim #12)');
if (touched.some(f => f.includes('timeline'))) flags.push('TIMELINE');
if (touched.some(f => /\.(png|mp3|wav|ogg)$/.test(f))) flags.push('BINARY-ART/AUDIO');
if (touched.some(f => f === 'AGENTS.md')) flags.push('AGENTS-MAP');
if (touched.some(f => f.includes('tools/agent/'))) flags.push('AGENT-TOOLS');

const totAdd = numstat.reduce((s, n) => s + (+n.add || 0), 0);
const totDel = numstat.reduce((s, n) => s + (+n.del || 0), 0);
console.log(`${range}: ${commits.length} commit(s), ${numstat.length} file(s), +${totAdd}/-${totDel}${flags.length ? '  [' + flags.join(' ') + ']' : ''}`);
for (const c of commits) console.log('  ' + c);
const assets = numstat.filter(n => n.add === '-' || n.file.endsWith('.import'));
const text = numstat.filter(n => n.add !== '-' && !n.file.endsWith('.import'));
const byDir = {};
for (const n of assets) { const d = n.file.split('/').slice(0, -1).join('/') || '.'; byDir[d] = (byDir[d] || 0) + 1; }
for (const [d, c] of Object.entries(byDir)) console.log(`  ${d}/  ${c} binary file(s)`);
for (const n of text.slice(0, 25)) {
  const f = funcs.get(n.file);
  console.log(`  ${n.file} +${n.add}/-${n.del}${f ? '  funcs: ' + [...f].slice(0, 12).join(' ') + (f.size > 12 ? ` +${f.size - 12} more` : '') : ''}`);
}
if (text.length > 25) console.log(`  +${text.length - 25} more text file(s)`);
const top = text.slice().sort((a, b) => (+b.add + +b.del) - (+a.add + +a.del)).slice(0, 3)
  .map(n => n.file.split('/').pop()).join(', ');
console.log(`one-liner: ${commits.length} commit(s), ${numstat.length} files (+${totAdd}/-${totDel}), mainly ${top}${flags.length ? '; flags: ' + flags.join(', ') : ''}.`);
