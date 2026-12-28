import assert from 'node:assert/strict'
import {errands,journey} from './errands.mjs'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'

const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T=require('three')
const built=await require('esbuild').build({
  entryPoints:[fileURLToPath(new URL('stud.js',import.meta.url))],
  bundle:true,write:false,format:'esm'
})
const {makeHorse}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].contents).toString('base64'))
const v=new T.Vector3(),hand=new T.Vector3()
const modes=['idle','graze','pack','mount','cart','carriage']
const coats=['seal','dun','black','grey','bay','chestnut','flaxen','roan']
const near=(a,b,t=1e-6)=>assert.ok(Math.abs(a-b)<=t,`${a} versus ${b}`)
let cases=0,frames=0,clearance=1

for(const lite of [false,true]){
  let bareCount=0
  for(const [id,mode] of modes.entries()){
    const coat=coats[(id+(lite?4:0))%coats.length]
    const {root,update,saddle}=makeHorse(T,{lite,mode,coat,seed:id*601+11})
    const [mesh,shadow]=root.children
    assert.equal(root.children.length,2)
    assert.ok(mesh.isSkinnedMesh&&mesh.castShadow&&mesh.receiveShadow)
    assert.equal(shadow.material.depthWrite,false)
    assert.equal(Boolean(mesh.material.normalMap),!lite)
    const g=mesh.geometry,bones=mesh.skeleton.bones
    const {position,skinIndex,skinWeight}=g.attributes
    if(mode==='idle')bareCount=position.count
    for(const attribute of Object.values(g.attributes)){
      assert.equal(attribute.count,position.count)
      assert.ok(attribute.array.every(Number.isFinite))
    }
    assert.ok(g.index.array.every(index=>index<position.count))
    assert.ok(skinIndex.array.every(index=>index<bones.length))
    for(let i=0;i<position.count;i++)near(skinWeight.getX(i)+skinWeight.getY(i),1)
    const wheels=bones.filter(b=>b.name==='Rolling axle')
    assert.equal(wheels.length,mode==='cart'?1:mode==='carriage'?2:0)
    const hooves=bones.filter(b=>/ hoof$/.test(b.name))
    assert.equal(hooves.length,4)
    const links=hooves.flatMap(b=>{
      const name=b.name.slice(0,-4)
      const upper=bones.find(n=>n.name===name+'upper')
      const cannon=bones.find(n=>n.name===name+'cannon')
      return [[upper,cannon,upper.position.distanceTo(cannon.position)],
        [cannon,b,cannon.position.distanceTo(b.position)]]
    })
    const last=new Map()
    for(let j=0;j<=42;j++){
      const distance=j*1.23/42
      update(distance,1,distance)
      root.updateMatrixWorld(true)
      for(const [a,b,length] of links)near(a.position.distanceTo(b.position),length)
      for(const axle of wheels)near(axle.rotation.x*axle.position.y,distance)
      for(const hoof of hooves){
        if(hoof.position.y>.161001){last.delete(hoof);continue}
        const z=hoof.position.z+distance
        if(last.has(hoof))near(last.get(hoof),z)
        last.set(hoof,z)
      }
      assert.ok(last.size>=2,'At least two feet planted during the walk')
      if(mode==='mount'){
        saddle.getWorldPosition(v)
        near(v.y,1.49,.028)
      }
      if(wheels.length||j%14===0){
        for(let i=0;i<position.count;i++){
          mesh.getVertexPosition(i,v)
          assert.ok(Number.isFinite(v.x+v.y+v.z)&&mesh.boundingSphere.containsPoint(v))
          assert.ok(v.y>-.002,`${mode} below ground at ${v.y}`)
          if(i>=bareCount||!wheels.length||v.z> .43||v.z< -1.59)continue
          const shaft=.711+.334*(v.z+1.588)/2.008
          if(Math.abs(v.y-shaft)<.061)clearance=Math.min(clearance,.402-Math.abs(v.x))
        }
      }
      frames++
    }
    // Resting and replaying after a walk must return the feet to their
    // bind locations and the same clock value to the same entire pose.
    update(4);root.updateMatrixWorld(true)
    const pose=bones.map(b=>b.matrixWorld.clone())
    update(11,1.29);update(4);root.updateMatrixWorld(true)
    bones.forEach((b,i)=>assert.ok(pose[i].equals(b.matrixWorld)))
    for(const hoof of hooves)near(hoof.position.y,.161)
    cases++
  }
}
assert.ok(clearance>.015,'The horse must clear both shafts')

// On a circle, the planted hoof should remain at the same world
// point, including the toe. Check both turn directions and all radii.
let routes=0
for(const [id,paths] of Object.entries(errands)){
  const i=paths.findIndex(route=>route[0]==='rider')
  if(i<0)continue
  const route=paths[i],radius=route[3]
  let seed=2166136261
  for(const c of id+'/route/'+i)seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0
  const turn=(seed%2?1:-1)/radius
  const {root,update}=makeHorse(T,{mode:'mount',seed,turn,lite:true})
  const hooves=root.children[0].skeleton.bones.filter(b=>b.name.endsWith(' hoof'))
  const last=new Map()
  let samples=0
  for(let step=0;step<780;step++){
    const t=step*.05
    const q=journey(route,t,seed)
    near(Math.hypot(q.x-route[1],q.n-route[2]),radius)
    const next=journey(route,t+.0001,seed)
    if(q.speed>.01){
      const yaw=Math.atan2(next.x-q.x,q.n-next.n)
      near(Math.cos(yaw-q.yaw),1)
    }
    if(q.speed<.61){last.clear();continue}
    root.rotation.y=q.yaw
    root.position.set(q.x,0,-q.n)
    update(t,q.speed,q.distance)
    root.updateMatrixWorld(true)
    for(const hoof of hooves){
      if(hoof.position.y>.161000001){last.delete(hoof);continue}
      v.set(0,-.161,.108).applyMatrix4(hoof.matrixWorld)
      if(last.has(hoof))near(v.distanceTo(last.get(hoof)),0)
      last.set(hoof,v.clone())
      samples++
    }
  }
  assert.ok(samples>100)
  routes++
}

// Test a moving lead hand over a rotated, scaled pony, with a sloping
// yard. The groom remains a sibling, never a child of the horse's rig.
for(const leadSide of [-1,1]){
  const ground=(u,v)=>.023*u-.015*v
  const {root,update,hold}=makeHorse(T,{mode:'idle',seed:1986,leadSide,ground})
  root.rotation.y=.931;root.position.set(-.042,.025,.071)
  const knot=root.getObjectByName('Lead knot')
  for(let j=0;j<28;j++){
    update(j*.37)
    hand.set(leadSide*1.36,1.01+.039*Math.sin(j),.78)
    hold(hand)
    root.updateMatrixWorld(true)
    near(knot.getWorldPosition(v).distanceTo(hand),0)
  }
  const shadow=root.children[1].geometry.attributes.position
  for(let j=0;j<shadow.count;j++){
    v.fromBufferAttribute(shadow,j).multiply(root.scale)
    near(v.y,ground(v.x,v.z)+.008*root.scale.y)
  }
}
console.log(`Passed ${cases} horse builds, ${frames} walking poses, ${routes} exercise circuits, planted feet, wheel travel, saddle, both lead hands and terrain. Minimum shaft clearance ${(clearance*1000).toFixed(1)} mm.`)
