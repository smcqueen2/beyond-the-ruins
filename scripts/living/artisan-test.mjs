import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {blows,cuttingEdge,guilds,workshopTime} from './guilds.mjs'

// Exercise real hand meshes and binding, plus each site's clock. As
// in people-test only image decoding is stubbed. No assets are written.
const here=new URL('./',import.meta.url)
const og=new URL('../../castles/ogmore/threejs/',here)
const require=createRequire(new URL('package.json',og))
const T=require('three')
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
for(const name of ['watchman','walker','shepherd']){
  const bytes=await readFile(new URL('assets/'+name+'.glb',og))
  urls[name]='data:model/gltf-binary;base64,'+bytes.toString('base64')
}
const v=(...p)=>new T.Vector3(...p)
const placed=(joint,p)=>p.clone().applyQuaternion(joint.quaternion).add(joint.position)
const state=bones=>bones.flatMap(b=>[...b.position.toArray(),...b.quaternion.toArray()])
const peak=[0,0],work=v(...cuttingEdge)
let frames=0,hits=0,grips=0,error=0,wrist=0,headSpace=1

// Read the contact points from vertices in the actual palm frames.
// A change to either tool should fail even if its helper still agrees.
function tools(body,label){
  const {position:p,skinIndex:bone,_surface:kind}=body.geometry.attributes
  const points=[[],[]],skin=[[],[]]
  for(let i=0;i<p.count;i++){
    const joint=bone.getX(i)
    if(joint!==5&&joint!==8)continue
    const group=kind.getX(i)===4?skin:points
    group[joint===5?0:1].push(v().fromBufferAttribute(p,i))
  }
  for(const hand of skin){
    let near=0
    for(const {x,y,z} of hand){
      if(Math.abs(y)<.033&&Math.abs(Math.hypot(x,z)-.016)<.004)near++
    }
    assert(near>3,label+' loose grip')
    grips++
  }
  const shaft=points[0].filter(p=>Math.hypot(p.x,p.z)<.00001)
  const tip=shaft.reduce((a,b)=>a.y<b.y?a:b)
  const cap=shaft.reduce((a,b)=>a.y>b.y?a:b)
  assert(tip.y<-.08&&cap.y>.07,label+' tool length')
  // The handle and its bindings have radii under 23 mm. Find the two
  // central vertices on the opposite striking faces of the mallet.
  const end=points[1].filter(p=>p.y>.16&&Math.hypot(p.x,p.z)>.05)
  const face=end.reduce((a,b)=>a.x<b.x?a:b)
  const outer=end.reduce((a,b)=>a.x>b.x?a:b)
  // An edge of a tilted face can project past the centre in X. Use
  // the two repeated vertices where the end-grain rings close.
  function centre(corner){
    let best
    for(const a of end){
      if(a.x*corner.x<=0)continue
      if(end.filter(b=>a.distanceToSquared(b)<1e-12).length<7)continue
      if(!best||Math.abs(a.x)>Math.abs(best.x))best=a
    }
    assert(best,label+' missing striking face')
    return best
  }
  const contact=centre(face),back=centre(outer)
  const normal=contact.clone().sub(back).normalize()
  return {tip,cap,contact,normal,centre:contact.clone().lerp(back,.5)}
}

for(const [site,{role,start,rate}] of Object.entries(guilds)){
  const plan=scenes(site,()=>0).find(p=>p.kind==='workshop')
  assert.equal(plan.role,role)
  const seed=(plan.seed+7919)>>>0
  for(const dy of [-.018,0,.018]){
    const actor=person(T,{role,seed,coat:plan.colour,trim:plan.trim,urls,artisan:{site,dy}})
    actor.group.position.set(0,-dy,-.478)
    actor.update(0)
    assert(await actor.ready)
    for(const close of [true,false]){
      const mode=close?'portrait':'distance',label=site+' '+mode+' '+dy
      const body=actor.group.getObjectByName(role+' · '+mode)
      const bones=body.skeleton.bones,face=body.getObjectByName('Face')
      const tool=tools(body,label),left=bones[5],right=bones[8]
      peak[+close]=Math.max(peak[+close],body.geometry.index.count/3)
      let lift=0,previous,first
      for(let i=0;i<=800;i++){
        const p=i/100,t=(p+8-start)/rate
        actor.update(t,close)
        if(i===0)first=state(bones)
        if(face)assert(face.morphTargetInfluences.every(x=>x>=0&&x<=1))
        const tip=placed(left,tool.tip).add(actor.group.position)
        const cap=placed(left,tool.cap).add(actor.group.position)
        const impact=placed(right,tool.contact).add(actor.group.position)
        assert(tip.distanceTo(actor.tip(v()))<1e-6,label+' tip marker')
        assert(impact.distanceTo(actor.striker(v()))<1e-6,label+' mallet marker')
        const gap=impact.distanceTo(cap)
        const rise=tip.y-work.y
        lift=Math.max(lift,rise)
        assert(rise>=-1e-6,label+' cut through bench')
        if(p<5.4||p>7.35)assert(tip.distanceTo(work)<1e-6,label+' slipping edge')
        if(blows.includes(p)){
          const normal=tool.normal.clone().applyQuaternion(right.quaternion)
          assert(normal.dot(tip.clone().sub(cap).normalize())>.99999,label+' glancing blow')
          assert(Math.abs(workshopTime(site,t)-p)<1e-6)
          assert(gap<1e-6,label+' missed strike '+gap)
          error=Math.max(error,gap)
          hits++
        }else assert(gap>.001,label+' unintended contact at '+p)
        if(previous)assert(impact.distanceTo(previous)<.054,label+' discontinuity at '+p)
        previous=impact
        const centre=placed(right,tool.centre),head=placed(bones[2],v(0,.137,.059))
        headSpace=Math.min(headSpace,head.distanceTo(centre))
        assert(head.distanceTo(centre)>.207,label+' head clearance')
        for(const j of [3,6]){
          const hand=bones[j+2],elbow=placed(bones[j],v(0,-.303,0))
          const pivot=placed(hand,v(j===3?-.013:.013,0,-.064))
          assert(pivot.distanceTo(placed(bones[j+1],v(0,-.562,0)))<1e-6)
          const angle=pivot.sub(elbow).angleTo(v(0,0,1).applyQuaternion(hand.quaternion))
          assert(angle<.83,label+' bent wrist')
          wrist=Math.max(wrist,angle)
        }
        frames++
      }
      assert(lift>.051&&lift<.069,label+' reset')
      actor.update((8-start)/rate,!close)
      actor.update((8-start)/rate,close)
      assert.deepEqual(state(bones),first,label+' pause or detail drift')
    }
  }
}
assert(hits===Object.keys(guilds).length*6*blows.length)
assert(peak[0]<7300&&peak[1]<28000)
console.log({frames,hits,grips,peak,wristDegrees:+(wrist*180/Math.PI).toFixed(1),
  headSeparationMm:Math.round(headSpace*1000),errorMm:+(error*1000).toFixed(5)})
