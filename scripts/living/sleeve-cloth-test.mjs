import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {arrival} from './arrival.mjs'

const og=new URL('../../castles/ogmore/threejs/',import.meta.url)
const require=createRequire(new URL('package.json',og)),T=require('three')
const bundle=require('esbuild').buildSync({
  stdin:{resolveDir:fileURLToPath(new URL('.',import.meta.url)),contents:
    "export {person} from './people.js';export {fittedSleeve} from './sleeve-cloth.js';export {scenes} from './company.js'"},
  platform:'node',format:'cjs',bundle:true,write:false,external:['three']
})
const lib={}
new Function('module','require',bundle.outputFiles[0].text)(lib,require)
const {person,fittedSleeve,scenes}=lib.exports
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
globalThis.ProgressEvent??=class extends Event{}
const urls={}
for(const key of ['carrier','watchman','walker','shepherd']){
  const bytes=await readFile(new URL('assets/'+key+'.glb',og))
  urls[key]='data:model/gltf-binary;base64,'+bytes.toString('base64')
}

// Sew both ends of an otherwise unsupported tube. Move the whole limb
// linearly so the input at every fixed step is the same at all rates.
// A seated actor's elbow may be below its local origin.
const v=(...args)=>new T.Vector3(...args)
const cols=10,rows=10,rest=new Float32Array(3*rows*cols)
for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  const angle=2*Math.PI*col/cols
  rest.set([.052*Math.sin(angle),.2-.44*row/(rows-1),.052*Math.cos(angle)],3*(row*cols+col))
}
let reference
for(const hz of [30,60,120]){
  const solve=fittedSleeve(T,cols,rows,rest,0)
  const target=rest.slice()
  let peak=0,final
  for(let frame=0;frame<=2*hz;frame++){
    const t=frame/hz,x=.14*t
    for(let i=0;i<target.length;i+=3)target[i]=rest[i]+x
    const change=solve(t,target,v(x,.2,0),v(x,-.103,0),v(x,-.362,0))
    if(!change)continue
    final=change
    for(let i=0;i<change.length;i+=3){
      const travel=Math.hypot(change[i],change[i+1],change[i+2])
      peak=Math.max(peak,travel)
      if(i<3*cols||i>=change.length-3*cols)assert.equal(travel,0)
      const y=target[i+1]+change[i+1],r=Math.hypot(change[i]+rest[i],change[i+2]+rest[i+2])
      assert(r>=.036-1e-6&&Math.hypot(r,Math.min(0,y+.103))>=.045-1e-6,'arm contact')
    }
  }
  assert(peak>.002&&peak<.018)
  if(reference)assert(final.every((n,i)=>Math.abs(n-reference[i])<.00005),hz+' Hz')
  reference=final
}

// Exercise the actual two arm strips and the original authored cuffs.
// Each mesh shares the same static cut for its weave and shadow pass.
const point=v(),other=v(),normal=v()
let narrowest=1,maximum=0
for(const role of ['smith','porter','archer','cook','falconer','lady','knight']){
  const walking=role==='porter'
  const item=person(T,{role,walking,seed:31,urls})
  item.update(0)
  assert(await item.ready)
  const far=item.group.getObjectByName(role+' · distance')
  assert(!far.geometry.hasAttribute('cutPattern'))
  const body=item.group.getObjectByName(role+' · portrait')
  const g=body.geometry,{position,skinIndex,cutPattern}=g.attributes
  const draw=t=>item.update(t,true,{distance:t*1.24,speed:walking?1.24:0})
  draw(1)
  draw(0)
  const bind=cutPattern.array.slice(),initial=position.array.slice()
  const sleeves=()=>position.updateRanges.filter(({start})=>[3,6].includes(skinIndex.getX(start/3)))
  if(role==='knight'){
    assert.equal(sleeves().length,0,'mail sleeve should retain authored rig')
    continue
  }
  const frames=role==='smith'?210:72
  for(let frame=1;frame<=frames;frame++){
    draw(frame/60)
    const cuts=sleeves()
    assert.equal(cuts.length,2)
    for(const {start,count} of cuts){
      const first=start/3,end=first+count/3
      const upper=skinIndex.getX(first)
      const high=body.skeleton.bones[upper],low=body.skeleton.bones[upper+1]
      const place=i=>point.fromBufferAttribute(position,i).applyMatrix4(high.matrix)
      for(let i=first;i<end;i++){
        const y=cutPattern.getY(i)
        if(y>-.005||i>=end-20){
          other.fromBufferAttribute(cutPattern,i).applyMatrix4(i>=end-20?low.matrix:high.matrix)
          assert(place(i).distanceTo(other)<1e-6,role+' sleeve join')
        }
        if(Math.abs(y+.303)<.004){
          const opposite=(i-first)%20<10?i+10:i-10
          const across=point.fromBufferAttribute(position,i).distanceTo(other.fromBufferAttribute(position,opposite))
          narrowest=Math.min(narrowest,across)
        }
        if(y<0)assert(Math.abs(normal.fromBufferAttribute(g.attributes.normal,i).length()-1)<1e-5)
      }
    }
  }
  const ranges=sleeves(),settled=position.array.slice()
  draw(frames/60)
  assert(position.array.every((n,i)=>n===settled[i]),role+' paused pose')
  draw(0)
  assert(position.array.every((n,i)=>n===initial[i]),role+' seek')
  draw(frames/60)
  let motion=0
  for(const {start,count} of ranges)for(let i=start;i<start+count;i+=3)
    motion=Math.max(motion,point.fromArray(position.array,i).distanceTo(other.fromArray(settled,i)))
  assert(motion>.0005&&motion<.05,role+' active sleeve '+motion)
  maximum=Math.max(maximum,motion)
  assert(cutPattern.array.every((n,i)=>n===bind[i]))
}
assert(narrowest>.076,'elbow collapsed to '+narrowest)

// Check every frame as the left elbow at Kidwelly dips towards the
// luggage. A short incursion at 13.52 s fell between cabin samples.
const site='kidwelly',plan=scenes(site,()=>0).find(p=>p.kind==='carriage')
const passenger=person(T,{role:'passenger',seed:(plan.seed+2*7919)>>>0,
  coat:arrival[site].coat,trim:plan.trim,seat:{site},urls})
passenger.update(0)
assert(await passenger.ready)
const seated=passenger.group.getObjectByName('passenger · portrait')
const {position,skinIndex}=seated.geometry.attributes
let reach=0
for(let frame=12*60;frame<=15*60;frame++){
  passenger.update(frame/60)
  for(const {start,count} of position.updateRanges){
    const joint=skinIndex.getX(start/3)
    if(joint!==3&&joint!==6)continue
    const matrix=seated.skeleton.bones[joint].matrix
    for(let i=start;i<start+count;i+=3){
      point.fromArray(position.array,i).applyMatrix4(matrix)
      if(point.y<.24&&Math.abs(point.z)<.197)reach=Math.max(reach,Math.abs(point.x))
    }
  }
}
assert(reach>.33&&reach<.34,'elbow and luggage '+reach)
console.log('Fitted sleeves at 30/60/120 Hz, fixed joins, reset, pause, mail and compact rigs',{narrowest,maximum,reach})
