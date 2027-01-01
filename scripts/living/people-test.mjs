import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {cast} from './cast.mjs'
import {checkBow} from './check-bow.mjs'
import {marketSubject} from './trade-market.js'

// Exercise the exact viewer geometry and poses. As in Ogmore's outfit
// test, stub bitmap decoding only. Use a browser to inspect the shaders.
const og=new URL('../../castles/ogmore/threejs/',import.meta.url)
const require=createRequire(new URL('package.json',og))
const T=require('three')
const bundle=require('esbuild').buildSync({
  entryPoints:[fileURLToPath(new URL('people.js',import.meta.url))],
  platform:'node',format:'cjs',bundle:true,write:false,external:['three']
})
const lib={}
new Function('module','require',bundle.outputFiles[0].text)(lib,require)
const {person,occupations,eyeLevel}=lib.exports
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
globalThis.ProgressEvent??=class extends Event{}
const urls={}
for(const role of ['carrier','watchman','walker','shepherd']){
  const bytes=await readFile(new URL('assets/'+role+'.glb',og))
  urls[role]='data:model/gltf-binary;base64,'+bytes.toString('base64')
}
const v=(...p)=>new T.Vector3(...p)
const placed=(bone,...p)=>v(...p).applyQuaternion(bone.quaternion).add(bone.position)
const matrix=body=>body.skeleton.bones.flatMap(b=>[...b.position.toArray(),...b.quaternion.toArray()])
const mesh=(item,role,close)=>item.group.getObjectByName(role+(close?' · portrait':' · distance'))
let frames=0,footfalls=0,lowest=1,maxTriangles=0

for(const [i,role] of occupations.entries()){
  const added=[]
  const item=person(T,{role,seed:i+1,urls,register:m=>added.push(m)})
  const far=mesh(item,role,false)
  assert(far.visible)
  assert.equal(item.ready,undefined)
  item.update(3,true)
  // A portrait may finish when its owner has already left the foreground.
  item.update(7,false)
  assert(await item.ready)
  const body=mesh(item,role,true)
  assert.deepEqual(added,[body])
  assert(far.visible&&!body.visible)
  item.update(3,true)
  const face=body.getObjectByName('Face')
  assert(face.material.normalMap&&face.material.roughnessMap)
  for(const model of [body,far]){
    const g=model.geometry
    if(role==='archer')checkBow(g,-1,5)
    const {position,skinWeight,skinIndex}=g.attributes
    maxTriangles=Math.max(maxTriangles,g.index.count/3)
    assert(g.index.count%3===0&&g.index.array.every(x=>x<position.count))
    for(const a of Object.values(g.attributes))assert(a.array.every(Number.isFinite))
    assert(skinIndex.array.every(x=>x<model.skeleton.bones.length))
    for(let j=0;j<position.count;j++)assert(Math.abs(skinWeight.getX(j)+skinWeight.getY(j)-1)<1e-6)
  }
  const first=matrix(body)
  for(let i=0;i<420;i++){
    const t=i/30
    item.update(t,true,role==='rider'?{speed:1.24,distance:1.24*t}:undefined)
    const bones=body.skeleton.bones
    assert(matrix(body).every(Number.isFinite))
    assert(face.morphTargetInfluences.every(x=>x>=0&&x<=1))
    for(const j of [3,6]){
      const elbow=placed(bones[j],0,-.303,0)
      const wrist=placed(bones[j+1],0,-.562,0)
      assert(elbow.distanceTo(placed(bones[j+1],0,-.303,0))<1e-6)
      assert(wrist.distanceTo(placed(bones[j+2],j===3?-.013:.013,0,-.064))<1e-6)
    }
    if(role==='rider'){
      for(const j of [5,8])assert(bones[j].position.distanceTo(v(j===5?-.062:.062,1.097,.34))<1e-5)
    }
    if(role==='falconer'){
      assert(bones[8].position.clone().sub(bones[5].position).distanceTo(v(.407,-.223,-.022))<1e-6)
      for(const j of [5,8])assert(bones[j].quaternion.angleTo(new T.Quaternion())<1e-6)
    }
    if(role==='smith'&&[1,3.5].includes(t)){
      assert(placed(bones[8],-.072,0,.326).distanceTo(v(0,.86,.76))<.005)
    }
    frames++
  }
  item.update(3,false)
  assert(!body.visible&&far.visible)
  item.update(3)
  assert.deepEqual(matrix(body),first)
  assert.equal(added.length,1)
  if(role==='smith'){
    item.update(2.25)
    assert(placed(body.skeleton.bones[8],-.072,0,.326).distanceTo(v(0,.86,.76))<.005)
  }
  if(role==='groom'){
    item.group.position.set(3,.13,-4)
    item.group.rotation.y=-1.26
    item.group.updateMatrixWorld()
    assert(item.palm(v()).distanceTo(body.skeleton.bones[5].getWorldPosition(v()))<1e-6)
  }
  const lite=person(T,{role,seed:i+1,urls,lite:true})
  lite.update(5)
  assert.equal(lite.ready,undefined)
  assert(mesh(lite,role,false).visible)
}

// Actual portrait seeds for the counter, wall and court studies. The
// cap must leave both eyes free in the portrait and the compact mesh.
const fittings=[
  ['scribe',396095175],['scribe',2964711051],['scribe',1351265971],
  ['porter',2398659116],['porter',1108591357],['porter',2026718935],
  ['archer',955688038],['archer',3147395719],['archer',418013688],
  ['archer',2015099979],['archer',2402860107],['noble',2077542717],
  ['noble',335872536],['noble',57555597],['noble',4140552834]
]
const outlines=new Set(),facings=new Set()
for(const [role,seed] of fittings){
  const item=person(T,{role,seed,urls,coat:0x463629,trim:0xd1ae75})
  item.update(1)
  assert(await item.ready)
  for(const close of [false,true]){
    const {geometry:g}=mesh(item,role,close)
    for(const attr of Object.values(g.attributes))assert(attr.array.every(Number.isFinite))
    const {position:p,skinIndex:bone,_surface:kind,color}=g.attributes
    let height=0,width=0
    for(let i=0;i<p.count;i++){
      if(bone.getX(i)!==2)continue
      const x=Math.abs(p.getX(i)),y=p.getY(i),z=p.getZ(i)
      if(kind.getX(i)!==4){
        assert(!(x<.046&&z>.085&&y>.13&&y<.153),role+' obstructed eye')
      }
      height=Math.max(height,y)
      width=Math.max(width,x)
      if(close&&kind.getX(i)===0&&y>.195&&z>.095)facings.add(Math.round(100*color.getX(i)/color.getY(i)))
    }
    assert(height>.242&&height<.33&&width<.14)
    if(close)outlines.add(Math.round(height*250))
  }
}
assert(outlines.size>=4&&facings.size>=4)

// Check each stallholder and the first person in every court pair.
// Four cropped sources share maps. The fitted shape and local expression
// deltas must be private, and the outline under the cap must stay fixed.
const sources=new Map(),cuts=new Set(),tints=new Set(),spacing=new Set(),smiles=new Set()
let portraits=0
for(const [site,[title,coat,trim,note,...plan]] of Object.entries(cast))for(const [i,[line]] of plan.entries()){
  const [kind,role]=line.split(':')
  if(kind!=='talk'&&!marketSubject(site,kind))continue
  let seed=2166136261
  for(const ch of site+'/'+line+'/'+i)seed=Math.imul(seed^ch.charCodeAt(0),16777619)
  const item=person(T,{role,seed:(seed+7919)>>>0,coat,trim,urls})
  item.update(0)
  assert(await item.ready)
  const face=mesh(item,role,true).getObjectByName('Face')
  const {geometry,material,morphTargetDictionary:keys}=face
  const {position,cornea}=geometry.attributes
  const shape=geometry.morphAttributes.position[keys.Smile]
  let left=0,right=0,span=0
  for(let k=0;k<position.count;k++){
    if(!cornea.getX(k))continue
    const x=position.getX(k),y=position.getY(k)
    if(x<0)left++
    else right++
    assert(Math.abs(x)<.056&&y>.15&&y<.205)
    span+=Math.abs(x)/73
  }
  assert.equal(left,73)
  assert.equal(right,73)
  const first=sources.get(material.map)
  if(first){
    assert.notEqual(shape,first.shape)
    assert.deepEqual(first.shape.array,first.original)
    assert.notEqual(position,first.position)
    for(let k=0;k<position.count;k++)if(first.position.getY(k)>.225){
      assert(v().fromBufferAttribute(position,k).distanceTo(v().fromBufferAttribute(first.position,k))<1e-6)
    }
  }else sources.set(material.map,{shape,original:shape.array.slice(),position})
  // Exercise the same material hooks the renderer compiles. The browser
  // rendering check also covers GLSL compilation and filtered spot detail.
  const {vertexShader,fragmentShader}=T.ShaderLib.standard
  const shader={uniforms:{},vertexShader,fragmentShader}
  material.onBeforeCompile(shader)
  const {uniforms}=shader
  assert(uniforms.faceTone.value.every(Number.isFinite))
  if(uniforms.beardCut){
    assert(shader.fragmentShader.includes('beardCut.z+15.'))
    cuts.add(uniforms.beardCut.value.slice(1).join('/'))
  }else{
    tints.add(uniforms.fringeTone.value.getHex())
    spacing.add(Math.round(span*1000))
    smiles.add(Math.round(face.morphTargetInfluences[keys.Smile]*100))
  }
  portraits++
}
assert.equal(sources.size,4)
assert(cuts.size>=5&&tints.size>=4&&spacing.size>=7&&smiles.size>=7)

// Check the actor-local eye line and clock from both sides of the
// conversation, including a difference in floor level at a counter.
const pairs=[['knight','scribe'],['lady','noble'],['porter','archer'],
  ['merchant','pilgrim'],['fishmonger','gardener'],['baker','porter'],['weaver','villager']]
let pairedFrames=0
for(const [k,roles] of pairs.entries()){
  const wares=k>=3,beat=.1*k,seeds=[221+k,613+k]
  const positions=wares?[[0,-.47,0],[.86,1.31,-2.23]]:[[-.73,-.08,1.11],[.72,.05,-1.26]]
  const actors=await Promise.all(roles.map(async(role,i)=>{
    const [x,z,yaw]=positions[i],[u,vv]=positions[1-i],mate=roles[1-i]
    const side=i?-1:1,c=Math.cos(yaw),s=Math.sin(yaw),seed=seeds[i]
    const dy=eyeLevel(mate,seeds[1-i])+.04*side
    const partner={x:(u-x)*c-(vv-z)*s,z:(u-x)*s+(vv-z)*c,dy,beat,side,wares,mate}
    const item=person(T,{role,seed,urls,partner})
    item.update(0)
    assert(await item.ready)
    const body=mesh(item,role,true),face=body.getObjectByName('Face')
    assert(Math.abs(eyeLevel(role,seed)-1.64*body.parent.scale.x)<1e-6)
    const keys=face.morphTargetDictionary
    assert(face.geometry.morphTargetsRelative)
    const jaw=face.geometry.morphAttributes.position[keys.Speak]
    let opening=0
    for(let j=0;j<jaw.count;j++){
      opening=Math.max(opening,-jaw.getY(j))
      if(face.geometry.attributes.position.getY(j)>.125)assert.equal(Math.abs(jaw.getY(j)),0)
    }
    assert(opening>.003&&opening<.007)
    return {role,seed,item,body,face,partner,bones:body.skeleton.bones,
      weight:key=>face.morphTargetInfluences[keys[key]],speaking:0}
  }))
  for(let j=0;j<600;j++){
    const t=j/30
    for(const a of actors){
      const {item,body,face,role,bones,weight,partner}=a
      item.update(t)
      assert(matrix(body).every(Number.isFinite))
      assert(face.morphTargetInfluences.every(x=>x>=0&&x<=1))
      if(weight('Speak')>.1)a.speaking++
      if(t+beat<6.7&&weight('Blink')<.001){
        const yaw=bones[2].rotation.y+.34*(weight('Left')-weight('Right'))
        assert(Math.abs(yaw-Math.atan2(partner.x,partner.z))<.011)
      }
      if(wares&&t+beat>7.9&&t+beat<8.2)assert(weight('Down')>.26)
      if(role==='knight'||role==='pilgrim')assert(bones[5].position.distanceTo(v(-.341,1.13,.327))<1e-6)
      if(role==='porter')assert(bones[8].position.clone().sub(bones[5].position).distanceTo(v(.452,0,0))<1e-6)
      for(const arm of [3,6]){
        const elbow=placed(bones[arm],0,-.303,0)
        assert(elbow.distanceTo(placed(bones[arm+1],0,-.303,0))<1e-6)
      }
      if(j===48)a.paused=[...matrix(body),...face.morphTargetInfluences]
      if(j===48||j===218){
        const held=matrix(body)
        item.update(t,false)
        assert.deepEqual(matrix(mesh(item,role,false)).slice(0,63),held.slice(0,63))
        item.update(t)
        assert.deepEqual(matrix(body),held)
      }
      frames++
      pairedFrames++
    }
    assert.equal(actors[0].weight('Speak')*actors[1].weight('Speak'),0)
  }
  for(const {item,body,bones,face,partner,speaking,paused} of actors){
    assert(speaking>90)
    const dip=p=>{item.update(p-beat);return bones[2].rotation.x}
    const reply=partner.side===1?6.2:2.92
    assert(dip(reply)>dip(reply-.38)+.07)
    item.update(48/30)
    assert.deepEqual([...matrix(body),...face.morphTargetInfluences],paused)
  }
}


// The jaws flank the 21 mm bar and keep the hot central stroke clear.
// Sample the whole hammer sweep above and below the actor's ground.
let smithFrames=0
for(const forgeDy of [-.028,0,.028]){
  const item=person(T,{role:'smith',seed:57,urls,forgeDy})
  item.update(0)
  assert(await item.ready)
  for(const close of [false,true]){
    const body=mesh(item,'smith',close),bones=body.skeleton.bones
    const {skinIndex,position,_surface:surface}=body.geometry.attributes
    const metal=[[],[]]
    for(let k=0;k<position.count;k++){
      const joint=skinIndex.getX(k)
      if((joint===5||joint===8)&&surface.getX(k)===6){
        metal[joint===5?0:1].push(v().fromBufferAttribute(position,k))
      }
    }
    assert(metal.every(mesh=>mesh.length>20))
    const [left,right]=[bones[5],bones[8]]
    for(let f=0;f<=420;f++){
      item.update(f/60,close)
      const toBar=p=>p.clone().applyQuaternion(left.quaternion).add(left.position)
      const gap=metal[0].map(toBar)
      for(const sign of [-1,1]){
        const contact=v(-.135,.85+forgeDy,.76+sign*.0103)
        assert(gap.some(p=>p.distanceTo(contact)<.003))
      }
      assert(gap.every(p=>p.y>.84+forgeDy&&p.x<-.106))
      for(const p of metal[1]){
        const q=p.clone().applyQuaternion(right.quaternion).add(right.position)
        assert(q.x>-.056&&q.y>.858+forgeDy)
      }
      if([60,135,210].includes(f)){
        assert(placed(right,-.072,0,.326).distanceTo(v(0,.86+forgeDy,.76))<.005)
      }
      frames++
      smithFrames++
    }
  }
}

// Exercise the actual two sides of every market with its own seed,
// counter target and a small height difference between the two actors.
let marketFrames=0
const positions=[[0,-.47,0],[.86,1.31,-2.23]]
const up=v(0,1,0)
for(const [site,[title,coat,trim,note,...plan]] of Object.entries(cast))for(const [i,[line]] of plan.entries()){
  const [kind,seller,buyer]=line.split(':')
  const subject=marketSubject(site,kind)
  if(!subject)continue
  let seed=2166136261
  for(const ch of site+'/'+line+'/'+i)seed=Math.imul(seed^ch.charCodeAt(0),16777619)
  seed>>>=0
  for(const j of [0,1]){
    const role=j?buyer:seller,mate=j?seller:buyer
    const [x,z,yaw]=positions[j],[u,w]=positions[1-j],h=j?.017:-.019
    const local=p=>p.sub(v(x,h,z)).applyAxisAngle(up,-yaw)
    const target=local(v(...subject)).toArray()
    const other=local(v(u,-.002-h+eyeLevel(mate,(seed+(2-j)*7919)>>>0),w))
    const partner={x:other.x,z:other.z,dy:other.y,beat:0,side:1-2*j,wares:true,mate,
      market:{site,kind,subject:target}}
    const item=person(T,{role,seed:(seed+(j+1)*7919)>>>0,coat,trim,partner,urls})
    item.update(0)
    assert(await item.ready)
    const body=mesh(item,role,true),bones=body.skeleton.bones
    const scale=body.parent.scale.x
    const inStall=p=>p.multiplyScalar(scale).applyAxisAngle(up,yaw).add(v(x,h,z))

    const far=mesh(item,role,false)
    const [,,skull,,,left,,,right]=bones
    const palms=[left,right]
    const grip=kind==='bread'&&!j?.128:role==='porter'?.452:0
    const positionsAt=p=>{item.update(p);return palms.map(b=>b.position.clone())}
    for(const model of [far,body]){
      maxTriangles=Math.max(maxTriangles,model.geometry.index.count/3)
      for(const attr of Object.values(model.geometry.attributes))assert(attr.array.every(Number.isFinite))
    }
    let nearest=100
    const {skinIndex,position}=body.geometry.attributes
    const held=[]
    for(let k=0;k<position.count;k++){
      const joint=skinIndex.getX(k)
      if(joint===5||joint===8)held.push([bones[joint],v().fromBufferAttribute(position,k)])
    }
    for(let f=0;f<=376;f++){
      const t=f/20
      item.update(t)
      assert(matrix(body).every(Number.isFinite))
      assert.equal(bones[0].position.length(),0)
      for(const k of [5,8]){
        const elbow=placed(bones[k-2],0,-.303,0),wrist=placed(bones[k-1],0,-.562,0)
        const axis=placed(bones[k],0,0,.06).sub(wrist)
        assert(axis.angleTo(wrist.clone().sub(elbow))<1.1,site+' wrist '+k)
        assert(wrist.distanceTo(placed(bones[k],k===5?-.013:.013,0,-.064))<1e-6)
      }
      if(grip)assert(right.position.clone().sub(left.position).distanceTo(v(grip,0,0))<1e-6)
      if(role==='pilgrim')assert(left.position.distanceTo(v(-.341,1.13,.327))<1e-6)
      if(role==='gardener')assert(Math.abs(placed(right,0,-1.111,.12).y)<1e-6)
      if(f%10===0){
        const pose=matrix(body)
        item.update(t,false)
        assert.deepEqual(matrix(far).slice(0,63),pose.slice(0,63))
        item.update(t)
        assert.deepEqual(matrix(body),pose)
        for(const [bone,p] of held){
          const q=inStall(p.clone().applyQuaternion(bone.quaternion).add(bone.position))
          if(q.z>-.056&&q.z<.68)assert(q.y>.84,site+' table')
          if(!j&&f===160)nearest=Math.min(nearest,q.distanceTo(v(...subject)))
        }
      }
      frames++
      marketFrames++
    }
    if(!j)assert(nearest<.226,site+' far from stock')
    const rest=positionsAt(0),offer=positionsAt(j?11.5:1.5)
    assert(offer.some((p,k)=>p.y-rest[k].y>(role==='porter'?.045:.13)))
    item.update(8.25)
    assert(skull.rotation.x>.119)
    const faceMesh=body.getObjectByName('Face')
    const weight=key=>faceMesh.morphTargetInfluences[faceMesh.morphTargetDictionary[key]]
    const yawToSubject=skull.rotation.y+.34*(weight('Left')-weight('Right'))
    assert(Math.abs(yawToSubject-Math.atan2(target[0],target[2]))<.023,site+' stock glance')
    positionsAt(0)
    assert.deepEqual(positionsAt(j?11.5:1.5),offer)
  }
}

// Sample each planted bed on both sides of a small grade. Use the
// actual cutting edge in hand space and the authored bed coordinates.
let gardenFrames=0,strokes=0
for(const [site,[title,coat,trim,note,...plan]] of Object.entries(cast))for(const [i,[line]] of plan.entries()){
  const [kind,role]=line.split(':')
  if(role!=='gardener'||!['garden','glasshouse'].includes(kind))continue
  let seed=2166136261
  for(const ch of site+'/'+line+'/'+i)seed=Math.imul(seed^ch.charCodeAt(0),16777619)
  seed=(seed+7919)>>>0
  const glass=kind==='glasshouse',tall=glass&&site==='chepstow',sash=glass&&!tall
  const up=v(0,1,0)
  for(const dy of [-.044,.044]){
    const item=person(T,{role,seed,coat,trim,urls,garden:{site,kind,tall,dy}})
    item.update(0)
    assert(await item.ready)
    const offset=v(glass?.7:-.63,-dy,1.23)
    const bed=p=>p.applyAxisAngle(up,glass?-2.83:2.7).add(offset)
    for(const close of [false,true]){
      const model=mesh(item,role,close)
      const bones=model.skeleton.bones,hand=bones[8]
      const blade=v(0,-.735,sash?0:.046)
      const {position,skinIndex}=model.geometry.attributes
      let found=false
      for(let j=0;j<position.count;j++){
        if(skinIndex.getX(j)===8&&v().fromBufferAttribute(position,j).distanceTo(blade)<1e-6)found=true
      }
      assert(found,site+' missing cutting edge')
      let held,previous=false,count=0
      for(let j=0;j<=348;j++){
        const t=j/30
        item.update(t,close)
        const tip=bed(placed(hand,...blade.toArray()))
        assert(tip.y>=.218&&tip.y<.41)
        if(tip.y<.222){
          if(!previous)count++
          assert(Math.abs(tip.x-(sash?.34:tall?.27:-.49))<(sash?.023:.06))
          assert(tip.z>.405&&tip.z<.61)
          if(sash)assert(Math.abs(bed(bones[5].position.clone()).y-.8105)<1e-5)
        }
        previous=tip.y<.222
        if(!sash)assert(placed(hand,0,.17,0).distanceTo(bones[5].position)<1e-5)
        if(sash&&j%24===0){
          item.group.updateMatrixWorld()
          for(let k=0;k<position.count;k++){
            const joint=skinIndex.getX(k)
            if(joint<1||joint>8)continue
            const p=bed(model.getVertexPosition(k,v()))
            if(p.z<.74&&p.z>.67)assert(p.y>.754,site+' front glass')
            if(p.z<.74&&p.x>0)assert(p.y<1.066+.281*(p.z+.718)/1.425-.03,site+' raised sash')
          }
        }
        for(const [sign,leg] of [[-1,10],[1,13]]){
          const x=sign*.103
          const ankle=placed(bones[leg+1],x,.08,0)
          assert(ankle.distanceTo(placed(bones[leg+2],x,.08,0))<1e-6)
          assert(ankle.distanceTo(v(x,.08,0))<1e-6)
        }
        if(j===52)held=matrix(model)
        frames++
        gardenFrames++
      }
      assert.equal(count,3)
      strokes+=count
      item.update(52/30,close)
      assert.deepEqual(matrix(model),held)
    }
  }
}

// Check both fitted shoes against the actual ground, including on a
// slight ripple across the grade. Portrait loading must reuse samples.
function checkPatch(contact,scale,slope){
  const {position:p,shadowShape:ink}=contact.geometry.attributes
  assert(p.count<=60&&contact.material.transparent&&!contact.material.depthWrite)
  let peak=0
  for(let i=0;i<p.count;i++){
    const y=slope(p.getX(i)*scale,p.getZ(i)*scale)
    assert(Math.abs(y-p.getY(i)*scale)<1e-6)
    peak=Math.max(peak,ink.getW(i))
  }
  assert(peak>.4)
}
let plantedBoots=0
for(const role of occupations.filter(role=>role!=='rider'&&role!=='passenger')){
  const slope=(x,z)=>.133*x-.087*z+.0015*Math.sin(13*x+4*z)
  let calls=0
  const ground=(x,z)=>{calls++;return slope(x,z)}
  const garden=role==='gardener'?{kind:'garden'}:undefined
  const crouched=garden||['mason','carpenter','cooper'].includes(role)
  const actor=person(T,{role,seed:729,urls,garden,ground})
  const contact=actor.group.getObjectByName('Sole contact')
  actor.update(0)
  assert(await actor.ready)
  for(const close of [false,true]){
    actor.update(3,close)
    const model=mesh(actor,role,close),scale=model.parent.scale.x
    checkPatch(contact,scale,slope)
    const {position,skinIndex}=model.geometry.attributes
    const lows=[1,1]
    for(let i=0;i<position.count;i++){
      if(position.getY(i)>.09)continue
      const joint=skinIndex.getX(i)
      if(crouched?![12,15].includes(joint):joint!==0)continue
      const p=v().fromBufferAttribute(position,i)
      const side=Number(p.x>0),bone=model.skeleton.bones[joint]
      p.applyQuaternion(bone.quaternion).add(bone.position).multiplyScalar(scale)
      lows[side]=Math.min(lows[side],p.y-slope(p.x,p.z))
    }
    assert(lows.every(d=>d>-.005&&d<.001),role+' sole offsets '+lows)
    plantedBoots+=2
  }
  assert.equal(calls,contact.geometry.attributes.position.count)
}

for(const role of ['porter','pilgrim','archer','groom','villager']){
  const actor=person(T,{role,seed:7,walking:true,urls})
  const contact=actor.group.getObjectByName('Sole contact')
  actor.update(0)
  assert(await actor.ready)
  for(const full of [true,false]){
    const model=mesh(actor,role,full)
    const scale=model.parent.scale.x
    const boots=[12,15].map((j,index)=>{
      const {skinIndex,position}=model.geometry.attributes
      const sole=[]
      for(let i=0;i<position.count;i++){
        if(skinIndex.getX(i)===j&&position.getY(i)<.014)sole.push(v().fromBufferAttribute(position,i))
      }
      assert(sole.length>=8)
      return {bone:model.skeleton.bones[j],sole,x:index?.103:-.103}
    })
    for(const length of [4.03,7.22,11.71]){
      const ground=(x,z)=>.012*x-.027*z
      let reference
      for(let i=0;i<=720;i++){
        const f=i/720,speed=Math.PI/2*Math.sin(f*Math.PI)
        const distance=length*(.5-.5*Math.cos(f*Math.PI))
        actor.update(length*f,full,{speed,distance,length,ground})
        if(i===96)reference=matrix(model)
        assert(matrix(model).every(Number.isFinite))
        for(const foot of boots){
          const {bone,sole,x}=foot
          for(const point of sole){
            const p=point.clone().applyQuaternion(bone.quaternion).add(bone.position).multiplyScalar(scale)
            lowest=Math.min(lowest,p.y-ground(p.x,p.z))
          }
          const p=placed(bone,x,.08,0).multiplyScalar(scale)
          const down=Math.abs(p.y-ground(p.x,p.z)-.082*scale)<1e-6
          if(foot.down&&down&&i>0){
            assert(Math.abs(foot.z-p.z-distance)<.0001,role+' planted foot moved')
            footfalls++
          }
          foot.down=down
          foot.z=p.z+distance
        }
        frames++
      }
      for(const sign of [-1,1])for(let i=0;i<=100;i++){
        actor.update(length+i/50,full,{distance:length,length,speed:0,ground,pivot:sign*Math.PI*i/100})
        assert(matrix(model).every(Number.isFinite))
        checkPatch(contact,scale,ground)
        frames++
      }
      const f=96/720
      actor.update(length*f,full,{speed:Math.PI/2*Math.sin(f*Math.PI),length,ground,
        distance:length*(.5-.5*Math.cos(f*Math.PI))})
      assert.deepEqual(matrix(model),reference)
    }
  }
}
assert(footfalls>3000)
assert(lowest>-.006,'boot penetration in metres '+lowest)
console.log({roles:occupations.length,fittings:fittings.length,portraits,frames,pairedFrames,marketFrames,smithFrames,
  gardenFrames,strokes,plantedBoots,plantedSamples:footfalls,lowest,maxTriangles})
