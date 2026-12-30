// Check the actual skin at the wrist, on either side of a rolled cuff,
// and under the plain disc in the court portraits. All dimensions in m.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {hash} from './errands.mjs'

const here=new URL('.',import.meta.url),og=new URL('../../castles/ogmore/threejs/',here)
const require=createRequire(new URL('package.json',og)),T=require('three')
const library={},bundle=require('esbuild').buildSync({
  stdin:{resolveDir:fileURLToPath(here),contents:`
    export {person} from './people.js'
    export {linenContact} from './linen-contact.mjs'
  `},
  platform:'node',bundle:true,write:false,format:'cjs',external:['three']
})
new Function('module','require',bundle.outputFiles[0].text)(library,require)
const {person,linenContact}=library.exports
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
globalThis.ProgressEvent??=class extends Event{}
const urls={}
for(const name of ['walker','shepherd','watchman','carrier']){
  const bytes=await readFile(new URL('assets/'+name+'.glb',og))
  urls[name]='data:model/gltf-binary;base64,'+bytes.toString('base64')
}
const v=(...p)=>new T.Vector3(...p),mm=x=>+(1000*x).toFixed(3)
const work=[
  {role:'villager',service:true,seed:hash('chepstow/service')},
  {role:'cook',cook:{site:'kenfig',dy:0},seed:167},
  {role:'mason',artisan:{site:'dolforwyn',dy:0},seed:381},
  {role:'noble',partner:{portrait:'raglan',side:1,mate:'scribe',x:.14,z:1.43,dy:1.56},seed:83}
]
const flat=()=>0
let points=0,seams=0,steps=0,closest=1,furthest=0
function inspect(body,bone){
  const {geometry:g,skeleton:{bones}}=body
  const {position,skinIndex,_surface}=g.attributes
  const rim=[],plate=[],skin=[],pos=i=>v().fromBufferAttribute(position,i)
  for(let i=0;i<position.count;i++){
    const joint=skinIndex.getX(i),kind=_surface.getX(i)
    if(joint===bone-1&&kind===4&&position.getY(i)<-.578)rim.push(pos(i))
    if(joint===bone&&kind===3)plate.push(pos(i))
  }
  for(let i=0;i<g.index.count;i+=3){
    const a=g.index.getX(i),b=g.index.getX(i+1),c=g.index.getX(i+2)
    if(skinIndex.getX(a)===bone&&_surface.getX(a)===4)skin.push(new T.Triangle(pos(a),pos(b),pos(c)))
  }
  return {rim,plate,skin,hand:bones[bone],arm:bones[bone-1]}
}
const dirs=[v(1,0,0),v(-1,0,0),v(0,1,0),v(0,-1,0)]
const ray=new T.Ray(),hit=v()
function distance(skin,origin,direction){
  ray.set(origin,direction)
  let d=Infinity
  for(const {a,b,c} of skin){
    if(ray.intersectTriangle(a,b,c,false,hit))d=Math.min(d,hit.distanceTo(origin))
  }
  return d
}
for(const options of work){
  const {role,service}=options
  const item=person(T,{...options,urls})
  function pose(t,detail){
    item.update(t,detail,service?{visit:linenContact(t,flat)}:undefined)
    item.group.updateMatrixWorld(true)
  }
  pose(0,true)
  assert(await item.ready)
  for(const detail of [false,true]){
    pose(0,detail)
    const label=role+' · '+(detail?'portrait':'distance')
    const body=item.group.getObjectByName(label)
    assert(body.visible)
    if(role==='noble'){
      const {skin,plate}=inspect(body,8)
      assert(plate.length>=32)
      let gap=Infinity
      for(const p of plate){
        const d=distance(skin,v(-.06,p.y,p.z),dirs[0])-.06-p.x
        gap=Math.min(gap,d)
      }
      console.log(label,{gapMm:mm(gap)})
      assert(gap>-.002&&gap<.002,label+' coin contact')
      continue
    }
    const arms=[5,8].map(b=>inspect(body,b))
    for(const arm of arms)assert(arm.rim.length===(detail?20:8),label)
    const toHand=new T.Matrix4()
    for(let i=0;i<=48;i++){
      pose(service?i/12-2:i/3,detail)
      for(const {rim,skin,arm,hand} of arms){
        toHand.copy(hand.matrixWorld).invert().multiply(arm.matrixWorld)
        for(const p of rim){
          const q=p.clone().applyMatrix4(toHand)
          for(const axis of dirs){
            const d=distance(skin,q,axis)
            if(!Number.isFinite(d))seams++
            else{
              closest=Math.min(closest,d)
              furthest=Math.max(furthest,d)
            }
          }
          points++
        }
      }
      steps++
    }
    assert.equal(seams,0,label+' open wrist')
  }
}
assert.equal(steps,294)
assert(furthest<.06)
console.log({steps,points,seams,closestMm:mm(closest),maxMm:mm(furthest)})

// Sample the actual held object in its wrist frame. A hand pointing
// along the wrong axis can look plausible from the front while the
// shaft passes straight through the palm. Check both costume levels.
const grips=[
  ['scribe',5,1,0],['scribe',8,7,1],['groom',5,1,0],
  ['weaver',5,7,1],['fishmonger',5,7,1],['gardener',8,7,1]
]
for(const [role,bone,material,axis] of grips){
  const partner=role==='weaver'?{
    market:{kind:'cloth',subject:[0,1,.4]},wares:true,side:1,mate:'lady',x:.17,z:1.4,dy:1.56
  }:undefined
  const item=person(T,{role,partner,seed:83,urls})
  item.update(0,true)
  assert(await item.ready)
  for(const detail of [false,true]){
    item.update(0,detail)
    const label=role+' · '+(detail?'portrait':'distance')
    const body=item.group.getObjectByName(label)
    const {skin}=inspect(body,bone)
    const {position,skinIndex,_surface}=body.geometry.attributes
    let gap=Infinity,samples=0
    const {index}=body.geometry,p=v(),a=v(),b=v(),near=v()
    for(let k=0;k<index.count;k+=3){
      const i=index.getX(k)
      if(skinIndex.getX(i)!==bone||_surface.getX(i)!==material)continue
      for(let j=0;j<3;j++){
        a.fromBufferAttribute(position,index.getX(k+j))
        b.fromBufferAttribute(position,index.getX(k+(j+1)%3))
        const start=a.getComponent(axis),length=b.getComponent(axis)-start
        if(Math.abs(length)<1e-6)continue
        for(let d=-.03;d<=.03;d+=.005){
          const t=(d-start)/length
          if(t<0||t>1)continue
          p.lerpVectors(a,b,t)
          for(const tri of skin)gap=Math.min(gap,tri.closestPointToPoint(p,near).distanceTo(p))
          samples++
        }
      }
    }
    console.log(label,bone,{samples,gapMm:mm(gap)})
    assert(samples>0&&gap<.004,label+' hand contact')
  }
}
