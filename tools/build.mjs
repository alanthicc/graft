// Build: stitch src/game/*.js (in file-name order) into one IIFE inside src/shell.html -> dist/graft.html.
// No dependencies; run with `node tools/build.mjs`.
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'src', 'game');
const files = readdirSync(dir).filter(f => f.endsWith('.js')).sort();
const js = '(() => {\n"use strict";\n' + files.map(f => `// == ${f} ==\n` + readFileSync(join(dir, f), 'utf8')).join('') + '})();\n';
const shell = readFileSync(join(root, 'src', 'shell.html'), 'utf8');
if (!shell.includes('/*GAME*/')) throw new Error('shell.html is missing the /*GAME*/ marker');
mkdirSync(join(root, 'dist'), { recursive: true });
const out = shell.replace('/*GAME*/\n', () => js);
writeFileSync(join(root, 'dist', 'graft.html'), out);
console.log(`built dist/graft.html from ${files.length} files, ${(out.length / 1024).toFixed(0)} KB`);
