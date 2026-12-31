import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {errands,journey} from './errands.mjs'
import {cast} from './cast.mjs'
import {saddle} from './saddle.mjs'

// Use the two actual costumes and their pose solver. Decode the GLB
// without a browser in the same manner as people-test.mjs.
const og=new URL('../../castles/ogmore/threejs/',import.meta.url)
const require=createRequire(new URL('package.json',og))
const T=require('three')
function model(file){
  const build=require('esbuild').buildSync({
    entryPoints:[fileURLToPath(new URL(file,import.meta.url))],
    platform:'node',format:'cjs',bundle:true,write:false,external:['three']
  })
  const lib={}
  new Function('module','require',build.outputFiles[0].text)(lib,require)
  return lib.exports
}
const {makeHorse}=model('stud.js'),{person}=model('people.js')
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
globalThis.ProgressEvent??=class extends Event{}
const bytes=await readFile(new URL('assets/watchman.glb',og))
const urls={watchman:'data:model/gltf-binary;base64,'+bytes.toString('base64')}
const camera=new T.PerspectiveCamera(48,1,.36,2000)
const view=new T.Matrix4(),v=new T.Vector3()
const tangent=Math.tan(camera.fov*Math.PI/360)
const target=new T.Vector3()
const check=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,a+' vs '+b)
const ground=(x,n)=>.006*x-.009*n

// Measure the helm, mantle, clasps and chain against the clipping plane.
// Both shoulder joints translate relative to the chest. Include the
// weighted depth of the moving cloth, even at the edge of the binding.
function obstruction(mesh){
  const {skinIndex,skinWeight,position}=mesh.geometry.attributes
  const bones=mesh.skeleton.bones
  const points=[]
  for(const id of [1,2]){
    const xyz=[]
    for(let i=0;i<position.count;i++){
      if(skinIndex.getX(i)!==id)continue
      const y=position.getY(i)
      if(id===1&&y<.25)continue
      const other=skinIndex.getY(i),w=skinWeight.getY(i)
      check(skinWeight.getX(i)+w,1)
      assert(w===0||id===1&&(other===10||other===11))
      xyz.push(position.getX(i),y,position.getZ(i),other,w)
    }
    assert.ok(xyz.length)
    points.push({bone:bones[id],xyz})
  }
  return ()=>{
    let max=0
    const left=view.multiplyMatrices(camera.matrixWorldInverse,bones[10].matrixWorld).elements[14]
    const right=view.multiplyMatrices(camera.matrixWorldInverse,bones[11].matrixWorld).elements[14]
    for(const {bone,xyz} of points){
      const m=view.multiplyMatrices(camera.matrixWorldInverse,bone.matrixWorld).elements
      for(let i=0;i<xyz.length;i+=5){
        const pull=xyz[i+4]*((xyz[i+3]===10?left:right)-m[14])
        const depth=-(xyz[i]*m[2]+xyz[i+1]*m[6]+xyz[i+2]*m[10]+m[14]+pull)
        if(depth>max)max=depth
      }
    }
    return max
  }
}

let circuits=0,poses=0,stops=0,obstacle=0,palm=1,handEdge=0,ears=0,turns=0,up=0
for(const [id,routes] of Object.entries(errands)){
  const index=routes.findIndex(row=>row[0]==='rider')
  if(index<0)continue
  circuits++
  const route=routes[index]
  let seed=2166136261
  for(const c of id+'/route/'+index)seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0
  const turn=(seed%2?1:-1)/route[3]
  const [,coat,trim]=cast[id]
  for(const lite of [false,true]){
    const horse=makeHorse(T,{seed,site:id,mode:'mount',turn,lite,cloth:coat})
    const rider=person(T,{role:'rider',rider:{id,patrol:true,turn,grip:horse.grip},seed,coat,trim,urls,lite})
    horse.saddle.add(rider.group)
    rider.update(0,true)
    if(!lite)assert.ok(await rider.ready)
    const body=rider.group.getObjectByName(lite?'rider · distance':'rider · portrait')
    assert.ok(body.visible)
    assert.ok(body.geometry.index.count/3<(lite?6500:27000),id+' riding outfit '+body.geometry.index.count/3)
    const block=obstruction(body)
    const mount=horse.root
    const step=.1
    let last,heading,stopped=false
    const start=saddle(route,0,seed,ground),rest=stops
    for(let j=0;j<=380;j++){
      const t=j*step
      const q=journey(route,t,seed)
      const shot=saddle(route,t,seed,ground)
      const [x,n,h]=shot.eye,[tx,tn,th]=shot.look
      const facing=Math.atan2(tx-x,n-tn)
      const curve=Math.sin(facing-q.yaw)
      assert.ok(curve*turn>0&&Math.abs(curve)<.13)
      assert.ok(Math.hypot(x-q.x,n-q.n)<.049)
      assert.ok(Math.abs(h-ground(q.x,q.n)-2.292)<.0061)
      check((h-th)/Math.hypot(tx-x,tn-n),.25)
      if(!q.speed&&stopped){
        assert.deepEqual(shot,last)
        stops++
      }
      if(last){
        const diff=Math.atan2(Math.sin(facing-heading),Math.cos(facing-heading))
        turns=Math.max(turns,Math.abs(diff)/step)
        up=Math.max(up,Math.abs(h-last.eye[2])/step)
      }
      stopped=!q.speed
      last=shot
      heading=facing
      camera.position.set(x,h,-n)
      camera.lookAt(target.set(tx,th,-tn))
      camera.updateMatrixWorld(true)
      mount.position.set(q.x,ground(q.x,q.n),-q.n)
      mount.rotation.y=q.yaw
      horse.update(t,q.speed,q.distance)
      // Also exercise the full allowed glance, in both directions,
      // so a new patrol target cannot put steel in front of the lens.
      if(j%5)q.attention={turn:j%2?.68:-.68,dip:j%5>2?.3:-.22,weight:1}
      rider.update(t,true,q)
      mount.updateMatrixWorld(true)
      obstacle=Math.max(obstacle,block())
      // In a 48 degree perspective, bound the lowest palm in a
      // centred view and lateral ear travel on a narrow phone.
      for(const side of [-1,1]){
        const hand=body.skeleton.bones[side<0?5:8]
        horse.grip(side,target)
        target.applyMatrix4(horse.saddle.matrixWorld)
        assert.ok(hand.getWorldPosition(v).distanceTo(target)<1e-6,id+' grip drift')
        v.setFromMatrixPosition(hand.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
        palm=Math.min(palm,-v.z)
        handEdge=Math.max(handEdge,Math.abs(v.y/v.z)/tangent)
        const ear=mount.getObjectByName('Ear '+side)
        v.set(.042*side,.18,.036).applyMatrix4(ear.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
        ears=Math.max(ears,Math.abs(v.x/v.z)*.435/tangent/.43)
      }
      poses++
    }
    assert.deepEqual(start,saddle(route,0,seed,ground))
    assert.ok(stops>rest,'Circuit never paused at '+id)
  }
}
assert.ok(circuits>0&&turns>.25&&turns<.46&&up<.12)
assert.ok(obstacle<camera.near-.005&&palm>camera.near+.06,'Helmet or glove intersects the near plane')
assert.ok(ears<.89&&handEdge*.435<.91,'Ears or palms fall outside the frame')
const lowest=.5+handEdge*.46*.5-.115
assert.ok(lowest<.84,'Controls may cover the gloves')
console.log(circuits+' saddle circuits, '+poses+' poses and '+stops+' stationary samples passed. '+
  'Maximum helmet and mantle depth '+obstacle.toFixed(3)+' m. Nearest palm '+palm.toFixed(3)+
  ' m. Lowest desktop palm at '+(lowest*100).toFixed(1)+'% of the frame.')
