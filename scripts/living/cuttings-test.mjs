// Rewind, pause and cull a complete striking cycle for every workshop.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {cuttings} from './cuttings.js'
import {blows,cuttingEdge,guilds} from './guilds.mjs'

const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T=require('three')
const origin=new T.Vector3(...cuttingEdge)
const position=new T.Vector3()
let strikes=0,paths=0

for(const [id,{role,rate,start}] of Object.entries(guilds)){
  const root=new T.Group()
  const material=new T.MeshStandardMaterial()
  const key=material.customProgramCacheKey()
  // The same material can cover several parts of the bench.
  const plank=new T.Mesh(new T.BoxGeometry(),material)
  root.add(plank,plank.clone())
  const plan={id,seed:78017}
  cuttings(T,root,plan,null,true)(1,true)
  assert.equal(root.children.length,2)
  assert.equal(material.customProgramCacheKey(),key)
  const tip=new T.Vector3(),palm=new T.Vector3(),face=new T.Vector3()
  const update=cuttings(T,root,plan,{
    tip:p=>p.copy(tip),palm:p=>p.copy(palm),striker:p=>p.copy(face)
  },false)
  assert.equal(material.customProgramCacheKey(),key+'-contact-1')
  const shader={fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}}
  material.onBeforeCompile(shader)
  assert.equal(shader.fragmentShader.split('float workShade').length,2)
  assert.equal(shader.uniforms.workFrame.value,root.matrixWorld)
  const dust=root.getObjectByName('Dust at the cut')
  const chips=root.getObjectByProperty('isInstancedMesh',true)
  assert.equal(!!chips,role==='mason'||id==='pennard')
  assert.equal(chips?.name,role==='mason'?'Stone flakes':id==='pennard'?'Wood splinters':undefined)
  const bursts=new Set()
  for(const blow of blows){
    const time=(8+blow-start)/rate
    tip.copy(origin)
    palm.set(.01,1.041,blow)
    face.set(-.12,1.14,-.081)
    update(time-.002,true)
    assert(!dust.visible&&!chips?.visible)
    for(const [name,value] of [['workTip',tip],['workFace',face],['workPalm',palm]]){
      assert(shader.uniforms[name].value.equals(value))
    }
    function burst(){
      update(time+.053,true)
      assert(dust.visible&&dust.material.opacity>0)
      const cloud=Array.from(dust.geometry.attributes.position.array)
      assert(cloud.every(Number.isFinite))
      if(!chips)return cloud
      assert(chips.visible&&chips.count>0)
      return cloud.concat(Array.from(chips.instanceMatrix.array.slice(0,chips.count*16)))
    }
    const first=burst()
    bursts.add(first.join(','))
    assert.deepEqual(burst(),first)
    update(time+.053,false)
    assert(!dust.visible&&!chips?.visible)
    for(let frame=1;frame<=35;frame++){
      update(time+.01*frame,true)
      assert(dust.visible)
      if(!chips?.visible)continue
      for(let i=0;i<chips.count;i++){
        const matrix=new T.Matrix4()
        chips.getMatrixAt(i,matrix)
        assert(matrix.elements.every(Number.isFinite))
        position.setFromMatrixPosition(matrix)
        assert(position.y>origin.y&&position.z>origin.z)
        assert(chips.boundingSphere.containsPoint(position))
        paths++
      }
    }
    assert(!chips?.visible)
    update(time+.571,true)
    assert(!dust.visible&&!chips?.visible)
    assert.deepEqual(burst(),first)
    strikes++
  }
  assert.equal(bursts.size,3)
}
console.log({workshops:Object.keys(guilds).length,strikes,paths})
