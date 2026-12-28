// Follow a hoof all the way to rest and through the next departure.
// A check confined to cruising speed misses sliding on the last steps.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {errands,journey} from './errands.mjs'

const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T=require('three')
const build=require('esbuild').buildSync({
  stdin:{contents:"export {makeHorse} from './stud.js'",resolveDir:fileURLToPath(new URL('.',import.meta.url))},
  platform:'node',bundle:true,write:false,format:'cjs'
})
const lib={}
new Function('module',build.outputFiles[0].text)(lib)
const {makeHorse}=lib.exports
const point=new T.Vector3()
const height=(x,z)=>.058*x-.041*z
const heads=['Neck','Poll','Ear -1','Ear 1','Eye -1','Eye 1','Nostril -1','Nostril 1','Jaw','Dock','Tail']
let routes=0,slow=0,fast=0,paired=0,slip=0
const profiles=new Set()
for(const [site,paths] of Object.entries(errands)){
  const index=paths.findIndex(([role])=>role==='rider')
  if(index<0)continue
  let seed=2166136261
  for(const ch of site+'/route/'+index)seed=Math.imul(seed^ch.charCodeAt(0),16777619)>>>0
  const route=paths[index],turn=(seed%2?1:-1)/route[3]
  let c=1,s=0
  const ground=(x,z)=>height(x*c+z*s,z*c-x*s)
  const horses=[true,false].map(lite=>{
    const {root,update}=makeHorse(T,{site,mode:'mount',turn,seed,lite,ground})
    const feet=root.children[0].skeleton.bones.filter(b=>b.name.endsWith(' hoof'))
    const joints=heads.map(name=>root.getObjectByName(name)).concat(feet)
    const contacts=new Map()
    function pose(t,{x,n,yaw,speed,distance}){
      c=Math.cos(yaw);s=Math.sin(yaw)
      root.rotation.y=yaw
      root.position.set(x,height(x,-n),-n)
      update(t,speed,distance)
      root.updateMatrixWorld(true)
    }
    return {pose,joints,feet,contacts}
  })
  const saved=[],profile=[]
  let stopped=false,departed=false
  for(let i=0;i<40*60;i++){
    const time=i/60,q=journey(route,time,seed)
    if(q.speed===0)stopped=true
    else if(stopped)departed=true
    // Capture both ramps at 60 Hz. Fifteen samples per second suffice
    // during the intervening steady walk and the wait by the rail.
    if(i%4&&(q.speed===0||q.speed>=.61))continue
    for(const {pose,feet,contacts} of horses){
      pose(time,q)
      for(const hoof of feet){
        point.set(0,-.161,.07).applyMatrix4(hoof.matrixWorld)
        const lift=point.y-height(point.x,point.z)
        assert.ok(lift>=-1e-6,site+' below ground')
        if(lift>1e-7){contacts.delete(hoof);continue}
        // Test the toe off-centre, so pivoting around the sole also
        // counts as a slip. Compare to first contact, not the last frame.
        point.set(.046,-.161,.113).applyMatrix4(hoof.matrixWorld)
        if(!contacts.has(hoof))contacts.set(hoof,point.clone())
        else{
          slip=Math.max(slip,point.distanceTo(contacts.get(hoof)))
          if(q.speed>=.61)fast++
          else if(q.speed>0)slow++
        }
      }
      assert.ok(contacts.size>=2,site+' airborne')
      if(q.speed===0)assert.equal(contacts.size,4)
    }
    const [a,b]=horses
    if(i%12===0){
      a.joints.forEach((bone,j)=>assert.ok(bone.matrixWorld.equals(b.joints[j].matrixWorld),
        site+' detail mismatch '+bone.name))
      paired++
      if(i%120===0||(q.speed>0&&q.speed<.61))
        saved.push({time,q,frames:a.joints.map(bone=>bone.matrixWorld.clone())})
    }
  }
  assert.ok(departed,site+' never departed')
  // Seek first backwards, then forwards. History and update frequency
  // must not affect where the hooves land or when the eyes close.
  for(const [i,horse] of horses.entries()){
    for(const {time,q,frames} of i?saved:saved.slice().reverse()){
      horse.pose(time,i?q:{...q,speed:-q.speed})
      horse.joints.forEach((bone,j)=>assert.ok(bone.matrixWorld.equals(frames[j]),site+' seek '+bone.name))
    }
  }
  // Compare lifts over the same steady stride of each patrol, independently
  // of starting time, speed, radius and travel direction.
  for(let j=0;j<32;j++){
    horses[0].pose(j/32,{x:0,n:0,yaw:0,speed:1.23,distance:(5+j/32)*1.23})
    for(const hoof of horses[0].feet){
      point.set(0,-.161,.07).applyMatrix4(hoof.matrixWorld)
      profile.push((point.y-height(point.x,point.z)).toFixed(5))
    }
  }
  profiles.add(profile.join(','))
  routes++
}
assert.ok(slip<.00001,'Worst planted toe drift '+slip+' m')
assert.ok(slow>100&&fast>100&&profiles.size>1)
console.log({routes,slow,fast,paired,profiles:profiles.size,driftMm:+(slip*1000).toFixed(4)})
