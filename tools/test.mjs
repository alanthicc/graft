// Runs every headless test against dist/graft.html. No dependencies.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist', 'graft.html'), tmp = join(root, 'test', '.tmp');
mkdirSync(tmp, { recursive: true });
const html = readFileSync(dist, 'utf8');
// test builds expose a few extra internals on window.__graft
const hook = (extra) => html.replace('window.__graft = {', 'window.__graft = { ' + extra);
writeFileSync(join(tmp, 'unit.html'), hook("fill: (age) => { for (let ri=0;ri<3;ri++) for (let si=0;si<RING_N[ri];si++) rings[ri][si]={ring:ri,slot:si,age,fly:0,fx:0,fy:0}; }, ring: (i) => ringCount(i),"));
writeFileSync(join(tmp, 'audio.html'), hook('songs: SONGS, playStep, sfx,'));
writeFileSync(join(tmp, 'voice.html'), hook('say,'));
const run = (name, file, ...args) => {
  process.stdout.write(`\n== ${name} ==\n`);
  process.stdout.write(execFileSync('node', [join(root, 'test', name), file, ...args], { encoding: 'utf8' }));
};
run('gsim.js', dist);
run('unit.js', join(tmp, 'unit.html'));
run('unit.js', join(tmp, 'unit.html'), 'touch');
run('pad.js', join(tmp, 'unit.html'));
run('gl.js', dist);
run('audio.js', join(tmp, 'audio.html'));
run('songs.js', dist);
run('voice.js', join(tmp, 'voice.html'));
console.log('\nall tests ran');
