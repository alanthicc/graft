// GDScript reference graph for godot/scripts, so an agent asks "who calls X / what
// breaks if I change X" in one small output instead of grepping and reading whole
// .gd files (game.gd + weapons.gd alone are ~280KB). Companion to gmap.mjs
// (files/outline/find/tl/art); this adds the edges gmap lacks. Dec 21, after the
// SpannerCG look (#16): same idea, GDScript-shaped, no server, no stale index --
// it re-parses the current files on each run, with no persistent index.
// Use --lab to scan Foundry Python and GDScript instead of Godot production.
// Run from the repo root.
//   node tools/agent/grefs.mjs refs <name>     definition + every use, grouped by file/func
//   node tools/agent/grefs.mjs callers <func>  only call sites of a function
//   node tools/agent/grefs.mjs callees <func>  what a function body calls (known funcs only)
//   node tools/agent/grefs.mjs impact <name>   one-screen blast radius: defs, callers, files
//   node tools/agent/grefs.mjs signals         signal defs, emits and connects
// Name matching is textual (GDScript is duck-typed; obj.foo() and foo() both count,
// string dispatch call("foo")/Callable counts too). Treat hits as candidates to
// verify, not compiler truth -- same honesty rule as gmap. In Python, multiline
// signatures/docstrings and nested functions can make enclosing scopes approximate.
import fs from 'node:fs';
import path from 'node:path';
const scope = process.argv.includes('--lab') ? 'laboratory' : 'godot';
const root = scope;
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e =>
  e.isDirectory() ? walk(path.join(d, e.name)) : (scope === 'laboratory' ? /\.(gd|py)$/.test(e.name) : e.name.endsWith('.gd')) ? [path.join(d, e.name)] : []);
const folder = scope === 'laboratory' ? root : path.join(root, 'scripts');
if (!fs.existsSync(folder)) { console.error(`No ${folder} directory; use --lab on the Foundry branch.`); process.exit(1); }
const files = walk(folder).sort();
const rel = f => f.replaceAll('\\', '/');
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1) + '~' : s);

// Strip comments and string contents (keep the quotes) so prose never matches.
const strip = l => l.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '""').replace(/#.*$/, '');

// Parse each file into symbols and per-line enclosing func.
const docs = files.map(f => {
  const lines = fs.readFileSync(f, 'utf8').split('\n');
  const clean = lines.map(strip);
  const funcs = []; // {name, line, end}
  clean.forEach((l, i) => {
    const m = l.match(/^(\s*)(?:static\s+)?(?:func|def)\s+(\w+)\s*\(/);
    if (m) funcs.push({ name: m[2], line: i + 1, indent: m[1].length, end: lines.length });
  });
  funcs.forEach((fn, k) => {
    for (let i = fn.line; i < lines.length; i++) {
      const l = clean[i];
      if (l.trim() && (l.match(/^\s*/)[0].length <= fn.indent) && i + 1 > fn.line) { fn.end = i; break; }
    }
    if (k + 1 < funcs.length) fn.end = Math.min(fn.end, funcs[k + 1].line - 1);
  });
  const enclosing = n => { // 1-based line -> func name or '(top)'
    let best = '(top)';
    for (const fn of funcs) if (n >= fn.line && n <= fn.end) best = fn.name;
    return best;
  };
  return { f, lines, clean, funcs, enclosing };
});
const allFuncs = new Set(docs.flatMap(d => d.funcs.map(x => x.name)));
const defsOf = name => {
  const re = new RegExp(`^\\s*(?:static\\s+)?(?:func|def|const|var|class|signal|enum|class_name)\\s+${name}\\b`);
  const out = [];
  for (const d of docs) d.clean.forEach((l, i) => {
    if (re.test(l)) out.push(`${rel(d.f)}:${i + 1}  ${cut(d.lines[i].trim(), 90)}`);
  });
  return out;
};
// Uses: name(, .name(, name as bare word (const/var/signal), "name" string dispatch.
const usesOf = (name, callsOnly = false) => {
  const call = new RegExp(`(?:^|[^\\w.])${name}\\s*\\(|\\.${name}\\s*\\(`);
  const bare = new RegExp(`\\b${name}\\b`);
  const strd = new RegExp(`["']${name}["']`);
  const defRe = new RegExp(`^\\s*(?:static\\s+)?(?:func|def|const|var|class|signal|enum|class_name)\\s+${name}\\b`);
  const out = [];
  for (const d of docs) d.lines.forEach((raw, i) => {
    const l = d.clean[i];
    if (defRe.test(l)) return;
    const isCall = call.test(l) || (l.trim() && strd.test(raw) && /\b(?:call|Callable|call_deferred|callv)\s*\(/.test(l));
    if (callsOnly ? !isCall : !(isCall || bare.test(l))) return;
    out.push({ at: `${rel(d.f)}:${i + 1}`, fn: d.enclosing(i + 1), text: cut(raw.trim(), 90), call: isCall });
  });
  return out;
};
const group = uses => {
  const by = new Map();
  for (const u of uses) {
    const k = u.at.split(':')[0];
    if (!by.has(k)) by.set(k, []);
    by.get(k).push(u);
  }
  for (const [file, us] of by) {
    console.log(`${file} (${us.length})`);
    for (const u of us) console.log(`  ${u.at.split(':')[1].padStart(5)} in ${u.fn}  ${u.text}`);
  }
};
const [cmd = 'help', a1 = ''] = process.argv.slice(2).filter(arg => arg !== '--lab');
if (['refs', 'callers', 'callees', 'impact'].includes(cmd) && !/^\w+$/.test(a1)) { console.error('Provide a symbol name.'); process.exit(1); }
if (cmd === 'refs' || cmd === 'callers') {
  const defs = defsOf(a1), uses = usesOf(a1, cmd === 'callers');
  console.log(`defs (${defs.length}):`); defs.forEach(d => console.log('  ' + d));
  console.log(`${cmd === 'callers' ? 'call sites' : 'uses'} (${uses.length}):`); group(uses);
} else if (cmd === 'callees') {
  let found = 0;
  for (const d of docs) for (const fn of d.funcs) {
    if (fn.name !== a1) continue;
    found++;
    const called = new Map();
    for (let i = fn.line; i <= fn.end; i++) {
      for (const m of (d.clean[i - 1] || '').matchAll(/(?:^|[^\w.])(\w+)\s*\(|\.(\w+)\s*\(/g)) {
        const n = m[1] || m[2];
        if (allFuncs.has(n) && n !== a1) called.set(n, (called.get(n) || 0) + 1);
      }
    }
    console.log(`${rel(d.f)}:${fn.line} ${a1} (${fn.end - fn.line + 1} ln) calls ${called.size} known funcs:`);
    console.log('  ' + [...called].sort((x, y) => y[1] - x[1]).map(([n, c]) => `${n}x${c}`).join(' '));
  }
  if (!found) console.log('no func named', a1);
} else if (cmd === 'impact') {
  const defs = defsOf(a1), uses = usesOf(a1), calls = uses.filter(u => u.call);
  const filesHit = [...new Set(uses.map(u => u.at.split(':')[0]))];
  const callerFuncs = [...new Set(calls.map(u => `${u.at.split(':')[0]}:${u.fn}`))];
  console.log(`${a1}: ${defs.length} def(s), ${uses.length} uses (${calls.length} calls) in ${filesHit.length} file(s)`);
  defs.forEach(d => console.log('  def ' + d));
  console.log('  files: ' + filesHit.join(' '));
  console.log(`  calling funcs (${callerFuncs.length}): ` + callerFuncs.join(' '));
} else if (cmd === 'signals') {
  for (const d of docs) d.clean.forEach((l, i) => {
    const m = l.match(/^\s*signal\s+(\w+)/);
    if (m) console.log(`signal ${m[1]}  def ${rel(d.f)}:${i + 1}  uses ${usesOf(m[1]).length}`);
  });
  console.log('(no signal lines above = the project wires by direct calls, not signals)');
} else console.log('commands: refs <name>, callers <func>, callees <func>, impact <name>, signals');
