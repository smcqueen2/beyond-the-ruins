// Exercise the actual vertex buffers and transforms, without needing WebGL.
import {buildSync} from 'esbuild'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import * as T from 'three'
import {writeFileSync} from 'node:fs'

const code=buildSync({stdin:{contents:`
 export {drawbridge} from './src/drawbridge.js'
 export {tex} from './src/model.js'
`,resolveDir:process.cwd()},bundle:true,platform:'node',packages:'external',write:false})
const mod={}
new Function('module','require',code.outputFiles[0].text)(mod,createRequire(import.meta.url))
const {drawbridge,tex}=mod.exports
for(const name of ['leafy_grass-Diffuse','medieval_wood-Diffuse','medieval_wood-nor_gl','rock_pitted_mossy-Diffuse'])tex[name]=new T.Texture()
const scene=new T.Scene()
scene.add(new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:tex['leafy_grass-Diffuse']})))
const rotate=drawbridge(scene)
const leaf=scene.children.filter(o=>o.name.startsWith('Drawbridge leaf'))
const links=scene.getObjectByName('Drawbridge chains')
assert.equal(leaf.length,2)
const frame=leaf[0].quaternion.clone().invert()
let minX=Infinity,maxX=-Infinity,minHeight=Infinity,maxHeight=-Infinity,clearWidth=Infinity
const p=new T.Vector3(),q=new T.Quaternion()
let lastCount=Infinity
for(let degree=0;degree<=84;degree++){
 rotate(degree/84)
 assert.ok(links.count<=lastCount&&links.count<=links.instanceMatrix.count&&links.count>0)
 lastCount=links.count
 for(const o of leaf){
  const points=o.geometry.attributes.position
  q.copy(frame).multiply(o.quaternion)
  for(let i=0;i<points.count;i++){
   p.fromBufferAttribute(points,i).applyQuaternion(q)
   const x=p.x+3.41,h=p.y+9
   minX=Math.min(x,minX)
   maxX=Math.max(x,maxX)
   minHeight=Math.min(h,minHeight)
   maxHeight=Math.max(h,maxHeight)
   // The axle passes through the bearings. The rest must clear the coping.
   if(x>=2.2&&Math.hypot(p.x,p.y)>.11)clearWidth=Math.min(clearWidth,1.35-Math.abs(p.z))
   if(x>=2.11&&x<=2.701)assert.ok(h>8.553,'Front of pit')
   if(x<=-1.19)assert.ok(h>=8.5919,'Outer trestle')
  }
 }
}
const result={poses:85,minX,maxX,minHeight,maxHeight,clearWidth}
console.log(result)
assert.ok(minX> -1.4085&&maxX<5.415,'Approach or gate abutment')
assert.ok(minHeight>5.785&&maxHeight>13.75&&clearWidth>0,'Pit clearance')
writeFileSync('reports/drawbridge-clearance.json',JSON.stringify(result,null,2)+'\n')
