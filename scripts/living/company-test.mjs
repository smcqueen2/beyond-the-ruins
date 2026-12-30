// Exercise the cast as one company, including camera and era changes.
// people-test.mjs checks the asynchronous portraits against real GLBs.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {runInNewContext} from 'node:vm'
import {cast} from './cast.mjs'
import {craft} from './craft.mjs'
import {subjects} from './plates.mjs'
import {careFrame,careStart,careView} from './horse-care.mjs'
import {roadView,roadFrame} from './road.mjs'
import {meeting,meetingFrame,patrols,watchPoint,attention} from './riding-party.mjs'
import {guilds,blows,cuttingEdge} from './guilds.mjs'
import {arrival} from './arrival.mjs'
import {kitchens} from './kitchens.mjs'
import {hounds} from './hounds.mjs'
import {falconry} from './falconry.mjs'
import {errands,journey,linenPeriod,rootPeriod} from './errands.mjs'

const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T=require('three')
const here=fileURLToPath(new URL('./',import.meta.url))
const built=require('esbuild').buildSync({
  stdin:{resolveDir:here,contents:"export * from './company.js';export {occupations,eyeLevel} from './people.js';export {marketSubject} from './trade-market.js'"},
  platform:'node',bundle:true,write:false,format:'cjs',external:['three']
})
const lib={}
new Function('module','require',built.outputFiles[0].text)(lib,require)
const {scenes,viewpoints,settlement,riding,wagonFrame,occupations,eyeLevel,marketFor,marketSubject}=lib.exports
const {ruins}=runInNewContext(await readFile(new URL('../../assets/ruins.js',import.meta.url),'utf8')+';catalogue')
const ids=Array.from(ruins,r=>r.id).sort()
assert.deepEqual(Object.keys(cast).sort(),ids)
assert.deepEqual(Object.keys(craft).sort(),ids)
assert.equal(new Set(ids.map(id=>craft[id][3])).size,ids.length)
assert.equal(new Set(ids.map(id=>craft[id][4])).size,ids.length)
assert.deepEqual(Object.keys(errands).sort(),ids)
assert.deepEqual(Object.keys(arrival).sort(),ids.filter(id=>subjects(id).some(s=>s.kind==='carriage')))
assert.equal(new Set(Object.values(arrival).map(p=>p.title)).size,5)
assert.deepEqual(Object.keys(kitchens).sort(),ids.filter(id=>subjects(id).some(s=>s.kind==='kitchen')))
assert.deepEqual(Object.keys(guilds).sort(),ids.filter(id=>subjects(id).some(s=>s.kind==='workshop')))
assert.deepEqual(Object.keys(guilds).sort(),ids.filter(id=>subjects(id).some(s=>s.kind==='mallet')))
for(const field of ['title','detail','note','task','coat']){
  assert.equal(new Set(Object.values(guilds).map(p=>p[field])).size,10,field)
}
assert.deepEqual(Object.keys(hounds).sort(),ids.filter(id=>subjects(id).some(s=>s.kind==='hound')))
assert.deepEqual(Object.keys(falconry).sort(),ids.filter(id=>subjects(id).some(s=>s.kind==='falcon')))
assert.equal(new Set(ids.map(id=>cast[id][0])).size,ids.length)
assert.equal(new Set(ids.map(id=>cast[id][1])).size,ids.length)

globalThis.document={body:{dataset:{}}}
globalThis.location={search:''}
const height=(x,n)=>.009*x+.013*n
const v=([x,n,h])=>new T.Vector3(x,h,-n)
const camera=new T.PerspectiveCamera(50,1.61,.08,800)
const seeds=new Set(),roles=new Set(),notes=new Set()
assert.deepEqual(Object.keys(patrols).sort(),ids.filter(id=>errands[id].some(([role])=>role==='rider')))
const mountedEvents=ids.flatMap(id=>subjects(id).filter(s=>s.kind==='meeting'||s.kind==='patrol'))
assert.equal(new Set(mountedEvents.map(s=>s.label)).size,22)
assert.equal(new Set(mountedEvents.map(s=>s.note)).size,22)
const stops=ids.flatMap(id=>subjects(id).filter(s=>s.kind==='carter'||s.kind==='welcome'))
assert.equal(stops.filter(s=>s.kind==='carter').length,7)
assert.equal(stops.filter(s=>s.kind==='welcome').length,5)
assert.equal(new Set(stops.map(s=>s.label)).size,12)
assert.equal(new Set(stops.map(s=>s.note)).size,12)
let windowRays=0,roadPoses=0,meetingPoses=0,carePoses=0,wagonPoses=0,counters=0,flocks=0,tables=0,travellers=0,people=0,horses=0,rides=0
// Sample the actual skinned silhouette while the team is at rest.
// The other three viewers have separate lens and layout controls.
function checkWagon(plan,group){
  const {scale,offset}=wagonFrame(plan)
  const lens=new T.PerspectiveCamera(48,1,.08,2000)
  lens.position.copy(v(plan.eye))
  lens.lookAt(v(plan.look))
  lens.zoom=scale*360/840
  lens.setViewOffset(360,840,offset*scale*360,0,360,840)
  lens.updateMatrixWorld()
  const point=new T.Vector3()
  let left=1,right=-1
  group.getObjectByName('Horse and tack').traverseVisible(mesh=>{
    if(!mesh.isMesh||mesh.material.transparent)return
    if(mesh.isSkinnedMesh)mesh.skeleton.update()
    for(let i=0;i<mesh.geometry.attributes.position.count;i+=3){
      mesh.getVertexPosition(i,point).applyMatrix4(mesh.matrixWorld).project(lens)
      left=Math.min(left,point.x)
      right=Math.max(right,point.x)
    }
  })
  assert(left>-.95&&right<.95&&right-left>1.48,plan.id+' team outside mobile frame '+[left,right])
  wagonPoses++
}
// Close, wide and interior viewpoints use the same group and absolute
// time. Measure the two heads and the working hands in a portrait crop
// with a second terrain profile exercised in clearance-test.mjs.
function checkRoad(plan,group,views,frame){
  const {id,role}=plan
  const shot=views.find(v=>v.source===plan.key)
  assert.equal(shot.label,roadView(id).label)
  assert(shot.note.includes(roadView(id).note))
  const seat=group.getObjectByName('Passenger bench')
  const host=group.getObjectByName(role+' · distance').skeleton.bones
  const guest=seat?.getObjectByName('passenger · distance').skeleton.bones
  const horse=group.getObjectByName('Horse and tack')
  const {scale,offset}=roadFrame(id)
  const lens=new T.PerspectiveCamera(48,1,.06,800)
  lens.position.copy(v(shot.eye))
  lens.lookAt(v(shot.look))
  lens.zoom=scale*390/844
  lens.setViewOffset(390,844,offset*scale*390,0,390,844)
  lens.updateMatrixWorld()
  const point=new T.Vector3()
  const marks=[]
  for(const s of [-1,1]){
    for(const bones of guest?[host,guest]:[host]){
      marks.push([bones[2],.118*s,.143,.053],[bones[s<0?5:8],0,0,.052])
    }
    if(['kenfig','rhuddlan','tenby','coity'].includes(id)){
      marks.push([horse.getObjectByName('Nostril '+s),.04*s,-.061,.043],
        [horse.getObjectByName('Ear '+s),0,.18,.01])
    }
  }
  const pose=()=>[host[2],host[5],host[8],horse.getObjectByName('Poll'),
    ...(guest?[guest[2],guest[5],guest[8]]:[])].flatMap(b=>b.matrixWorld.toArray())
  let initial
  for(const t of [0,.29,.8,1.5,2.6,3.8,5.5,6.9,8.1,10,11.7,13,14.6,19,28.41,0]){
    frame(shot.eye,shot.look,t)
    assert(group.visible,id+' road')
    for(const [bone,x,y,z] of marks){
      point.set(x,y,z).applyMatrix4(bone.matrixWorld).project(lens)
      assert(Math.abs(point.x)<1&&Math.abs(point.y)<1&&Math.abs(point.z)<1,
        id+' road '+bone.name+' '+t+' '+point.toArray())
    }
    if(guest){
      // Look into the actual opening. A bow or a sagging valance can
      // hide a face even with an unobstructed view of the yard.
      horse.skeleton.update()
      const nearEye=new T.Vector3(0,.144,.093).applyMatrix4(host[2].matrixWorld)
      for(const x of [-.031,.031]){
        const face=new T.Vector3(x,.144,.093).applyMatrix4(guest[2].matrixWorld)
        for(const eye of [lens.position,nearEye]){
          const dir=face.clone().sub(eye),distance=dir.length()
          const ray=new T.Raycaster(eye,dir.normalize(),.03,distance)
          const obstruction=ray.intersectObject(horse,false)[0]
          assert(!obstruction,id+' passenger behind frame '+t+' '+x+' '+(eye===nearEye?'from door':'from camera'))
          windowRays++
        }
      }
    }
    const actual=pose()
    if(!initial)initial=actual
    if(!t)assert.deepEqual(actual,initial,id+' road rewind')
    frame(plan.eye,plan.look,t)
    assert.deepEqual(pose(),actual,id+' road changed in the wide view')
    if(guest){
      const cabin=views.find(v=>v.key==='daily-passenger')
      frame(cabin.eye,cabin.look,t)
      assert.deepEqual(pose(),actual,id+' road changed inside the canopy')
    }
    roadPoses++
  }
}

// Check two people and the horse through a complete exchange in the
// combined viewer. The attendant's angle and the rider's hands must
// agree between the close and wide camera, including a rewind.
function checkMounted(plan,group,views,frame){
  const {id,role}=plan
  const shot=views.find(view=>view.source===plan.key)
  assert.equal(shot.label,meeting(id).label)
  assert(shot.note.includes(meeting(id).note))
  const {scale,offset}=meetingFrame(id)
  const lens=new T.PerspectiveCamera(48,1,.06,800)
  lens.position.copy(v(shot.eye))
  lens.lookAt(v(shot.look))
  lens.zoom=scale*390/844
  lens.setViewOffset(390,844,offset*scale*390,0,390,844)
  lens.updateMatrixWorld()
  const horse=group.getObjectByName('Horse and tack')
  const seated=group.getObjectByName('rider · distance').skeleton.bones
  const attendant=group.getObjectByName(role+' · distance').skeleton.bones
  const marks=[]
  for(const side of [-1,1]){
    marks.push([seated[2],.14*side,.20,.045],[attendant[2],.134*side,.15,.045],
      [horse.getObjectByName('Nostril '+side),.04*side,-.061,.043],
      [horse.getObjectByName('Ear '+side),0,.18,.01])
  }
  const point=new T.Vector3()
  const pose=()=>[seated[2],attendant[2],seated[5],seated[8],horse.getObjectByName('Poll')]
    .flatMap(o=>o.matrixWorld.toArray())
  let initial
  for(const t of [0,.24,.6,1.2,2,2.54,3.2,4.38,5.82,7.15,9.43,12,16,23.5,41,0]){
    frame(shot.eye,shot.look,t)
    assert(group.visible,id+' meeting')
    for(const [bone,x,y,z] of marks){
      point.set(x,y,z).applyMatrix4(bone.matrixWorld).project(lens)
      assert(Math.abs(point.x)<.997&&Math.abs(point.y)<1&&Math.abs(point.z)<1,id+' meeting '+t+' '+point.toArray())
    }
    const atRest=pose()
    if(!initial)initial=atRest
    if(!t)assert.deepEqual(atRest,initial,id+' rewind')
    frame(plan.eye,plan.look,t)
    assert.deepEqual(pose(),atRest,id+' different action when changing cameras')
    meetingPoses++
  }
}

// Check actual lead and hand attachments after the settlement's own
// actor ordering, with a tilted yard and both close and wide cameras.
const approaches=new Set(),openings=new Set()
let sharedHair
function checkHandler(plan,group,views,frame){
  const {id,role,kind}=plan
  const shot=views.find(v=>v.source===plan.key)
  assert.equal(shot.label,careView(plan).label)
  assert(shot.eye.every(Number.isFinite)&&shot.look.every(Number.isFinite))
  const title=id+' '+shot.key
  const horse=group.getObjectByName('Horse and tack')
  const knot=horse.getObjectByName('Lead knot')
  assert.equal(!!knot,role==='groom',title)
  const coat=group.getObjectByName(role+' · distance')
  const bones=coat.skeleton.bones
  const {scale,offset}=careFrame(plan)
  const lens=new T.PerspectiveCamera(48,1,.06,800)
  lens.position.copy(v(shot.eye))
  lens.lookAt(v(shot.look))
  lens.zoom=scale*390/844
  lens.setViewOffset(390,844,offset*scale*390,0,390,844)
  lens.updateMatrixWorld()
  const pos=new T.Vector3()
  const marks=[]
  for(const sign of [-1,1]){
    marks.push([bones[2],sign*.143,.145,.06],
      [horse.getObjectByName('Nostril '+sign),sign*.04,-.063,.04],
      [horse.getObjectByName('Ear '+sign),0,.178,.01])
  }
  const held=bones[5],free=bones[8]
  if(kind==='stable'&&!plan.indoors){
    // Characteristic approaches in stall coordinates, independent of
    // how the building turns in the landscape. Keep the peg, lower
    // edge of the kit and pail rim beside both hands on a narrow phone.
    const [x,n]=plan.origin,a=plan.angle
    const dx=shot.eye[0]-x,dn=shot.eye[1]-n
    approaches.add((dx*Math.cos(a)+dn*Math.sin(a)).toFixed(1))
    openings.add(careStart(plan))
    marks.push([held,0,0,0],[free,0,0,0])
    for(const point of [[.937,1.56,.971],[.83,1.54,.56],[1.09,1.56,.59],[.58,.93,.39]]){
      const p=v(plan.at(...point)).project(lens)
      assert(Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))<1,title+' cropped fittings')
    }
  }
  let rest
  for(const t of [0,.52,2.6,5.8,9.47,11.3,15.17,17.94,21.5,26,33,37,0]){
    frame(shot.eye,shot.look,t)
    assert(group.visible,title)
    if(kind==='stable'&&!plan.indoors){
      // An elbow can extend past both palms seen down the rail.
      for(let j=0;j<coat.geometry.attributes.position.count;j++){
        coat.getVertexPosition(j,pos).applyMatrix4(coat.matrixWorld).project(lens)
        assert(Math.abs(pos.x)<.999,title+' cropped sleeve '+pos.x)
      }
    }
    for(const [bone,x,y,z] of marks){
      pos.set(x,y,z).applyMatrix4(bone.matrixWorld).project(lens)
      assert(Math.abs(pos.x)<.999&&Math.abs(pos.z)<1,title+' crop '+pos.toArray())
    }
    if(knot)assert(held.getWorldPosition(pos).distanceTo(knot.getWorldPosition(new T.Vector3()))<1e-6,title+' dropped lead')
    const pose=[held,free,horse.getObjectByName('Poll')].flatMap(o=>o.matrixWorld.toArray())
    if(!rest)rest=pose
    else if(t===0)assert.deepEqual(pose,rest,title+' replay')
    else assert.notDeepEqual(pose,rest,title+' idle')
    if(kind==='pack'&&['montgomery','dolwyddelan'].includes(id)&&t===0){
      const poll=horse.getObjectByName('Poll')
      const cheek=new T.Vector3(-.138,-.236,.193).applyMatrix4(poll.matrixWorld)
      assert(free.getWorldPosition(pos).distanceTo(cheek)<.036,title+' misses cheek on opening frame')
    }
    carePoses++
  }
}
for(const id of ids){
  const plans=scenes(id,height),ride=riding(id,height)
  const views=viewpoints(plans)
  const keys=views.map(v=>v.key)
  if(ride)keys.push('daily-ride',ride.seat.key)
  assert.deepEqual(keys,subjects(id).map(v=>v.key),id+' gallery and viewer order')
  const care=plans.filter(p=>p.kind==='stable'||p.kind==='pack')
  assert.equal(views.length,plans.length+3+care.length+Number(plans.some(p=>p.kind==='mount'))+Number(plans.some(p=>p.carriage))+Number(!!kitchens[id])+Number(!!arrival[id])+Number(!!guilds[id])+Number(['kenfig','coity','chepstow'].includes(id)))
  if(kitchens[id]){
    const pot=views.at(-4)
    assert.equal(pot.key,'daily-pot')
    assert.equal(pot.label,kitchens[id].detail)
    assert(pot.eye.every(Number.isFinite)&&pot.look.every(Number.isFinite))
  }
  const falcon=plans.find(p=>p.kind==='falcon')
  if(falcon)assert.equal(views.filter(v=>v.label===falcon.label).length,1,id+' ambiguous falconry stop')
  const delivery=views.at(-1)
  assert.equal(delivery.key,'daily-errand')
  assert.deepEqual(delivery.carry(0),{eye:delivery.eye,look:delivery.look})
  const bench=views.at(-2)
  assert.equal(bench.key,'daily-craft')
  const trader=plans.find(p=>p.kind===craft[id][0])
  assert(bench.note&&bench.eye.every(Number.isFinite)&&bench.look.every(Number.isFinite))
  const portrait=views.at(-3)
  assert.equal(portrait.key,'daily-portrait')
  assert(portrait.note&&portrait.eye.every(Number.isFinite)&&portrait.look.every(Number.isFinite))
  tables+=plans.length
  travellers+=errands[id].length
  assert.equal(new Set(plans.map(p=>p.key)).size,plans.length)
  for(const plan of plans){
    assert(!seeds.has(plan.seed))
    seeds.add(plan.seed)
    assert(!notes.has(plan.note)&&!plan.note.includes('undefined'),id+' '+plan.key+' needs its own incident')
    notes.add(plan.note)
    assert(plan.label&&plan.note&&plan.eye.every(Number.isFinite)&&plan.look.every(Number.isFinite))
    assert(Math.abs(plan.ground(0,0))<1e-8)
    if(plan.role)roles.add(plan.role)
    if(plan.birds)flocks++
    if(plan.guest)roles.add(plan.guest)
    if(plan.kind==='carriage')roles.add('passenger')
    if(['produce','bread','cloth','pottery','fish'].includes(plan.kind)){
      const targets=[[0,-.47,0],[.86,1.31,-2.23]].map(([x,z,yaw])=>{
        const {site,kind,subject}=marketFor(plan,x,z,yaw)
        assert.equal(site,id)
        assert.equal(kind,plan.kind)
        const point=new T.Vector3(...subject)
        assert(point.z>0)
        point.applyAxisAngle(new T.Vector3(0,1,0),yaw)
        return point.add(new T.Vector3(x,plan.ground(x,z),z))
      })
      assert(targets[0].distanceTo(targets[1])<1e-7,id+' customers disagree about the counter')
      const {x,y,z}=targets[0]
      assert(Math.abs(x)<1&&y>.83&&y<1.42&&z>0&&z<.66,id+' missing stock')
      counters++
    }
  }
  for(const [i,route] of errands[id].entries()){
    roles.add(route[0])
    const target=route[0]==='rider'&&watchPoint(plans)
    let last,weight=0,near=0,away=0
    for(let frame=0;frame<=1800;frame++){
      const pose=journey(route,frame/24,i*701+131)
      assert(Object.values(pose).every(Number.isFinite))
      assert(pose.speed>=0&&pose.speed<1.5)
      if(target){
        const gaze=attention(target,pose,height(pose.x,pose.n))
        const strength=gaze?.weight??0
        assert(strength>=0&&strength<=1)
        if(gaze){
          assert(Math.abs(gaze.dip)<.66&&Math.abs(gaze.turn)<.785)
          const angle=pose.yaw+gaze.turn
          const x=target[0]-pose.x,n=target[1]-pose.n
          assert(Math.abs(x*Math.cos(angle)+n*Math.sin(angle))<1e-7)
          assert(x*Math.sin(angle)-n*Math.cos(angle)>0)
        }
        if(last)assert(Math.abs(strength-weight)<.21,id+' sudden glance')
        if(strength>.96)near++
        if(strength<.05)away++
        weight=strength
      }
      if(last){
        const step=Math.hypot(pose.x-last.x,pose.n-last.n)
        assert(step<1.5/24,id+' discontinuous travel')
        assert(Math.cos(pose.yaw-last.yaw)>.99,id+' discontinuous turn')
      }
      last=pose
    }
    if(target)assert(near>24&&away>24,id+' never looks up or away')
  }
  let herd
  for(const lite of [true,false]){
    const scene=new T.Scene()
    const update=settlement(T,scene,plans,{lite})
    const root=scene.children[0]
    function frame(eye,look,t,visible=true){
      camera.position.copy(v(eye))
      camera.lookAt(v(look))
      update(camera,t,visible)
      assert.equal(document.body.dataset.dailyLife,visible?'castle':'off')
      assert.equal(root.visible,visible)
      if(visible){
        scene.updateMatrixWorld(true)
        root.traverseVisible(o=>assert(o.matrixWorld.elements.every(Number.isFinite),id+' '+o.name))
      }
    }
    frame(plans[0].eye,plans[0].look,0,false)
    for(const plan of plans){
      const group=root.getObjectByName(plan.label)
      for(const t of [0,2.6,2.6,19.7,0]){
        frame(plan.eye,plan.look,t)
        assert(group.visible&&group.children.length,id+' '+plan.label)
        if(plan.carriage&&!['ogmore','coity','newcastle'].includes(id))checkWagon(plan,group)
      }
      assert.equal(!!group.getObjectByName('Peregrine'),plan.kind==='falcon',id+' '+plan.label)
      assert.equal(!!group.getObjectByName('Hound'),plan.kind==='hound',id+' '+plan.label)
      assert.equal(!!group.getObjectByName('Poultry'),plan.birds)
      assert.equal(!!group.getObjectByName('Horse and tack'),plan.horse)
      const berth=group.getObjectByName('Passenger bench')
      assert.equal(!!berth,plan.kind==='carriage',id+' '+plan.kind)
      if(berth){
        const view=views.find(v=>v.key==='daily-passenger')
        const passenger=berth.getObjectByName('Household · passenger')
        const effects=berth.getObjectByName('Travelling effects')
        assert.equal(passenger.parent,berth)
        assert.equal(effects.parent,berth)
        assert.equal(berth.parent.name,'Frame')
        assert.equal(view.label,arrival[id].title)
        assert(view.note.includes(arrival[id].note))
        const stock=[group.getObjectByName('Horse and tack'),...effects.children.filter(o=>o.isMesh)]
        const material=passenger.getObjectByProperty('isSkinnedMesh',true).material
        assert.equal(material.customProgramCacheKey().endsWith('-cabin-1'),!lite)
        const shader={vertexShader:T.ShaderLib.standard.vertexShader,
          fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}}
        material.onBeforeCompile(shader)
        assert.ok(shader.vertexShader.includes('smallCut=vec4(position,_surface)'))
        assert.ok(shader.uniforms.smallFabric.value.isDataTexture)
        const {cabinLeft,cabinRight,cabinFrame,cabinSide}=shader.uniforms
        let hands
        for(const time of [0,2.93,10.47,0]){
          frame(view.eye,view.look,time)
          assert(group.visible&&passenger.visible)
          camera.updateMatrixWorld()
          const localEye=berth.worldToLocal(camera.position.clone())
          assert(localEye.distanceTo(new T.Vector3(...arrival[id].eye))<1e-6,id+' camera off bench '+localEye.toArray())
          if(!lite){
            assert.equal(cabinFrame.value,berth.matrixWorld)
            assert.equal(cabinSide.value,arrival[id].light)
            const palms=[...cabinLeft.value.toArray(),...cabinRight.value.toArray()]
            assert(palms.every(Number.isFinite))
            if(!hands)hands=palms
            else if(time===0)assert.deepEqual(palms,hands)
            else assert.notDeepEqual(palms,hands)
          }
          stock[0].skeleton.update()
          // Trace through the real wagon skin, baggage and household goods.
          // The hood hoops must never hide either eye or the visitor's lap.
          for(const [x,y,z] of [[-.04,.805,.1],[.04,.805,.1],[0,.23,.31]]){
            const point=berth.localToWorld(new T.Vector3(x,y,z))
            const screen=point.clone().project(camera)
            assert(Math.abs(screen.y)<.74&&Math.abs(screen.x)<.42&&Math.abs(screen.z)<1,
              id+' passenger crop '+screen.toArray())
            const line=point.sub(camera.position)
            const ray=new T.Raycaster(camera.position,line.clone().normalize(),.06,line.length())
            const hit=ray.intersectObjects(stock,false)[0]
            assert(!hit,id+' passenger obscured by '+hit?.object.name)
          }
        }
      }
      if(plan.carriage)checkRoad(plan,group,views,frame)
      if(plan.kind==='mount')checkMounted(plan,group,views,frame)
      if(plan.kind==='stable'||plan.kind==='pack')checkHandler(plan,group,views,frame)
      if(plan.kind==='workshop'){
        const {role,rate,start,detail}=guilds[id]
        const view=views.find(v=>v.key==='daily-mallet')
        assert.equal(view.label,detail)
        assert.equal(role,plan.role)
        const station=group.getObjectByName('Workshop · '+id)
        const worker=group.getObjectByName('Household · '+role)
        const dust=station.getObjectByName('Dust at the cut')
        assert.equal(!!dust,!lite)
        const material=station.getObjectByProperty('isMesh',true).material
        assert.equal(material.customProgramCacheKey().endsWith('-contact-1'),!lite)
        const shader={fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}}
        material.onBeforeCompile(shader)
        const {workFrame,workTip,workPalm,workFace}=shader.uniforms
        const point=new T.Vector3(...cuttingEdge)
        for(const shot of [plan,view]){
          for(const blow of blows){
            const t=(8+blow-start)/rate
            frame(shot.eye,shot.look,t)
            assert(group.visible&&worker.visible&&station.visible)
            camera.updateMatrixWorld()
            const crop=station.localToWorld(point.clone()).project(camera)
            assert(Math.abs(crop.x)<.33&&Math.abs(crop.y)<.64&&Math.abs(crop.z)<1,id+' cutting edge crop '+crop.toArray())
            if(lite)continue
            assert.equal(workFrame.value,station.matrixWorld)
            assert(point.distanceTo(workTip.value)<1e-5,id+' workshop drift '+workTip.value.toArray())
            assert(workPalm.value.distanceTo(point)<.125)
            const height=workFace.value.y
            assert(height>point.y+.16&&height<point.y+.23)
            frame(shot.eye,shot.look,t+.07)
            assert(dust.visible&&workFace.value.y>height)
            const rest=workFace.value.clone()
            frame(shot.eye,shot.look,t+.61)
            assert(!dust.visible)
            frame(shot.eye,shot.look,t+.07)
            assert(dust.visible&&rest.equals(workFace.value))
          }
        }
      }
      if(plan.kind==='kitchen'){
        assert(group.getObjectByName('Household · cook'))
        assert(group.getObjectByName('Cookfire'))
        const bench=group.getObjectByName('Scullery')
        const material=bench.getObjectByProperty('isMesh',true).material
        assert.equal(material.customProgramCacheKey().endsWith('-forge-v1'),!lite)
        if(!lite){
          const shader={fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}}
          material.onBeforeCompile(shader)
          const {forgeBed,forgeHeat}=shader.uniforms
          assert(forgeBed.value.distanceTo(v(plan.at(-.16,0,.225)))<1e-7)
          const start=forgeHeat.value.clone()
          frame(plan.eye,plan.look,.42)
          assert(!start.equals(forgeHeat.value))
          frame(plan.eye,plan.look,0)
          assert(start.equals(forgeHeat.value))
        }
      }
      if(plan.kind==='smith'){
        const m=group.getObjectByName('Wares').material
        assert.equal(m.customProgramCacheKey().endsWith('-forge-v1'),!lite)
        if(!lite){
          const shader={fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}}
          m.onBeforeCompile(shader)
          const {forgeBed,forgeIron,forgeHeat}=shader.uniforms
          assert(forgeBed.value.distanceTo(v(plan.at(-.752,.049,.934)))<1e-7)
          assert(forgeIron.value.distanceTo(v(plan.at(0,.32,.879)))<1e-7)
          for(const strike of [1,2.25,3.5]){
            frame(plan.eye,plan.look,strike)
            const peak=forgeHeat.value.clone()
            frame(plan.eye,plan.look,strike+.3)
            assert(peak.y>forgeHeat.value.y+.4)
            frame(plan.eye,plan.look,strike)
            assert(peak.equals(forgeHeat.value))
          }
        }
      }
    }
    if(kitchens[id]){
      const pot=views.at(-4)
      for(const time of [0,3.41,11.07]){
        frame(pot.eye,pot.look,time)
        const group=root.getObjectByName(kitchens[id].title)
        assert(group.visible&&group.getObjectByName('Cookfire'))
      }
    }
    for(const t of [0,1.3,5.6,8.2]){
      frame(bench.eye,bench.look,t)
      assert(root.getObjectByName(trader.label).visible,id+' missing worker')
    }
    // A new roof or goods rack should never come between the visitor
    // and the speaker. Also check both eyes and the work surface fit
    // in the vertical crop of the local comparison pictures.
    const smith=trader.kind==='smith'
    const z=smith?-.44:-.47
    const h=eyeLevel(trader.role,(trader.seed+7919)>>>0)+trader.ground(0,z)
    const fittings=root.getObjectByName(trader.label).children[0]
    const stock=fittings.children.filter(o=>o.isMesh&&!o.material.transparent)
    assert(stock.length>0)
    const [a,b,c]=smith?[0,.86,.32]:marketSubject(id,trader.kind)
    camera.updateMatrixWorld()
    for(const [x,y,d] of [[-.04,h,z],[.04,h,z],[a,b,c]]){
      const point=v(trader.at(x,d,y)),screen=point.clone().project(camera)
      assert(Math.abs(screen.y)<.74&&Math.abs(screen.x)<.5&&Math.abs(screen.z)<1,
        id+' craft crop '+screen.toArray())
      if(d===z){
        const dir=point.clone().sub(camera.position)
        const ray=new T.Raycaster(camera.position,dir.clone().normalize(),.08,dir.length()-.08)
        assert(!ray.intersectObjects(stock,false).length,id+' worker obscured by stock')
      }
    }
    const carrier=errands[id].findIndex(([role])=>role==='porter')
    if(id==='coity'){
      const view=views.find(v=>v.key==='daily-exchange')
      assert.deepEqual(view.track(0),{eye:view.eye,look:view.look})
      const porter=root.getObjectByName('porter · coity · 0')
      const cart=root.getObjectByName(plans.find(p=>p.kind==='cart').label)
      const stall=root.getObjectByName(plans.find(p=>p.kind==='produce').label)
      for(let i=0;i<=96;i++){
        const t=i*rootPeriod/96
        const {eye,look}=view.track(t)
        frame(eye,look,t)
        assert(porter.visible&&porter.getObjectByName('Household · porter'))
        if(Math.abs(t-rootPeriod/2)<1)assert(stall.visible&&stall.getObjectByName('Household · gardener'))
        if(Math.min(t,rootPeriod-t)<1)assert(cart.visible&&cart.getObjectByName('Household · porter'))
      }
    }
    if(id==='chepstow'){
      const view=views.find(v=>v.key==='daily-exchange')
      assert.deepEqual(view.track(0),{eye:view.eye,look:view.look})
      const porter=root.getObjectByName('porter · chepstow · 2')
      const server=root.getObjectByName('villager · chepstow · service')
      const market=root.getObjectByName(plans.find(p=>p.kind==='produce').label)
      for(let i=0;i<=144;i++){
        const t=i*linenPeriod/144
        const {eye,look}=view.track(t)
        frame(eye,look,t)
        assert(porter.visible&&porter.getObjectByName('Household · porter'))
        if(Math.min(t,linenPeriod-t)<2)assert(server.visible&&server.getObjectByName('villager · distance'))
        if(Math.abs(t-linenPeriod/2)<1)assert(market.visible&&market.getObjectByName('Household · merchant'))
      }
    }
    if(id==='kenfig'){
      const view=views.find(v=>v.key==='daily-exchange')
      assert.deepEqual(view.look,view.follow(0))
      const porter=root.getObjectByName('porter · kenfig · 1')
      const pilgrim=root.getObjectByName('pilgrim · kenfig · 0')
      for(let i=-6;i<=118;i++){
        const t=i/5
        frame(view.eye,view.follow(t),t)
        assert(porter.visible&&porter.getObjectByName('Household · porter'))
        if(i<=6)assert(pilgrim.visible&&pilgrim.getObjectByName('Household · pilgrim'))
      }
    }
    for(const t of [0,2.7,11.7,24,32.1,43]){
      const {eye,look}=delivery.carry(t)
      frame(eye,look,t)
      const group=root.getObjectByName('porter · '+id+' · '+carrier)
      assert(group.visible&&group.getObjectByName('Household · porter'))
      const delta=v(eye).sub(group.position)
      assert(delta.y>1.5&&delta.y<1.72&&Math.hypot(delta.x,delta.z)<.02)
    }
    frame(portrait.eye,portrait.look,8.5)
    assert(root.getObjectByName(plans.find(p=>p.kind==='talk').label).visible)
    for(const [i,route] of errands[id].entries()){
      const [role,x,n]=route
      const group=root.getObjectByName(role+' · '+id+' · '+i)
      if(role==='rider'){
        if(lite)rides++
        assert.equal(ride.label,patrols[id][0])
        assert(ride.note.includes(patrols[id][1]))
        for(const t of [0,9.1,23.45,65]){
          const mounted=ride.aboard(t)
          frame(mounted.eye,mounted.look,t)
          assert(group.visible&&group.getObjectByName('Rider seat'))
          assert(mounted.eye.every(Number.isFinite)&&mounted.look.every(Number.isFinite))
          const aim=ride.look(t)
          frame(ride.eye,aim,t)
          assert(group.visible&&group.getObjectByName('Rider seat'))
          assert(group.position.distanceTo(v(aim).add(new T.Vector3(0,-1.32,0)))<1e-7)
        }
      }else{
        const aim=[x,n,height(x,n)+1]
        frame([x,n-38,6],aim,0)
        const {x:a,y:b,z:c}=group.position
        frame([a,-c-4,b+1.6],[a,-c,b+1],0)
        assert(group.visible&&group.getObjectByName('Household · '+role))
      }
    }
    let heads=0,animals=0
    const coats=[]
    root.traverse(o=>{
      if(o.isSkinnedMesh&&o.name.endsWith(' · distance'))heads++
      if(o.name!=='Horse and tack')return
      animals++
      const shader={...T.ShaderLib.standard,uniforms:{}}
      o.material.onBeforeCompile(shader)
      const {horseDye,horseHair}=shader.uniforms
      assert.ok(horseHair?.value?.isDataTexture,id+' missing coat')
      sharedHair??=horseHair.value
      assert.equal(horseHair.value,sharedHair,id+' separate coat map')
      assert.equal(o.geometry.attributes.brush.itemSize,lite?2:1,id)
      assert.ok(horseDye.value.toArray().every(Number.isFinite))
      coats.push(horseDye.value.toArray())
    })
    if(lite)herd=coats
    else assert.deepEqual(coats,herd,id+' changed its animals')
    const routes=errands[id]
    assert.equal(heads,routes.length+Number(id==='chepstow')+plans.reduce((n,p)=>n+Number(!!p.role)+Number(!!p.guest||p.kind==='mount'||p.kind==='carriage'),0))
    assert.equal(animals,plans.filter(p=>p.horse).length+Number(!!ride))
    if(lite){people+=heads;horses+=animals}
    frame(plans[0].eye,plans[0].look,0,false)
  }
  location.search='?life=off'
  const scene=new T.Scene()
  settlement(T,scene,plans,{})(camera,0,true)
  assert.equal(scene.children[0].visible,false)
  assert.equal(document.body.dataset.dailyLife,'off')
  location.search=''
}
assert.deepEqual([...roles].sort(),occupations.slice().sort())
assert.equal(carePoses,19*2*13)
assert.equal(approaches.size,7)
assert.equal(openings.size,7)
assert.equal(meetingPoses,11*2*16)
assert.equal(roadPoses,12*2*16)
assert.equal(windowRays,5*2*16*4)
console.log({castles:ids.length,windowRays,roadPoses,meetingPoses,carePoses,counters,wagonPoses,tables,travellers,people,horses,rides,flocks,kitchens:Object.keys(kitchens).length,hounds:Object.keys(hounds).length,roles:roles.size})
