import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {cast} from './cast.mjs'

// Read the same local geometry writers as the viewer so the budgets
// count seam duplicates and end caps in each detail mode.
const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T=require('three')
const tailorSource=await readFile(new URL('people-tailor.js',import.meta.url),'utf8')
const contents=tailorSource+`
export {tailor,roadGoods}
export {roadFittings} from './road-fittings.js'
export {sculpt} from './stud-mesh.js'
export {outfit,roadside} from './people-road.js'
`
const file=require('esbuild').buildSync({
  stdin:{contents,resolveDir:fileURLToPath(new URL('./',import.meta.url))},
  platform:'node',bundle:true,write:false,format:'cjs',external:['three']
})
const lib={}
new Function('module','require',file.outputFiles[0].text)(lib,require)
const {tailor,roadGoods,sculpt,roadFittings,outfit,roadside}=lib.exports

// Grip centres should be inside a shaft and open hands just under the
// goods. These samples belong to the two hand frames in people-road.js.
const holds={
  coity:['left','right'],flint:['left','right'],kenfig:['left','right'],
  ogmore:['left','right'],rhuddlan:['right'],skenfrith:['right'],tenby:['left','right'],
  chepstow:['left'],denbigh:['left'],laugharne:['left'],raglan:['left','right']
}
const vec=(...a)=>new T.Vector3(...a)
const triangle=new T.Triangle(),tmp=vec()
function nearest(surface,point,joint){
  const {position,skinIndex}=surface.attributes
  const ix=surface.index.array
  let distance=Infinity
  for(let i=0;i<ix.length;i+=3){
    if(skinIndex.getX(ix[i])!==joint)continue
    triangle.a.fromBufferAttribute(position,ix[i])
    triangle.b.fromBufferAttribute(position,ix[i+1])
    triangle.c.fromBufferAttribute(position,ix[i+2])
    if(triangle.getArea()<1e-10)continue
    const delta=triangle.closestPointToPoint(point,tmp).distanceTo(point)
    distance=Math.min(distance,delta)
  }
  return distance
}
function check(mesh,joints,limit){
  const g=mesh.geometry,positions=g.attributes.position
  assert.equal(g.groups.length,0)
  assert(g.index.count%3===0&&g.index.array.every(i=>i<positions.count))
  for(const attribute of Object.values(g.attributes))assert(attribute.array.every(Number.isFinite))
  for(let i=0;i<positions.count;i++)assert(joints.includes(g.attributes.skinIndex.getX(i)))
  const count=g.index.count/3
  assert(count>0&&count<=limit,'Triangle count '+count)
  g.computeBoundingBox()
  return count
}
const observed=new Set()
let fitted=0,held=0,contacts=0,inscriptions=0
for(const close of [false,true]){
  let maxHeld=0,maxTrim=0
  const all=new Set()
  for(const [id,rows] of Object.entries(cast)){
    const team=rows.slice(4).find(([line])=>/^(cart|carriage):/.test(line))
    if(!team)continue
    const [kind,role]=team[0].split(':')
    const m=sculpt(T,!close)
    roadFittings(m,m.bone('Frame'),id,rows[1])
    const part=m.finish()
    maxTrim=Math.max(maxTrim,check(part,[0],close?700:180))
    const {min,max}=part.geometry.boundingBox
    assert(min.x>0&&max.x<.75&&min.y>.775&&max.y<1.83&&min.z>-4.27&&max.z< -1.36,id+' fittings')
    // Do not intrude into the open rail at Kidwelly.
    if(id==='kidwelly')assert(min.z> -2.23)
    fitted++
    if(id==='kidwelly')continue
    const look={role}
    outfit(T,look,{kind,id})
    const tools=tailor(T,close)
    roadGoods(tools,look)
    const item=tools.finish('Load',Array.from({length:11},()=>new T.Bone()))
    maxHeld=Math.max(maxHeld,check(item,id==='denbigh'?[10,8]:[10],close?2800:1000))
    const g=item.geometry
    const signature=g.boundingBox.getSize(tmp).toArray().map(x=>Math.round(x*1000)).join('/')
    assert(!all.has(signature),id+' repeated silhouette')
    all.add(signature)
    held++
    // Use an inverse rigid transform independently of the hand target
    // code. Sample both sides of the loop and its maximum lift.
    for(const t of [0,1.7,3.53,4.46,5.08,6.91,8.24,10.38,11.5,13.29,14.93,17.67]){
      const pose=roadside(look,t,t,.6)
      const intoLoad=pose.goods.rotation.clone().invert()
      function relative(key,y){
        const [x,h,z,a,b,c]=pose[key]
        return vec(0,y,0).applyEuler(new T.Euler(a,b,c,'YXZ')).add(vec(x,h,z))
          .sub(pose.goods.position).applyQuaternion(intoLoad)
      }
      for(const key of holds[id]){
        const point=relative(key,0)
        const delta=nearest(g,point,10)
        assert(delta<.023,id+' '+key+' missed by '+delta)
        contacts++
      }
      if(id==='denbigh'){
        const nib=relative('right',-.105)
        assert(nib.y>=.018-1e-7&&Math.abs(nib.x-.008)<.056&&Math.abs(nib.z)<.061)
        if(nib.y<.018001){
          assert(nearest(g,nib,10)<.00001,'Wax gap')
          inscriptions++
        }
      }
    }
    observed.add(id)
  }
  console.log(close?'Portrait':'Distance',{maxHeld,maxTrim})
}
assert.deepEqual([...observed].sort(),Object.keys(holds).sort())
assert.equal(fitted,24)
assert.equal(held,22)
assert(inscriptions>=2)
console.log({fitted,held,contacts,inscriptions})
