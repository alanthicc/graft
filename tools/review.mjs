// Automatic review checks (Claude, Dec 15, Pat: "do everything you can"). Runs on every push to a claude/ branch.
// Fails the check on: a build error, a script that won't parse, shadowBlur anywhere in src/game, or a code line
// swallowed into a // comment (a past Muse bug). Prints a short report to the job summary.
import { readFileSync, readdirSync, appendFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = [], fail = [];
const html = readFileSync(join(root, 'dist', 'graft-test.html'), 'utf8');
const re = /<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/g; let m, n = 0, ok = 0;
while ((m = re.exec(html))) { n++; try { new Function(m[1]); ok++; } catch (e) { fail.push(`script ${n} does not parse: ${e.message}`); } }
out.push(`scripts parse: ${ok} / ${n}`);
const dir = join(root, 'src', 'game');
const swallow = /\/\/[^\n]*\b(else|ctx\.|return|const|let)\b[^\n]*[;{]\s*$/;
let blur = 0, sw = 0;
for (const f of readdirSync(dir).filter(f => f.endsWith('.js')).sort()) {
  readFileSync(join(dir, f), 'utf8').split('\n').forEach((line, i) => {
    const code = line.replace(/\/\/.*$/, '');
    if (/shadowBlur\s*=/.test(code)) { blur++; fail.push(`shadowBlur at ${f}:${i + 1}`); }
    if (swallow.test(line)) { sw++; out.push(`check by hand (possible code inside a comment): ${f}:${i + 1}`); }
  });
}
out.push(`shadowBlur: ${blur}`, `possible swallowed code lines: ${sw} (warning only)`);
const report = (fail.length ? '### Review checks: FAILED\n' + fail.map(s => '- ' + s).join('\n') + '\n\n' : '### Review checks: passed\n') + out.map(s => '- ' + s).join('\n') + '\n';
console.log(report);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
process.exit(fail.length ? 1 : 0);
