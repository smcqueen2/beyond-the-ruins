// Exercise the actual cast, lead and garment rigs. Work in yard metres,
// even when the surrounding group has a different pose in the viewer.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {readFile} from 'node:fs/promises'
import {cast} from './cast.mjs'

const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T=require('three')
const source=await readFile(new URL('./company.js',import.meta.url),'utf8')
const built=require('esbuild').buildSync({
  stdin:{
    resolveDir:fileURLToPath(new URL('.',import.meta.url)),
    contents:source+`\nexport {company,makeHorse}
      export {sculpt} from './stud-mesh.js'
      export {packDetail} from './stud-packs.js'`
  },
  platform:'node',bundle:true,write:false,format:'cjs',external:['three']
})
const lib={}
new Function('module','require',built.outputFiles[0].text)(lib,require)
const {company,scenes,makeHorse,sculpt,packDetail}=lib.exports
const plans=Object.keys(cast).flatMap(id=>scenes(id,(x,z)=>.012*x-.009*z))
const stalls=plans.filter(p=>p.kind==='stable'),packs=plans.filter(p=>p.kind==='pack')
const {abs,min,max}=Math
const vec=()=>new T.Vector3()
const p=vec(),q=vec(),up=vec(),normal=vec(),clip=vec(),hand=vec(),joint=vec()
const match=(a,b)=>assert.ok(a.distanceTo(b)<1e-6)
const inverse=new T.Matrix4(),yard=new T.Matrix4()
const frame=new T.Group()
frame.position.set(-7.2,3.1,12.8)
frame.rotation.y=.28
frame.updateMatrixWorld()
inverse.copy(frame.matrixWorld).invert()
let poses=0,contacts=0,clearance=1,score=0,led=0
const line=new T.Line3(),phases=new Set()
const slat=new T.Box3(new T.Vector3(.55,1.0765,-.24),new T.Vector3(.576,1.1175,.23))
const tri=new T.Triangle()
function meetsSlat({index,attributes:{position}}){
  for(let j=0;j<index.count;j+=3){
    tri.a.fromBufferAttribute(position,index.getX(j))
    tri.b.fromBufferAttribute(position,index.getX(j+1))
    tri.c.fromBufferAttribute(position,index.getX(j+2))
    if(slat.intersectsTriangle(tri))return true
  }
  return false
}

// Use a crossfall to catch a rotated hoof sampling the wrong ground
// normal. Check the actual skinned contact rings, not just the ankle.
const slope=(x,z)=>.024*x-.019*z
function checkStance({root,update,feeding},label){
  const horse=root.getObjectByName('Horse and tack')
  const marks=root.getObjectByName('Hoof and wheel contact').geometry.attributes.position
  const version=marks.version
  const {position,skinIndex}=horse.geometry.attributes
  const {bones}=horse.skeleton
  root.updateMatrixWorld(true)
  const legs=['Fore L','Fore R'].map(side=>[' upper',' cannon',' hoof']
    .map(part=>horse.getObjectByName(side+part)))
  const [[left,,near],[,,far]]=legs
  const spread=near.position.z-far.position.z
  assert.ok(spread>.11&&spread<.2&&near.position.x<-.17,label+' fore stance')
  let contacts=0
  for(let i=0;i<position.count;i++){
    if(position.getY(i)>.00001||!bones[skinIndex.getX(i)].name.endsWith(' hoof'))continue
    horse.getVertexPosition(i,p).applyMatrix4(horse.matrixWorld)
    assert.ok(abs(p.y-slope(p.x,p.z))<1e-6&&abs(p.x)<.3,label+' sole')
    contacts++
  }
  assert.ok(contacts>=32)
  const feet=bones.filter(b=>b.name.endsWith(' hoof')).map(b=>[b,b.matrixWorld.clone()])
  const lengths=legs.map(([a,b,c])=>[a.position.distanceTo(b.position),b.position.distanceTo(c.position)])
  let upright,loaded
  const poses=[]
  for(let i=0;i<=45;i++){
    update(i===45?0:i*.5)
    root.updateMatrixWorld(true)
    for(const [foot,first] of feet)assert.ok(first.equals(foot.matrixWorld),label+' slip')
    for(const [j,[a,b,c]] of legs.entries()){
      assert.ok(abs(a.position.distanceTo(b.position)-lengths[j][0])<1e-6)
      assert.ok(abs(b.position.distanceTo(c.position)-lengths[j][1])<1e-6)
    }
    if(feeding()===0)upright=left.position.x
    if(feeding()===1)loaded=left.position.x
    poses.push(legs.flat().flatMap(b=>b.position.toArray()))
  }
  assert.ok(upright-loaded>.012&&upright-loaded<.03,label+' weight shift')
  assert.deepEqual(poses.at(-1),poses[0],label+' reset')
  assert.equal(marks.version,version,label+' repeated terrain samples')
  return poses
}

// Read each callback immediately after the horse moves. A subsequent
// scene traversal supplies an independent check of the full transform.
for(const {seed,id,kind,key,indoors} of [...stalls,...packs.filter(p=>p.role==='groom')]){
  const stable=kind==='stable'
  const setup={mode:stable?'idle':'pack',site:id,seed,leadSide:stable&&(!indoors||key==='daily-life')?1:-1,
    ground:stable?slope:undefined}
  const horse=makeHorse(T,{...setup,lite:true})
  if(stable){
    const label=id+' '+key
    assert.deepEqual(checkStance(horse,label),checkStance(makeHorse(T,setup),label),label+' detail levels')
  }
  const {root,update,cheek,feeding}=horse
  frame.add(root)
  root.rotation.y=-.95
  root.position.set(.24,.053,-.97)
  const poll=root.getObjectByName('Poll')
  let state='',down=0,on=0,off=0
  for(let i=0;i<=220;i++){
    update(.1*i)
    if(stable){
      assert.equal(cheek(p),null)
      const a=feeding()
      assert.ok(a>=0&&a<=1&&(!i||abs(a-down)<.09))
      state+=a>.5?'1':'0'
      on+=a===1
      off+=a===0
      down=a
    }else{
      assert.equal(feeding(),0)
      assert.equal(cheek(p,up,normal),p)
      match(p,cheek(q))
      frame.updateMatrixWorld(true)
      yard.multiplyMatrices(inverse,poll.matrixWorld)
      match(p,q.set(-.138,-.236,.193).applyMatrix4(yard))
      match(up,q.set(0,.92,-.39).transformDirection(yard))
      match(normal,q.set(-1,0,0).transformDirection(yard))
    }
    poses++
  }
  if(stable){
    assert.ok(on>=25&&off>=35)
    phases.add(state)
    update(0)
    assert.equal(feeding()>.5,state[0]==='1')
  }
  frame.remove(root)
}
assert.equal(phases.size,stalls.length)

// The new decoration shares the pannier slat's skin and fits between
// the two straps. Test the standalone output as well as the real horse.
for(const lite of [true,false]){
  const shapes=new Set()
  let peak=0
  for(const plan of packs){
    const {id,role}=plan
    const m=sculpt(T,lite),bone=m.bone('Barrel')
    packDetail(m,bone,id)
    const detail=m.finish().geometry
    const pos=detail.attributes.position
    const box=new T.Box3().setFromBufferAttribute(pos)
    assert.ok(pos.count>30&&detail.index.count/3<=(lite?350:550),id)
    assert.ok(box.min.x>=(id==='montgomery'?.50:.54)&&box.max.x<.63,id)
    assert.ok(box.min.y>.89&&box.max.y<1.29&&box.min.z>-.14&&box.max.z<.14,id)
    assert.ok(box.max.x>.59&&meetsSlat(detail),id+' contact with slat')
    shapes.add([...pos.array].join(','))
    const group=new T.Group(),run=company(T,group,plan,{lite})
    const horse=group.getObjectByName('Horse and tack')
    const {geometry,skeleton}=horse
    peak=max(peak,geometry.index.count/3)
    assert.equal(geometry.groups.length,0)
    assert.equal(horse.parent.children.length,2)
    const end=horse.getObjectByName('Halter end')
    if(role!=='groom'){
      assert.equal(end,undefined)
      continue
    }
    led++
    const groom=group.getObjectByName('groom · distance')
    const poll=horse.getObjectByName('Poll')
    const knot=horse.getObjectByName('Lead knot'),loop=horse.getObjectByName('Lead bight')
    const {position,skinIndex}=geometry.attributes
    const skin=[],rope=[]
    for(let i=0;i<position.count;i++){
      const b=skeleton.bones[skinIndex.getX(i)]
      if(b===end)rope.push(i)
      if(i%7===0&&position.getX(i)<0&&position.getZ(i)>.52&&['Neck','Poll','Jaw'].includes(b.name))skin.push(i)
    }
    const n=lite?4:6,steps=lite?10:16
    const path=Array.from({length:steps+1},vec)
    let nearest=1,low=1,high=0,touch=0
    const feet=skeleton.bones.filter(b=>b.name.endsWith(' hoof'))
    const stance=[]
    for(let i=0;i<=240;i++){
      run(.1*i,false)
      group.updateMatrixWorld(true)
      for(const hoof of feet){
        if(!i)stance.push(hoof.matrixWorld.clone())
        else assert.ok(stance[feet.indexOf(hoof)].equals(hoof.matrixWorld))
      }
      match(end.getWorldPosition(clip),p.set(-.113,-.364,.259).applyMatrix4(poll.matrixWorld))
      match(knot.getWorldPosition(hand),groom.skeleton.bones[5].getWorldPosition(q))
      const cheek=p.set(-.138,-.236,.193).applyMatrix4(poll.matrixWorld)
      const gap=cheek.distanceTo(groom.skeleton.bones[8].getWorldPosition(q))
      nearest=min(nearest,gap)
      if(gap<.03)touch++
      low=min(low,-loop.position.y)
      high=max(high,-loop.position.y)
      for(let j=0;j<=steps;j++){
        const centre=path[j]
        horse.getVertexPosition(rope[j*(n+1)],centre)
        horse.getVertexPosition(rope[j*(n+1)+n/2],q)
        centre.lerp(q,.5).applyMatrix4(horse.matrixWorld)
      }
      match(path[0],clip)
      match(path[steps],hand)
      if(i%4===0)for(const k of skin){
        horse.getVertexPosition(k,p).applyMatrix4(horse.matrixWorld)
        if(p.distanceToSquared(clip)<.003||p.y<.9||p.y>1.57)continue
        for(let j=1;j<=steps;j++){
          line.set(path[j-1],path[j])
          clearance=min(clearance,line.closestPointToPoint(p,true,joint).distanceTo(p))
        }
      }
      contacts++
    }
    assert.ok(touch>=3&&nearest<.017,id+' cheek '+[touch,nearest])
    assert.ok(high-low>.045&&low>.08,id+' slack '+[low,high])
    score=max(score,nearest)
  }
  assert.equal(shapes.size,packs.length)
  assert.ok(peak<=(lite?10000:28500),'pack triangles '+peak)
  console.log(`Checked ${shapes.size} different ${lite?'compact':'full'} fittings. Peak ${peak} pack triangles including leads.`)
}
assert.equal(led,12)
assert.ok(clearance>.014,'Lead centre too close to skin '+clearance)
console.log(`Checked ${poses} callback poses, ${phases.size} feeding schedules, ${contacts} groom poses. Each cheek stroke came within ${(score*1000).toFixed(1)} mm of its centre. Minimum sampled lead clearance ${(1000*clearance).toFixed(1)} mm.`)
