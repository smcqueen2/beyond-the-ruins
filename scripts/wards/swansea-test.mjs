import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {generate,charts} from './bake-geometry.mjs'
import {validate} from './validate.mjs'
import site from '../../castles/swansea/scene.mjs'

const base=new URL('../../castles/swansea/evidence/terrain/',import.meta.url)
const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const {Vector3:V,Raycaster}=require('three')
const grid=JSON.parse(await readFile(new URL('grid.json',base)))
validate('swansea',site)
for(const group of ['lights','arcades','vaults']){
  const [a,b,...spec]=site[group][0]
  assert.throws(()=>validate('swansea',{...site,[group]:[[a,a,...spec]]}),/span/)
  spec[1]=spec[2]
  assert.throws(()=>validate('swansea',{...site,[group]:[[a,b,...spec]]}),/dimensions/)
}
const model=generate(site,grid,await readFile(new URL('context.bin',base)))
const {packing}=charts(model,2.85)
const walls=model.objects.filter(o=>[0,1,12,13,20].includes(o.material.surfaceId))
const stone=walls[0].geometry
assert.equal(walls[0],model.objects[0])
assert.equal(stone.userData.vaults.size,3)
const {position:p,uv,normal}=stone.attributes
const chart=i=>packing.readUInt32LE(4*i)
let joints=0
for(const [first,{dist}] of stone.userData.vaults){
  for(let j=1;j<dist.length-1;j++){
    const i=first+j*4
    for(const [a,b] of [[i-1,i],[i-2,i+1]]){
      for(const attr of [p,uv,normal]){
        const value=n=>[attr.getX(n),attr.getY(n),attr.itemSize===3?attr.getZ(n):0]
        assert.deepEqual(value(a),value(b),'split vault seam')
      }
      assert.ok(chart(a))
      assert.equal(chart(a),chart(b),'bake seam')
    }
    joints++
  }
}
// Rays meet the analytic chamber section to within one centimetre.
let rays=0
for(const [[x,y],[X],d,base,peak] of site.vaults){
  const r=(X-x)/2,up=new V(0,1,0)
  for(let j=0;j<=32;j++){
    const t=(j-16)/16
    const origin=new V(x+r*(1+t*.975),.4,-y-.4-(j%3)*(d-.8)/2)
    const hits=new Raycaster(origin,up,0,4.1).intersectObjects(walls,false)
    const h=hits[0]?.point.y
    let lo=0,hi=1
    for(let i=0;i<20;i++){
      const k=(lo+hi)/2
      if(Math.sqrt(1-.8*k*k)-Math.sqrt(.2)*k*k>Math.abs(t)*.975)lo=k
      else hi=k
    }
    assert.ok(Math.abs(h-base-lo*(peak-base))<.01,'profile '+[origin.x,h,base+lo*(peak-base)])
    rays++
  }
}
// Look across the parapet, including the seven intentionally blind bays.
let blind=0,open=0
for(const [[x,y],[X,Y],d,spring,peak,top] of site.arcades){
  const w=Math.hypot(X-x,Y-y),c=(X-x)/w,s=(Y-y)/w
  const direction=new V(-s,0,-c)
  function cast(h,lateral=0){
    const eye=new V((x+X)/2+.2*s+lateral*c,h,-(y+Y)/2+.2*c-lateral*s)
    return new Raycaster(eye,direction,0,.2+d).intersectObjects(walls,false)[0]?.distance
  }
  const gap=cast((spring+peak)/2)
  if(gap===undefined)open++
  else blind++
  assert.ok(cast((peak+top)/2)<.21,'missing top course')
  for(const sign of [-1,1])assert.ok(cast((spring+peak)/2,sign*.48*w)<.21,'missing return')
}
// Each aperture in the long hall walls can be seen through after the
// glazing and door are removed. The curved stone above must remain solid.
const panels=model.objects.filter(m=>m.material.surfaceId===5)
let passages=0,glazed=0
for(const [[x,y],[X,Y],base,spring,peak,door,d] of site.lights){
  const w=Math.hypot(X-x,Y-y),c=(X-x)/w,s=(Y-y)/w
  const direction=new V(-s,0,-c)
  const ray=h=>new Raycaster(new V((x+X)/2+.32*s,h,-(y+Y)/2+.32*c),direction,0,d+.38)
  const pane=ray((base+spring)/2).intersectObjects(panels,false)[0]
  if(door)assert.equal(pane,undefined,'glazed door')
  else{
    assert.ok(pane,'missing glass')
    const colour=pane.object.geometry.attributes.color
    for(const vertex of [pane.face.a,pane.face.b,pane.face.c]){
      assert.ok(colour.getZ(vertex)>1.55&&colour.getX(vertex)<1.1,'panel must receive the sky reflection')
    }
    glazed++
  }
  if(!d)continue
  for(const z of [(base+spring)/2,peak-.15]){
    assert.equal(ray(z).intersectObjects(walls,false).length,0,'blocked hall '+[x,y,z])
    assert.ok(ray(z).intersectObjects(model.objects,false).length,'missing panel')
  }
  assert.ok(ray(peak+.21).intersectObjects(walls,false).length,'missing arch')
  passages++
}
assert.equal(glazed,16)
assert.equal(passages,7)
assert.equal(open,22)
assert.equal(blind,7)
console.log(rays,'vault heights,',joints,'seams,',open,'open and',blind,'blind arches,',glazed,'panels checked')
