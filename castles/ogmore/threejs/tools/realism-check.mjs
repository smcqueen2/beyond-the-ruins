// Compare the two complete offline captures and make five static plates.
import {mkdir,readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const dir='review/realism'
const [before,after]=process.argv.slice(2)
assert.ok(before&&after,'Supply the baseline and candidate capture folders')
const readShots=async folder=>JSON.parse(await readFile(folder+'/shots.json','utf8'))
const old=await readShots(before),next=await readShots(after)
assert.deepEqual(Object.keys(next),Object.keys(old))
assert.equal(Object.keys(next).length,36)
let most=0
for(const k of Object.keys(old)){
 for(const attr of ['position','target','fov','time','light','drawCalls','gpu'])
  assert.deepEqual(next[k][attr],old[k][attr],k+' '+attr)
 const growth=next[k].triangles/old[k].triangles-1
 assert.ok(growth<.04,k+' geometry')
 assert.ok(next[k].allocatedTextures<=old[k].allocatedTextures+1,k+' maps')
 most=Math.max(most,growth)
 for(const folder of [before,after]){
  const {width,height}=await sharp(folder+'/'+k+'.webp').metadata()
  assert.deepEqual([width,height],[1280,720])
 }
}
console.log('36 matched shots, same draws, peak triangle increase '+(100*most).toFixed(2)+'%')
const plates=[
 ['light','Light across the valley',['castle','The stronghold'],['morning','Morning crossing'],['cloud','Overcast afternoon']],
 ['architecture','Masonry and iron',['stair','Stair slit'],['joints','Shutter straps and lime joints'],['gate','Gate passage']],
 ['landscape','Pasture and riverbank',['path','Approach to the ford'],['reeds','Far reed bed'],['grazing','At pasture']],
 ['river','The Ewenny',['wakes','Stepping stones'],['gravel','Shallow gravel'],['current','Along the current']],
 ['household','The household',['face','Gate watchman'],['basket','Basket delivery'],['pasture','Shepherd and ewe']]
]
await mkdir(dir,{recursive:true})
for(const [i,[id,title,...rows]] of plates.entries()){
 const width=2656,height=2520,layers=[]
 let header='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" font-family="Arial,sans-serif">'
 const text=(x,y,size,fill,s)=>{header+='<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+fill+'">'+s+'</text>'}
 text(36,57,28,'#a1c8bc','OGMORE CASTLE    /    0'+(i+1)+'    /    05')
 text(36,119,53,'#ffffff',title)
 text(1125,118,30,'#e4d5b6','BEFORE')
 text(2443,118,30,'#a1c8bc','REVISED')
 for(const [j,[key,label]] of rows.entries()){
  const top=192+780*j
  text(36,top-16,30,'#dee4e4',label)
  for(const [col,folder] of [before,after].entries())
   layers.push({input:folder+'/'+key+'.webp',top,left:36+1304*col})
 }
 const file=dir+'/'+id+'.webp'
 await sharp(Buffer.from(header+'</svg>')).flatten({background:'#172326'}).composite(layers)
  .webp({quality:95,effort:4}).toFile(file)
 const meta=await sharp(file).metadata()
 assert.deepEqual([meta.width,meta.height],[width,height])
 console.log(file)
}
