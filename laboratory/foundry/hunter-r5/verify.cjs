const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const base=__dirname
const manifest=JSON.parse(fs.readFileSync(path.join(base,'FILES.json'),'utf8'))
let bytes=0
for(const [key,pin] of Object.entries(manifest)){
 if(key.startsWith('/')||key.includes('..')||key.includes('\\')||key.includes(':'))throw Error(key)
 const b=fs.readFileSync(path.join(base,key))
 if(crypto.createHash('sha256').update(b).digest('hex')!==pin) throw Error('Digest mismatch: '+key)
 bytes+=b.length
}
const atlas=JSON.parse(fs.readFileSync(path.join(base,'runtime/probe/exhaust.json'),'utf8'))
const frameKeys=[]
for(let f=0;f<=12;f++)for(let b=-6;b<=6;b++)frameKeys.push('f'+f+'_b'+b)
for(let i=-23;i<=24;i++)frameKeys.push('r'+i)
if(Object.keys(atlas).length!==217)throw Error('Socket count')
for(const skin of ['ivory','black']){
 for(const k of frameKeys){
  const p='runtime/probe/flight/'+skin+'_bank/'+k+'.png'
  const b=fs.readFileSync(path.join(base,p))
  if(!manifest[p]||b.readUInt32BE(16)!==147||b.readUInt32BE(20)!==178||b[25]!==6)throw Error('RGBA frame: '+p)
  const values=atlas[k][skin]
  if(values.length!==2||!values.every(a=>a.length>=2&&a.every(Number.isFinite)))throw Error('Bad emitter data: '+p)
 }
}
console.log(Object.keys(manifest).length+' files verified; '+bytes+' bytes. 434 RGBA sprites and 217 paired outlet records.')

