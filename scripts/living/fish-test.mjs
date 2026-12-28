import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {cast} from './cast.mjs'
import {craft} from './craft.mjs'
import {trade} from './trade.js'
import {workshop} from './trade-workshop.js'
import {catchFish,fishLots} from './trade-fish.js'

const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T=require('three')
const down=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,.02)
const displays=new Set()
let samples=0,full=0,compact=0

// The concave outline of a forked tail can nestle beside an arched
// spine. Check the projected edges of the actual triangles, rather than
// a convex hull. Each pair of linear edges is closest at one endpoint
// of its common depth interval. Include ties, fins and wrappings.
function outline(w){
  const edges=[]
  for(const batch of [w.stock,w.linen]){
    const p=i=>new T.Vector3().fromArray(batch.positions,batch.indices[i]*3)
    for(let i=0;i<batch.indices.length;i++){
      let a=p(i),b=p(i%3===2?i-2:i+1)
      if(a.z>b.z)[a,b]=[b,a]
      edges.push({a,b,lo:Math.min(a.x,b.x),hi:Math.max(a.x,b.x)})
    }
  }
  return edges
}
function separated(left,right){
  const x=({a,b},z,edge)=>a.z===b.z?edge:a.x+(b.x-a.x)*(z-a.z)/(b.z-a.z)
  const start=Math.min(...right.map(e=>e.lo)),end=Math.max(...left.map(e=>e.hi))
  if(start>end)return true
  const b=right.filter(e=>e.lo<=end)
  for(const l of left){
    if(l.hi<start)continue
    for(const r of b){
      if(l.hi<r.lo)continue
      const near=Math.max(l.a.z,r.a.z),far=Math.min(l.b.z,r.b.z)
      if(near>far)continue
      for(const z of [near,far])if(x(l,z,l.hi)>=x(r,z,r.lo))return false
    }
  }
  return true
}

function checkTray(site,lite,seed,tray,root){
  const supports=root.children.filter(o=>['Cloth','Jointed oak'].includes(o.name))
  const shapes=[]
  for(const f of [...tray].sort((a,b)=>a.x-b.x)){
    const w=workshop(T,'fish',seed,lite)
    catchFish(w,f)
    const shape=[]
    for(const batch of [w.stock,w.linen]){
      for(let i=0;i<batch.positions.length;i+=3){
        const p=new T.Vector3().fromArray(batch.positions,i)
        const x=Math.abs(p.x)
        assert(x>.073&&x<.947&&p.z>.069&&p.z<.571,site+' catch beyond slats')
        shape.push(p)
      }
    }
    const edges=outline(w)
    for(const other of shapes)assert(separated(other,edges),site+' overlapping lots at '+f.x)
    shapes.push(edges)
    // Probe actual support triangles under the spine. The boards have
    // narrow gaps and there are a few millimetres of folds on the cloth.
    let touch=false
    for(const p of shape){
      if(Math.abs(p.z-f.z)>f.length*.25)continue
      if(p.y>1.025-(p.z-.051)*.16/.524)continue
      down.ray.origin.set(p.x,p.y+.009,p.z)
      const hit=down.intersectObjects(supports,false)[0]
      if(!hit)continue
      const gap=p.y-hit.point.y
      assert(gap>-.005,site+' stock below support')
      if(gap<.004)touch=true
    }
    assert(touch,site+' unsupported catch at '+f.x)
    samples++
  }
}

for(const [site,entries] of Object.entries(cast)){
  const lines=entries.slice(4)
  const i=lines.findIndex(([s])=>s.startsWith('fish:'))
  if(i<0)continue
  let seed=2166136261
  for(const c of site+'/'+lines[i][0]+'/'+i)seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0
  const {tray,hanging,weigh,river}=fishLots(site)
  const signature=JSON.stringify(tray)
  assert(!displays.has(signature),site+' duplicate display')
  displays.add(signature)
  if(site==='criccieth')assert(tray.filter(f=>f.x<0).every(f=>f.length<.35))
  // Narrower vertical crop than the viewer. This approximates its wide
  // illustration on level ground and guards against losing the heads.
  const [kind,x,z]=craft[site]
  if(kind==='fish'){
    const camera=new T.PerspectiveCamera(42,2,.08,800)
    camera.position.set(x,1.59,z)
    camera.lookAt(0,1.31,-.21)
    camera.updateMatrixWorld()
    for(const f of hanging){
      const point=new T.Vector3(f.x,f.y,f.z).project(camera)
      assert(Math.abs(point.x)<.97&&Math.abs(point.y)<.91,site+' cropped head at '+f.x)
    }
  }
  for(const lite of [false,true]){
    const {root}=trade(T,{site,seed,kind:'fish',colour:entries[1],lite})
    checkTray(site,lite,seed,tray,root)
    // Where a scale or a basket is loaded, the upper surface should be
    // above the centre of the vessel and comfortably below its handle.
    function top(x,y,z){
      const ray=new T.Raycaster(new T.Vector3(x,y,z),new T.Vector3(0,-1,0),0,.18)
      return ray.intersectObject(root.getObjectByName('Wares'),false)[0]?.point.y
    }
    if(weigh){
      const h=top(-.949,1.45,.624)
      assert(h>1.35&&h<1.37,site+' pan load')
    }
    if(river||site==='harlech'){
      const h=top(-.684,.15,.412)
      assert(h>.05&&h<.112,site+' basket load')
    }
    const count=root.children.reduce((sum,o)=>sum+o.geometry.index.count/3,0)
    if(lite)compact=Math.max(compact,count)
    else full=Math.max(full,count)
    assert(root.children.length<=4&&count<(lite?7000:24000),site+' fish budget')
  }
}
assert.equal(displays.size,9)
console.log(displays.size+' fish displays and '+samples+' board contacts passed. Maximum triangles '+full+' detailed, '+compact+' lighter.')
