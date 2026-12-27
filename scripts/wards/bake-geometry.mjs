import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {readFile} from 'node:fs/promises'
import {relief} from './relief.mjs'

const here=fileURLToPath(new URL('./',import.meta.url))
const og=join(here,'../../castles/ogmore/threejs')
const require=createRequire(join(og,'package.json'))
const {build}=require('esbuild')
// Compile the production constructors in an isolated scene per castle.
// Only omit texture decoration, people, planting and moving hardware.
const bundle=await build({
  stdin:{contents:"export {construct} from './fabric.js';export {landscape} from './landscape.js';export {scene} from '@og/model.js'",resolveDir:here},
  alias:{'@og':join(og,'src')},platform:'node',format:'cjs',bundle:true,write:false,
  nodePaths:[join(og,'node_modules')],external:['three'],
  plugins:[{name:'bake',setup(api){
    api.onResolve({filter:/^\.\/land\.js$/},()=>({path:join(here,'level.js')}))
    api.onLoad({filter:/[\\/]architecture\.js$/},async({path})=>({contents:await readFile(path,'utf8')+'\nexport {wall,quoins,course}'}))
    api.onLoad({filter:/[\\/]surfaces\.js$/},()=>({contents:'export function surfaces(){}'}))
    api.onLoad({filter:/[\\/]landscape\.js$/},async({path})=>({contents:(await readFile(path,'utf8')).split('  const land=new T.Mesh(g,mat)')[0]+'  return {g,limit}\n}'}))
    api.onLoad({filter:/[\\/]habitat\.js$/},()=>({contents:'export function habitat(){}'}))
  }}]
})
const T=require('three')
export function generate(site,grid,bytes){
  const lib={}
  new Function('module','require',bundle.outputFiles[0].text)(lib,require)
  const {construct,scene,landscape}=lib.exports
  construct(site)
  const objects=scene.children.filter(o=>o.isMesh&&!o.userData.option)
  const {g,limit}=landscape(site,false,relief(grid,Uint8Array.from(bytes).buffer))
  return {objects,land:g,limit}
}
export function charts({objects,land,limit},density){
  const W=1280,charts=[],ranges=[]
  const height=Math.ceil(Math.min(620,limit*3.4))
  const bound=limit*1.03
  const pos=[],tri=[],materials=[]
  let start=0,area=0,covered=0
  for(const {geometry:g,material:m} of objects){
    const a=g.attributes.position,index=g.index.array
    ranges.push([m.surfaceId,a.count,index.length])
    pos.push(a.array)
    tri.push(Uint32Array.from(index,i=>i+start))
    materials.push(new Uint8Array(index.length/3).fill(m.surfaceId))
    const pt=i=>new T.Vector3().fromBufferAttribute(a,i)
    // Every Frame.face has disjoint vertices and a fan of triangles.
    for(let i=0;i<index.length;){
      const s=index[i],vault=g.userData.vaults?.get(s)
      if(vault){
        // Give the unfolded soffit one island. UVs meet exactly on both
        // sides of every joint, even on a panel smaller than one texel.
        const {depth,dist}=vault,length=dist.at(-1)
        const xy=[]
        for(let j=1;j<dist.length;j++){
          const a=dist[j-1]/length,b=dist[j]/length
          xy.push([0,a],[1,a],[1,b],[0,b])
          i+=6
        }
        const size=d=>Math.max(4,2*Math.ceil(d*density/2))
        charts.push({w:size(depth),h:size(length),offset:start+s,xy})
        area+=length*depth
        covered+=length*depth
        continue
      }
      const A=pt(s),B=pt(s+1)
      const u=B.sub(A).normalize()
      do{i+=3}while(i<index.length&&index[i]===s)
      const last=index[i-1],v=pt(last).sub(A)
      v.addScaledVector(u,-v.dot(u)).normalize()
      if(u.lengthSq()<.5||v.lengthSq()<.5)continue
      let x0=0,x1=0,y0=0,y1=0,high=-Infinity
      const coords=[]
      for(let j=s;j<=last;j++){
        const p=pt(j)
        high=Math.max(high,p.y)
        const d=p.sub(A),x=u.dot(d),y=v.dot(d)
        x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1)
        coords.push([x,y])
      }
      const w=x1-x0,h=y1-y0
      area+=w*h
      if(high< -5||Math.min(w,h)<.17||w*h<.57)continue
      covered+=w*h
      const swap=h>w
      const size=d=>Math.max(4,Math.min(900,2*Math.ceil(d*density/2)))
      charts.push({w:size(swap?h:w),h:size(swap?w:h),offset:start+s,
        xy:coords.map(([x,y])=>{
          const a=(x-x0)/w,b=(y-y0)/h
          return swap?[b,a]:[a,b]
        })})
    }
    start+=a.count
  }
  let x=0,y=0,row=0
  const uv=new Float32Array(2*(start+land.attributes.position.count))
  const ground={w:height,h:height}
  for(const item of [ground,...charts].sort((a,b)=>b.h-a.h)){
    const {w,h}=item
    if(x+w+6>W){x=0;y+=row;row=0}
    item.x=x+3.5;item.y=y+3.5
    if(item.xy)item.xy.forEach(([u,v],i)=>{
      const n=2*(item.offset+i)
      uv[n]=item.x+u*(w-1);uv[n+1]=item.y+v*(h-1)
    })
    x+=w+6;row=Math.max(row,h+6)
  }
  const H=Math.ceil((y+row)/32)*32
  // Same terrain triangles as the full-detail browser view. The shader
  // samples by horizontal position so mobile LOD retains the same atlas.
  const a=land.attributes.position,inside=new Uint8Array(a.count)
  for(let j=0;j<a.count;j++){
    const u=a.getX(j)/bound,v=-a.getZ(j)/bound
    if(Math.max(Math.abs(u),Math.abs(v))<=1){
      inside[j]=1
      uv[(start+j)*2]=ground.x+(.5+.5*u)*(height-1)
      uv[(start+j)*2+1]=ground.y+(.5+.5*v)*(height-1)
    }
  }
  pos.push(a.array)
  const indices=land.index.array,terrain=[]
  for(let i=0;i<indices.length;i+=3){
    if(inside[indices[i]]&&inside[indices[i+1]]&&inside[indices[i+2]])
      terrain.push(start+indices[i],start+indices[i+1],start+indices[i+2])
  }
  tri.push(new Uint32Array(terrain))
  materials.push(new Uint8Array(terrain.length/3).fill(23))
  for(let j=0;j<uv.length;j+=2){uv[j]/=W;uv[j+1]/=H}
  const bytes=arr=>Buffer.concat(arr.map(t=>Buffer.from(t.buffer,t.byteOffset,t.byteLength)))
  const model=Buffer.concat([bytes(pos),bytes(tri),bytes(materials),bytes([uv])])
  const meta={width:W,height:H,charts:charts.length,ranges,coverage:+(covered/area).toFixed(4),
    ground:{x:ground.x,y:ground.y,width:height,bound},vertices:uv.length/2,faces:materials.reduce((n,m)=>n+m.length,0)}
  const packing=Uint16Array.from(uv.subarray(0,2*start),f=>Math.round(65535*f))
  return {meta,model,packing:bytes([packing])}
}
