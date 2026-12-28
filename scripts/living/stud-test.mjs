import assert from 'node:assert/strict'
import {cast} from './cast.mjs'
import {errands,journey} from './errands.mjs'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'

const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T=require('three')
const built=await require('esbuild').build({
  stdin:{
    contents:"export {makeHorse} from './stud.js'; export {packs,carts,parties} from './stud-loads.js'",
    resolveDir:fileURLToPath(new URL('.',import.meta.url))
  },
  bundle:true,write:false,format:'esm'
})
const {makeHorse,packs,carts,parties}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].contents).toString('base64'))
const v=new T.Vector3(),hand=new T.Vector3()
const modes=['idle','graze','pack','mount','cart','carriage']
const coats=['seal','dun','black','grey','bay','chestnut','flaxen','roan']
const near=(a,b,t=1e-6)=>assert.ok(Math.abs(a-b)<=t,`${a} versus ${b}`)
let cases=0,frames=0,clearance=1,restFrames=0
// Probe the bind pose from below. Two distinct intersections give
// the outer surface of the leather and the coat immediately behind.
const pick=new T.Raycaster()
const both=new T.MeshBasicMaterial({side:T.DoubleSide})
let belts=0,deepest=0
function checkTack(g,mode){
  const riding=mode==='mount'||mode==='pack'
  const model=new T.Mesh(g,both)
  function sample(x,y,z,dx,dy,far){
    pick.ray.origin.set(x,y,z)
    pick.ray.direction.set(dx,dy,0)
    pick.far=far
    return pick.intersectObject(model,false).map(p=>p.distance)
      .filter((d,i,a)=>i===0||d-a[i-1]>.00001)
  }
  for(const x of [-.23,-.16,0,.16,.23]){
    const [leather,belly]=sample(x,.5,riding?.171:.1,0,1,.42)
    const thickness=belly-leather
    assert.ok(thickness>.003&&thickness<.011,mode+' girth at '+x+' measured '+thickness)
    deepest=Math.max(deepest,thickness)
    belts++
  }
  // Both sides of the cloth must clear the rear of the barrel.
  if(riding)for(const s of [-1,1])for(const z of [-.45,-.423]){
    const hits=sample(s*.48,1.012,z,-s,0,.209)
    assert.ok(hits.length>=3&&hits[1]<.163&&hits[2]>.171,mode+' saddlecloth at '+z)
  }
}
const blinkStarts=new Set()
function checkRest(model,mode,lite){
  const {root,update}=model
  const [horse,marks]=root.children
  const chin=root.getObjectByName('Jaw'),nose=root.getObjectByName('Nostril 1')
  const eye=root.getObjectByName('Eye 1'),tail=root.getObjectByName('Tail')
  const ear=root.getObjectByName('Ear 1'),other=root.getObjectByName('Ear -1')
  const neck=root.getObjectByName('Neck')
  const toes=horse.skeleton.bones.filter(b=>b.name.endsWith(' hoof'))
  update(0)
  root.updateMatrixWorld(true)
  const version=marks.geometry.attributes.position.version
  const stance=toes.map(b=>b.matrixWorld.clone())
  let firstBlink,flare=1,chew=0,ears=0,swish=0,left=0,right=0,lowest=5
  for(let j=0;j<720;j++){
    const t=j/20
    update(t)
    root.updateMatrixWorld(true)
    for(let i=0;i<4;i++)assert.ok(toes[i].matrixWorld.equals(stance[i]))
    if(eye.scale.y<.31)firstBlink??=j
    ears=Math.max(ears,Math.abs(ear.rotation.x-other.rotation.x))
    flare=Math.max(flare,nose.scale.z)
    chew=Math.max(chew,chin.rotation.x)
    swish=Math.max(swish,Math.abs(tail.rotation.z))
    left=Math.min(left,neck.rotation.y)
    right=Math.max(right,neck.rotation.y)
    lowest=Math.min(lowest,v.set(0,-.326,.223).applyMatrix4(chin.matrixWorld).y)
    restFrames++
  }
  assert.equal(marks.geometry.attributes.position.version,version)
  assert.ok(firstBlink!==undefined&&flare>1.13&&chew>.009&&ears>.19)
  assert.ok(swish>.15&&left<-.023&&right>.023&&lowest>0)
  if(!lite)blinkStarts.add(firstBlink)
  // The idle gestures must leave no residual movement on the full
  // walking pose, irrespective of which timestamp preceded it.
  update(4.2,1.2,5.04)
  root.updateMatrixWorld(true)
  const gait=horse.skeleton.bones.map(b=>b.matrixWorld.clone())
  update(23.7)
  update(4.2,1.2,5.04)
  root.updateMatrixWorld(true)
  horse.skeleton.bones.forEach((b,i)=>assert.ok(gait[i].equals(b.matrixWorld)))
}

for(const lite of [false,true]){
  let bareCount=0
  for(const [id,mode] of modes.entries()){
    const coat=coats[(id+(lite?4:0))%coats.length]
    const model=makeHorse(T,{lite,mode,coat,seed:id*601+11})
    const {root,update,saddle}=model
    checkRest(model,mode,lite)
    const [mesh,shadow]=root.children
    assert.equal(root.children.length,2)
    assert.ok(mesh.isSkinnedMesh&&mesh.castShadow&&mesh.receiveShadow)
    assert.equal(shadow.material.depthWrite,false)
    assert.equal(Boolean(mesh.material.normalMap),!lite)
    const g=mesh.geometry,bones=mesh.skeleton.bones
    const {position,skinIndex,skinWeight}=g.attributes
    if(mode==='idle')bareCount=position.count
    if(['cart','carriage','pack','mount'].includes(mode))checkTack(g,mode)
    const tail=bones.findIndex(b=>b.name==='Dock')
    const tip=bones.findIndex(b=>b.name==='Tail')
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
          const joint=skinIndex.getX(i)
          if(joint===tail||joint===tip){
            assert.ok(v.y>.023,'Tail intersects the ground')
            if(wheels.length)assert.ok(v.z> -1.49,'Tail approaches the wagon')
          }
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
assert.ok(blinkStarts.size>4,'Resting horses should blink independently')

// Each working horse has its own load. Compare rigs against the same
// animal without a site to catch changes to the random sequence, pose
// or axle spacing. Cargo must stay inside the existing draw and bounds.
let variants=0
for(const [mode,loads,full,compact] of [
  ['pack',packs,28500,10000],['cart',carts,35500,14500],['carriage',parties,41500,17500]
]){
  const sites=Object.keys(cast).filter(id=>cast[id].slice(4).some(([key])=>key.startsWith(mode+':')))
  assert.deepEqual(Object.keys(loads).sort(),sites.sort())
  for(const lite of [false,true]){
    const opts={mode,lite,seed:301}
    const reference=makeHorse(T,opts)
    reference.update(3.4,1.1,3.74)
    reference.root.updateMatrixWorld(true)
    const rig=reference.root.children[0].skeleton.bones
    const signatures=new Set()
    for(const site of sites){
      const {root,update}=makeHorse(T,{...opts,site,cloth:cast[site][1]})
      update(3.4,1.1,3.74)
      root.updateMatrixWorld(true)
      const mesh=root.children[0],g=mesh.geometry
      assert.equal(root.children.length,2)
      assert.equal(g.groups.length,0)
      assert.ok(g.index.count/3<=(lite?compact:full),site)
      mesh.skeleton.bones.forEach((b,i)=>assert.ok(b.matrixWorld.equals(rig[i].matrixWorld),site+' '+b.name))
      const {position,skinIndex}=g.attributes
      let signature=0
      for(let i=0;i<position.count;i++){
        v.fromBufferAttribute(position,i)
        signature+=v.x+3*v.y+7*v.z
        const bone=mesh.skeleton.bones[skinIndex.getX(i)].name
        if(mode==='pack'&&bone==='Barrel')assert.ok(Math.abs(v.x)<.63,site)
        if(bone==='Frame'&&v.z< -1.545){
          assert.ok(Math.abs(v.x)<.76&&v.z> -4.4,site)
          assert.ok(v.y<(mode==='cart'?1.83:2.41),site)
        }
        mesh.getVertexPosition(i,v)
        assert.ok(mesh.boundingSphere.containsPoint(v)&&v.y>-.002,site)
      }
      signatures.add(signature)
      variants++
    }
    assert.equal(signatures.size,sites.length)
  }
}
console.log(`Checked ${variants} site loads for rig, clearance, variety and triangle budgets.`)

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

// Locate the centre vertex of a projected patch. A stance test must
// measure the sole in world space, not just the leg bone above it.
function centre({position,stamp},x,z){
  for(let i=0;i<position.count;i++){
    if(stamp.getX(i)||stamp.getY(i))continue
    if(Math.hypot(position.getX(i)-x,position.getZ(i)-z)<1e-6)return i
  }
  assert.fail('Missing contact at '+x+', '+z)
}

let contacts=0,tyres=0,gap=0
for(const lite of [true,false]){
  const turn=1/3.3
  const ground=(x,z)=>.072*x-.046*z
  let c=1,s=0
  const local=(x,z)=>ground(x*c+z*s,z*c-x*s)
  const horse=makeHorse(T,{mode:'mount',turn,lite,ground:local})
  const [mesh,shadow]=horse.root.children
  const marks=shadow.geometry.attributes
  const feet=mesh.skeleton.bones.filter(b=>b.name.endsWith(' hoof'))
  const last=new Map()
  for(let j=0;j<=84;j++){
    const d=j*1.23/84
    c=Math.cos(d*turn);s=Math.sin(d*turn)
    const x=(1-c)/turn,z=s/turn
    horse.root.position.set(x,ground(x,z),z)
    horse.root.rotation.y=d*turn
    horse.update(d,1,d)
    horse.root.updateMatrixWorld(true)
    for(const foot of feet){
      v.set(0,-.161,.07).applyMatrix4(foot.matrix)
      const i=centre(marks,v.x,v.z)
      const lift=v.y-local(v.x,v.z)
      near(marks.position.getY(i),local(v.x,v.z)+.008)
      const soft=marks.stamp.getZ(i),core=marks.stamp.getW(i)
      assert.ok(soft>0&&soft+core<1)
      if(lift>.071){near(core,0);assert.ok(soft<.21)}
      if(lift>1e-6){last.delete(foot);continue}
      near(soft+core,.95)
      for(const [u,w] of [[-.06,.07],[.06,.07],[0,0],[0,.145]]){
        v.set(u,-.161,w).applyMatrix4(foot.matrixWorld)
        near(v.y,ground(v.x,v.z))
      }
      if(last.has(foot))near(v.distanceTo(last.get(foot)),0)
      last.set(foot,v.clone())
      contacts++
    }
    assert.ok(last.size>=2)
  }
  for(const mode of ['cart','carriage']){
    let samples=0
    const track=(x,z)=>.042*x-.035*z+.011*Math.sin(2.2*z)*(1+.82*x)
    const {root,update}=makeHorse(T,{mode,lite,ground:(x,z)=>{samples++;return track(x,z)}})
    const [model,shade]=root.children
    const marks=shade.geometry.attributes
    assert.equal(root.children.length,2)
    assert.ok(samples<=140)
    samples=0
    update(4)
    assert.equal(samples,0,'A resting vehicle should reuse the terrain samples')
    root.updateMatrixWorld(true)
    for(let i=0;i<marks.position.count;i++){
      v.fromBufferAttribute(marks.position,i)
      near(v.y,track(v.x,v.z)+.008)
    }
    const axles=model.skeleton.bones.filter(b=>b.name==='Rolling axle')
    for(const axle of axles)for(const side of [-1,1]){
      v.set(.813*side,-axle.position.y,0).applyMatrix4(axle.matrixWorld)
      gap=Math.max(gap,Math.abs(v.y-track(v.x,v.z)))
      const i=centre(marks,v.x,v.z)
      assert.ok(marks.stamp.getW(i)>.51)
      tyres++
    }
  }
}
assert.ok(gap<.001,'Wheel too far from the road '+gap)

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
console.log(`Checked ${belts} girth samples, saddlecloth clearance and tail sweep. Largest vertical leather depth ${(deepest*1000).toFixed(1)} mm.`)
console.log(`Checked ${restFrames} resting poses, eye, ear, tail, jaw and nostril motion and the switch back to walking.`)
console.log(`Checked ${contacts} planted soles on a slope and ${tyres} wheel contacts. Largest tyre gap ${(gap*1000).toFixed(2)} mm.`)
console.log(`Passed ${cases} horse builds, ${frames} walking poses, ${routes} exercise circuits, planted feet, wheel travel, saddle, both lead hands and terrain. Minimum shaft clearance ${(clearance*1000).toFixed(1)} mm.`)
