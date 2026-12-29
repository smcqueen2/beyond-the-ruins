import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {journey,errands,rootPeriod} from './errands.mjs'
import {rootVisit} from './root-visit.mjs'
import {roadTargets} from './road-sightlines.mjs'
import {attention,watchPoint} from './riding-party.mjs'

// Coity and Newcastle use separate architecture and terrain modules.
// Build the masonry as in each viewer and skip texture and light bakes.
// The other five fire sites are in clearance-test.mjs.
const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T=require('three'),build=require('esbuild').buildSync
function load(input){
 const output=build({...input,bundle:true,write:false,platform:'node',format:'cjs',target:'es2022',external:['three']})
 const mod={}
 new Function('module','require',output.outputFiles[0].text)(mod,require)
 return mod.exports
}
const {scenes,viewpoints}=load({entryPoints:[fileURLToPath(new URL('company.js',import.meta.url))]})

function model(id){
 const coity=id==='coity',here=fileURLToPath(new URL('../../castles/'+id+'/threejs/',import.meta.url))
 const contents=coity?
  "export {castle} from './architecture.js';export {surfaceHeight} from './ground.js'":
  "export {architecture} from './architecture.js';export {surface} from './finish.js'"
 const lib=load({stdin:{resolveDir:join(here,'src'),contents},loader:{'.bin':'binary'},
   define:coity?{GROUND:JSON.stringify(readFileSync(join(here,'assets/ground.bin')).toString('base64'))}:{}})
 const scene=new T.Scene()
 let height
 if(coity){
   const list=names=>Object.fromEntries(names.split(' ').map(key=>[key,new T.MeshStandardMaterial()]))
   const palette=list('stone facing vault dressed trim slate slateFace ridge wood iron recess')
   palette.gate=list('mortar rubble iron')
   for(const [item,key] of [[palette,'ribs'],[palette.gate,'ashlar'],[palette.gate,'lining'],[palette.gate,'timber']])item[key]=Array.from({length:4},()=>new T.MeshStandardMaterial())
   for(const g of lib.castle(palette,()=>{}).values())scene.add(g)
   height=lib.surfaceHeight
 }else{
   const maps=new Proxy({},{get:()=>new T.Texture()})
   const layers=lib.architecture(scene,maps)
   layers.footings.visible=false
   height=(x,n)=>lib.surface(x,-n)
 }
 scene.updateMatrixWorld(true)
 return {height,scene}
}
for(const id of ['newcastle','coity']){
 const {height,scene}=model(id)
 const plans=scenes(id,height)
 const kitchen=plans.find(plan=>plan.kind==='kitchen')
 const {origin:[x,n,y],angle,at}=kitchen
 const world=([e,n,h])=>new T.Vector3(e,h,-n)
 const point=(u,v,h)=>world(at(u,v,h))
 let worst=0,nearest=Infinity
 for(let u=-1;u<=1;u+=.125)for(let v=-.875;v<=.875;v+=.125){
   const p=point(u,v,0)
   worst=Math.max(worst,Math.abs(height(p.x,-p.z)-y))
 }
 for(const route of errands[id]){
   for(let i=0;i<3000;i++){
    const p=journey(route,i/24,99)
    nearest=Math.min(nearest,Math.hypot(p.x-x,p.n-n))
   }
 }
 const shots=[kitchen,viewpoints(plans).find(v=>v.key==='daily-pot')].map(view=>{
   const eye=world(view.eye),target=world(view.look)
   return {ray:new T.Ray(eye,target.clone().sub(eye).normalize()),length:eye.distanceTo(target)}
 })
 const yard=new T.Box3(),volumes=[]
 // Coity also has a separate exercise route and a mounted party by
 // the barn. Check the rider's view of the guests in both directions.
 if(id==='coity'){
   const view=viewpoints(plans).find(v=>v.key==='daily-meeting')
   const line=(eye,to)=>{
     const target=world(to)
     shots.push({ray:new T.Ray(eye,target.clone().sub(eye).normalize()),length:eye.distanceTo(target)})
   }
   const cart=plans.find(p=>p.kind==='cart')
   const carter=viewpoints(plans).find(v=>v.key==='daily-carter')
   for(const target of roadTargets(cart))line(world(carter.eye),target)
   // Trace the walk, the travelling camera and its sightlines
   // through the actual barn masonry.
   const exchange=viewpoints(plans).find(v=>v.key==='daily-exchange')
   const eye=world(exchange.eye)
   const pad=(mid,r,low,high)=>{
     const box=new T.Box3(mid.clone().add(new T.Vector3(-r,low,-r)),mid.clone().add(new T.Vector3(r,high,r)))
     yard.union(box)
     volumes.push(box)
   }
   pad(eye,.21,-.19,.19)
   const [,e0,n0,e1,n1]=errands.coity[0]
   for(let i=0;i<=40;i++){
     const e=e0+(e1-e0)*i/40,n=n0+(n1-n0)*i/40
     pad(world([e,n,height(e,n)]),.58,.085,1.91)
   }
   for(let i=0;i<=40;i++){
     const {eye,look}=exchange.track(rootPeriod*i/80)
     pad(world(eye),.26,-.19,.19)
     if(i%2===0)line(world(eye),look)
   }
   const {partner,porter}=rootVisit(0)
   for(const {x,n} of [partner,porter])line(eye,[x,n,height(x,n)+1.6])
   const plan=plans.find(p=>p.kind==='mount')
   for(const mark of [[0,0,2.36],[-1.08,.77,1.47],[-1.69,-.12,1.58]])line(world(view.eye),plan.at(...mark))
   const where=watchPoint(plans)
   const [,cx,cn,r]=errands[id].find(row=>row[0]==='rider')
   for(let j=0;j<120;j++){
     const a=j*Math.PI/60,u=cx+r*Math.cos(a),v=cn+r*Math.sin(a),h=height(u,v)
     for(const yaw of [a,a+Math.PI]){
       if(attention(where,{x:u,n:v,yaw},h))line(world([u,v,h+2.34]),where)
     }
   }
   assert(shots.length>20)
 }
 const tmp=new T.Vector3()
 const test=new T.Box3(new T.Vector3(-1.08,.06,-.93),new T.Vector3(1.08,1.93,.94))
 const local=new T.Matrix4().makeRotationY(angle).setPosition(point(0,0,0)).invert()
 const bounds=new T.Box3()
 const tri=new T.Triangle(),counts={triangles:0,blocked:0,intrusions:0}
 scene.traverseVisible(obj=>{
  if(!obj.isMesh)return
  const g=obj.geometry,p=g.attributes.position,ix=g.index?.array
  for(let i=0;i<(ix?.length||p.count);i+=3){
    const {a,b,c}=tri
    a.fromBufferAttribute(p,ix?ix[i]:i).applyMatrix4(obj.matrixWorld)
    b.fromBufferAttribute(p,ix?ix[i+1]:i+1).applyMatrix4(obj.matrixWorld)
    c.fromBufferAttribute(p,ix?ix[i+2]:i+2).applyMatrix4(obj.matrixWorld)
    counts.triangles++
    for(const {ray,length} of shots){
      if(ray.intersectTriangle(a,b,c,false,tmp)&&ray.origin.distanceTo(tmp)<length)counts.blocked++
    }
    if(volumes.length&&yard.intersectsBox(bounds.makeEmpty().expandByPoint(a).expandByPoint(b).expandByPoint(c))){
      if(volumes.some(box=>box.intersectsTriangle(tri)))counts.intrusions++
    }
    a.applyMatrix4(local);b.applyMatrix4(local);c.applyMatrix4(local)
    if(test.intersectsTriangle(tri))counts.intrusions++
  }
 })
 assert(worst<.068&&nearest>1.85,id+' slope or nearby route')
 assert(counts.triangles>0&&!counts.intrusions&&!counts.blocked,id+' working scene clearance '+JSON.stringify(counts))
 console.log(id,counts.triangles,'triangles,',shots.length,'unobstructed sightlines, maximum kitchen grade change',Math.round(1000*worst),'mm')
}
