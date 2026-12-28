// Rebuild the approved isolated practice project. All writes go to a fresh folder.
// Run inside any GRAFT checkout with the donor commit available. No checkout or Git edits.
const fs=require('node:fs'), path=require('node:path')
const {execFileSync:run}=require('node:child_process')
const folder=__dirname, donor="38eee129a5ad186c3259fb276ff82bccac1f02f9"
if(!process.argv[2])throw Error('Pass a new output folder, e.g. node assemble.cjs C:/Temp/Hunter-R5')
const root=run('git',['rev-parse','--show-toplevel'],{cwd:folder,encoding:'utf8'}).trim()
const target=path.resolve(process.argv[2])
if(fs.existsSync(target))throw Error('Choose a new directory: '+target)
const outputs=JSON.parse(fs.readFileSync(path.join(folder,'reference/overrides.json'),'utf8'))
run('git',['cat-file','-e',donor+'^{commit}'],{cwd:folder})
fs.mkdirSync(target,{recursive:true})
const tar=path.join(target,'qa-base.tar')
run('git',['archive','--format=tar','--output='+tar,donor,'godot'],{cwd:root})
run('tar',['-xf',tar,'-C',target])
fs.unlinkSync(tar)
const dest=path.join(target,'godot')
for(const entry of outputs){
 if(!/^(art|data|scripts|shaders|audio)\//.test(entry)&&entry!=='project.godot'&&entry!=='main.tscn')throw Error(entry)
 if(entry.includes('..')||entry.includes('\\')||entry.includes(':'))throw Error(entry)
 const f=path.join(dest,entry)
 fs.mkdirSync(path.dirname(f),{recursive:true})
 fs.copyFileSync(path.join(folder,'reference/overrides',entry+'.txt'),f)
}
fs.cpSync(path.join(folder,'runtime/probe'),path.join(dest,'probe'),{recursive:true})
console.log('Study assembled at '+dest+'. Import using Godot 4.8 before playing.')

