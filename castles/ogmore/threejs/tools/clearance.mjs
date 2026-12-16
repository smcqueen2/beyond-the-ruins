import fs from 'node:fs'
import {buildSync} from 'esbuild'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import * as T from 'three'
const mod={}
const source=buildSync({stdin:{contents:`import {glide,glideFrames} from './src/session.js'
module.exports={glide,glideFrames}`,resolveDir:process.cwd()},write:false,platform:'node',bundle:true,packages:'external'}).outputFiles[0].text
globalThis.ASSETS={land:fs.readFileSync('assets/land.bin').toString('base64')}
new Function('module','require',source)(mod,createRequire(import.meta.url))
const {glide,glideFrames}=mod.exports
const data=JSON.parse(fs.readFileSync('work/scene.json'))
const triangles=[]
for(const [,zone,,p] of data.polygons){
 if(!p.some(([x,y,z])=>x<0&&x>-25&&y>-15&&y<20&&z>7))continue
 for(let j=2;j<p.length;j++)triangles.push(...p[0],...p[j-1],...p[j])
}
const g=new T.BufferGeometry()
g.setAttribute('position',new T.Float32BufferAttribute(triangles,3))
const mesh=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}))
let nearest=20,minForward=20
const positions=[]
for(let frame=0;frame<glideFrames;frame++){
 const [,p,target]=glide(frame),a=new T.Vector3(...p)
 const forward=new T.Vector3(...target).sub(a).normalize()
 minForward=Math.min(minForward,new T.Raycaster(a,forward,0,20).intersectObject(mesh)[0]?.distance??20)
 positions.push(p)
 for(let j=0;j<8;j++){
  const b=new T.Vector3(Math.cos(j*Math.PI/4),Math.sin(j*Math.PI/4),0)
  nearest=Math.min(nearest,new T.Raycaster(a,b,0,5).intersectObject(mesh)[0]?.distance??5)
 }
}
assert.ok(nearest>1&&minForward>1)
const report={frames:glideFrames,nearest,minForward,from:positions[0],to:positions.at(-1)}
fs.writeFileSync('reports/clearance.json',JSON.stringify(report,null,2))
console.log(report)
