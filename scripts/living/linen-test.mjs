import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {hash} from './errands.mjs'
import {linenPose,linenCorner,linenJoints} from './linen.mjs'

const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T=require('three')
const source=await readFile(new URL('people.js',import.meta.url),'utf8')
const file=require('esbuild').buildSync({
  stdin:{contents:source+'\nexport {identity,costume}',resolveDir:fileURLToPath(new URL('./',import.meta.url))},
  platform:'node',bundle:true,write:false,format:'cjs',external:['three']
})
const lib={}
new Function('module','require',file.outputFiles[0].text)(lib,require)
const {identity,costume}=lib.exports

// Project each fruit, stalk and willow vertex onto the cloth above it
// in the level basket frame. Test the actual triangles at both scales.
function clearance(a,b,c,goods){
  const lo=Math.min(a.x,b.x,c.x),hi=Math.max(a.x,b.x,c.x)
  const d=(b.z-c.z)*(a.x-c.x)+(c.x-b.x)*(a.z-c.z)
  let gap=Infinity
  if(Math.abs(d)<1e-11)return gap
  for(let k=Math.floor(lo*50);k<=Math.floor(hi*50);k++){
    const bin=goods.get(k)
    if(!bin)continue
    for(const p of bin){
      const u=((b.z-c.z)*(p.x-c.x)+(c.x-b.x)*(p.z-c.z))/d
      const v=((c.z-a.z)*(p.x-c.x)+(a.x-c.x)*(p.z-c.z))/d
      if(u>=0&&v>=0&&u+v<=1)gap=Math.min(gap,u*a.y+v*b.y+(1-u-v)*c.y-p.y)
    }
  }
  return gap
}

for(const close of [false,true]){
  const look=identity('porter',hash('chepstow/route/2'))
  const {body,bones}=costume(T,{...look,walking:true,duty:{site:'chepstow',kind:'fruit'}},close)
  assert.equal(bones.length,16+linenJoints)
  const {position,skinIndex,skinWeight,_surface}=body.geometry.attributes
  const ix=body.geometry.index.array
  let start=position.count
  while(start&&skinIndex.getX(start-1)>=16)start--
  assert(start<position.count)
  for(let i=start;i<position.count;i++){
    assert.ok(skinIndex.getY(i)<bones.length&&skinIndex.getX(i)<bones.length)
    assert.ok(Math.abs(skinWeight.getX(i)+skinWeight.getY(i)-1)<1e-6)
  }
  const at=i=>body.getVertexPosition(i,new T.Vector3())
  bones[5].position.set(-.226,0,0)
  bones[5].rotation.x=-.31
  body.updateMatrixWorld(true)
  const goods=new Map()
  let first=start
  while(first&&skinIndex.getX(first-1)===5){
    const p=at(--first),k=Math.floor(p.x*50)
    if(!goods.has(k))goods.set(k,[])
    goods.get(k).push(p)
  }
  const triangles=ix.filter(i=>i>=first).length/3
  assert.ok(triangles<(close?6500:1800))
  let rest,anchor,nearest=Infinity,stretch=1,contact=0,rimGap=Infinity
  for(const lift of [0,.15,.31,.5,.67,.82,1,.37,0]){
    linenPose(bones,lift)
    body.updateMatrixWorld(true)
    const grip=new T.Vector3(...linenCorner(lift))
    const cloth=Array.from({length:position.count-start},(_,i)=>at(start+i))
    if(!rest){
      rest=cloth
      anchor=cloth.findIndex(p=>p.x>.1539&&p.z<-.08)
      assert.ok(anchor>=0)
      const edge=cloth[anchor]
      const face=new T.Triangle(),tmp=new T.Vector3()
      for(let j=0;j<ix.length;j+=3){
        if(ix[j]<first||ix[j]>=start||_surface.getX(ix[j])!==7)continue
        face.set(at(ix[j]),at(ix[j+1]),at(ix[j+2]))
        if(face.getArea()>1e-10)rimGap=Math.min(rimGap,face.closestPointToPoint(edge,tmp).distanceTo(edge))
      }
    }
    assert.ok(cloth[anchor].distanceTo(rest[anchor])<1e-6)
    if(!lift)assert.deepEqual(cloth,rest)
    assert.ok(Math.min(...cloth.map(p=>p.distanceTo(grip)))<1e-6)
    for(const bin of goods.values())for(const p of bin)assert.ok(p.distanceTo(grip)>.02)
    let gap=Infinity
    for(let j=ix.length-3;j>=0&&ix[j]>=start;j-=3){
      const a=ix[j]-start,b=ix[j+1]-start,c=ix[j+2]-start
      gap=Math.min(gap,clearance(cloth[a],cloth[b],cloth[c],goods))
      for(const [p,q] of [[a,b],[b,c],[a,c]]){
        const ratio=cloth[p].distanceTo(cloth[q])/rest[p].distanceTo(rest[q])
        stretch=Math.max(stretch,ratio,1/ratio)
      }
    }
    nearest=Math.min(nearest,gap)
    contact=Math.max(contact,gap)
  }
  console.log({close,triangles,nearest,contact,stretch,rimGap})
  assert.ok(nearest>=0&&contact<.012&&stretch<1.5&&rimGap<.003)
}
