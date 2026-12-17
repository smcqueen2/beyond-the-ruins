// Run after day-compare.mjs on the adapter that produced the reference.
import fs from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const base=process.argv[2]||'../Ogmore-Three-Phase5C-Complete'
const files=(await fs.readdir('review')).filter(f=>/^light-.*\.webp$|-new\.webp$/.test(f)).sort()
assert.equal(files.length,42)
const hash=b=>createHash('sha256').update(b).digest('hex')
const report={identical:0,pixelMatches:0,frames:[]}
for(const file of files){
 const [a,b]=await Promise.all([base+'/review/','review/'].map(d=>fs.readFile(d+file)))
 const before=hash(a),after=hash(b)
 const frame={file,before,after}
 if(before===after){report.identical++;report.pixelMatches++}
 else{
  const [x,y]=await Promise.all([a,b].map(v=>sharp(v).raw().toBuffer()))
  assert.equal(x.length,y.length)
  let delta=0,max=0
  for(let i=0;i<x.length;i++){
   const d=Math.abs(x[i]-y[i])
   delta+=d;max=Math.max(max,d)
  }
  frame.mean=delta/x.length;frame.peak=max
  if(!max)report.pixelMatches++
 }
 report.frames.push(frame)
}
await fs.writeFile('reports/stills.json',JSON.stringify(report,null,2))
console.log(report.identical,'identical WebPs,',report.pixelMatches,'pixel matches of',files.length)
assert.equal(report.pixelMatches,files.length)
