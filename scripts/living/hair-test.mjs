// Exercise the same three local head sources and compact substitutes as
// coif-test.mjs. Keep the mesh morphs and skip only the bitmap decode.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'

const here=new URL('./',import.meta.url)
const og=new URL('../../castles/ogmore/threejs/',here)
const require=createRequire(new URL('package.json',og))
const T=require('three')
const source=await readFile(new URL('people.js',here),'utf8')
const file=require('esbuild').buildSync({
  stdin:{contents:source+'\nexport {identity}',resolveDir:fileURLToPath(here)},
  platform:'node',bundle:true,write:false,format:'cjs',external:['three']
})
const lib={}
new Function('module','require',file.outputFiles[0].text)(lib,require)
const {person,identity}=lib.exports
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
globalThis.ProgressEvent??=class extends Event{}
const urls={}
for(const id of ['walker','shepherd','watchman']){
  const bytes=await readFile(new URL('assets/'+id+'.glb',og))
  urls[id]='data:model/gltf-binary;base64,'+bytes.toString('base64')
}

let cuts=0,nape=0,reach=0,nearest=1,farthest=0
const peak=[0,0]
function inspect(body,close,loose,label){
  const g=body.geometry,{position,skinIndex,skinWeight,_surface}=g.attributes
  const hair=i=>skinIndex.getX(i)===2&&_surface.getX(i)===8
  // Find the uninterrupted scalp surface, skipping compact eyebrows.
  let start=0
  while(start<position.count&&!(hair(start)&&position.getY(start)>.225))start++
  assert.ok(start<position.count,label+' crown')
  while(start&&hair(start-1))start--
  const width=close?49:15
  let end=start
  for(;end<position.count&&hair(end);end++){
    assert.equal(skinWeight.getX(end),1)
    const x=position.getX(end),y=position.getY(end),z=position.getZ(end)
    if(z>.061&&Math.abs(x)<.052)assert.ok(y>.164,label+' eyebrow')
    reach=Math.max(reach,Math.hypot(x,y-.119,z))
  }
  assert.ok(end-start>=width*12)
  for(let i=start+1;i<start+width;i++){
    nape=Math.max(nape,Math.abs(position.getY(i)-position.getY(i-1)))
  }
  const triangles=g.index.array.filter(i=>i>=start&&i<end).length/3
  peak[+close]=Math.max(peak[+close],triangles)
  assert.ok(triangles<=(close?(loose?4476:3816):308),label+' budget')
  // Check the forehead against the actual moving face in skull space.
  if(!loose)return
  const face=close?body.getObjectByName('Face'):body
  if(close)face.updateMatrix()
  const geom=face.geometry
  const point=i=>close?face.getVertexPosition(i,new T.Vector3()).applyMatrix4(face.matrix):
    new T.Vector3().fromBufferAttribute(position,i)
  const brow=start+6*width
  const ray=new T.Ray(new T.Vector3(0,position.getY(brow),.31),new T.Vector3(0,0,-1))
  const hit=new T.Vector3()
  let front=-Infinity
  for(let j=0;j<(geom.index?.count??geom.attributes.position.count);j+=3){
    const a=geom.index?geom.index.getX(j):j
    if(!close&&(skinIndex.getX(a)!==2||_surface.getX(a)!==4))continue
    const b=geom.index?geom.index.getX(j+1):j+1,c=geom.index?geom.index.getX(j+2):j+2
    if(ray.intersectTriangle(point(a),point(b),point(c),false,hit))front=Math.max(front,hit.z)
  }
  const gap=position.getZ(brow)-front
  assert.ok(gap>-.001&&gap<.027,label+' forehead '+gap)
  nearest=Math.min(nearest,gap)
  farthest=Math.max(farthest,gap)
}
for(const [role,source] of [['groom','walker'],['scribe','shepherd'],['archer','watchman']]){
  const used=new Set()
  for(let seed=1;seed<500&&used.size<9;seed++){
    const look=identity(role,seed),cut=look.hat+look.crop
    if(look.source!==source||!['turned','bare','hood'].includes(look.hat)||used.has(cut))continue
    used.add(cut)
    const item=person(T,{role,seed,urls})
    item.update(0,true)
    assert.ok(await item.ready)
    item.update(2.37,true)
    for(const close of [false,true]){
      const body=item.group.getObjectByName(role+(close?' · portrait':' · distance'))
      inspect(body,close,look.hat!=='turned',source+' '+cut+(close?' portrait':' distance'))
      cuts++
    }
  }
  assert.equal(used.size,9,source)
}
assert.ok(reach<.205&&nape<.02)
console.log({cuts,peak,nape,reach,nearest,farthest})
