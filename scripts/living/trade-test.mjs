import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {trade,stableRoom} from './trade.js'
import {marketSubject} from './trade-market.js'
import {cast} from './cast.mjs'
import {linenPeriod} from './errands.mjs'
import {linenCamera} from './market-view.mjs'
import {linenVisit} from './linen-visit.mjs'

const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T=require('three')
const tex={'medieval_wood-Diffuse':new T.Texture(),'medieval_wood-nor_gl':new T.Texture()}
const ground=(x,z)=>.013*Math.sin(x-z)
const markets=['produce','bread','fish','cloth','pottery']
const kinds=[...markets,'garden','glasshouse','smith','stable']
let count=0,full=0,lighter=0

function checkSample(solid){
  // The screen, post and hanging produce can each hide the merchant.
  // Cast rays in the stall frame from the return shot and both eyes
  // of the approaching porter, testing the sample as well as the face.
  const t=linenPeriod/2,{porter}=linenVisit(t)
  const [,x,n,degrees]=cast.chepstow.slice(4).find(([line])=>line.startsWith('produce:'))
  const c=Math.cos(degrees*Math.PI/180),s=Math.sin(degrees*Math.PI/180)
  const origins=[linenCamera(()=>0).track(t).eye]
  for(const d of [-.035,.035])origins.push([porter.x+d*Math.cos(porter.yaw),porter.n+d*Math.sin(porter.yaw),1.6])
  for(const [e,v,y] of origins){
    const eye=new T.Vector3(c*(e-x)+s*(v-n),y,s*(e-x)-c*(v-n))
    for(const [u,h,z] of [[0,1.59,-.4],[.04,1.34,-.05]]){
      for(const dx of [-.07,0,.07]){
        const dir=new T.Vector3(u+dx,h,z).sub(eye),length=dir.length()
        const ray=new T.Raycaster(eye,dir.normalize(),.075,length-.02)
        assert.equal(ray.intersectObjects(solid,false).length,0,'Chepstow stall obstructs '+[e,v,u+dx,h])
      }
    }
  }
}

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
// Probe the same planted plots used by the viewers. The open beds and
// tall greenhouse need room to swing a hoe. A short trowel works between
// two seedlings under the propped sash.
let plots=0,stalls=0
const triangle=new T.Triangle()
for(const [site,entries] of Object.entries(cast)){
  for(const [i,[line]] of entries.slice(4).entries()){
    const kind=line.split(':')[0]
    let seed=2166136261
    for(const c of site+'/'+line+'/'+i)seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0
    if(markets.includes(kind)){
      // Aim at the same piece of stock as the seller and the customer.
      const [x,y,z]=marketSubject(site,kind)
      const ray=new T.Raycaster(new T.Vector3(x,1.4,z),new T.Vector3(0,-1,0),0,.6)
      for(const lite of [false,true]){
        const {root}=trade(T,{site,kind,lite,seed,colour:entries[1],tex,ground})
        checkRoom(root,kind)
        const solid=root.children.filter(o=>!o.material.transparent)
        if(site==='chepstow'&&kind==='produce')checkSample(solid)
        const hit=ray.intersectObjects(solid,false)[0]
        assert.ok(hit&&Math.abs(hit.point.y-y)<.025,site+' '+kind+' subject')
        assert.ok(root.children.length<=4,site+' '+kind+' draws')
        const triangles=root.children.reduce((n,o)=>n+o.geometry.index.count/3,0)
        if(lite)lighter=Math.max(lighter,triangles)
        else full=Math.max(full,triangles)
        stalls++
      }
      continue
    }
    if(kind!=='garden'&&kind!=='glasshouse')continue
    const tall=site==='chepstow'&&kind==='glasshouse',sash=kind==='glasshouse'&&!tall
    const x=sash?.34:tall?.27:-.49,half=sash?.04:.128
    const area=new T.Box3(new T.Vector3(x-half,.238,sash?.489:.381),
      new T.Vector3(x+half,.77,sash?.568:.653))
    for(const lite of [false,true]){
      const {root,update}=trade(T,{site,kind,lite,tall,tex,seed,ground})
      const solid=root.children.filter(o=>!o.material.transparent)
      const box=new T.Box3().setFromObject(root.getObjectByName('Wares'))
      assert.ok(box.min.x>=-1.252&&box.max.x<=1.252&&box.min.z>=-.816&&box.max.z<=.816,site+' garden footprint')
      assert.ok(box.max.y<=(tall?1.83:1.38),site+' crop clearance')
      for(const seconds of [0,2.817]){
        update(seconds)
        for(const {geometry} of solid){
          const p=geometry.attributes.position,ix=geometry.index.array
          for(let j=0;j<ix.length;j+=3){
            triangle.setFromAttributeAndIndices(p,ix[j],ix[j+1],ix[j+2])
            assert.ok(!area.intersectsTriangle(triangle),site+' tool path')
          }
        }
      }
      const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,.8)
      for(const dx of [-half,0,half])for(const z of sash?[.499,.525]:[.41,.5,.61]){
        ray.ray.origin.set(x+dx,.76,z)
        const hit=ray.intersectObjects(solid,false)[0]
        assert.ok(hit&&Math.abs(hit.point.y-.224)<.006,site+' soil under blade')
      }
      const triangles=root.children.reduce((n,o)=>n+o.geometry.index.count/3,0)
      if(lite)lighter=Math.max(lighter,triangles)
      else full=Math.max(full,triangles)
      plots++
    }
  }
}
assert.ok(plots>=12&&stalls>=70&&full<24000&&lighter<7000,'Missing plot or stall, or unexpected triangle count')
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
console.log(count+' fitting variants, '+stalls+' stalls and '+plots+' planted plots passed. Maximum triangles '+full+' detailed, '+lighter+' lighter.')
