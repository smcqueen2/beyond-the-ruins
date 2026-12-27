// Run from the viewer directory. Match the fitted sheep to the animated
// hoof and head frames, including a switch while the ewe is being stroked.
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {buildSync} from 'esbuild'
import assert from 'node:assert/strict'
import * as T from 'three'

globalThis.ASSETS={land:readFileSync('assets/land.bin').toString('base64')}
const bundle=buildSync({stdin:{contents:`
 export {retinue} from './src/retinue.js'
 export {pasture} from './src/pasture.js'
 export {household} from './src/household.js'
 export {flock,crown} from './src/flock.js'
 export {surfaceHeight} from './src/land.js'
`,resolveDir:process.cwd()},platform:'node',bundle:true,packages:'external',write:false})
const mod={}
new Function('module','require',bundle.outputFiles[0].text)(mod,createRequire(import.meta.url))
const {retinue,pasture,household,flock,crown,surfaceHeight}=mod.exports
const scene=new T.Scene(),pose=retinue(scene,household(scene),pasture)
const detailed=flock(),mesh=scene.children.find(x=>x.isSkinnedMesh)
const {bones}=mesh.skeleton,g=mesh.geometry,{position,skinIndex}=g.attributes
const p=new T.Vector3(),m=new T.Matrix4(),tip=new T.Vector3(),ray=new T.Ray()
// The palm and sleeve share an origin. Use the hand at the end of the arm.
const joint=target=>bones.findLastIndex(b=>p.setFromMatrixPosition(b.matrixWorld).distanceToSquared(target)<1e-10)
const vertices=j=>{
 assert.ok(j>=0)
 const points=[]
 for(let i=0;i<position.count;i++)if(skinIndex.getX(i)===j)
  points.push(new T.Vector3().fromBufferAttribute(position,i))
 return points
}
pose(4,0,null,null,detailed.pose)
const partial=g.drawRange.count
pose(4)
assert.equal(scene.children.length,3)
assert.ok(partial<g.drawRange.count&&g.drawRange.count===g.index.count)
assert.ok((g.index.count-partial)/3<5600)
detailed.group.getObjectByName('Muzzles').getMatrixAt(0,m)
const skull=joint(tip.setFromMatrixPosition(m))
const palm=joint(crown(4)),skin=vertices(palm),cap=[]
const vertex=i=>new T.Vector3().fromBufferAttribute(position,g.index.getX(i))
for(let i=0;i<g.index.count;i+=3)if(skinIndex.getX(g.index.getX(i))===skull)
 cap.push(new T.Triangle(vertex(i),vertex(i+1),vertex(i+2)))
assert.ok(cap.length>0)
const hooves=detailed.group.getObjectByName('Hooves')
assert.equal(hooves.count,12)
for(let i=0;i<hooves.count;i++){
 hooves.getMatrixAt(i,m)
 const hoof=joint(tip.setFromMatrixPosition(m))
 let low=Infinity
 for(const base of vertices(hoof)){
  p.copy(base).applyMatrix4(bones[hoof].matrixWorld)
  low=Math.min(low,p.y-surfaceHeight(p.x,-p.z))
 }
 assert.ok(Math.abs(low)<.003,'Hoof '+i)
}
ray.direction.set(0,-1,0)
for(const start of [4,29,54])for(let k=0;k<=60;k++){
 const time=start+k/60
 pose(time)
 m.copy(bones[skull].matrixWorld).invert().multiply(bones[palm].matrixWorld)
 let gap=Infinity
 for(const point of skin){
  p.copy(point).applyMatrix4(m)
  ray.origin.set(p.x,1,p.z)
  for(const {a,b,c} of cap)if(ray.intersectTriangle(a,b,c,false,tip))gap=Math.min(gap,p.y-tip.y)
 }
 assert.ok(gap>=-.009&&gap<=.002,'Palm clearance '+gap+' m at '+time)
}
pose(4,0,null,null,detailed.pose)
assert.equal(g.drawRange.count,partial)
console.log('Hooves, nuzzle and flock switching passed')
