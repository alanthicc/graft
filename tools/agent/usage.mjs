#!/usr/bin/env node
// Run compact tools and record output comparisons without sending the baseline to an agent.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const log = process.env.AGENT_USAGE_LOG || path.join(root, '.graft-local', 'usage', 'measurements.jsonl');
const [command, ...args] = process.argv.slice(2);
const run = (program, parameters) => {
  const result = spawnSync(program, parameters, { cwd: root, maxBuffer: 64 << 20 });
  if (result.error || result.status !== 0) throw new Error(`${program} failed: ${result.error || result.stderr.toString().trim()}`);
  return result.stdout;
};

function record(kind, label, baseline, compact) {
  const entry = { timestamp: new Date().toISOString(), kind, label,
    baselineBytes: baseline.length, outputBytes: compact.length };
  fs.mkdirSync(path.dirname(log), { recursive: true });
  fs.appendFileSync(log, JSON.stringify(entry) + '\n');
  const percentage = baseline.length ? ((1 - compact.length / baseline.length) * 100).toFixed(1) + '%' : 'n/a';
  process.stdout.write(compact);
  console.log(`[usage] ${kind}: ${compact.length} of ${baseline.length} bytes (${percentage} smaller)`);
}

function report(days) {
  const since = Date.now() - days * 86400000;
  const entries = fs.existsSync(log) ? fs.readFileSync(log, 'utf8').split('\n').filter(Boolean).map(JSON.parse) : [];
  const totals = new Map();
  for (const entry of entries) {
    if (Date.parse(entry.timestamp) < since) continue;
    const total = totals.get(entry.kind) || { calls: 0, baseline: 0, compact: 0 };
    total.calls++;
    total.baseline += entry.baselineBytes;
    total.compact += entry.outputBytes;
    totals.set(entry.kind, total);
  }
  console.log(`Tool-output comparisons, trailing ${days} days`);
  for (const [kind, t] of totals) {
    const pct = t.baseline ? ((1 - t.compact / t.baseline) * 100).toFixed(1) + '%' : 'n/a';
    console.log(`${kind}: ${t.calls} runs; ${t.baseline} baseline bytes; ${t.compact} output bytes; ${pct} smaller`);
  }
  if (!totals.size) console.log('No measured runs yet.');
}

async function codexTotals(days, offsetDays) {
  const sessions = path.join(process.env.CODEX_HOME || path.join(os.homedir(), '.codex'), 'sessions');
  const until = Date.now() - offsetDays * 86400000;
  const since = until - days * 86400000;
  const key = p => process.platform === 'win32' ? path.resolve(p).toLowerCase() : path.resolve(p);
  const fields = ['input_tokens', 'cached_input_tokens', 'output_tokens', 'total_tokens'];
  const total = Object.fromEntries(fields.map(field => [field, 0]));
  let matched = 0;
  if (!fs.existsSync(sessions)) throw new Error('Local Codex session logs are unavailable.');
  for (const entry of fs.readdirSync(sessions, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.jsonl')) continue;
    const file = path.join(entry.parentPath || entry.path, entry.name);
    if (fs.statSync(file).mtimeMs < since) continue;
    const stream = fs.createReadStream(file);
    const lines = readline.createInterface({ input: stream, crlfDelay: Infinity });
    let previous = Object.fromEntries(fields.map(field => [field, 0]));
    let first = true, counted = false;
    try {
      for await (const line of lines) {
        if (first) {
          first = false;
          const meta = JSON.parse(line);
          if (meta.type !== 'session_meta' || !meta.payload?.cwd || key(meta.payload.cwd) !== key(root)) break;
        }
        if (!line.includes('"token_count"')) continue;
        let event;
        try { event = JSON.parse(line); } catch { continue; }
        const current = event.payload?.type === 'token_count' && event.payload.info?.total_token_usage;
        if (!current || !Number.isFinite(current.total_tokens)) continue;
        const time = Date.parse(event.timestamp);
        if (time >= since && time < until) {
          const reset = current.total_tokens < previous.total_tokens;
          for (const field of fields) total[field] += Math.max(0, (current[field] || 0) - (reset ? 0 : previous[field]));
          counted = true;
        }
        previous = current;
      }
    } finally { lines.close(); stream.destroy(); }
    if (counted) matched++;
  }
  console.log(`Codex recorded GRAFT token usage, ${new Date(since).toISOString()} to ${new Date(until).toISOString()} (${matched} local sessions)`);
  if (!matched) { console.log('No matching token records are available for this period.'); return; }
  console.log(`input=${total.input_tokens}; cached input=${total.cached_input_tokens}; uncached input=${total.input_tokens - total.cached_input_tokens}; output=${total.output_tokens}; total=${total.total_tokens}`);
  console.log('Recorded tokens include all GRAFT work in this checkout during the window. Cached input is part of input.');
}

try {
  if (command === 'diff') {
    const ref = args[0] || 'HEAD~1';
    const compact = run(process.execPath, [path.join(here, 'gdiff.mjs'), ref]);
    const baseline = run('git', ['diff', '--no-ext-diff', `${ref}..HEAD`]);
    record('diff/raw-diff', ref, baseline, compact);
  } else if (command === 'refs') {
    const lab = args.includes('--lab');
    const symbol = args.find(arg => arg !== '--lab');
    if (!symbol || !/^\w+$/.test(symbol)) throw new Error('Provide a symbol name.');
    const scope = lab ? 'laboratory' : 'godot/scripts';
    const compact = run(process.execPath, [path.join(here, 'grefs.mjs'), ...(lab ? ['--lab'] : []), 'impact', symbol]);
    const result = spawnSync('rg', ['-n', '--no-heading', '--color', 'never', '-w', '-g', '*.gd', ...(lab ? ['-g', '*.py'] : []), '--', symbol, scope], { cwd: root, maxBuffer: 64 << 20 });
    if (result.error || ![0, 1].includes(result.status)) throw new Error(`rg failed: ${result.error || result.stderr.toString()}`);
    record('impact/raw-word-search', symbol, result.stdout, compact);
  } else if (command === 'report' || command === 'codex') {
    const days = Number(args[0] || 7);
    if (!Number.isFinite(days) || days < 1) throw new Error('Days must be a positive number.');
    if (command === 'report') report(days);
    else {
      const offset = Number(args[1] || 0);
      if (!Number.isFinite(offset) || offset < 0) throw new Error('Offset must be nonnegative.');
      await codexTotals(days, offset);
    }
  } else {
    console.log('usage.mjs diff [REF] | refs SYMBOL [--lab] | report [DAYS] | codex [DAYS [OFFSET_DAYS]]');
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
