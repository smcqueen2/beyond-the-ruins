// Pose the actual cast and horse together, with the viewer's own order of
// updates, terrain conversion and lead attachment. No browser or network.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {readFile} from 'node:fs/promises'
import {cast} from './cast.mjs'

const og=new URL('../../castles/ogmore/threejs/',import.meta.url)
const require=createRequire(new URL('package.json',og)),T=require('three')
const source=await readFile(new URL('./company.js',import.meta.url),'utf8')
const built=require('esbuild').buildSync({
  stdin:{resolveDir:fileURLToPath(new URL('.',import.meta.url)),contents:source+'\nexport {company}'},
  platform:'node',bundle:true,write:false,format:'cjs',external:['three']
})
const lib={}
new Function('module','require',built.outputFiles[0].text)(lib,require)
const {company,scenes}=lib.exports
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
globalThis.ProgressEvent??=class extends Event{}
const urls={}
for(const role of ['walker','watchman','shepherd']){
  const bytes=await readFile(new URL('assets/'+role+'.glb',og))
  urls[role]='data:model/gltf-binary;base64,'+bytes.toString('base64')
}
const {abs,max,min}=Math
const v=(...xyz)=>new T.Vector3(...xyz)
const mm=x=>Math.round(x*10000)/10
const p=v(),q=v(),inverse=new T.Matrix4()

// The bridle and upper cheek are rigid with Poll. Project inward along
// local +X, keeping the first hit on the left cheek. The moving lip,
// lower jaw and nostril surfaces are outside the stroking area.
function surface(horse,poll){
  const {skinIndex}=horse.geometry.attributes
  const indices=horse.geometry.index.array
  inverse.copy(poll.matrixWorld).invert().multiply(horse.matrixWorld)
  const point=i=>horse.getVertexPosition(i,v()).applyMatrix4(inverse)
  const tris=[]
  for(let i=0;i<indices.length;i+=3){
    if(skinIndex.getX(indices[i])!==poll.userData.index)continue
    const a=point(indices[i]),b=point(indices[i+1]),c=point(indices[i+2])
    if(a.x>-.025||a.z<0||a.z>.39||a.y>-.045||a.y<-.42)continue
    const d=(b.y-a.y)*(c.z-a.z)-(c.y-a.y)*(b.z-a.z)
    if(abs(d)<1e-10)continue
    tris.push({a,b,c,d,y:min(a.y,b.y,c.y),Y:max(a.y,b.y,c.y),z:min(a.z,b.z,c.z),Z:max(a.z,b.z,c.z)})
  }
  assert(tris.length>250)
  return p=>{
    let gap=1
    for(const {a,b,c,d,y,Y,z,Z} of tris){
      if(p.y<y||p.y>Y||p.z<z||p.z>Z)continue
      const u=((p.y-a.y)*(c.z-a.z)-(p.z-a.z)*(c.y-a.y))/d
      const w=((p.z-a.z)*(b.y-a.y)-(p.y-a.y)*(b.z-a.z))/d
      if(u>=0&&w>=0&&u+w<=1)gap=min(gap,a.x+u*(b.x-a.x)+w*(c.x-a.x)-p.x)
    }
    return gap
  }
}

// The right hand carries the prop's frame. Probe the other hand against
// the actual base plane inside an inset footprint, so no finger can pass
// through the bottom. The jug's handle is held upright and the loaf sits
// on a banked palm. These base heights match handler-props.js in metres.
function support(body,indices,right,jug){
  inverse.copy(right.matrixWorld).invert().multiply(body.matrixWorld)
  let gap=1
  for(const i of indices){
    body.getVertexPosition(i,p).applyMatrix4(inverse)
    if(jug){
      if(Math.hypot(p.x+.17,p.z)<.052)gap=min(gap,-.123-p.y)
    }else if(Math.hypot((p.y+.089)/.145,p.z/.1)<.92)gap=min(gap,p.x+.018)
  }
  return gap
}

let stands=0,strokes=0,loads=0,poses=0,cuff=1,closest=1,furthest=-1,railGap=0,travel=0
let loadGap=0,haspClear=1,bend=0
let follows=0,inspections=0,headStep=0
const triangles=[0,0]
const elbow=v(),bow=new T.Box3(),hasp=new T.Box3()
for(const id of Object.keys(cast)){
  const plans=scenes(id,(x,z)=>.012*x-.009*z)
  for(const plan of plans.filter(p=>p.kind==='stable'||p.kind==='pack'))for(const lite of [true,false]){
    const {kind,role}=plan,stall=kind==='stable',groom=role==='groom'
    const label=[id,plan.key,lite?'compact':'full'].join(' ')
    const group=new T.Group()
    const {promise,resolve}=Promise.withResolvers()
    const run=company(T,group,plan,{lite,urls,register:resolve})
    run(0,!lite)
    const body=lite?group.getObjectByName(role+' · distance'):await promise
    assert(body.name===role+(lite?' · distance':' · portrait'))
    const cost=body.geometry.index.count/3
    assert(cost<(lite?6500:27000),label+' triangles '+cost)
    triangles[+lite]=max(triangles[+lite],cost)
    const horse=group.getObjectByName('Horse and tack')
    const poll=horse.getObjectByName('Poll'),lead=horse.getObjectByName('Lead knot')
    const outside=stall&&!plan.indoors
    const mouth=outside&&horse.getObjectByName('Hay stems')
    if(outside)assert(mouth,label+' mouth landmark')
    const actor=body.parent.parent,side=Math.sign(actor.position.x)
    const bones=body.skeleton.bones,left=bones[5],right=bones[8]
    const {skinIndex,_surface}=body.geometry.attributes,indices=[],offHand=[]
    for(let i=0;i<skinIndex.count;i++){
      const bone=skinIndex.getX(i)
      if(!groom&&bone===5)offHand.push(i)
      if(stall?bone>=3&&bone<=8:bone===8&&(role!=='archer'||_surface.getX(i)===6))indices.push(i)
    }
    const pose=t=>{run(t,!lite);group.updateMatrixWorld(true)}
    pose(0)
    const reset=bones.map(b=>b.matrixWorld.clone())
    const cheek=groom&&!stall?surface(horse,poll):null
    const span=id==='pennard'?v(.186,.142,0):v(.178,0,0)
    const last=v()
    let touch=0,release=0,least=1
    let watch=0,checks=0
    const head=bones[2],previous=head.quaternion.clone()
    const limit=cheek?360:180
    for(let j=0;j<=limit;j++){
      pose(j/8)
      poses++
      const palm=right.getWorldPosition(p)
      if(j){
        const step=palm.distanceTo(last)
        travel=max(travel,step)
        assert(step<.22,label+' hand discontinuity '+step)
      }
      last.copy(palm)
      for(const start of [3,6]){
        const wrist=p.set(0,-.562,0).applyMatrix4(bones[start+1].matrixWorld)
        const hand=q.set(start===3?-.013:.013,0,-.064).applyMatrix4(bones[start+2].matrixWorld)
        assert(wrist.distanceTo(hand)<1e-6,label+' wrist')
        elbow.set(0,-.303,0).applyMatrix4(bones[start].matrixWorld)
        hand.set(0,0,.025).applyMatrix4(bones[start+2].matrixWorld)
        const angle=hand.sub(wrist).angleTo(wrist.sub(elbow))
        assert(angle<1.3,label+' bent wrist '+angle)
        bend=max(bend,angle)
      }
      if(groom)assert(left.getWorldPosition(p).distanceTo(lead.getWorldPosition(q))<1e-6,label+' lead')
      if(stall){
        if(outside){
          // Use the independently posed jaw landmark in the groom's
          // frame. Look above the bit at the horse's face, then break
          // contact to inspect the lead or post. The eyes lead the head.
          const step=head.quaternion.angleTo(previous)
          assert(step<.38,label+' abrupt head turn '+step)
          headStep=max(headStep,step)
          previous.copy(head.quaternion)
          mouth.getWorldPosition(p).applyMatrix4(inverse.copy(body.matrixWorld).invert())
          const bearing=Math.atan2(p.x,p.z)
          const pitch=Math.atan2(1.59-p.y-.17,Math.hypot(p.x,p.z))
          if(abs(head.rotation.y-.79*bearing)<.061&&abs(head.rotation.x-.71*pitch)<.087)watch++
          if(head.rotation.x-.71*pitch>.13)checks++
        }
        let gap=1
        for(const i of indices){
          body.getVertexPosition(i,p).applyMatrix4(body.matrixWorld)
          const x=abs(p.x-side*1.159),z=abs(p.z)
          const post=max(x-.062,z-.062,p.y-1.309)
          const peg=max(x-.084,z-.022,abs(p.y-1.046)-.022)
          const board=max(x-.042,abs(p.y-1.046)-.0565)
          assert(min(post,peg)>.01,label+' arm and post')
          if(skinIndex.getX(i)===8)gap=min(gap,board)
          else cuff=min(cuff,board)
        }
        assert(gap>-.002,label+' hand and rail '+gap)
        if(gap<.002)touch++
        if(gap>.05)release++
        least=min(least,gap)
      }else if(cheek){
        const aim=p.set(-.138,-.236,.193).applyMatrix4(poll.matrixWorld)
        if(aim.distanceTo(last)>.095){release++;continue}
        inverse.copy(poll.matrixWorld).invert().multiply(body.matrixWorld)
        let gap=1
        for(const i of indices)gap=min(gap,cheek(body.getVertexPosition(i,p).applyMatrix4(inverse)))
        assert(gap>-.006,label+' finger penetration '+gap)
        least=min(least,gap)
        if(gap<.004)touch++
      }else if(role==='porter'){
        assert(p.copy(right.position).sub(left.position).distanceTo(span)<1e-6,label+' supporting palm')
        const gap=support(body,offHand,right,id==='pennard')
        assert(abs(gap)<.002,label+' supporting fingers '+gap)
        loadGap=max(loadGap,abs(gap))
      }else if(role==='pilgrim'){
        const foot=p.set(0,-1.13,0).applyMatrix4(left.matrixWorld)
        assert(abs(foot.y-plan.ground(foot.x,foot.z))<1e-6,label+' staff')
      }else{
        assert(role==='archer')
        assert(indices.length>40)
        bow.makeEmpty()
        hasp.makeEmpty()
        for(const i of offHand)bow.expandByPoint(body.getVertexPosition(i,p).applyMatrix4(body.matrixWorld))
        for(const i of indices)hasp.expandByPoint(body.getVertexPosition(i,p).applyMatrix4(body.matrixWorld))
        const gap=max(hasp.min.x-bow.max.x,bow.min.x-hasp.max.x,hasp.min.z-bow.max.z,bow.min.z-hasp.max.z)
        assert(gap>.1,label+' bow and hasp '+gap)
        haspClear=min(haspClear,gap)
      }
    }
    if(stall){
      assert(touch>55&&release>2,label+' rail '+[touch,release,least])
      if(outside){
        assert(watch>80&&checks>=3,label+' following horse and checking tack '+[watch,checks])
        follows+=watch
        inspections+=checks
      }
      railGap=max(railGap,abs(least))
      stands++
    }else if(cheek){
      assert(touch>=4&&release>=50,label+' cheek '+[touch,release,least])
      closest=min(least,closest)
      furthest=max(least,furthest)
      strokes++
    }else loads++
    pose(0)
    bones.forEach((b,i)=>assert(b.matrixWorld.equals(reset[i]),label+' replay '+i))
  }
}
assert(stands===18&&strokes===12&&loads===8&&cuff>.01,'Counts or sleeve gap '+[stands,strokes,loads,cuff])
console.log({stands,strokes,loads,poses,triangles,cuffMm:mm(cuff),railGapMm:mm(railGap),
  follows,inspections,headStepDegrees:Math.round(headStep*180/Math.PI),
  nearestCheekMm:[mm(closest),mm(furthest)],largestHandStepMm:mm(travel),
  maxWristDegrees:Math.round(bend*180/Math.PI),supportGapMm:mm(loadGap),haspClearMm:mm(haspClear)})
