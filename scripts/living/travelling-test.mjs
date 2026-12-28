import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {arrival} from './arrival.mjs'
import {cast} from './cast.mjs'
import {travelling} from './travelling.js'

const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T=require('three')
const solid=(x,y,z)=>new T.Vector3(x,y,z)
const seat=[
  new T.Box3(solid(-.585,-.06,-.215),solid(.585,-.0001,.215)),
  new T.Box3(solid(-.585,-.262,-.2235),solid(.585,-.06,.2235))
]
const tri=new T.Triangle()
const camera=new T.PerspectiveCamera(48,2,.02,10)
let detailed=0,compact=0,cases=0
const signatures=new Set()
for(const [site,plan] of Object.entries(arrival)){
  const [,colour,trim,,...lines]=cast[site]
  const i=lines.findIndex(([s])=>s.startsWith('carriage:'))
  assert(i>=0)
  let seed=2166136261
  for(const c of site+'/'+lines[i][0]+'/'+i)seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0
  camera.position.set(...plan.eye)
  camera.lookAt(0,.444,.103)
  camera.updateMatrixWorld()
  for(const lite of [false,true]){
    const options={site,seed,colour,trim,lite}
    const {root}=travelling(T,options)
    const other=travelling(T,options)
    assert.equal(root.name,'Travelling effects')
    const support=new Set(),visible=new Set()
    let triangles=0
    for(const mesh of root.children){
      const {geometry:g}=mesh
      const p=g.attributes.position,ix=g.index.array
      const compare=other.root.getObjectByName(mesh.name)
      assert.deepEqual(p.array,compare.geometry.attributes.position.array)
      for(const {array} of Object.values(g.attributes))assert(array.every(Number.isFinite))
      assert(ix.every(value=>value>=0&&value<p.count))
      triangles+=g.index.count/3
      for(let j=0;j<ix.length;j+=3){
        tri.setFromAttributeAndIndices(p,ix[j],ix[j+1],ix[j+2])
        for(const box of seat)assert(!box.intersectsTriangle(tri),site+' through seat')
        // Check all three corners on the same side of the passenger.
        const side=Math.sign(tri.a.x)
        for(const v of [tri.a,tri.b,tri.c]){
          assert(v.x*side>.34&&v.x*side<.56,site+' cloak or curtain')
          assert(v.y<.24&&v.y>-.18&&v.z>=-.19&&v.z<.241,site+' bench envelope')
          if(v.y>=0&&v.y<.003&&Math.abs(v.z)<.19)support.add(side)
        }
      }
      for(let i=0;i<p.count;i++){
        const v=solid(0,0,0).fromBufferAttribute(p,i),side=Math.sign(v.x)
        v.project(camera)
        if(Math.abs(v.x)<.96&&Math.abs(v.y)<.96&&Math.abs(v.z)<1)visible.add(side)
      }
    }
    assert.equal(support.size,2,site+' bench contact')
    assert.equal(visible.size,2,site+' wide view')
    assert(root.children.length<=3&&triangles<(lite?2600:7500))
    if(lite)compact=Math.max(compact,triangles)
    else{
      detailed=Math.max(detailed,triangles)
      signatures.add(root.children.map(m=>m.geometry.attributes.position.count).join('/'))
    }
    cases++
  }
}
assert.equal(signatures.size,5)
assert.equal(cases,10)
console.log({cases,detailed,compact})
