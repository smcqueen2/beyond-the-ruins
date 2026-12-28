// Run from the repository root with Node 24. Reproduce the real cast seeds,
// test the chisel contact and supporting feet, then sample additional cuts.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {cast} from './cast.mjs'
import {cuttingEdge,guilds} from './guilds.mjs'
import {bench} from './bench.js'

const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T=require('three')
const tex={'medieval_wood-Diffuse':new T.Texture(),'medieval_wood-nor_gl':new T.Texture()}
const down=new T.Vector3(0,-1,0)
const [tx,ty,tz]=cuttingEdge
const near=(a,b)=>Math.abs(a-b)<.0001
const signatures=new Set()
let cases=0,detailed=0,compact=0
for(const [site,guild] of Object.entries(guilds)){
  if(!['mason','carpenter'].includes(guild.role))continue
  const [,colour,trim,,...plans]=cast[site]
  const i=plans.findIndex(([s])=>s==='workshop:'+guild.role)
  assert(i>=0,site+' missing from cast')
  let id=2166136261
  for(const c of site+'/'+plans[i][0]+'/'+i)id=Math.imul(id^c.charCodeAt(0),16777619)>>>0
  for(const lite of [false,true])for(const seed of [id,7,356,399142]){
    const ground=(x,z)=>seed===id?0:(seed%2?.009:-.009)*x+.005*z
    const options={site,colour,trim,lite,seed,tex:seed===id?tex:undefined,ground}
    const {root}=bench(T,options)
    assert.equal(root.name,'Work bench')
    assert.equal(root.children.length,3)
    const oak=root.getObjectByName('Jointed oak')
    assert(oak)
    if(seed===id){
      assert.equal(oak.material.map,tex['medieval_wood-Diffuse'])
      assert.equal(oak.material.normalMap,lite?null:tex['medieval_wood-nor_gl'])
    }
    const feet=new Set()
    let triangles=0
    const repeat=seed===id&&bench(T,options).root
    for(const mesh of root.children){
      const {geometry:g}=mesh
      const p=g.attributes.position,ix=g.index.array
      assert.equal(ix.length%3,0)
      assert(ix.every(v=>v>=0&&v<p.count))
      if(repeat)assert.deepEqual(p.array,repeat.getObjectByName(mesh.name).geometry.attributes.position.array)
      for(const attr of Object.values(g.attributes))assert(attr.array.every(Number.isFinite))
      triangles+=ix.length/3
      for(let k=0;k<p.count;k++){
        const x=p.getX(k),y=p.getY(k),z=p.getZ(k)
        assert(Math.abs(x)<1&&z>=-.25&&z<=.82,site+' outside station')
        assert(y>=ground(x,z)-.021&&y<=ty+.001,site+' intrudes on the worker')
        if(mesh===oak&&y<=ground(x,z)+.001)feet.add([Math.sign(x),Math.sign(z)].join('/'))
      }
    }
    assert.equal(feet.size,4)
    assert(triangles<(lite?2200:5700),site+' geometry budget')
    if(lite)compact=Math.max(compact,triangles)
    else detailed=Math.max(detailed,triangles)
    const surface=(x,z)=>{
      const ray=new T.Raycaster(new T.Vector3(x,1.3,z),down)
      return ray.intersectObject(root,true)[0].point.y
    }
    assert(near(surface(tx,tz),ty),site+' cutting edge')
    // Camera tuples use company.at(u,v,height), with the second
    // coordinate along Z. Check the exact working point from both.
    const tip=new T.Vector3(tx,ty,tz)
    for(const [x,z,y] of [guild.eye,guild.near]){
      const eye=new T.Vector3(x,y,z)
      const sight=new T.Raycaster(eye,tip.clone().sub(eye).normalize())
      const [nearest]=sight.intersectObject(root,true)
      assert(!nearest||nearest.distance>=eye.distanceTo(tip)-.003,site+' sightline')
    }
    if(site==='pennard')assert(near(surface(.04,-.09),.8535),'scaffold notch')
    if(site==='criccieth'||site==='skenfrith')assert(near(surface(tx+.04,tz),.905),'exposed peg')
    if(site==='grosmont'){
      assert(surface(.067,.147)<.913,'trefoil kerf')
      assert(near(surface(.067,.021),ty),'trefoil centre')
    }
    if(!lite&&seed===id)signatures.add(root.children.map(m=>m.geometry.index.count).join('/'))
    cases++
  }
}
assert.equal(cases,56)
assert.equal(signatures.size,7)
console.log({cases,detailed,compact})
