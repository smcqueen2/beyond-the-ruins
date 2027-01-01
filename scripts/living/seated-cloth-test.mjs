import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {arrival} from './arrival.mjs'

const here=new URL('./',import.meta.url),og=new URL('../../castles/ogmore/threejs/',here)
const require=createRequire(new URL('package.json',og)),T=require('three')
const bundle=require('esbuild').buildSync({
  stdin:{resolveDir:fileURLToPath(here),contents:
    "export {person} from './people.js';export {scenes} from './company.js'"},
  platform:'node',format:'cjs',bundle:true,write:false,external:['three']
})
const lib={}
new Function('module','require',bundle.outputFiles[0].text)(lib,require)
const {person,scenes}=lib.exports
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
globalThis.ProgressEvent??=class extends Event{}
const urls={}
for(const name of ['carrier','watchman','walker','shepherd']){
  const bytes=await readFile(new URL('assets/'+name+'.glb',og))
  urls[name]='data:model/gltf-binary;base64,'+bytes.toString('base64')
}

// Compare actual skinned hand, prop, hose and shoe edges with the full
// lap triangles, including pleats between the lower-resolution controls.
function collisionCheck(body,first,last){
  const {position,skinIndex}=body.geometry.attributes,index=body.geometry.index.array
  const points=Array.from({length:position.count},()=>new T.Vector3())
  const cloth=[],edges=[],moving=new Set()
  for(let i=0;i<index.length;i+=3){
    const n=index[i],bone=skinIndex.getX(n)
    if(n>=first&&n<last){
      const triangle=new T.Triangle(points[n],points[index[i+1]],points[index[i+2]])
      cloth.push({triangle,box:new T.Box3()})
    }else if(n<first||bone===5||bone===8){
      for(let j=0;j<3;j++){
        const a=index[i+j],b=index[i+(j+1)%3]
        if(a<b)edges.push(a,b)
        moving.add(a)
      }
    }
  }
  assert.equal(cloth.length,2*48*13)
  assert(moving.size>first)
  const ray=new T.Ray(),hit=new T.Vector3(),bounds=new T.Box3()
  const bins=Array.from({length:50},()=>[])
  const bin=x=>Math.min(49,Math.max(0,Math.floor((x+.37)*64)))
  return site=>{
    body.updateMatrixWorld(true)
    for(const i of moving)body.getVertexPosition(i,points[i])
    for(let i=first;i<last;i++)points[i].fromBufferAttribute(position,i)
    for(const bucket of bins)bucket.length=0
    for(const item of cloth){
      const {a,b,c}=item.triangle,box=item.box.setFromPoints([a,b,c])
      for(let j=bin(box.min.x);j<=bin(box.max.x);j++)bins[j].push(item)
    }
    for(let i=0;i<edges.length;i+=2){
      const a=points[edges[i]],b=points[edges[i+1]]
      if(Math.min(a.y,b.y)>.215)continue
      bounds.setFromPoints([a,b])
      ray.origin.copy(a)
      const length=ray.direction.subVectors(b,a).lengthSq()
      ray.direction.normalize()
      for(let j=bin(bounds.min.x);j<=bin(bounds.max.x);j++){
        for(const {box,triangle} of bins[j]){
          if(!bounds.intersectsBox(box))continue
          if(ray.intersectTriangle(triangle.a,triangle.b,triangle.c,false,hit))
            assert(hit.distanceToSquared(a)>=length,site+' edge crossing at '+edges[i])
        }
      }
    }
  }
}

const width=48,rows=14,peak={}
let samples=0
for(const [site,{coat}] of Object.entries(arrival)){
  const plan=scenes(site,()=>0).find(p=>p.kind==='carriage')
  const seed=(plan.seed+2*7919)>>>0
  const actor=person(T,{role:'passenger',seed,coat,trim:plan.trim,seat:{site},urls})
  actor.update(0)
  assert(await actor.ready)
  const body=actor.group.getObjectByName('passenger · portrait')
  const far=actor.group.getObjectByName('passenger · distance')
  assert(!far.geometry.hasAttribute('cutPattern'))
  const {position,normal,skinIndex,cutPattern}=body.geometry.attributes
  const lap=position.updateRanges.find(r=>skinIndex.getX(r.start/3)===0)
  const first=lap.start/3,end=first+width*rows
  const p=position.array,cut=cutPattern.array.slice()
  const sample=()=>p.slice(lap.start,lap.start+lap.count)
  const initial=sample(),check=collisionCheck(body,first,end)
  let hem=0,fold=0
  for(let i=0;i<=48;i++){
    const time=i/60
    actor.update(time)
    assert(normal.updateRanges.some(r=>r.start===lap.start&&r.count===lap.count))
    for(let j=first;j<end;j++){
      const k=j*3,b=k-lap.start
      const d=Math.hypot(p[k]-initial[b],p[k+1]-initial[b+1],p[k+2]-initial[b+2])
      if(j<first+width)hem=Math.max(hem,d)
      if(j>=first+width*8&&j<end-width)fold=Math.max(fold,d)
      if(j>=end-width)assert.equal(d,0,'waist moved')
      assert(d<.065&&p[k+1]>-.3965)
      if(p[k+2]<.219)assert(p[k+1]>=0,'below the cushion')
      assert(Math.abs(Math.hypot(normal.array[k],normal.array[k+1],normal.array[k+2])-1)<1e-5)
    }
    // The trim follows the hem and its next row. The two brass strips
    // on the rich coats duplicate their own rows with a narrow offset.
    const bands=lap.count/(3*width)-rows
    for(let j=0;j<bands;j++){
      const a=3*(end+j*width),b=3*(first+[0,1,1,1,0,0][j]*width)
      for(let k=0;k<3*width;k++)
        assert(Math.abs((p[a+k]-cut[a+k])-(p[b+k]-cut[b+k]))<1e-6,'detached trim')
    }
    if(i%12===0){check(site);samples++}
  }
  assert(hem>.006&&fold>.001,site+' inactive lap')
  peak[site]=Math.round(hem*1000)
  const paused=sample(),version=position.version
  actor.update(.8)
  assert.equal(position.version,version)
  assert.deepEqual(sample(),paused)
  for(const t of [2,4,6,8,10,12,14,15.5]){
    actor.update(t)
    check(site)
    samples++
  }
  actor.update(0)
  assert.deepEqual(sample(),initial)
  actor.update(1,false)
  assert(far.visible&&!body.visible)
  actor.update(0)
  assert.deepEqual(sample(),initial)
  assert.deepEqual(cut,cutPattern.array)
}
console.log({samples,hemTravelMm:peak})
