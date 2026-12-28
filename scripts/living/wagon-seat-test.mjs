// Guard the rigid clearances independently of character animation and
// compare the camera's predicted incline to the rendered frame on a slope.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {benchFor,benchHeight,frameTilt} from './wagon-seat.mjs'

const req=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T=req('three')
const input={resolveDir:fileURLToPath(new URL('.',import.meta.url)),
  contents:"export {parties} from './stud-loads.js'; export {makeHorse} from './stud.js'"}
const src=req('esbuild').buildSync({stdin:input,platform:'node',format:'cjs',bundle:true,write:false})
const mod={}
new Function('module','require',src.outputFiles[0].text)(mod,req)
const {parties,makeHorse}=mod.exports
const V=(...xyz)=>new T.Vector3(...xyz)
const nearly=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' versus '+b)
const ground=(x,z)=>.062*x-.041*z+.011*Math.cos(2*x-z)
const x=1.77,z=-.82,yaw=-1.11,c=Math.cos(yaw),s=Math.sin(yaw)
const local=(u,v)=>ground(x+c*u+s*v,z+c*v-s*u)-ground(x,z)
const {pitch,roll}=frameTilt(ground,x,z,yaw)

function inspect(site,lite){
  const {root,bench,update}=makeHorse(T,{mode:'carriage',site,lite,ground:local})
  update(0)
  root.position.set(x,ground(x,z),z)
  root.rotation.y=yaw
  root.updateMatrixWorld(true)
  const mesh=root.getObjectByName('Horse and tack')
  mesh.skeleton.update()
  const frame=root.getObjectByName('Frame')
  const inverse=frame.matrixWorld.clone().invert().multiply(mesh.matrixWorld)
  const {dir,z:seat}=benchFor(site)
  const rear=parties[site][5]==='swept'
  assert.equal(dir,rear?1:-1)
  assert.equal(seat,rear?-3.918:-1.939)
  assert.equal(bench.name,'Passenger bench')
  assert.equal(bench.parent,frame)
  assert.equal(bench.position.y,benchHeight)
  assert.equal(bench.position.z,seat)
  assert.equal(bench.rotation.y,rear?0:Math.PI)
  nearly(frame.rotation.x,pitch)
  nearly(frame.rotation.z,roll)
  const g=mesh.geometry,index=g.index.array,pt=[]
  for(let i=0;i<g.attributes.position.count;i++)pt.push(mesh.getVertexPosition(i,V()).applyMatrix4(inverse))
  const face=V(0,2.02,seat+dir*.156)
  const eyes=[-.1,.1].map(side=>{
    const p=V(side,1.93,seat+dir*1.57)
    return new T.Ray(p,face.clone().sub(p).normalize())
  })
  // Outside the wagon, probe an eye-height band from each guide's
  // current street-level approach on a level road. See scenes() and
  // horsePosition() in company.js for the camera and local axes.
  const [u,h,v]=site==='kidwelly'?[-2.12,1.82,7.07]:site==='raglan'?[1.46,1.96,6.16]:[0,1.68,7.4]
  const street=V(u*c-v*s,h,u*s+v*c-1.49)
  const side=Array.from({length:5},(_,i)=>{
    const mark=V(.04,1.988+.027*i,seat+dir*.115)
    const line=new T.Ray(street,mark.clone().sub(street).normalize())
    return {line,distance:street.distanceTo(mark)}
  })
  const center=V(0,1.96,seat),deck=V(.03,1.062,seat+dir*.649)
  const fit=[
    new T.Box3(V(-.247,1.73,seat-.209),V(.247,2.19,seat+.209)),
    new T.Box3(V(-.289,1.239,seat-.221),V(.289,1.75,seat+.221)),
    new T.Box3(V(-.218,.841,seat+dir*.432-.198),V(.218,1.453,seat+dir*.432+.198)),
    ...[-.45,.45].map(x=>new T.Box3(V(x-.11,1.226,seat-.19),V(x+.11,1.49,seat+.19)))
  ]
  let above=Infinity,cushion=-99,floor=-99,blocked=0,hits=0
  const tri=new T.Triangle(),hit=V()
  const up=new T.Ray(center,V(0,1,0)),down=new T.Ray(center,V(0,-1,0)),floorRay=new T.Ray(deck,V(0,-1,0))
  for(let i=0;i<index.length;i+=3){
    const a=pt[index[i]],b=pt[index[i+1]],c=pt[index[i+2]]
    if(Math.min(a.z,b.z,c.z)>-1.4)continue
    tri.set(a,b,c)
    if(up.intersectTriangle(a,b,c,false,hit))above=Math.min(above,hit.y)
    if(down.intersectTriangle(a,b,c,false,hit))cushion=Math.max(cushion,hit.y)
    if(floorRay.intersectTriangle(a,b,c,false,hit))floor=Math.max(floor,hit.y)
    for(const line of eyes)if(line.intersectTriangle(a,b,c,false,hit)&&
      line.origin.distanceTo(hit)<line.origin.distanceTo(face))blocked++
    for(const {line,distance} of side)if(line.intersectTriangle(a,b,c,false,hit)&&
      street.distanceTo(hit)<distance)blocked++
    if(fit.some(box=>box.intersectsTriangle(tri)))hits++
  }
  nearly(floor,.8275)
  nearly(cushion,benchHeight)
  assert.ok(above>2.29&&above<2.39,site+' canopy')
  assert.equal(blocked,0,site+' sightline')
  assert.equal(hits,0,site+' clearance')
}
assert.equal(makeHorse(T,{mode:'cart',site:'chepstow'}).bench,undefined)
assert.equal(makeHorse(T,{mode:'carriage'}).bench,undefined)
for(const site of Object.keys(parties))for(const lite of [true,false])inspect(site,lite)
console.log('Checked five passenger benches in both detail modes, frame tilt, headroom, parcels, boot clearance and 70 sightlines.')
