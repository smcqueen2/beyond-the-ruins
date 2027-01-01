// Load the actual pairs in their two levels of detail. Expose the seed,
// neutral head and scene helpers in memory only. No texture decode or GPU.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {cast} from './cast.mjs'
import {portraits,portraitSources} from './portraits.mjs'

const here=new URL('./',import.meta.url)
const og=new URL('../../castles/ogmore/threejs/',here)
const require=createRequire(new URL('package.json',og)),T=require('three')
const built=await require('esbuild').build({
  stdin:{resolveDir:fileURLToPath(here),contents:`
    export {company,scenes,actorSeed} from './company.js'
    export {identity,head,fitFace} from './people.js'
    export {features,shape,matchSkin} from './face-detail.js'
    export {skin,portrait} from '../../castles/ogmore/threejs/src/resident-materials.js'
    export {residentLook} from '../../castles/ogmore/threejs/src/resident-look.mjs'
  `},
  platform:'node',bundle:true,write:false,format:'cjs',external:['three'],
  plugins:[{name:'portraits',setup(build){
    build.onLoad({filter:/[\\/](company|people)\.js$/},async({path})=>({
      contents:await readFile(path,'utf8')+'\nexport {'+(path.endsWith('company.js')?'company,actorSeed':'identity,head,fitFace')+'}'
    }))
  }}]
})
const lib={}
new Function('module','require',built.outputFiles[0].text)(lib,require)
const {company,scenes,identity,actorSeed,head,fitFace,features,shape,matchSkin,skin,portrait,residentLook}=lib.exports
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
globalThis.ProgressEvent??=class extends Event{}
const urls={},sources={},counts={watchman:0,walker:0,shepherd:0,carrier:0}
for(const key of Object.keys(counts)){
  const bytes=await readFile(new URL('assets/'+key+'.glb',og))
  urls[key]='data:model/gltf-binary;base64,'+bytes.toString('base64')
  const face=await head(urls[key])
  sources[key]={face,original:face.geometry.clone(),weights:face.morphTargetInfluences.slice()}
}

const {abs,max}=Math
const states=body=>body.skeleton.bones.slice(0,9).flatMap(b=>[...b.position.toArray(),...b.quaternion.toArray()])
const profiles=['lookout','archer','bowman','sentry']
const weight=(face,name)=>face.morphTargetInfluences[face.morphTargetDictionary[name]]
let repairs=0,steepest=0,pairs=0,newSources=0

// Refinement keeps all source samples and splits only shared edges.
// Compare the directed boundary edges and the original UV coordinates.
function checkSurface(g,original){
  const p=g.attributes.position,uv=g.attributes.uv,n=original.attributes.position.count
  const extra=p.count-n
  assert(extra>500&&extra<1300)
  assert.equal(g.index.count,original.index.count+extra*6)
  assert.equal(uv.count,p.count)
  assert.deepEqual(uv.array.slice(0,n*2),original.attributes.uv.array)
  function edges(geometry){
    const index=geometry.index.array,boundary=new Set()
    for(let i=0;i<index.length;i+=3)for(let j=0;j<3;j++){
      const a=index[i+j],b=index[i+(j+1)%3]
      assert(a!==b&&a<geometry.attributes.position.count)
      const side=a*65536+b
      if(!boundary.delete(b*65536+a))boundary.add(side)
    }
    return boundary
  }
  assert.deepEqual(edges(g),edges(original))
  assert(g.attributes.position.array.every(Number.isFinite))
  assert(g.userData.eyeHeight>.166&&g.userData.eyeHeight<.19)
}

function checkSkin(face,lip){
  const {vertexShader,fragmentShader}=T.ShaderLib.standard
  const shader={uniforms:{},vertexShader,fragmentShader}
  face.material.onBeforeCompile(shader)
  assert.equal(shader.uniforms.eyeHeight.value,face.geometry.userData.eyeHeight)
  assert(shader.vertexShader.includes('mix(position,transformed,cornea)'))
  assert(shader.fragmentShader.includes('eyeY=local.y-eyeHeight'))
  if(!lip)return
  assert.equal(shader.uniforms.lipHeight.value,lip*1000)
  const g=face.geometry,p=g.attributes.position
  const jaw=g.morphAttributes.position[face.morphTargetDictionary.Speak]
  let corner=0,roll=0
  for(let i=0;i<jaw.count;i++){
    if(p.getY(i)>lip+.002)assert.equal(abs(jaw.getY(i)),0)
    corner=max(corner,-Math.sign(p.getX(i))*jaw.getX(i))
    roll=max(roll,jaw.getZ(i))
  }
  assert(corner>.0001&&roll>.0001,'lip motion')
}

// Compare the GPU's rest + normal delta with normals reconstructed
// independently from each posed surface, including the static identity.
function checkExpression(face,name){
  const g=face.geometry,k=face.morphTargetDictionary[name]
  const weights=face.morphTargetInfluences,saved=weights.slice()
  const p=g.attributes.position.clone(),point=new T.Vector3()
  for(const [key,index] of Object.entries(face.morphTargetDictionary)){
    if(!profiles.includes(key))weights[index]=index===k?1:0
  }
  for(let i=0;i<p.count;i++){
    face.getVertexPosition(i,point)
    p.setXYZ(i,point.x,point.y,point.z)
  }
  weights.splice(0,weights.length,...saved)
  const test=new T.BufferGeometry().setIndex(g.index).setAttribute('position',p)
  test.computeVertexNormals()
  const delta=g.morphAttributes.normal[k].array,base=g.attributes.normal.array
  assert(delta.some(v=>abs(v)>.01),name+' stationary normals')
  for(const key of profiles)if(key in face.morphTargetDictionary){
    assert(g.morphAttributes.normal[face.morphTargetDictionary[key]].array.every(v=>v===0))
  }
  assert(test.attributes.normal.array.every((v,i)=>abs(v-base[i]-delta[i])<.001),name+' lighting')
}

for(const [id,{face:source,original}] of Object.entries(sources)){
  const face=source.clone()
  face.material=face.material.clone()
  if(id==='watchman')portrait(face,'archer',residentLook)
  skin(face,id==='watchman',residentLook)
  assert.notEqual(face.geometry,source.geometry)
  assert.deepEqual(face.geometry.attributes.position.array.slice(0,original.attributes.position.array.length),
    original.attributes.position.array)
  assert.equal(face.morphTargetInfluences.reduce((a,b)=>a+b),id==='watchman'?1:0)
  if(id==='watchman')assert.equal(weight(face,'archer'),1)
  checkSurface(face.geometry,original)
  checkSkin(face)
  for(const key of ['Blink','Left','Right','Down','Up','Lift','Focus','Smile'])checkExpression(face,key)
}

function checkProfile(label,face,look,rest,dialogue=false){
  // Guard is the base with the residual weight. All four other identities
  // are relative displacements. Exclude blink, smile, speech and eye motion.
  const w=Object.fromEntries(profiles.map(k=>[k,weight(face,k)]))
  w.guard=1-Object.values(w).reduce((sum,x)=>sum+x,0)
  const same=look.profile===look.second,single=same&&!dialogue
  assert.equal(Object.values(w).filter(x=>x>1e-6).length,single?1:2,label+' profile count')
  assert(abs(w[look.profile]-(single?1:1-look.blend))<1e-6,label+' lost primary')
  if(same&&dialogue)repairs++
  if(!same)assert(abs(w[look.second]-look.blend)<1e-6,label+' lost secondary')

  // Independently add static offsets to the base, then compute normals
  // from the displaced triangles. The renderer still needs the rest mesh.
  const fitted=rest.attributes.position.array.slice()
  const deltas=profiles.map(k=>rest.morphAttributes.position[face.morphTargetDictionary[k]].array)
  for(let i=0;i<fitted.length;i++){
    let shift=0
    for(let j=0;j<profiles.length;j++)shift+=deltas[j][i]*w[profiles[j]]
    fitted[i]+=shift
  }
  const test=new T.BufferGeometry().setIndex(rest.index)
  test.setAttribute('position',new T.BufferAttribute(fitted,3))
  test.computeVertexNormals()
  const expected=test.attributes.normal.array,actual=face.geometry.attributes.normal.array
  let difference=0
  for(let j=0;j<actual.length;j++){
    difference=max(difference,abs(actual[j]-expected[j]))
    steepest=max(steepest,abs(actual[j]-rest.attributes.normal.array[j]))
  }
  assert(difference<1e-5,label+' normal error '+difference)
}

function checkSpeaker({id,colour,trim},role,seed,body){
  const label=id+' '+role
  const look=identity(role,seed,colour,trim)
  const source=portraitSources[id]?.[role]??look.source
  if(source!==look.source){
    assert(!look.armour&&!look.lady,label+' incompatible assignment')
    newSources++
  }
  counts[source]++
  look.source=source
  const {face:base,original}=sources[source]
  const face=body.getObjectByName('Face'),g=face.geometry
  assert.equal(face.material.map,base.material.map,label+' map')
  checkSurface(g,original)
  checkSkin(face,features(look).lip)
  if(counts[source]===1)for(const key of ['Blink','Smile','Speak'])checkExpression(face,key)
  assert.notEqual(g.attributes.position,base.geometry.attributes.position)
  const neutral=base.clone()
  neutral.morphTargetInfluences.fill(0)
  neutral.geometry=original.clone()
  shape(neutral,look,features(look))
  const rest=neutral.geometry
  assert(g.attributes.position.array.every((n,i)=>n===rest.attributes.position.array[i]),label+' changed rest shape')
  if(source==='watchman')checkProfile(label,face,look,rest,true)
  else assert.deepEqual(g.attributes.normal.array,rest.attributes.normal.array,label+' changed normals')
  const {position,cornea}=g.attributes
  let left=0,right=0
  for(let i=0;i<position.count;i++){
    if(!cornea.getX(i))continue
    if(position.getX(i)<0)left++
    else right++
  }
  assert(left===73&&right===73,label+' eyelid fit')
  return face
}

for(const id of Object.keys(cast)){
  const plan=scenes(id,()=>0).find(p=>p.kind==='talk')
  const group=new T.Group(),ready=Promise.withResolvers()
  let registered=0
  const run=company(T,group,plan,{urls,lite:false,register(){
    if(++registered===2)ready.resolve()
  }})
  const roles=[plan.role,plan.guest]
  const models=lod=>roles.map(role=>group.getObjectByName(role+' · '+lod))
  run(0,false)
  assert.equal(registered,0)
  const far=models('distance'),initial=far.map(states)
  run(0,true)
  await ready.promise
  run(0,true)
  const close=models('portrait')
  const faces=close.map((body,k)=>checkSpeaker(plan,roles[k],actorSeed(plan.seed,k+1),body))
  assert.notEqual(faces[0].material.map,faces[1].material.map,id+' repeated head')
  assert.deepEqual(close.map(states),initial,id+' entered portrait')
  const speaking=[0,0]
  const snapshot=faces.map(face=>face.morphTargetInfluences.slice())
  for(let j=0;j<100;j++){
    run(.2*j,true)
    const a=weight(faces[0],'Speak'),b=weight(faces[1],'Speak')
    assert(a*b===0,id+' overlap')
    if(a>.1)speaking[0]++
    if(b>.1)speaking[1]++
  }
  assert(speaking.every(n=>n>10),id+' silent speaker')
  run(0,false)
  assert.deepEqual(far.map(states),initial,id+' distance replay')
  run(0,true)
  assert.deepEqual(close.map(states),initial,id+' portrait replay')
  assert.deepEqual(faces.map(face=>face.morphTargetInfluences),snapshot,id+' expression replay')
  assert.equal(registered,2)
  pairs++
}

// A non-dialogue actor can legitimately draw the same identity twice.
// Exercise both orders of the neutral blend, including a covered face.
for(const [profile,second] of [['guard','guard'],['bowman','bowman'],['lookout','sentry'],
  ['guard','archer'],['archer','guard']]){
  const look={...identity('rider',11),profile,second,rider:{},visor:profile==='guard'}
  const base=sources.watchman.face,f=matchSkin(T,look)
  const {face,animate}=fitFace(base,look,f)
  const neutral=base.clone()
  neutral.morphTargetInfluences.fill(0)
  neutral.geometry=base.geometry.clone()
  shape(neutral,look,f)
  animate(2,0,0,{blink:1,speak:.8,smile:.5,yaw:0,down:0,focus:0,lift:0})
  assert.equal(weight(face,'Blink'),1)
  assert(weight(face,'Smile')>0&&weight(face,'Speak')>0)
  checkProfile(profile+' '+second,face,look,neutral.geometry)
  animate(0)
  assert.equal(weight(face,'Speak'),0)
}
for(const {face,original,weights} of Object.values(sources)){
  assert.equal(face.geometry.morphAttributes.normal,undefined)
  assert.equal(face.geometry.attributes.cornea,undefined)
  assert.deepEqual(face.morphTargetInfluences,weights)
  for(const k of ['position','normal'])assert.deepEqual(face.geometry.attributes[k].array,original.attributes[k].array)
  const deltas=face.geometry.morphAttributes.position
  deltas.forEach((a,i)=>assert.deepEqual(a.array,original.morphAttributes.position[i].array))
}
assert.equal(pairs,Object.keys(portraits).length)
assert.deepEqual(counts,{watchman:24,walker:7,shepherd:22,carrier:3})
assert.equal(newSources,6)
assert.equal(repairs,5)
assert(steepest>.01)
console.log({pairs,counts,newSources,repairs})
