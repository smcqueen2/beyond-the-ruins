import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {cast} from './cast.mjs'
import {errands,journey} from './errands.mjs'
import {duties,loadFor} from './duties.mjs'

// Exercise the actual costume, route solver and delivery camera. As in
// people-test.mjs only bitmap decoding is stubbed in the local GLB loader.
const og=new URL('../../castles/ogmore/threejs/',import.meta.url)
const require=createRequire(new URL('package.json',og))
const T=require('three')
const build=require('esbuild').buildSync({
  stdin:{resolveDir:fileURLToPath(new URL('./',import.meta.url)),
    contents:"export {person} from './people.js'; export {delivery} from './company.js'; export {marketVisit} from './market-visit.mjs'; export {rootVisit} from './root-visit.mjs'; export {linenContact} from './linen-contact.mjs'"},
  platform:'node',format:'cjs',bundle:true,write:false,external:['three']
})
const lib={}
new Function('module','require',build.outputFiles[0].text)(lib,require)
const {person,delivery,marketVisit,rootVisit,linenContact}=lib.exports
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
globalThis.ProgressEvent??=class extends Event{}
const urls={}
for(const source of ['walker','shepherd']){
  const bytes=await readFile(new URL('assets/'+source+'.glb',og))
  urls[source]='data:model/gltf-binary;base64,'+bytes.toString('base64')
}
const v=(...a)=>new T.Vector3(...a)
const height=(x,n)=>.007*x-.012*n
const world=([x,n,h])=>v(x,h,-n)
const lens=new T.PerspectiveCamera(48,1,.29,2000)
const sizes=[[1440,810],[360,840],[390,844]]
const kinds=new Set(),peak=[0,0],triangles=[0,0]
let buttons=0,loads=0,cameras=0,poses=0,turns=0,stops=0,clearance=1,cap=0,gap=0,handEdge=0

// The four viewers have separate framing policies. Compare each screen
// against the same perspective bounds, before any controls are drawn.
function framing(id){
  return sizes.map(([w,h])=>{
    const aspect=w/h,phone=w<h
    let fov=84,zoom=1,x=0,y=0
    if(id==='ogmore'){
      if(phone){
        fov=86
        zoom=1/(1+Math.min(.46,Math.max(.08,.583/aspect-1)))
        y=.105
      }
    }else if(id==='coity'){
      fov=phone?Math.max(94,360/Math.PI*Math.atan(.64/aspect)):90
    }else if(id==='newcastle'){
      if(phone){fov=101;y=.095}
    }else{
      fov=48
      zoom=Math.min(phone?.395:.49,(['kenfig','chepstow'].includes(id)?.71:.79)*aspect)
      x=phone?0:-.12
      y=phone?.052:.085
    }
    const sy=zoom/(2*Math.tan(fov*Math.PI/360))
    return {w,sx:sy/aspect,sy,x:.5-x,y:.5-y}
  })
}

// A high camera can see behind fastenings that float above a coat.
// The lower pole of a 12 mm brass button gives its centre in bind space.
function fastenings(g,label){
  const {position,skinIndex,_surface}=g.attributes
  const point=i=>v().fromBufferAttribute(position,i)
  const centres=[]
  for(let i=0;i<position.count;i++){
    if(skinIndex.getX(i)!==1||_surface.getX(i)!==3)continue
    const {x,y,z}=point(i),j=Math.round((y-.161)/.04)
    if(Math.abs(x)<.00001&&j>=0&&j<6&&Math.abs(y-.161-.04*j)<.00001)centres[j]=v(x,y+.006,z)
  }
  if(!centres.length)return
  const triangles=[],q=v()
  for(let i=0;i<g.index.count;i+=3){
    const a=g.index.getX(i)
    if(skinIndex.getX(a)!==1||_surface.getX(a)!==0)continue
    triangles.push(new T.Triangle(point(a),point(g.index.getX(i+1)),point(g.index.getX(i+2))))
  }
  for(const centre of centres){
    assert(triangles.some(t=>t.closestPointToPoint(centre,q).distanceTo(centre)<.004),label+' detached button')
    buttons++
  }
}

// Tools follow the two sleeves in the same skinned draw. Read the full
// load, including loops, from the final run of left-palm vertices.
function inspect(body,detail,kind,label){
  const g=body.geometry,{position,skinIndex,skinWeight,_surface}=g.attributes
  if(detail)fastenings(g,label)
  const bones=body.skeleton.bones
  for(const attr of Object.values(g.attributes))assert(attr.array.every(Number.isFinite),label)
  assert(g.index.array.every(i=>i<position.count))
  let start=position.count
  while(start&&(skinIndex.getX(start-1)===5||skinIndex.getX(start-1)>=16))start--
  assert(start>0&&position.count-start>120,label+' missing goods')
  const load=[],fruit=[],linen=[],hat=[],hands=[[],[]]
  const middle=bones[5].position.clone().lerp(bones[8].position,.5)
  const material=({fish:6,tools:6,cups:2})[kind]??1
  const base=[Infinity,Infinity],stock=[Infinity,Infinity]
  const point=v(),bounds=new T.Box3()
  let floor=0
  for(let i=0;i<position.count;i++){
    const joint=skinIndex.getX(i)
    if(joint>=16&&label.startsWith('chepstow ')){
      assert(i>=start&&joint<bones.length)
      linen.push(i)
      continue
    }
    if(i>=start||joint===2){
      assert.equal(skinWeight.getX(i),1,label+' mixed rigid joint')
      const xyz=joint===16?fruit:i>=start?load:hat
      xyz.push(position.getX(i),position.getY(i),position.getZ(i))
      if(i<start||joint===16)continue
      body.getVertexPosition(i,point)
      bounds.expandByPoint(point)
      const {x,y,z}=point.sub(middle),surface=_surface.getX(i)
      // Compare the two ends of the base and the lowest goods on
      // either side with the inner floor. Exclude the leather loops.
      if(Math.abs(z)>.06)base[Number(z>0)]=Math.min(base[Number(z>0)],y)
      if(surface===7&&Math.hypot(x,z)<.001)floor=Math.max(y,floor)
      if(surface===material&&Math.abs(x)<.157&&Math.abs(z)<.115){
        const side=Number(x>0)
        stock[side]=Math.min(stock[side],y)
      }
    }else if(joint===5||joint===8){
      hands[joint===5?0:1].push(body.getVertexPosition(i,v()))
    }
  }
  assert(Math.abs(base[0]-base[1])<.006,label+' load not level')
  if(kind!=='cloth')assert(floor>.005&&stock.every(y=>y<=floor+.006&&y>base[0]+.025),label+' unsupported goods')
  // The handles sit in the actual hand meshes. Measure vertex distances
  // to their triangles across the two levels of detail.
  const loops=[[],[]],temp=v()
  const placed=i=>body.getVertexPosition(i,v())
  let count=0
  for(let k=0;k<g.index.count;k+=3){
    const a=g.index.getX(k)
    if(a<start)continue
    const b=g.index.getX(k+1),c=g.index.getX(k+2)
    assert(b>=start&&c>=start)
    count++
    if(_surface.getX(a)!==2)continue
    const tri=new T.Triangle(placed(a),placed(b),placed(c))
    if(tri.getArea()<1e-10)continue
    for(const j of [0,1]){
      if(tri.getMidpoint(temp).distanceTo(bones[j?8:5].position)<.077)loops[j].push(tri)
    }
  }
  for(const j of [0,1]){
    let nearest=1,contacts=0
    for(const point of hands[j]){
      let d=1
      for(const tri of loops[j])d=Math.min(d,tri.closestPointToPoint(point,temp).distanceTo(point))
      nearest=Math.min(nearest,d)
      if(d<.009)contacts++
    }
    gap=Math.max(gap,nearest)
    assert(nearest<.005&&contacts>=2,label+' loose grip '+j+' at '+nearest)
  }
  const size=bounds.getSize(v()),centre=bounds.getCenter(v())
  assert(Math.abs(centre.x-middle.x)<.015&&Math.abs(centre.z-middle.z)<.035,label+' off centre')
  assert(size.x>.39&&size.x<.52&&size.z>.2&&size.z<.36&&size.y>.09&&size.y<.29,label+' dimensions')
  peak[detail]=Math.max(peak[detail],g.index.count/3)
  triangles[detail]=Math.max(triangles[detail],count)
  assert(count<(detail?6500:1800)&&g.index.count/3<(detail?30000:8000),label+' geometry budget')
  assert.equal(!!fruit.length,label.startsWith('kenfig ')&&kind==='fruit')
  assert.equal(!!linen.length,label.startsWith('chepstow ')&&kind==='fruit')
  return {bones,load,fruit,linen,body,hat,scale:body.parent.scale.x}
}

function observer({load,fruit,bones,linen,body},carrier,label){
  lens.position.copy(carrier.localToWorld(v(.67,1.4,2.8)))
  lens.lookAt(carrier.localToWorld(v(0,1,.12)))
  lens.updateMatrixWorld()
  const point=v()
  for(const [goods,joint] of [[load,5],[fruit,16]]){
    if(!goods.length)continue
    view.multiplyMatrices(lens.matrixWorldInverse,bones[joint].matrixWorld).premultiply(lens.projectionMatrix)
    for(let i=0;i<goods.length;i+=3){
      point.fromArray(goods,i).applyMatrix4(view)
      assert(Math.abs(point.x)<.69&&Math.abs(point.y)<.56&&Math.abs(point.z)<1,label)
    }
  }
  for(const i of linen){
    body.getVertexPosition(i,point).applyMatrix4(body.matrixWorld).project(lens)
    assert(Math.abs(point.x)<.69&&Math.abs(point.y)<.56&&Math.abs(point.z)<1,label+' cover')
  }
}

// All tray vertices share a bone. Transform once per bone and measure
// the screen extrema of the actual silhouettes, even during a pivot.
const view=new T.Matrix4()
function inView({load,fruit,linen,body,hat,bones},frames,label){
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity
  const m=view.multiplyMatrices(lens.matrixWorldInverse,bones[5].matrixWorld).elements
  for(let i=0;i<load.length;i+=3){
    const x=load[i],y=load[i+1],z=load[i+2]
    const d=-(m[2]*x+m[6]*y+m[10]*z+m[14])
    const u=(m[0]*x+m[4]*y+m[8]*z+m[12])/d
    const v=-(m[1]*x+m[5]*y+m[9]*z+m[13])/d
    clearance=Math.min(clearance,d)
    left=Math.min(left,u);right=Math.max(right,u)
    top=Math.min(top,v);bottom=Math.max(bottom,v)
  }
  const head=view.multiplyMatrices(lens.matrixWorldInverse,bones[2].matrixWorld).elements
  for(let i=0;i<hat.length;i+=3){
    const d=-(head[2]*hat[i]+head[6]*hat[i+1]+head[10]*hat[i+2]+head[14])
    cap=Math.max(cap,d)
  }
  const wrists=[5,8].map(k=>v().setFromMatrixPosition(bones[k].matrixWorld).applyMatrix4(lens.matrixWorldInverse))
  // The apple leaves the level tray only when the pilgrim has it.
  // Check its silhouette separately from the two fixed basket grips.
  if(fruit.length){
    view.multiplyMatrices(lens.matrixWorldInverse,bones[16].matrixWorld)
    const p=v()
    for(let i=0;i<fruit.length;i+=3){
      p.fromArray(fruit,i).applyMatrix4(view)
      clearance=Math.min(clearance,-p.z)
      for(const f of frames){
        const u=f.x-f.sx*p.x/p.z,y=f.y+f.sy*p.y/p.z
        assert(u>0&&u<1&&y>0&&y<1,label+' apple '+[u,y])
      }
    }
  }
  if(linen.length){
    // A blended fold can move independently of both wrists.
    const p=v()
    for(const i of linen){
      body.getVertexPosition(i,p).applyMatrix4(body.matrixWorld).applyMatrix4(lens.matrixWorldInverse)
      clearance=Math.min(clearance,-p.z)
      for(const f of frames){
        const u=f.x-f.sx*p.x/p.z,y=f.y+f.sy*p.y/p.z
        assert(u>0&&u<1&&y>0&&y<1,label+' linen '+[u,y])
      }
    }
  }
  for(const {w,sx,sy,x,y} of frames){
    const l=x+left*sx,r=x+right*sx,t=y+top*sy,b=y+bottom*sy
    // A little of the lower edge, closest to the carrier's chest, can
    // fall below the frame. Keep both grips and the contents in view.
    assert(l>-.02&&r<1.02&&t>.3&&t<.89&&b<1.075&&r-l>.125,label+' '+w+' px load '+[l,r,t,b])
    for(const wrist of wrists){
      const u=x-sx*wrist.x/wrist.z,v=y+sy*wrist.y/wrist.z
      handEdge=Math.max(handEdge,Math.abs(u-.5)*2)
      assert(u>.008&&u<.992&&v>.42&&v<.92,label+' '+w+' px palm '+[u,v])
    }
  }
}

assert.deepEqual(Object.keys(duties).sort(),Object.keys(cast).sort())
for(const [id,routes] of Object.entries(errands))for(const [index,route] of routes.entries()){
  if(route[0]!=='porter')continue
  const first=index===routes.findIndex(([role])=>role==='porter')
  const duty=loadFor(id,index,routes)
  assert.deepEqual(duty,{site:id,kind:duties[id][first?0:3]})
  assert(duty.kind)
  kinds.add(duty.kind)
  loads++
  // Kenfig and Rhuddlan also have a second, untracked porter.
  const shot=first?delivery([{id,height}]):null
  if(shot)cameras++
  const frames=framing(id)
  let seed=2166136261
  for(const c of id+'/route/'+index)seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0
  const [,coat,trim]=cast[id]
  const porter=person(T,{role:'porter',walking:true,seed,coat,trim,urls,duty})
  const carrier=new T.Group()
  carrier.add(porter.group)
  function place(t,detail){
    const q=journey(route,t,seed)
    if(id==='kenfig'&&first)q.visit=marketVisit(t,height)
    if(id==='coity'&&first)q.visit=rootVisit(t)
    if(id==='chepstow'&&first)q.visit=linenContact(t,height)
    const c=Math.cos(q.yaw),s=Math.sin(q.yaw),floor=height(q.x,q.n)
    q.ground=(u,v)=>height(q.x+c*u+s*v,q.n+s*u-c*v)-floor
    carrier.position.set(q.x,floor,-q.n)
    carrier.rotation.y=q.yaw
    porter.update(t,detail,q)
    carrier.updateMatrixWorld(true)
    return q
  }
  place(0,true)
  assert(await porter.ready)
  const palm=right=>carrier.localToWorld(porter.palm(v(),right))
  const compact=[]
  for(const detail of [false,true]){
    const label=id+' '+index+(detail?' full':' compact')
    place(0,detail)
    const body=carrier.getObjectByName('porter · '+(detail?'portrait':'distance'))
    assert(body.visible)
    const outfit=inspect(body,Number(detail),duty.kind,label)
    const {bones,scale}=outfit
    const begin=[palm(false),palm(true)]
    let previous,stopped=false,turned=false
    // 64 seconds includes both ends even on the longest journey.
    for(let j=0;j<=512;j++){
      const t=j/8,q=place(t,detail)
      const a=palm(false),b=palm(true)
      assert(a.distanceTo(v().setFromMatrixPosition(bones[5].matrixWorld))<1e-6)
      assert(b.distanceTo(v().setFromMatrixPosition(bones[8].matrixWorld))<1e-6)
      const span=v(.452*scale,0,0).applyQuaternion(carrier.quaternion)
      assert(span.add(a).distanceTo(b)<1e-5,label+' shifting grip')
      assert(bones[5].quaternion.angleTo(bones[8].quaternion)<1e-5,label+' twisted grip')
      if(!detail)compact.push([a,b])
      else assert(a.distanceTo(compact[j][0])<1e-6&&b.distanceTo(compact[j][1])<1e-6,label+' detail change')
      if(previous){
        assert(previous.a.distanceTo(a)<.192&&previous.b.distanceTo(b)<.192,label+' discontinuous grip')
        assert(Math.cos(q.yaw-previous.yaw)>.94,label+' turn')
      }
      if(!q.speed){stopped=true;stops++}
      if(q.pivot>.02&&q.pivot<Math.PI-.02){turned=true;turns++}
      if(shot){
        const {eye,look}=shot.carry(t)
        lens.position.copy(world(eye))
        lens.lookAt(world(look))
        lens.updateMatrixWorld()
        if(previous)assert(lens.position.distanceTo(previous.eye)<.17,label+' camera jump')
        const dir=lens.getWorldDirection(v())
        const yaw=q.yaw+(id==='coity'?.35:id==='kenfig'?.18:0)*(q.visit?.glance??0)
        assert(Math.cos(Math.atan2(dir.x,dir.z)-yaw)>.99999&&dir.y<0,label+' camera yaw')
        inView(outfit,frames,label)
      }
      previous={a,b,yaw:q.yaw,eye:lens.position.clone()}
      // Check the moving load from outside on every route, including
      // the two without a first-person camera.
      if(j%24===0)observer(outfit,carrier,label)
      poses++
    }
    assert(stopped&&turned,label+' missing stop or turn')
    place(0,detail)
    assert.deepEqual([palm(false),palm(true)],begin)
  }
}
assert.equal(loads,30)
assert.equal(cameras,28)
assert.deepEqual([...kinds].sort(),['bread','cloth','cups','fish','fruit','roots','tools'])
assert(cap<lens.near-.015&&clearance>lens.near+.038,'near plane intersects headgear or load')
assert(buttons>0)
console.log({loads,cameras,buttons,poses,turns,stops,peakCostumeTriangles:peak,peakLoadTriangles:triangles,
  gripGapMm:+(gap*1000).toFixed(2),capDepth:+cap.toFixed(3),nearestLoad:+clearance.toFixed(3),
  palmEdge:+handEdge.toFixed(3)})
