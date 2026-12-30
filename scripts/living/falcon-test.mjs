import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {falconry} from './falconry.mjs'
import {watches,watchFrom} from './falcon-watch.mjs'
import {errands,hash,journey} from './errands.mjs'

// Run the real company clock, including the keeper's breathing offset.
// Export the local constructor only in this in-memory build.
const local=new URL('./',import.meta.url)
const og=new URL('../../castles/ogmore/threejs/',local)
const require=createRequire(new URL('package.json',og))
const T=require('three')
const contents=await readFile(new URL('company.js',local),'utf8')
const bundle=require('esbuild').buildSync({
  stdin:{resolveDir:fileURLToPath(local),contents:contents+'\nexport {company}'},
  platform:'node',format:'cjs',bundle:true,write:false,external:['three']
})
const lib={}
new Function('module','require',bundle.outputFiles[0].text)(lib,require)
const {scenes,company}=lib.exports
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
globalThis.ProgressEvent??=class extends Event{}
const urls={}
for(const role of ['walker','shepherd']){
  const bytes=await readFile(new URL('assets/'+role+'.glb',og))
  urls[role]='data:model/gltf-binary;base64,'+bytes.toString('base64')
}
const v=(...a)=>new T.Vector3(...a)
const world=([x,n,h])=>v(x,h,-n)
const camera=new T.PerspectiveCamera()
async function encounter(plan,lite){
  const pair=new T.Group()
  pair.position.copy(world(plan.origin))
  pair.rotation.y=plan.angle
  const ready=Promise.withResolvers()
  const update=company(T,pair,plan,{lite,urls,register:ready.resolve})
  function tick(time){
    update(time,true)
    pair.updateMatrixWorld(true)
  }
  camera.position.copy(world(plan.eye))
  camera.lookAt(world(plan.look))
  camera.updateMatrixWorld()
  tick(0)
  if(!lite)await ready.promise
  tick(0)
  const body=pair.getObjectByName('falconer · '+(lite?'distance':'portrait'))
  const bird=pair.getObjectByName('Peregrine')
  assert(body.visible&&bird.visible)
  return {tick,body,bird}
}

// Compare actual toe rings against the perch. The ends of a leather
// can disappear inside a curled fist. In that case test its passage
// through the glove surface rather than measuring the tip alone.
function grasp(body,bird,label){
  const index=body.geometry.index,skin=body.geometry.attributes.skinIndex
  const gloves=[[],[]]
  const p=i=>body.getVertexPosition(i,v()).applyMatrix4(body.matrixWorld)
  for(let k=0;k<index.count;k+=3){
    const a=index.getX(k),joint=skin.getX(a)
    if(joint!==5&&joint!==8)continue
    const tri=new T.Triangle(p(a),p(index.getX(k+1)),p(index.getX(k+2)))
    if(tri.getArea()>1e-10)gloves[Number(joint===8)].push(tri)
  }
  const {position,skinIndex,color}=bird.geometry.attributes
  const toes=[1,1],q=v(),straps=[]
  const place=i=>bird.getVertexPosition(i,v()).applyMatrix4(bird.matrixWorld)
  const indices=bird.geometry.index
  // The three strips are disconnected grids with consecutive vertices.
  // Recover their extent from the moving loop's blended vertices.
  const ends=new Map()
  for(let k=0;k<indices.count;k+=3){
    const a=indices.getX(k),b=indices.getX(k+1),c=indices.getX(k+2)
    const start=Math.min(a,b,c),end=Math.max(a,b,c)
    ends.set(start,Math.max(end,ends.get(start)??0))
  }
  const loop=bird.skeleton.bones.findIndex(b=>b.name==='Leather loop')
  for(let i=0;i<position.count;){
    const start=i
    let last=start,strap=false
    while(i<=last){
      last=Math.max(last,ends.get(i)??0)
      if(skinIndex.getY(i)===loop)strap=true
      i++
    }
    if(strap)straps.push({start,last})
  }
  for(let i=0;i<position.count;i++){
    if(skinIndex.getX(i)!==0)continue
    const x=position.getX(i),y=position.getY(i),red=color.getX(i)
    if(y<=.007&&y>-.016&&red>.4){
      const point=place(i),side=Number(x>0)
      for(const tri of gloves[0])toes[side]=Math.min(toes[side],tri.closestPointToPoint(point,q).distanceTo(point))
    }
  }
  assert.equal(straps.length,3,label+' leathers')
  const ray=new T.Ray()
  function passage(strip,hand){
    let gap=1
    for(let k=0;k<indices.count;k+=3){
      if(indices.getX(k)<strip.start||indices.getX(k)>strip.last)continue
      const vertices=[0,1,2].map(i=>place(indices.getX(k+i)))
      for(let i=0;i<3;i++){
        const start=vertices[i],end=vertices[(i+1)%3]
        ray.origin.copy(start)
        const length=ray.direction.subVectors(end,start).length()
        if(!length)continue
        ray.direction.normalize()
        for(const tri of gloves[hand]){
          if(ray.intersectTriangle(tri.a,tri.b,tri.c,false,q)&&q.distanceTo(start)<=length)return 0
          gap=Math.min(gap,tri.closestPointToPoint(start,q).distanceTo(start))
        }
      }
    }
    return gap
  }
  return [...toes,...straps.flatMap((strip,i)=>i===2?[passage(strip,1)]:[passage(strip,0),passage(strip,1)])]
}

// Physical separation in the keeper's frame, followed by perspective
// silhouette extents in units of depth. Include the bill and headdress.
function silhouette(body,bird){
  const vBody=new T.Matrix4().copy(body.matrixWorld).invert()
  const eye=new T.Matrix4().multiplyMatrices(camera.matrixWorldInverse,body.matrixWorld)
  const point=v()
  function bounds(){
    return {left:Infinity,right:-Infinity,top:Infinity,bottom:-Infinity}
  }
  const hood=bounds(),keeper=bounds()
  function project(target){
    const p=point.applyMatrix4(eye)
    const x=-p.x/p.z,y=p.y/p.z
    target.left=Math.min(target.left,x)
    target.right=Math.max(target.right,x)
    target.top=Math.min(target.top,y)
    target.bottom=Math.max(target.bottom,y)
  }
  let featherX=-Infinity,keeperX=Infinity,featherY=Infinity,gap=Infinity,back=Infinity
  const inspect=(mesh,kind)=>{
    const {skinIndex,position}=mesh.geometry.attributes
    const pose=new T.Matrix4().multiplyMatrices(vBody,mesh.matrixWorld)
    const names=mesh.skeleton?.bones.map(b=>b.name)
    for(let k=0;k<position.count;k++){
      const joint=skinIndex?.getX(k)
      if(kind==='bird'){
        const name=names[joint]
        if(name==='Glove')continue
        mesh.getVertexPosition(k,point).applyMatrix4(pose)
        back=Math.min(back,point.z-point.x)
        featherX=Math.max(featherX,point.x)
        featherY=Math.min(featherY,point.y-.28*point.x)
        if(name==='Hood'||name==='Lower bill'||name.startsWith('Eye '))project(hood)
      }else if(kind==='face'||joint===2){
        mesh.getVertexPosition(k,point).applyMatrix4(pose)
        keeperX=Math.min(keeperX,point.x)
        project(keeper)
      }else if(joint===1||joint>=3&&joint<=8){
        mesh.getVertexPosition(k,point)
        // Each sleeve and torso vertex must clear the plumage on at
        // least one axis. The tail rises towards the left forearm.
        gap=Math.min(gap,Math.max(point.x-featherX,(featherY-point.y+.28*point.x)/Math.hypot(1,.28),
          (back-point.z+point.x)/Math.SQRT2))
      }
    }
  }
  inspect(bird,'bird')
  inspect(body,'coat')
  if(body.getObjectByName('Face'))inspect(body.getObjectByName('Face'),'face')
  gap=Math.min(gap,keeperX-featherX)
  return {keeper,hood,gap}
}

const sizes=[[1440,810],[360,840],[390,844]]
const triangles=[0,0]
let markings
let poses=0,contacts=0,silhouettes=0,clearance=1,pixels=Infinity,toeGap=0

// Check the posed skull in world space rather than just comparing two
// copies of the attention formula. The passer may be out of camera view.
let fixes=0,miss=0,fastest=0,turn=0
const openings=[]
function follow(plan,tick,bird,body){
  const {id,height}=plan,watch=watchFrom(plan)
  const role=watches[id][0],index=errands[id].findIndex(([key])=>role===key)
  assert.equal(index>=0,id!=='laugharne',id+' passer')
  const head=bird.skeleton.bones.find(b=>b.name==='Hood')
  const keeper=body.skeleton.bones[2]
  const seed=hash(id+'/route/'+index)
  const hz=30
  let last,prior,seen=0,check=0
  for(let i=0;i<=42*hz;i++){
    const time=i/hz,signal=watch(time)
    tick(time)
    const bill=v(0,0,1).transformDirection(head.matrixWorld)
    const face=v(0,0,1).transformDirection(keeper.matrixWorld)
    if(last){
      fastest=Math.max(fastest,bill.angleTo(last)*hz)
      turn=Math.max(turn,face.angleTo(prior)*hz)
    }else{
      const local=bill.clone().applyAxisAngle(v(0,1,0),-plan.angle)
      openings.push(Math.atan2(local.x,local.z))
    }
    last=bill
    prior=face
    if(signal.focus>.9&&signal.lift>.95&&signal.glance>.94){
      // Both look down at the leathers. Check actual head orientations.
      assert(face.y<-.29&&bill.y<-.38,id+' missed the glove')
      check++
    }
    if(signal.track<.995)continue
    const {x,n}=journey(errands[id][index],time,seed)
    const aim=world([x,n,height(x,n)+(role==='rider'?2.1:1.47)])
    const error=bill.angleTo(aim.sub(head.getWorldPosition(v())))
    miss=Math.max(miss,error)
    seen++
  }
  assert(check>=9,id+' never settled to inspect the straps')
  assert(role?seen>=30:seen===0,id+' lost the passing figure')
  fixes+=seen
}
function screen(id,{keeper,hood,gap},label){
  clearance=Math.min(clearance,gap)
  assert(gap>.002,label+' clearance '+gap)
  for(const [w,h] of sizes){
    const aspect=w/h,ogmore=id==='ogmore'
    const fov=ogmore?Math.min(86,50*Math.max(1,(1.46/aspect)**.62)):48
    const zoom=ogmore?1:Math.min(1,Math.max(.68,aspect*1.16))
    const scale=h*zoom/(2*Math.tan(Math.PI*fov/360))
    const separation=scale*(keeper.left-hood.right)
    pixels=Math.min(pixels,separation)
    assert(separation>8,label+' head separation at '+w+' px is '+separation)
    for(const face of [keeper,hood]){
      assert(face.left*scale>-.49*w&&face.right*scale<.49*w,label+' sides at '+w)
      assert(face.top*scale>-.48*h&&face.bottom*scale<.48*h,label+' top at '+h)
    }
    silhouettes++
  }
}

for(const id of Object.keys(falconry)){
  const plan=scenes(id,(x,n)=>.008*x-.013*n).find(p=>p.kind==='falcon')
  assert.equal(plan.role,'falconer')
  for(const lite of [true,false]){
    const label=id+(lite?' compact':' full')
    const {tick,body,bird}=await encounter(plan,lite)
    const g=bird.geometry,detail=Number(!lite)
    const {position,skinIndex,skinWeight}=g.attributes
    if(lite){
      assert(!bird.material.map&&!g.attributes.uv1)
    }else{
      const map=bird.material.map
      assert.equal(map.channel,1)
      assert.equal(g.attributes.uv1.count,position.count)
      assert(g.attributes.uv1.array.every(x=>x>=0&&x<=1))
      markings??=map
      assert.equal(map,markings,'Share the feather pattern between birds')
    }
    for(const a of Object.values(g.attributes))assert(a.array.every(Number.isFinite),label)
    assert(g.index.array.every(i=>i<position.count))
    assert(skinIndex.array.every(i=>i<bird.skeleton.bones.length))
    for(let k=0;k<position.count;k++)assert(Math.abs(skinWeight.getX(k)+skinWeight.getY(k)-1)<1e-6)
    triangles[detail]=Math.max(triangles[detail],g.index.count/3)
    const [a,b,...straps]=grasp(body,bird,label)
    assert(Math.max(a,b)<.003,label+' loose talons')
    toeGap=Math.max(toeGap,a,b)
    assert(straps.every(x=>x<.001),label+' loose leathers')
    contacts+=straps.length
    const {bones}=body.skeleton
    const inHand=i=>new T.Matrix4().copy(bones[i].matrixWorld).invert().multiply(bird.matrixWorld)
    const initial=[inHand(5),inHand(8)]
    const pose=()=>bird.skeleton.bones.flatMap(b=>b.matrixWorld.toArray())
    const first=pose()
    const motions=new Map(bird.skeleton.bones.map(b=>[b,b.matrix.clone()]))
    for(let k=0;k<=280;k++){
      tick(k/20)
      assert(pose().every(Number.isFinite))
      for(const [b,rest] of motions)if(!rest.equals(b.matrix))motions.delete(b)
      for(const [side,j] of [5,8].entries()){
        assert(inHand(j).elements.every((x,i)=>Math.abs(x-initial[side].elements[i])<1e-6),label+' glove drift')
      }
      if(k%14===0)screen(id,silhouette(body,bird),label+' '+k)
      poses++
    }
    assert.deepEqual([...motions.keys()].map(b=>b.name),['Glove'],label+' frozen joint')
    tick(0)
    assert.deepEqual(pose(),first,label+' replay')
    if(lite){
      follow(plan,tick,bird,body)
      tick(0)
      assert.deepEqual(pose(),first,label+' replay after a passage')
    }
  }
}
assert.equal(Object.keys(falconry).length,9)
assert.deepEqual(Object.keys(watches).sort(),Object.keys(falconry).sort())
assert(Math.max(...openings)-Math.min(...openings)>2,'identical opening gaze')
assert(miss<.08,'bill off target '+miss)
assert(fastest<16&&turn<3.5,'abrupt turn '+fastest+' / '+turn)
console.log({fixes,missDegrees:+(miss*180/Math.PI).toFixed(2),
  billRadPerSecond:+fastest.toFixed(2),keeperRadPerSecond:+turn.toFixed(2)})
assert(triangles[0]<5000&&triangles[1]<28000)
console.log({views:9,poses,contacts,silhouettes,triangles,toeGapMm:+(toeGap*1000).toFixed(2),
  clearanceMm:+(clearance*1000).toFixed(1),headGapPixels:+pixels.toFixed(1)})
