import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {cast} from './cast.mjs'

// Use the actual casting seeds and skinning. Export the local wardrobe
// selector in the in-memory build only. Decode geometry, skip bitmaps.
const here=new URL('./',import.meta.url)
const og=new URL('../../castles/ogmore/threejs/',here)
const require=createRequire(new URL('package.json',og))
const T=require('three')
const source=await readFile(new URL('people.js',here),'utf8')
const bundle=require('esbuild').buildSync({
  stdin:{resolveDir:fileURLToPath(here),contents:source+
    "\nexport {identity};export {neckline} from './people-collar.js';export {scenes,marketFor} from './company.js'"},
  platform:'node',format:'cjs',bundle:true,write:false,external:['three']
})
const lib={}
new Function('module','require',bundle.outputFiles[0].text)(lib,require)
const {scenes,marketFor,identity,person,neckline,eyeLevel}=lib.exports
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
globalThis.ProgressEvent??=class extends Event{}
const urls={}
for(const source of ['carrier','walker','shepherd','watchman']){
  const bytes=await readFile(new URL('assets/'+source+'.glb',og))
  urls[source]='data:model/gltf-binary;base64,'+bytes.toString('base64')
}
const v=(...p)=>new T.Vector3(...p)
const shapes={},keepers=new Set()
let fits=0,wraps=0,lines=0,sellers=0,highest=0,gap=1,overhang=0

function fitting(body,shape,label){
  const {index,attributes}=body.geometry
  const {position,skinIndex:joint,_surface:material}=attributes
  const court=shape==='court'
  const wrap=shape==='hood'||shape==='mantle'||court
  // The first piece of linen on the chest is the shirt. Each strip
  // addresses a contiguous run of vertices without sharing an edge.
  const ends=new Uint32Array(position.count)
  for(let k=0;k<index.count;k+=3){
    const a=index.getX(k),b=index.getX(k+1),c=index.getX(k+2)
    const start=Math.min(a,b,c)
    ends[start]=Math.max(ends[start],a,b,c)
  }
  function strip(first,chest){
    let last=first
    for(let i=first;i<=last;i++)last=Math.max(last,ends[i])
    // The origin is on the vertical axis. Only compare a radial ray
    // to triangles in its angular sector, wrapping the back seam.
    const sectors=48,bins=Array.from({length:sectors},()=>[])
    const bin=p=>Math.floor(Math.atan2(p.x,p.z)*sectors/(2*Math.PI)+sectors)%sectors
    for(let k=0;k<index.count;k+=3){
      const a=index.getX(k)
      if(a<first||a>last)continue
      const tri=new T.Triangle().setFromAttributeAndIndices(position,a,index.getX(k+1),index.getX(k+2))
      if(chest){
        body.getVertexPosition(a,tri.a).applyMatrix4(chest)
        body.getVertexPosition(index.getX(k+1),tri.b).applyMatrix4(chest)
        body.getVertexPosition(index.getX(k+2),tri.c).applyMatrix4(chest)
      }
      const anchor=bin(tri.a)
      const diff=p=>(bin(p)-anchor+1.5*sectors)%sectors-sectors/2
      const b=diff(tri.b),c=diff(tri.c)
      for(let j=Math.min(0,b,c);j<=Math.max(0,b,c);j++){
        bins[(anchor+j+sectors)%sectors].push({tri,first:a})
      }
    }
    const point=v()
    function outer(ray){
      let distance=0,start
      for(const {tri,first} of bins[bin(ray.direction)]){
        if(!ray.intersectTriangle(tri.a,tri.b,tri.c,false,point))continue
        const d=point.distanceTo(ray.origin)
        if(d>distance){distance=d;start=first}
      }
      return {distance,start}
    }
    return {first,last,outer}
  }
  let k=0
  while(k<position.count&&(joint.getX(k)!==1||material.getX(k)!==1))k++
  assert(k<position.count,label+' missing shirt')
  const shirt=strip(k)
  let start=shirt.last+1
  if(court){
    // A high linen collar follows the skull. The separate coloured
    // binding comes first, with the main cloth sewn onto its top edge.
    while(joint.getX(start)===2)start=strip(start).last+1
    start=strip(start).last+1
  }
  const panel=strip(start)
  const rows=court?8:wrap?9:7,columns=(panel.last-panel.first+1)/rows
  assert(Number.isInteger(columns)&&columns>=14)
  const ray=new T.Ray(),p=v()
  // Follow each seam inwards. It should enter the shirt exactly once,
  // finishing with the inner edge hidden all the way around the throat.
  for(let i=0;i<columns;i++){
    let covered=false
    for(let j=0;j<rows;j++){
      p.fromBufferAttribute(position,panel.first+j*columns+i)
      if(Math.abs(p.x)>.17)highest=Math.max(highest,p.y)
      if(p.y<.446)continue
      const d=Math.hypot(p.x,p.z)
      ray.origin.set(0,p.y,0)
      // Turn a microradian off each seam, including the two side axes.
      ray.direction.set(p.x+.000001*p.z,0,p.z-.000001*p.x).normalize()
      const radius=shirt.outer(ray).distance
      const inside=radius>d
      assert(!covered||inside,label+' re-emerging cloth')
      covered=inside
      if(j===rows-1)assert(radius-d>.002,label+' exposed neck edge')
    }
    assert(covered,label+' unsewn neckline')
    lines++
  }
  fits++
  if(!wrap)return
  // Compare the posed sleeve caps to the real cloak triangles in the
  // chest frame. Rays beyond the hem encounter no overlying material.
  const sleeves=[],bones=body.skeleton.bones
  for(let i=0;i<position.count;i++){
    const b=joint.getX(i)
    if((b===3||b===6)&&position.getY(i)>-.125)sleeves.push([bones[b],v().fromBufferAttribute(position,i)])
  }
  ray.origin.set(0,.359,0)
  return ()=>{
    const chest=new T.Matrix4().copy(bones[1].matrix).invert()
    const cloth=court?strip(start,chest):panel
    let tested=0
    for(const [bone,point] of sleeves){
      p.copy(point).applyMatrix4(bone.matrix).applyMatrix4(chest)
      const d=p.distanceTo(ray.origin)
      ray.direction.copy(p).sub(ray.origin).normalize()
      const hit=cloth.outer(ray)
      if(!hit.distance)continue
      // A sleeve can emerge from under the narrow binding at the hem.
      // Report that separately. Above it, the shoulder cap must remain
      // behind the surface of the mantle throughout the gesture.
      if(!court&&hit.start<panel.first+columns){
        overhang=Math.max(overhang,d-hit.distance)
        assert(d-hit.distance<.02,label+' broad overhang at binding')
      }else{
        gap=Math.min(gap,hit.distance-d)
        assert(hit.distance>d,label+' sleeve through mantle')
      }
      tested++
    }
    assert(tested>10)
    wraps++
  }
}

// Attach the market and court poses in the same local frames as the
// viewer, so both arms can rise to gesture and show the wares.
function partner(plan,i){
  const {kind,seed,role,guest}=plan
  const wares=kind!=='talk'
  const poses=wares?[[0,-.47,0],[.86,1.31,-2.23]]:[[-.73,-.08,1.11],[.72,.05,-1.26]]
  const [x,z,yaw]=poses[i],[u,w]=poses[1-i]
  const market=marketFor(plan,x,z,yaw)
  if(wares&&!market)return
  const mate=i?role:guest,offset=v(u-x,0,w-z).applyAxisAngle(v(0,1,0),-yaw)
  const dy=eyeLevel(mate,(seed+(2-i)*7919)>>>0)
  return {x:offset.x,z:offset.z,dy,beat:(seed%131)*.1,side:1-2*i,wares,mate,market,
    portrait:kind==='talk'?plan.id:undefined}
}

for(const site of Object.keys(cast))for(const plan of scenes(site,()=>0)){
  for(const [i,role] of [plan.role,plan.guest].entries()){
    if(!role||role==='smith')continue
    const seed=(plan.seed+(i+1)*7919)>>>0
    const look=identity(role,seed,plan.colour,plan.trim)
    if(look.armour||look.rich&&plan.kind!=='talk')continue
    const garden=plan.bed?{kind:plan.kind,tall:plan.tall,site,dy:0}:undefined
    if(garden&&role==='gardener'&&plan.kind==='glasshouse')look.hat=plan.tall?'coif':'turned'
    const shape=look.rich?'court':neckline(look)
    shapes[shape]=(shapes[shape]||0)+1
    if(role==='falconer')keepers.add(shape)
    if(role==='merchant'||role==='fishmonger'){
      assert(['strap','facing','kerchief','lace'].includes(shape),site+' overhang on reaching arm')
      sellers++
    }
    const artisan=plan.kind==='workshop'?{site,dy:0}:undefined
    const item=person(T,{role,seed,urls,coat:plan.colour,trim:plan.trim,garden,artisan,partner:partner(plan,i)})
    item.update(0)
    assert(await item.ready)
    for(const mode of ['distance','portrait']){
      const label=[site,role,shape,mode].join(' ')
      const body=item.group.getObjectByName(role+' · '+mode)
      const check=fitting(body,shape,label)
      let low=Infinity,high=-Infinity
      const poses=shape==='court'?Array.from({length:94},(_,j)=>j/5):
        [0,1.5,2.6,3.3,4.5,5.2,6.8,8.3,9.8,11.6,12.9,14.3,16.4,18]
      if(check)for(const t of poses){
        item.update(t,mode==='portrait')
        item.group.updateMatrixWorld(true)
        if(shape==='court'){
          const bones=body.skeleton.bones,local=bones[1].matrix.clone().invert()
          // Both controls must carry the actual sleeve roots. Check
          // motion relative to the chest, excluding the actor's lean.
          for(const side of [-1,1]){
            const arm=bones[side<0?3:6],control=bones[side<0?10:11]
            const root=v(side*.18*look.broad,.381,0).applyMatrix4(control.matrix)
            assert(root.distanceTo(arm.position)<1e-7,label+' detached shoulder')
          }
          const h=bones[11].position.clone().applyMatrix4(local).y
          low=Math.min(low,h)
          high=Math.max(high,h)
        }
        check()
      }
      if(shape==='court')assert(high-low>.008&&high<=.019001,label+' shoulder travel '+(high-low))
    }
  }
}
assert.equal(Object.keys(shapes).length,7)
assert.equal(shapes.court,11)
assert.equal(keepers.size,5)
assert(highest<.465&&highest>.43,'Unexpected shoulder height '+highest)
assert(sellers>0)
const mm=m=>+(1000*m).toFixed(2)
console.log({shapes,fits,lines,wraps,sellers,shoulderHeightMm:mm(highest),
  capClearanceMm:mm(gap),hemOverhangMm:mm(overhang)})
