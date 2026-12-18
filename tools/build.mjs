// Build: stitch src/game/*.js (in file-name order) into one IIFE inside src/shell.html -> dist/graft.html.
// No dependencies; run with `node tools/build.mjs`.
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'src', 'game');
const testBuild = process.argv.includes('--test');
const files = readdirSync(dir).filter(f => f.endsWith('.js') && (testBuild || f !== '21b-tune-panel.js')).sort();
// sprites: art/pixel (the pixel-art set, made by tools/art/pixelize.py) or, with --painted or when it is missing,
// art/sprites (the painted set). manifest.json lists {name: {w, h, px, py}} in game units; each PNG is inlined as a data URL
const pixDir = join(root, 'art', 'pixel'), painted = process.argv.includes('--painted') || !existsSync(join(pixDir, 'manifest.json'));
const artDir = painted ? join(root, 'art', 'sprites') : pixDir, man = existsSync(join(artDir, 'manifest.json')) ? JSON.parse(readFileSync(join(artDir, 'manifest.json'), 'utf8')) : {};
const src = {}, dim = {};
// Dec 3 (Pat: clear out unused art to make room): these sprites stay in the repo but are left out of the page, because
// nothing the game can reach draws them. Old Lancer plates that both ships have their own twins of (st_lp0_0 stays:
// it gates the plate art), the grown skin (sb_, skin option off) and, Dec 4, the Gull (sg_), retired for the Pike.
// --all-art keeps them. Dec 5: art nothing could draw (old graveyard, sun and space layers, old boss parts) was deleted.
const skipArt = k => !process.argv.includes('--all-art') && (
  (/^st_lpm?\d/.test(k) && k !== 'st_lp0_0' && man['sv' + k.slice(2)] && man['sg' + k.slice(2)]) ||
  /^(sb|sg)_/.test(k));
for (const [k, d] of Object.entries(man)) { const f = join(artDir, k + '.png'); if (!existsSync(f) || skipArt(k)) continue; src[k] = 'data:image/png;base64,' + readFileSync(f).toString('base64'); dim[k] = d; }
const art = `// == art (${Object.keys(src).length} ${painted ? 'painted' : 'pixel'} sprites) ==\nconst ART_PIX = ${!painted};\nconst ART_SRC = ${JSON.stringify(src)};\nconst ART_DIM = ${JSON.stringify(dim)};\n`;
// v35 songs: music/<slot>.mp3 (or .m4a, .ogg, .wav) is copied to dist/music/ and listed in SONG_FILES; music/loops.json
// adds loop points. The game fetches a song when it is needed, so publish dist/music/ next to the game.
// Dec 15: the bio test stage's song (bio2) is inlined as a data URL in the --test build only, so the
// single-file test link Pat downloads can actually play it; the normal build keeps it external.
const musDir = join(root, 'music'), songs = {}, EXT = ['mp3', 'm4a', 'ogg', 'wav'];
if (existsSync(musDir)) {
  const loops = existsSync(join(musDir, 'loops.json')) ? JSON.parse(readFileSync(join(musDir, 'loops.json'), 'utf8')) : {};
  mkdirSync(join(root, 'dist', 'music'), { recursive: true });
  for (const f of readdirSync(musDir).sort((a, b) => EXT.indexOf(a.split('.').pop()) - EXT.indexOf(b.split('.').pop()))) {
    const m = f.match(/^([a-z0-9]+)\.([a-z0-9]+)$/i); if (!m || !EXT.includes(m[2].toLowerCase())) continue;
    const slot = m[1].toLowerCase(); if (songs[slot]) continue;
    copyFileSync(join(musDir, f), join(root, 'dist', 'music', f));
    const src = testBuild && slot === 'bio2' ? 'data:audio/mpeg;base64,' + readFileSync(join(musDir, f)).toString('base64') : 'music/' + f;
    songs[slot] = Object.assign({ src }, loops[slot] || {});
  }
}
const songsJs = `const SONG_FILES = ${JSON.stringify(songs)};\n`;
// v55 voice: voice/vo_*.mp3 (Pat's recorded announcer lines, trimmed and levelled) are inlined as data URLs in VOICE_SRC;
// they are small, and the game decodes them all when the sound starts so the first line never waits on a download
const voDir = join(root, 'voice'), vo = {};
if (existsSync(voDir)) for (const f of readdirSync(voDir).sort()) { const m = f.match(/^(vo_[a-z0-9_]+)\.mp3$/); if (m) vo[m[1]] = 'data:audio/mpeg;base64,' + readFileSync(join(voDir, f)).toString('base64'); }
const voiceJs = `const VOICE_SRC = ${JSON.stringify(vo)};\n`;
// Dec 3 sfx: sfx/sx_*.mp3 (Pat's recorded sound effects, trimmed and levelled) are inlined the same way in SFX_SRC and
// decoded into the sound bank when the audio starts; the coded effects stay as the fallback until they are ready
const sxDir = join(root, 'sfx'), sx = {};
if (existsSync(sxDir)) for (const f of readdirSync(sxDir).sort()) { const m = f.match(/^(sx_[a-z0-9_]+)\.mp3$/); if (m) sx[m[1]] = 'data:audio/mpeg;base64,' + readFileSync(join(sxDir, f)).toString('base64'); }
const sfxJs = `const SFX_SRC = ${JSON.stringify(sx)};\n`;
// --test: the test link's build, with every stage open in practice from the start; written to dist/graft-test.html
const test = process.argv.includes('--test'), testJs = `const TEST_BUILD = ${test};\n`;
// Dec 17 (Kagura, issue #15): rigged sprites from art/rigs/<name>/ (made by tools/art/rig_runtime.py from a verified
// package): rig.json plus its PNGs as data URLs. Test build only, like the bio stage that uses them.
const rigDir = join(root, 'art', 'rigs'), rigs = {};
if (test && existsSync(rigDir)) for (const n of readdirSync(rigDir).sort()) {
  const d = join(rigDir, n); if (!existsSync(join(d, 'rig.json'))) continue;
  const img = {}; for (const f of readdirSync(d).sort()) if (f.endsWith('.png')) img[f.slice(0, -4)] = 'data:image/png;base64,' + readFileSync(join(d, f)).toString('base64');
  rigs[n] = { rig: JSON.parse(readFileSync(join(d, 'rig.json'), 'utf8')), img };
}
const rigJs = `const RIG_SRC = ${JSON.stringify(rigs)};\n`;
const js = '(() => {\n"use strict";\n' + art + songsJs + voiceJs + sfxJs + testJs + rigJs + files.map(f => `// == ${f} ==\n` + readFileSync(join(dir, f), 'utf8')).join('') + '})();\n';
const shell = readFileSync(join(root, 'src', 'shell.html'), 'utf8');
if (!shell.includes('/*GAME*/')) throw new Error('shell.html is missing the /*GAME*/ marker');
mkdirSync(join(root, 'dist'), { recursive: true });
const out = shell.replace('/*GAME*/\n', () => js);
writeFileSync(join(root, 'dist', test ? 'graft-test.html' : 'graft.html'), out);
console.log(`built dist/${test ? "graft-test" : "graft"}.html from ${files.length} files, ${(out.length / 1024).toFixed(0)} KB` + (Object.keys(songs).length ? `, songs: ${Object.keys(songs).join(' ')}` : '') + `, voice clips: ${Object.keys(vo).length}, sound effects: ${Object.keys(sx).length}`);
