import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
const read = p => fs.readFileSync(p,'utf8').replaceAll('\r\n','\n');
const local = '.graft-local/';
const output = local+'slice/';
const source = read('tools/build.mjs')
  .replaceAll("join(root, 'dist'", "join(root, '.graft-local/slice'")
  .replace("readFileSync(join(root, 'src', 'shell.html'), 'utf8')",
           "readFileSync(join(root, 'src', 'shell.html'), 'utf8').replaceAll('\\r\\n','\\n')");
if (source.includes("join(root, 'dist'")) throw Error('Unsafe output');
fs.writeFileSync(local+'builder.mjs',source);
process.argv.push('--test');
await import(pathToFileURL(local+'builder.mjs'));
let html=read(output+'graft-test.html');
function inject(marker, replacement) {
  if (html.split(marker).length!==2) throw Error('Recheck upstream hook '+marker);
  html=html.replace(marker,()=>replacement);
}
const shell='const d = shellGap(e), gl =';
inject(shell,'if (e.foundry && labDraw(e)) return; '+shell);
inject('[12.8, () => bioShell(180),',"[12.8, () => { const first=enemies.length; bioShell(180); const heavy=enemies.slice(first).find(e=>e.type==='bioshell'); if(heavy) heavy.foundry=true; },");
inject('function loop(now) {','function loop(now) { labFrame(now);');
inject('update(tuneStep(slowStep(STEP)));','update(tuneStep(slowStep(STEP))); labTick();');
inject('const TEST_BUILD = true;', 'const TEST_BUILD = true;\nconst labAsset='+read(local+'enemy.json')+';\n'+read('laboratory/foundry/slice.js'));
if(!html.includes('hv_ship0') || html.includes('/*GAME*/')) throw Error('Missing Hunter or game');
fs.writeFileSync(output+'index.html',html);
