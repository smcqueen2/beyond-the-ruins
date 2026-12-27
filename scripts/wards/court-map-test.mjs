import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {generate} from './bake-geometry.mjs'
import {courtMap} from './court-map.mjs'
import {entranceFor} from './entrances.mjs'

const root=new URL('../../castles/',import.meta.url)
const require=createRequire(new URL('ogmore/threejs/package.json',root))
const {outputFiles}=await require('esbuild').build({
  entryPoints:[fileURLToPath(new URL('./courts.js',import.meta.url))],
  bundle:true,write:false,platform:'node',format:'cjs',external:['three','@og/model.js'],
  nodePaths:[fileURLToPath(new URL('ogmore/threejs/node_modules',root))]
})
const lib={}
new Function('module','require',outputFiles[0].text)(lib,m=>m==='@og/model.js'?{tex:{}}:require(m))
const {courtLight}=lib.exports
const levels={chepstow:4,'carreg-cennen':1,llanblethian:1,laugharne:1,dinefwr:0,montgomery:0}
for(const [id,count] of Object.entries(levels)){
  const folder=new URL(id+'/',root)
  const spec=(await import(new URL('scene.mjs',folder))).default
  const grid=JSON.parse(readFileSync(new URL('evidence/terrain/grid.json',folder)))
  const bytes=readFileSync(new URL('evidence/terrain/context.bin',folder))
  const site={...spec,id,grid,entrance:entranceFor(id)}
  const map=courtMap(site,bytes)
  if(!count){
    assert.equal(map,undefined,id+' has no wall at court level')
    assert.equal(courtLight([],map,{value:1}),undefined)
    continue
  }
  const {width,height,levels:rows,pixels,step}=map
  assert.equal(rows.length,count)
  assert(width<=768&&height<=768&&pixels.length<48000)
  const raw=gunzipSync(Buffer.from(pixels,'base64'))
  assert.equal(raw.length,width*height)
  for(const [i,[y,,,row]] of rows.entries()){
    const end=rows[i+1]?.[3]??height
    const strip=raw.subarray(row*width,end*width)
    assert(strip.some(v=>v>=55),id+' '+y+' wall')
    assert(strip.some(v=>v===0),id+' '+y+' clearing')
    assert(strip.every(v=>v<=63))
  }
  const {objects}=generate(site,grid,bytes)
  const floor=objects.find(m=>m.material.surfaceId===21)
  const g=floor.geometry,p=g.attributes.position
  const gain={value:1},tex=courtLight(objects,map,gain)
  const uv=g.attributes.yard
  assert.equal(uv.count,p.count)
  const data=tex.image.data
  for(let j=0;j<data.length;j++)assert.equal(data[j],Math.round(raw[j]*255/63))
  let assigned=0
  for(let i=0;i<p.count;i++){
    const u=uv.getX(i),v=uv.getY(i)
    const level=rows.find(([y])=>p.getY(i)===y)
    if(!level){
      assert.equal(u,0);assert.equal(v,0)
      continue
    }
    const [,left,back,row]=level
    assert(u>0&&u<1&&v>0&&v<1)
    assert(Math.abs(left+step*(u*width-1.5)-p.getX(i))<.0001)
    assert(Math.abs(back+step*(v*height-row-1.5)-p.getZ(i))<.0001)
    assigned++
  }
  const corners=site.courts.reduce((n,[poly])=>n+3*(poly.length-2),0)
  assert.equal(assigned,corners,id+' only the court polygons receive projected light')
  assert(assigned<p.count,id+' threshold boxes untouched')
  const shader={uniforms:{},vertexShader:'#include <begin_vertex>',
    fragmentShader:'#include <color_fragment>\n#include <aomap_fragment>'}
  floor.material.onBeforeCompile(shader)
  assert.equal(shader.uniforms.courtSky.value,tex)
  assert.equal(shader.uniforms.courtGain,gain)
  tex.dispose()
}
console.log('Court light confirmed on seven levels at four castles, with two empty maps omitted.')
