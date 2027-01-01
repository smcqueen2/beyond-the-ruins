import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'

const og=new URL('../../castles/ogmore/threejs/',import.meta.url)
const require=createRequire(new URL('package.json',og)),T=require('three')
const bundle=require('esbuild').buildSync({
  stdin:{resolveDir:fileURLToPath(new URL('.',import.meta.url)),contents:
    "export {person} from './people.js';export {createSheet} from './cloth.js'"},
  platform:'node',format:'cjs',bundle:true,write:false,external:['three']
})
const lib={}
new Function('module','require',bundle.outputFiles[0].text)(lib,require)
const {person,createSheet}=lib.exports
const {sin,cos,PI,max,min,hypot,abs}=Math
const length=(p,i,q,j)=>hypot(p[i]-q[j],p[i+1]-q[j+1],p[i+2]-q[j+2])

// The same gust, gravity and linear motion at 30, 60 and 120 Hz. Check
// stretch around the entire circumference, including the wrapping edge.
const cols=16,rows=8,rest=new Float32Array(3*rows*cols)
for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const a=2*PI*i/cols
  rest.set([.18*sin(a),1-.6*j/(rows-1),.18*cos(a)],3*(j*cols+i))
}
let result,reach=0,stretch=0
for(const rate of [30,60,120]){
  const sheet=createSheet(cols,rows,true,rest),target=rest.slice(),p=sheet.positions
  for(let frame=0;frame<=4*rate;frame++){
    const t=frame/rate
    for(let i=0;i<target.length;i+=3)target[i]=rest[i]+.03*t
    sheet.update(t,target,[])
    for(let i=0;i<p.length;i+=3){
      if(i<3*cols)assert.equal(length(p,i,sheet.guide,i),0)
      const next=(i+3)%(3*cols)===0?i-3*(cols-1):i+3
      stretch=max(stretch,length(p,i,p,next)/length(rest,i,rest,next)-1)
      if(i>=3*cols)stretch=max(stretch,length(p,i,p,i-3*cols)/length(rest,i,rest,i-3*cols)-1)
      reach=max(reach,length(p,i,sheet.guide,i))
    }
  }
  if(result)assert(p.every((v,i)=>abs(v-result[i])<.0001),'unstable at '+rate+' Hz')
  result=p.slice()
  assert.equal(sheet.update(4,target,[]),false)
  assert.deepEqual(p,result)
  for(const t of [2,7]){
    sheet.update(t,target,[])
    assert.deepEqual(p,target)
  }
}
assert(reach>.028&&reach<.106&&stretch<.1)

// Move a capsule outwards into the front of this skirt. Endpoint and
// shaft projections must both survive contact without tearing the seam.
const obstacle=[.1,.65,0,.1,.42,0,.087],sheet=createSheet(cols,rows,true,rest)
let clearance=Infinity,pushed=0
for(let f=0;f<=240;f++){
  obstacle[2]=obstacle[5]=.11*(.5-.5*cos(f*PI/60))
  sheet.update(f/60,rest,[obstacle])
  const p=sheet.positions
  for(let i=3*cols;i<p.length;i+=3){
    const y=max(obstacle[4],min(obstacle[1],p[i+1]))
    clearance=min(clearance,hypot(p[i]-.1,p[i+1]-y,p[i+2]-obstacle[2])-obstacle[6])
    pushed=max(pushed,p[i+2]-rest[i+2])
  }
}
assert(clearance>-.00001&&pushed>.04)

// Use the viewer's own loaded portrait and posed skinned draw. Decode
// only the geometry, as in people-test. No second mesh or material pass.
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
globalThis.ProgressEvent??=class extends Event{}
const urls={}
for(const key of ['carrier','watchman','walker','shepherd']){
  const bytes=await readFile(new URL('assets/'+key+'.glb',og))
  urls[key]='data:model/gltf-binary;base64,'+bytes.toString('base64')
}
const peaks={},point=new T.Vector3(),nearest=new T.Vector3()
let thighDistance=Infinity
for(const [role,panels] of [['lady',2],['noble',2],['porter',1],['mason',1],['baker',1],['rider',3]]){
  const actor=person(T,{role,seed:31,walking:role==='porter',urls})
  actor.update(0)
  assert(await actor.ready)
  const far=actor.group.getObjectByName(role+' · distance')
  const body=actor.group.getObjectByName(role+' · portrait')
  assert(!far.geometry.hasAttribute('cutPattern'))
  const shader={...T.ShaderLib.standard,uniforms:{}}
  body.material.onBeforeCompile(shader)
  assert(shader.vertexShader.includes('tailoring=vec4(cutPattern,_surface)'))
  const {position,normal,cutPattern}=body.geometry.attributes
  const cut=cutPattern.array.slice(),p=position.array,initial=p.slice()
  const travel=peaks[role]=new Array(panels).fill(0)
  const speed=role==='porter'||role==='rider'?1.24:0
  // The rider wears mail. Other cuts add two independent wool sleeves
  // after the hanging panels. Check every upload, including the cuffs.
  const sleeves=role==='rider'?0:2
  for(let frame=1;frame<=240;frame++){
    const t=frame/60
    actor.update(t,true,{distance:t*speed,speed})
    assert.equal(position.updateRanges.length,panels+sleeves)
    assert.deepEqual(position.updateRanges,normal.updateRanges)
    for(const [j,{start,count}] of position.updateRanges.entries()){
      if(j>=panels){
        assert.equal(count%(20*3),0)
        const upper=j===panels?3:6
        const arm=body.skeleton.bones
        // Both ends of the tube must land on their own joint after the
        // elbow rotation has been expressed in upper-arm coordinates.
        for(let k=0;k<60;k+=3){
          assert.equal(length(p,start+k,cut,start+k),0,role+' loose shoulder seam')
          const i=start+count-60+k
          point.fromArray(p,i).applyMatrix4(arm[upper].matrix)
          nearest.fromArray(cut,i).applyMatrix4(arm[upper+1].matrix)
          assert(point.distanceTo(nearest)<1e-6,role+' loose cuff')
        }
        continue
      }
      const cape=role==='rider'?j===2:j===1
      const flap=role==='rider'&&!cape
      const hem=start+(flap?7*48*3:0)
      // The last rider trim row and first cape band copy the exact edge.
      // Skirt trim starts .009 of the cut back from its bottom edge.
      const trim=start+(flap?9*48*3:cape?count-2*48*3:15*48*3)
      const blend=flap||cape?0:.009*14
      for(let k=0;k<48*3;k+=3){
        travel[j]=max(travel[j],length(p,hem+k,cut,hem+k))
        for(let c=0;c<3;c++){
          const a=hem+k+c,b=a+48*3,m=trim+k+c
          assert(abs(p[m]-cut[m]-((1-blend)*(p[a]-cut[a])+blend*(p[b]-cut[b])))<1e-6,role+' trim')
        }
        if(!cape){
          const pin=start+(flap?0:14*48*3)+k
          assert.equal(length(p,pin,cut,pin),0,role+' seam')
        }
      }
      // Sample the final rendered pleats, including vertices in between
      // solved particles. The leg moves in the actor's local frame.
      if(role==='porter'&&frame%6===0){
        actor.group.updateMatrixWorld()
        const bones=body.skeleton.bones
        for(const sign of [-1,1]){
          const joint=sign<0?10:13
          const line=new T.Line3(
            new T.Vector3(.103*sign,.84,0).applyMatrix4(bones[joint].matrix),
            new T.Vector3(.103*sign,.44,.019).applyMatrix4(bones[joint+1].matrix))
          for(let i=start;i<start+15*48*3;i+=3){
            body.getVertexPosition(i/3,point)
            line.closestPointToPoint(point,true,nearest)
            thighDistance=min(thighDistance,point.distanceTo(nearest))
          }
        }
      }
      for(let i=start;i<start+count;i+=3){
        assert(length(p,i,cut,i)<.2,role+' escaped the fitted cut')
        assert(abs(hypot(normal.array[i],normal.array[i+1],normal.array[i+2])-1)<1e-5)
      }
    }
  }
  assert(travel.every(d=>d>.012),role+' hem motion '+travel)
  assert.deepEqual(cut,cutPattern.array)
  const paused=p.slice(),version=position.version
  actor.update(4,true,{distance:4*speed,speed})
  assert.equal(position.version,version)
  assert.deepEqual(p,paused)
  actor.update(0)
  assert.deepEqual(p,initial)
  actor.update(.01,false)
  assert(far.visible&&!body.visible)
  actor.update(0)
  assert.deepEqual(p,initial)
}
assert(thighDistance>.082&&thighDistance<.13)
console.log({reach,stretch,clearance,pushed,thighDistance,peaks})
