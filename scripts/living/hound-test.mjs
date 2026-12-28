import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {hounds} from './hounds.mjs'
import {cast} from './cast.mjs'

const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T=require('three')
const {outputFiles}=await require('esbuild').build({
  entryPoints:[fileURLToPath(new URL('hound.js',import.meta.url))],
  bundle:true,write:false,format:'esm'
})
const {hound}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
const position=new T.Vector3()
const ground=(x,z)=>.036*x-.028*z+.002*Math.sin(4*x+z)
let poses=0,samples=0,raised=0,low=1,width=0,depth=0,height=0,feet=0
const triangles=[0,0]
const entries=Object.keys(hounds)
assert.equal(entries.length,12)
for(const site of entries){
  const index=cast[site].slice(4).findIndex(([type])=>type==='hound')
  assert(index>0)
  let seed=2166136261
  for(const ch of site+'/hound/'+index)seed=Math.imul(seed^ch.charCodeAt(0),16777619)
  seed>>>=0
  let near
  for(const lite of [false,true]){
    const id=site+(lite?' compact':' full')
    const {root,update}=hound(T,{site,seed,ground,lite})
    const dog=root.getObjectByName('Yard dog')
    assert(dog.isSkinnedMesh&&dog.castShadow&&dog.receiveShadow)
    const patch=root.getObjectByName('Paw contacts')
    assert(patch.material.transparent&&!patch.material.depthWrite)
    const {geometry:g,skeleton:{bones}}=dog
    const {position:points,skinIndex,skinWeight}=g.attributes
    for(const a of Object.values(g.attributes)){
      assert(a.array.every(Number.isFinite),id+' non-finite attribute')
      assert.equal(a.count,points.count)
    }
    assert.equal(!!dog.material.normalMap,!lite)
    assert(g.index.array.every(n=>n<points.count))
    assert(skinIndex.array.every(n=>n<bones.length))
    for(let i=0;i<points.count;i++){
      assert(Math.abs(skinWeight.getX(i)+skinWeight.getY(i)-1)<1e-6)
    }
    const d=Number(!lite)
    triangles[d]=Math.max(triangles[d],g.index.count/3)
    const paws=bones.filter(b=>b.name.endsWith(' paw'))
    assert.equal(paws.length,4)
    const toes=paws.map(b=>{
      const n=bones.indexOf(b)
      const ids=[]
      for(let k=0;k<points.count;k++)if(skinIndex.getX(k)===n&&points.getY(k)<.01)ids.push(k)
      assert(ids.length>0)
      return ids
    })
    const tick=t=>{update(t);root.updateMatrixWorld(true)}
    const pose=()=>bones.flatMap(b=>b.matrixWorld.toArray())
    tick(0)
    const start=pose()
    if(!lite)near=start
    else assert.deepEqual(start,near)
    const moving=bones.filter(b=>/Ear|Eye|Skull|Tongue|Jaw|Tail/.test(b.name))
    const motions=new Map(moving.map(b=>[b,b.matrix.clone()]))
    let lift=0
    for(let k=0;k<=320;k++){
      tick(k/20)
      poses++
      assert(pose().every(Number.isFinite))
      for(const [b,m] of motions)if(!b.matrix.equals(m))motions.delete(b)
      if(k%5!==0)continue
      samples++
      function clearance(i){
        dog.getVertexPosition(i,position).applyMatrix4(dog.matrixWorld)
        const {x,y,z}=position
        height=Math.max(height,y)
        width=Math.max(width,Math.abs(x))
        depth=Math.max(depth,Math.abs(z))
        return y-ground(x,z)
      }
      for(let j=0;j<points.count;j+=7)low=Math.min(low,clearance(j))
      for(let j=0;j<4;j++){
        const h=Math.min(...toes[j].map(clearance))
        if(!j&&h>.01){lift=Math.max(lift,h);raised++}
        else feet=Math.max(feet,Math.abs(h))
      }
    }
    assert(lift>.09,id+' no raised paw')
    assert.deepEqual([...motions.keys()].map(b=>b.name),[],id)
    tick(0)
    assert.deepEqual(pose(),start)
  }
}
console.log({poses,samples,triangles,low,width,depth,height,feet,raised})
assert(low>-.004&&feet<.011)
assert(width<.475&&depth<.885&&height<1.12)
assert(triangles[0]<6500&&triangles[1]<23000)
