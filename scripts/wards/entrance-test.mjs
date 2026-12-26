import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {runInNewContext} from 'node:vm'
import {generate} from './bake-geometry.mjs'
import {passage} from './passage.mjs'
import {entranceFor} from './entrances.mjs'

const root=new URL('../../',import.meta.url)
const {Raycaster,Mesh,Vector3}=createRequire(new URL('castles/ogmore/threejs/package.json',root))('three')
const {ruins}=runInNewContext(await readFile(new URL('assets/ruins.js',root),'utf8')+';catalogue',{})
const vector=([x,y,h])=>new Vector3(x,h,-y)
let count=0
const errors=[]
for(const {id,preview,destination} of ruins){
  if(!preview?.endsWith('/Explore.html')){
    if(['coity','newcastle'].includes(id))assert.equal(destination,preview+'#entrance')
    continue
  }
  const dir=new URL('castles/'+id+'/',root)
  const site=(await import(new URL('scene.mjs',dir))).default
  const e=entranceFor(id),eye=vector(e.eye),axis=vector(e.look).sub(eye)
  assert.match(e.text,/^.+[.!?] Step beyond the ruins .+[.!?]$/u,id+' present-day story and invitation')
  assert.ok(!site.views.some(([key])=>['entrance','ruins','restored'].includes(key)),id+' reserved stop')
  const grid=JSON.parse(await readFile(new URL('evidence/terrain/grid.json',dir),'utf8'))
  const bytes=await readFile(new URL('evidence/terrain/context.bin',dir))
  // The headless bake constructor intentionally has no surface maps.
  const warn=console.warn
  let objects,land
  try{
    console.warn=(...args)=>{if(!/^THREE.Material: parameter '(?:normalMap|map)' has value of undefined/.test(args[0]))warn(...args)}
    ;({objects,land}=generate({...site,id},grid,bytes))
  }finally{console.warn=warn}
  const ground=new Mesh(land)
  const groundHit=new Raycaster(eye,new Vector3(0,-1,0)).intersectObject(ground)[0]
  // Test the central view and both sides of the face. A camera just
  // inside a restored jamb can look perfectly clear in the ruin alone.
  const distance=axis.length(),right=new Vector3().crossVectors(axis,new Vector3(0,1,0)).normalize()
  axis.normalize()
  const clear=Math.min(...[-.28,0,.28].map(offset=>{
    const origin=eye.clone().addScaledVector(right,offset)
    const hit=new Raycaster(origin,axis,0,distance).intersectObjects([...objects,ground])[0]
    return hit?.distance??distance
  }))
  if(!groundHit||groundHit.distance<.65||clear<distance*.45)errors.push({id,ground:groundHit?.distance,clear,distance})
  // Probe a shoulder-width corridor rather than a centre-line alone.
  // Use the real triangles of the standing model and the full terrain.
  const route=passage({...site,id,entrance:e})
  assert.ok(route.inside&&route.inside!==route.caption,id+' has a separate arrival description')
  assert.ok(route.caption&&route.distance>9&&Math.abs(route.pose(0).eye[2]-e.eye[2])<.001,id)
  const pieces=10,across=new Vector3(route.c,0,-route.s)
  for(const [u,h] of [[-.29,0],[.29,0],[0,.18],[0,-.95]]){
    const point=t=>vector(route.pose(t).eye).addScaledVector(across,u).addScaledVector(new Vector3(0,1,0),h)
    for(let step=0;step<pieces;step++){
      const origin=point(step/pieces),dir=point((step+1)/pieces).sub(origin)
      const distance=dir.length()
      const hit=new Raycaster(origin,dir.normalize(),0,distance).intersectObjects([...objects,ground])[0]
      if(hit){
        errors.push({id,u,h,step,point:hit.point.toArray().map(x=>+x.toFixed(2)),surface:hit.object.material.surfaceId??'land'})
        break
      }
    }
  }
  count++
}
assert.deepEqual(errors,[])
console.log(count,'entrances have ground below the eye and clear sightlines and room to walk up to the entrance.')
