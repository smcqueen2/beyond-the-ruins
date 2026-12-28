// Both kinds of mounted scene, in the same yard frame as the viewer.
// The existing saddle test covers the camera and dress in both LODs.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {readFile} from 'node:fs/promises'
import {cast} from './cast.mjs'
import {errands,journey} from './errands.mjs'

const og=new URL('../../castles/ogmore/threejs/',import.meta.url)
const require=createRequire(new URL('package.json',og))
const T=require('three')
const source=await readFile(new URL('./company.js',import.meta.url),'utf8')
const code=require('esbuild').buildSync({
  stdin:{resolveDir:fileURLToPath(new URL('.',import.meta.url)),
    contents:source+'\nexport {company,makeHorse,person,hash}'},
  platform:'node',bundle:true,write:false,format:'cjs',external:['three']
})
const lib={}
new Function('module','require',code.outputFiles[0].text)(lib,require)
const {company,scenes,makeHorse,person,hash}=lib.exports
const {min,max,abs}=Math
const point=()=>new T.Vector3()
const a=point(),b=point(),v=point(),w=point(),p=point(),q=point()
const ray=new T.Ray()
const near=(l,r)=>assert.ok(l.distanceTo(r)<1e-6,'Point mismatch '+l.distanceTo(r))

// Find the two triangle sets in the bind pose. An edge of one must
// pass through the other. Mere proximity to the ring centre is not enough.
function triangles(g,start,end){
  const out=[],index=g.index.array,{position}=g.attributes
  for(let j=0;j<index.length;j+=3){
    const x=index[j],y=index[j+1],z=index[j+2]
    if(min(x,y,z)<start||max(x,y,z)>=end)continue
    const t=new T.Triangle()
    t.a.fromBufferAttribute(position,x)
    t.b.fromBufferAttribute(position,y)
    t.c.fromBufferAttribute(position,z)
    out.push(t)
  }
  assert.ok(out.length)
  return out
}
function pierces(x,y,t){
  ray.set(x,v.copy(y).sub(x).normalize())
  return ray.intersectTriangle(t.a,t.b,t.c,false,w)&&w.distanceToSquared(x)<=x.distanceToSquared(y)+1e-12
}
function touches(x,y){
  return pierces(x.a,x.b,y)||pierces(x.b,x.c,y)||pierces(x.c,x.a,y)
}
function intersects(A,B){
  return A.some(t=>B.some(u=>touches(t,u)||touches(u,t)))
}
function attached(g,lite,step,start,rider){
  const n=lite?4:6,rings=(lite?9:15)*(n+1)
  const {position}=g.attributes
  function centre(i){
    return p.fromBufferAttribute(position,i).lerp(q.fromBufferAttribute(position,i+n/2),.5)
  }
  for(const s of [-1,1]){
    let r=0
    v.set(s*.094,1.444,1.239)
    while(r<start&&centre(r).distanceToSquared(v)>1e-12)r++
    assert.ok(r<start)
    const brass=triangles(g,r,r+rings)
    const k=start+(s===1?14*step:0)*(n+1)
    near(centre(k),v.set(.1*s,1.414,1.207))
    const j=k-s*(n+1)
    const leather=triangles(g,min(k,j),max(k,j)+n+1)
    assert.ok(intersects(brass,leather),'Detached bit')
    // Both hanging straps touch the bows. The ball of the boot rests
    // on the tread without piercing the iron around the toe.
    let bow=0
    v.set(.336*s-.069,.812,.18)
    while(bow<position.count-n&&centre(bow).distanceToSquared(v)>1e-12)bow++
    assert.ok(bow<position.count-n)
    const tread=bow+6*(n+1)
    const straps=triangles(g,bow-5*(n+1),bow)
    const iron=triangles(g,bow,tread),plate=triangles(g,tread,tread+24)
    assert.ok(intersects(straps,iron)&&intersects(iron,plate),'Detached stirrup')
    const cloth=rider.geometry
    const {position:pos,skinIndex:joint}=cloth.attributes
    const boot=[]
    for(let i=0;i<cloth.index.count;i+=3){
      const k=cloth.index.getX(i)
      if(joint.getX(k)!==0||pos.getX(k)*s<.21||pos.getY(k)>.29)continue
      const t=new T.Triangle()
      t.a.fromBufferAttribute(pos,k).y+=.723
      t.b.fromBufferAttribute(pos,cloth.index.getX(i+1)).y+=.723
      t.c.fromBufferAttribute(pos,cloth.index.getX(i+2)).y+=.723
      if(t.getArea()>1e-10)boot.push(t)
    }
    assert.ok(intersects(plate,boot)&&!intersects(iron,boot),'Boot fit')
  }
}

// Horizontal distance to the near skin along the sampled rein.
// The torso comprises 29 sections. Ignore the mane and lower body.
function shoulder(mesh,lite){
  const n=lite?16:36,base=16*(n+1)
  const skin=Array.from({length:29*(n+1)},point)
  const index=mesh.geometry.index.array
  return path=>{
    for(let i=base;i<skin.length;i++)mesh.getVertexPosition(i,skin[i])
    let margin=1
    for(const pt of path){
      const {x,y,z}=pt
      if(z<.47||z>1.07)continue
      const side=Math.sign(x)
      for(let j=16*n*6;j<28*n*6;j+=3){
        const A=skin[index[j]],B=skin[index[j+1]],C=skin[index[j+2]]
        if(y<min(A.y,B.y,C.y)||y>max(A.y,B.y,C.y)||z<min(A.z,B.z,C.z)||z>max(A.z,B.z,C.z))continue
        const dy=B.y-A.y,dz=B.z-A.z,ey=C.y-A.y,ez=C.z-A.z,oy=y-A.y,oz=z-A.z
        const det=dy*ez-dz*ey
        if(abs(det)<1e-12)continue
        const u=(oy*ez-oz*ey)/det,t=(dy*oz-dz*oy)/det
        if(u>=0&&t>=0&&u+t<=1)margin=min(margin,side*(x-(A.x*(1-u-t)+B.x*u+C.x*t)))
      }
    }
    return margin
  }
}

let rides=0,meetings=0,samples=0,checked=0,minimum=1,drift=0,yieldMin=1,change=0
function exercise(id,root,run,lite,moving){
  const mesh=root.getObjectByName('Horse and tack'),{geometry,skeleton}=mesh
  const rider=root.getObjectByName('rider · distance')
  const {skinIndex}=geometry.attributes
  const n=lite?4:6,step=lite?2:4
  const first=mesh.getObjectByName('Left rein cheek')
  let j=0
  while(j<skinIndex.count&&skeleton.bones[skinIndex.getX(j)]!==first)j++
  assert.ok(j<skinIndex.count)
  const start=j-step*(n+1)
  if(!moving&&meetings<2)attached(geometry,lite,step,start,rider)
  const path=Array.from({length:14*step+1},point)
  const clearance=shoulder(mesh,lite)
  const poll=mesh.getObjectByName('Poll'),seat=mesh.getObjectByName('Rider seat')
  const sides=[-1,1].map(s=>({
    s,hand:rider.skeleton.bones[s<0?5:8],
    grip:mesh.getObjectByName((s<0?'Left':'Right')+' rein grip'),
    low:2,high:0,first:point(),travel:0
  }))
  const reset=[]
  let lo=4,hi=0
  for(let i=0;i<=152;i++){
    run(i*.25)
    root.updateMatrixWorld(true)
    if(i===0)for(const joint of skeleton.bones)reset.push(joint.matrixWorld.clone())
    let sum=0
    for(let k=0;k<path.length;k++){
      const d=start+k*(n+1)
      mesh.getVertexPosition(d,a)
      mesh.getVertexPosition(d+n/2,b)
      path[k].copy(a).lerp(b,.5)
      if(k)sum+=path[k].distanceTo(path[k-1])
    }
    lo=min(lo,sum)
    hi=max(hi,sum)
    if(i%19===0){
      minimum=min(minimum,clearance(path))
      checked++
    }
    for(const side of sides){
      const {s,hand,grip}=side
      const end=s<0?0:path.length-1,at=end-5*step*s
      near(p.copy(path[end]).applyMatrix4(mesh.matrixWorld),
        q.set(.1*s,-.357,.209).applyMatrix4(poll.matrixWorld))
      p.copy(path[at]).applyMatrix4(mesh.matrixWorld)
      near(p,grip.getWorldPosition(q))
      near(p,hand.getWorldPosition(q))
      seat.worldToLocal(p)
      if(!i)side.first.copy(p)
      side.travel=max(side.travel,p.distanceTo(side.first))
      let span=0
      for(let k=end;k!==at;k-=s)span+=path[k].distanceTo(path[k-s])
      assert.ok(span-path[end].distanceTo(path[at])>.021,id+' taut rein')
      side.low=min(side.low,span)
      side.high=max(side.high,span)
    }
    samples++
  }
  run(0)
  root.updateMatrixWorld(true)
  skeleton.bones.forEach((joint,i)=>assert.ok(joint.matrixWorld.equals(reset[i]),id+' '+joint.name))
  for(const {low,high,travel} of sides){
    yieldMin=min(yieldMin,travel)
    change=max(change,high-low)
  }
  drift=max(drift,hi-lo)
  if(moving)rides++
  else meetings++
}

for(const id of Object.keys(cast)){
  const plan=scenes(id,()=>0).find(p=>p.kind==='mount')
  if(plan)for(const lite of [true,false]){
    const group=new T.Group(),run=company(T,group,plan,{lite})
    exercise(id,group,t=>run(t,false),lite,false)
  }
  const k=errands[id].findIndex(([r])=>r==='rider')
  if(k<0)continue
  const route=errands[id][k],seed=hash(id+'/route/'+k)
  const turn=(seed%2?1:-1)/route[3]
  const [,coat,trim]=cast[id]
  for(const lite of [true,false]){
    const horse=makeHorse(T,{mode:'mount',seed,turn,site:id,cloth:coat,lite})
    const actor=person(T,{role:'rider',seed,coat,trim,lite,rider:{id,patrol:true,turn,grip:horse.grip}})
    horse.saddle.add(actor.group)
    exercise(id,horse.root,t=>{
      const r=journey(route,t,seed)
      horse.update(t,r.speed,r.distance)
      actor.update(t,false,r)
    },lite,true)
  }
}
const mm=x=>(x*1000).toFixed(1)
console.log(`Ridden tack across ${rides} patrols and ${meetings} stationary builds, ${samples} paired poses. Minimum hand travel ${mm(yieldMin)} mm. Maximum bit to palm length change ${mm(change)} mm, whole rein ${mm(drift)} mm. Minimum sampled lateral margin at the neck ${mm(minimum)} mm over ${checked} poses.`)
assert.equal(rides,22)
assert.equal(meetings,22)
assert.ok(minimum>.009&&yieldMin>.012&&change<.1&&drift<.03)
