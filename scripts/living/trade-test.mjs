import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {trade,stableRoom} from './trade.js'

const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T=require('three')
const tex={'medieval_wood-Diffuse':new T.Texture(),'medieval_wood-nor_gl':new T.Texture()}
const ground=(x,z)=>.013*Math.sin(x-z)
const markets=['produce','bread','fish','cloth','pottery']
const kinds=[...markets,'garden','glasshouse','smith','stable']
let count=0,full=0,lighter=0

function sample(actor,t){
  actor.update(t)
  return actor.root.children.map(o=>o.geometry.attributes.position.array.slice())
}

function checkRoom(root,kind){
  const solid=root.children.filter(o=>!o.material.transparent)
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,1,0),0,1.685)
  function clear(x,z){
    ray.ray.origin.set(x,.09,z)
    assert.equal(ray.intersectObjects(solid,false).length,0,kind+' room at '+x+', '+z)
  }
  if(kind==='stable'){
    for(const x of [-.32,0,.32])for(const z of [-.86,0,.75,1.41])clear(x,z)
  }else if(markets.includes(kind)||kind==='smith'){
    for(const x of [-.209,0,.209])for(const z of [-.604,-.47,-.302])clear(x,z)
  }
}

for(const kind of kinds)for(const lite of [false,true]){
  for(const seed of [1,11,'market']){
    const tall=kind==='glasshouse'&&seed===11
    const actor=trade(T,{kind,lite,seed,ground,tex,tall})
    if(tall)assert.ok(new T.Box3().setFromObject(actor.root).max.y>2.3)
    const {root}=actor
    assert.ok(root.children.length<=(lite?4:5))
    let triangles=0
    for(const {geometry:g} of root.children){
      const {position}=g.attributes
      for(const {array} of Object.values(g.attributes))assert.ok(array.every(Number.isFinite),kind)
      assert.ok(g.index.array.every(i=>i>=0&&i<position.count),kind)
      assert.equal(g.index.count%3,0)
      triangles+=g.index.count/3
    }
    const feet=root.getObjectByName('Furniture contacts').geometry.attributes.position
    for(let i=0;i<feet.count;i++){
      if(feet.getY(i)>.4)continue
      const gap=feet.getY(i)-ground(feet.getX(i),feet.getZ(i))
      assert.ok(Math.abs(gap-.009)<1e-5,kind)
    }
    if(!lite)full=Math.max(full,triangles)
    else lighter=Math.max(lighter,triangles)
    checkRoom(root,kind)
    const start=sample(actor,0)
    const next=sample(actor,1.121)
    if(!lite&&(markets.includes(kind)||kind==='smith'||kind==='garden'))assert.notDeepEqual(start,next)
    else assert.deepEqual(start,next)
    assert.deepEqual(next,sample(actor,1.121))
    assert.deepEqual(start,sample(actor,0))
    if(kind==='smith'&&!lite){
      const p=root.getObjectByName('Banked coals').geometry.attributes.position
      for(const t of [1,2.25,3.5,8]){
        actor.update(t+.124)
        assert.ok(p.array.some((v,i)=>i%3===1&&v>.99),'No burst after '+t)
        actor.update(t+.46)
        assert.ok(!p.array.some((v,i)=>i%3===1&&v>.99),'Stray spark at '+t)
      }
    }
    if(!lite&&markets.includes(kind)){
      const oak=root.getObjectByName('Jointed oak')
      assert.equal(oak.material.map,tex['medieval_wood-Diffuse'])
      assert.equal(oak.material.normalMap,tex['medieval_wood-nor_gl'])
    }
    count++
  }
  const a=trade(T,{kind,lite,seed:1}),b=trade(T,{kind,lite,seed:1})
  assert.deepEqual(sample(a,1.25),sample(b,1.25))
}
assert.ok(full<24000&&lighter<7000,'Unexpected triangle count')
for(const lite of [true,false]){
  const room=stableRoom(T,{tex,lite})
  room.updateMatrixWorld()
  const way=new T.Raycaster(new T.Vector3(0,1.56,0),new T.Vector3(0,0,1),0,3)
  assert.equal(way.intersectObjects(room.children,false).length,0,'Hall doorway')
  const stall=trade(T,{kind:'stable',indoors:true,lite,tex}).root
  checkRoom(stall,'stable')
  for(const child of stall.children){
    if(child.material.transparent)continue
    const p=child.geometry.attributes.position
    for(let i=0;i<p.count;i++){
      if(p.getY(i)<.709)continue
      // Both stalls sit 27 cm back from the centre line of the hall.
      assert.ok(Math.abs(p.getZ(i)-.27)<1.232,'Rail at a shutter')
    }
  }
}
console.log(count+' fitting variants passed. Maximum triangles '+full+' detailed, '+lighter+' lighter.')
