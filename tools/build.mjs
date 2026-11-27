// Build: stitch src/game/*.js (in file-name order) into one IIFE inside src/shell.html -> dist/graft.html.
// No dependencies; run with `node tools/build.mjs`.
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'src', 'game');
const files = readdirSync(dir).filter(f => f.endsWith('.js')).sort();
// rendered sprites: art/sprites/manifest.json lists {name: {w, h}} in game units; each PNG is inlined as a data URL
const artDir = join(root, 'art', 'sprites'), man = existsSync(join(artDir, 'manifest.json')) ? JSON.parse(readFileSync(join(artDir, 'manifest.json'), 'utf8')) : {};
const src = {}, dim = {};
for (const [k, d] of Object.entries(man)) { const f = join(artDir, k + '.png'); if (!existsSync(f)) continue; src[k] = 'data:image/png;base64,' + readFileSync(f).toString('base64'); dim[k] = { w: d.w, h: d.h }; }
const art = `// == art (${Object.keys(src).length} sprites) ==\nconst ART_SRC = ${JSON.stringify(src)};\nconst ART_DIM = ${JSON.stringify(dim)};\n`;
const js = '(() => {\n"use strict";\n' + art + files.map(f => `// == ${f} ==\n` + readFileSync(join(dir, f), 'utf8')).join('') + '})();\n';
const shell = readFileSync(join(root, 'src', 'shell.html'), 'utf8');
if (!shell.includes('/*GAME*/')) throw new Error('shell.html is missing the /*GAME*/ marker');
mkdirSync(join(root, 'dist'), { recursive: true });
const out = shell.replace('/*GAME*/\n', () => js);
writeFileSync(join(root, 'dist', 'graft.html'), out);
console.log(`built dist/graft.html from ${files.length} files, ${(out.length / 1024).toFixed(0)} KB`);
