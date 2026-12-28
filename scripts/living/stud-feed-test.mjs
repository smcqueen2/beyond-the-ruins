// Use the viewer's own company, including the mirrored groom and both
// rail lengths at Dinefwr. Sample the posed skin in stall coordinates.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {readFile} from 'node:fs/promises'
import {cast} from './cast.mjs'

const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T=require('three')
const source=await readFile(new URL('./company.js',import.meta.url),'utf8')
const built=require('esbuild').buildSync({
  stdin:{resolveDir:fileURLToPath(new URL('.',import.meta.url)),contents:source+'\nexport {company}'},
  platform:'node',bundle:true,write:false,format:'cjs',external:['three']
})
const lib={}
new Function('module','require',built.outputFiles[0].text)(lib,require)
const {company,scenes}=lib.exports
const p=new T.Vector3(),q=new T.Vector3(),clip=new T.Vector3()
const {abs,max,min,hypot}=Math
const segment=new T.Line3(),last=new T.Vector3()
const path=Array.from({length:13},()=>new T.Vector3())
let cases=0,frames=0,crib=1,rope=1,skin=1
const starts=new Set()
for(const id of Object.keys(cast)){
  const plans=scenes(id,(x,z)=>.012*x-.009*z)
  for(const plan of plans.filter(p=>p.kind==='stable'))for(const lite of [true,false]){
    const group=new T.Group(),run=company(T,group,plan,{lite})
    const horse=group.getObjectByName('Horse and tack')
    const groom=group.getObjectByName('groom · distance')
    const {bones}=horse.skeleton
    const {position,skinIndex}=horse.geometry.attributes
    const lip=horse.getObjectByName('Hay stems'),eye=horse.getObjectByName('Rail eye')
    const grip=horse.getObjectByName('Lead knot'),end=horse.getObjectByName('Halter end')
    const poll=horse.getObjectByName('Poll'),jaw=horse.getObjectByName('Jaw')
    const hooves=bones.filter(b=>b.name.endsWith(' hoof'))
    assert.equal(horse.parent.children.length,2)
    assert.equal(horse.geometry.groups.length,0)
    assert.ok(lip&&grip&&end&&eye)
    const line=[],head=[],sample=[]
    for(let i=0;i<position.count;i++){
      const b=bones[skinIndex.getX(i)]
      if(b===end||b===grip||b===eye&&skinIndex.getY(i)===grip.userData.index)line.push(i)
      if(b===poll||b===jaw||b.name.startsWith('Nostril'))head.push(i)
      if(i%7===0&&position.getZ(i)>.4&&['Barrel','Poll','Jaw','Neck'].includes(b.name))sample.push(i)
    }
    assert.ok(line.length>130&&head.length>130)
    function pose(t){run(t,false);group.updateMatrixWorld(true)}
    pose(0)
    const feet=hooves.map(b=>b.matrixWorld.clone())
    const reset=bones.map(b=>b.matrixWorld.clone())
    let low=2,tuft=0,chew=0,high=0,contact=0,first
    for(let j=0;j<=110;j++){
      pose(j*.2)
      for(let i=0;i<4;i++)assert.ok(hooves[i].matrixWorld.equals(feet[i]))
      assert.ok(grip.getWorldPosition(p).distanceTo(groom.skeleton.bones[5].getWorldPosition(q))<1e-6)
      clip.set(.113*Math.sign(grip.position.x),-.364,.259).applyMatrix4(poll.matrixWorld)
      assert.ok(end.getWorldPosition(p).distanceTo(clip)<1e-6)
      eye.getWorldPosition(p)
      assert.ok(abs(abs(p.x)-1.159)<1e-6)
      lip.getWorldPosition(p)
      if(j)assert.ok(last.distanceTo(p)<.32,'Abrupt turn '+id+' '+last.distanceTo(p))
      last.copy(p)
      low=min(low,p.y)
      high=max(high,p.y)
      if(p.x>-.55)tuft=max(tuft,lip.scale.x)
      let nearest=2
      for(const i of head){
        horse.getVertexPosition(i,p).applyMatrix4(horse.matrixWorld)
        // Inside faces of the side rails are at +/-1.11 m. Include
        // the thicker posts and check the raised lip of the crib.
        assert.ok(abs(p.x)<1.09&&p.z<1.59)
        if(p.x>-.54)continue
        crib=min(crib,max(abs(p.x+.667)-.04,p.y-1.006))
        nearest=min(nearest,hypot((p.x+.899)/.206,(p.y-.89)/.228,(p.z-.871)/.524))
      }
      if(nearest<=1){
        first??=j
        contact++
        chew=max(chew,jaw.rotation.x)
      }
      // Recover the centre of each section of the running part of
      // the lead from two opposite points on the skinned cord.
      const n=lite?4:6
      path.forEach((centre,j)=>{
        horse.getVertexPosition(line[j*(n+1)],centre)
        horse.getVertexPosition(line[j*(n+1)+n/2],q)
        centre.lerp(q,.5).applyMatrix4(horse.matrixWorld)
      })
      assert.ok(path[0].distanceTo(clip)<1e-6)
      for(const i of sample){
        horse.getVertexPosition(i,p).applyMatrix4(horse.matrixWorld)
        if(p.y<.95||p.y>1.65||p.z<.2||p.distanceToSquared(clip)<.0025)continue
        for(let k=1;k<path.length;k++){
          segment.set(path[k-1],path[k])
          const gap=segment.closestPointToPoint(p,true,q).distanceTo(p)
          skin=min(skin,gap)
        }
      }
      for(const i of line){
        horse.getVertexPosition(i,p).applyMatrix4(horse.matrixWorld)
        const x=abs(p.x)
        // Front and back of the feed stall stay open along this line.
        // Include the iron pegs through the centre posts.
        if(x>1.07){
          const post=max(abs(x-1.159)-.062,abs(p.z)-.062)
          const peg=max(abs(x-1.159)-.084,abs(p.y-1.046)-.022,abs(p.z)-.022)
          const rail=max(abs(x-1.159)-.044,p.y-1.103,.889-p.y)
          rope=min(rope,post,peg,rail)
        }
      }
      frames++
    }
    starts.add(first)
    assert.ok(contact>=3&&low<1.165&&high>1.27&&chew>.02&&tuft>.38,
      [id,plan.key,contact,low,high,chew,tuft].join(' '))
    pose(0)
    bones.forEach((b,i)=>assert.ok(reset[i].equals(b.matrixWorld),id+' '+b.name))
    cases++
  }
}
assert.ok(starts.size>=6&&cases>=18)
assert.ok(skin>.014,'Rope centre too close to horse '+skin)
assert.ok(crib>.04&&rope>.005,'Crib or lead clearance '+[crib,rope])
console.log(`Checked ${cases} stalls and detail levels over ${frames} poses. Minimum sampled muzzle clearance above or beside the crib ${(1000*crib).toFixed(1)} mm, rope centre from horse ${(1000*skin).toFixed(1)} mm, rope from wood and pegs ${(1000*rope).toFixed(1)} mm.`)
