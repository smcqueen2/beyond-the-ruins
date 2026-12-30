// Run from castles/ogmore/threejs. Exercise the final graded triangle mesh,
// including the lodging landing. Do not approximate it with a height grid.
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {buildSync} from 'esbuild'
import sharp from 'sharp'
import * as T from 'three'
import {rainGround} from '../src/rain-ground.js'
import {groundScatter} from '../src/ground-scatter.js'

const atlas=await sharp('assets/ground-nor_gl.jpg').metadata()
assert.equal(atlas.height,2*atlas.width)
assert.equal(atlas.channels,3)
for(const lite of [true,false]){
 const texture=new T.Texture(),material=new T.MeshStandardMaterial()
 const s={fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}}
 rainGround(material,texture,{soil:'1.',lite,screen:!lite})
 material.onBeforeCompile(s)
 assert.equal(s.uniforms.soilAtlas.value,texture)
 assert.equal(s.fragmentShader.includes('gl_FragColor.a+=earthPool'),!lite)
 assert.equal(s.fragmentShader.includes('for(int j=1;j<=8;j++)'),!lite)
 assert.ok(s.fragmentShader.includes('#include <lights_physical_fragment>'))
 // The individual tours and enclosed floors retain their own finish.
 assert.doesNotMatch(s.fragmentShader,/roadAir|float fringe=/)
 const road=new T.MeshStandardMaterial(),air=new T.Color(0xb9c6d0)
 const track={fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}}
 rainGround(road,texture,{soil:'1.',lite,screen:!lite,roadAir:air})
 road.onBeforeCompile(track)
 assert.notEqual(road.customProgramCacheKey(),material.customProgramCacheKey())
 assert.equal(track.uniforms.roadAir.value,air)
 assert.ok(track.fragmentShader.includes('smoothstep(-.037,lip,hollow)'))
 assert.equal(track.fragmentShader.includes('vec3 glint=reflectedLight.directSpecular'),lite)
 assert.equal(track.fragmentShader.includes('gl_FragColor.a+=earthPool'),!lite)
 // Height broadening uses the footprint computed outside the branch.
 for(const token of [/texture\w*\(/g,/dFdx|dFdy|fwidth/g,/sampler2D/g]){
  assert.deepEqual(track.fragmentShader.match(token),s.fragmentShader.match(token))
 }
}

globalThis.ASSETS={land:readFileSync('assets/land.bin').toString('base64')}
const source=buildSync({stdin:{contents:`
 import {groundMesh} from './src/land.js'
 import {scene,tex} from './src/model.js'
 import {levelEntrance} from './src/lodging.js'
 import {ogmoreScatter} from './src/ogmore-scatter.js'
 import * as T from 'three'
 const map=tex['leafy_grass-Diffuse']=new T.Texture()
 scene.add(new T.Mesh(groundMesh(),new T.MeshStandardMaterial({map})))
 levelEntrance(scene)
 module.exports={scene,place:()=>ogmoreScatter(scene,tex)}`,resolveDir:process.cwd()},
 write:false,bundle:true,platform:'node',packages:'external'}).outputFiles[0].text
const mod={}
new Function('module','require',source)(mod,createRequire(import.meta.url))
const {scene,place}=mod.exports
const geometry=scene.children[0].geometry,p=geometry.attributes.position,index=geometry.index.array
const original=p.array.slice(),counts=place()
assert.deepEqual(original,p.array)
assert.ok(counts.chips>1000&&counts.tufts>500&&counts.triangles<80000)
const pieces=scene.getObjectByName('Track chips and stubble').geometry
const points=pieces.attributes.position
assert.ok(points.array.every(Number.isFinite))
assert.ok(pieces.index.array.every(i=>i<points.count))
assert.deepEqual(place(),counts)
assert.deepEqual(scene.children.at(-2).geometry.attributes.position.array,points.array)

// Bin only the local faces, then sample the interpolated level under each
// root vertex and each stone foot. Reject even partially suspended feet.
const bins=new Map(),cell=(x,z)=>Math.floor(x)+2048*Math.floor(z)
for(let i=0;i<index.length;i+=3){
 const a=index[i],b=index[i+1],c=index[i+2],x=p.getX(a),z=p.getZ(a)
 if(x< -62||x>18||z< -20||z>74)continue
 const triangle=new T.Triangle().setFromAttributeAndIndices(p,a,b,c)
 const box=new T.Box3().setFromPoints([triangle.a,triangle.b,triangle.c])
 for(let u=Math.floor(box.min.x);u<=box.max.x;u++)for(let v=Math.floor(box.min.z);v<=box.max.z;v++){
  const id=cell(u,v)
  if(!bins.has(id))bins.set(id,[])
  bins.get(id).push(triangle)
 }
}
const origin=new T.Vector3(),hit=new T.Vector3(),ray=new T.Ray(origin,new T.Vector3(0,-1,0))
const I=pieces.index.array
let stones=0,roots=0
for(let i=0;i<I.length;){
 const k=I[i],straw=pieces.attributes.stem.getX(k),small=!straw&&I[i+3]===k
 const feet=straw?[0,1]:small?[1,2,3,4,5]:[2,4,6,8,10,12]
 for(const offset of feet){
  origin.fromBufferAttribute(points,k+offset)
  const y=origin.y
  origin.y+=1
  const triangles=bins.get(cell(origin.x,origin.z))
  assert.ok(triangles?.some(t=>ray.intersectTriangle(t.a,t.b,t.c,false,hit)&&hit.y>=y),
    'Unsupported foot at '+[origin.x,y,origin.z])
 }
 if(straw)roots++
 else stones++
 i+=straw?9:small?15:54
}
assert.equal(stones,counts.chips)
assert.ok(roots>=counts.tufts*3)
const empty=new T.Scene()
groundScatter(empty,geometry,{bounds:[0,0,3,3],cover:()=>0,lite:true})
assert.equal(empty.children.length,0)
console.log(counts,roots,'stalks and all stone bases in contact')
