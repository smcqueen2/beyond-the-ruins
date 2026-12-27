import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {gzipSync} from 'node:zlib'
import {generate} from './bake-geometry.mjs'

// Use exactly the viewer's crest interpolation, edge codes and geometry.
// This runs at build time for sites with a gravel court. The field travels
// with the tour data, including inside the standalone download.
const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const {outputFiles}=await require('esbuild').build({
  stdin:{resolveDir:fileURLToPath(new URL('./',import.meta.url)),contents:
    "export {skyline} from './skyline.js';export {standing} from './stone-contact.js';export {supportedEdges} from './supported-edges.js'"},
  platform:'node',bundle:true,write:false,format:'cjs',external:['three']
})
const lib={}
new Function('module','require',outputFiles[0].text)(lib,require)
const {skyline,standing,supportedEdges}=lib.exports

// The paved courts are separate flat surfaces, sometimes several metres
// above the ground. Give each level a strip of a single-channel light map
// so a wall at the edge of a terrace shades only the yard at its foot.
export function courtMap(site,bytes){
  const {objects:model}=generate(site,site.grid,bytes)
  const extent=Math.max(...site.radius)+20,limit=supportedEdges(site,model)?.crest
  const survival={map:skyline(site.entrance,extent),extent,limit}
  const floor=model.find(m=>m.material.surfaceId===21)
  if(!floor)return
  const wall=model.find(m=>m.material.surfaceId===0)
  if(!wall)return
  const p=floor.geometry.attributes.position
  // Gate thresholds share the gravel material. They have distinct sides,
  // bottoms and tops, and receive their own passage lighting.
  const tops=new Set(site.courts.map(([,h])=>Math.fround(h)))
  const levels=new Map()
  for(let i=0;i<p.count;i++){
    const y=p.getY(i),x=p.getX(i),z=p.getZ(i)
    if(!tops.has(y))continue
    if(!levels.has(y))levels.set(y,{y,left:x,right:x,back:z,front:z})
    const r=levels.get(y)
    r.left=Math.min(r.left,x);r.right=Math.max(r.right,x)
    r.back=Math.min(r.back,z);r.front=Math.max(r.front,z)
  }
  const rows=[...levels.values()]
  if(!rows.length)return
  const cap=768
  const step=Math.max(.14,...rows.map(r=>(r.right-r.left)/(cap-4)),
    rows.reduce((n,r)=>n+r.front-r.back,0)/(cap-4*rows.length))
  let width=0,height=0
  for(const r of rows){
    r.w=3+Math.ceil((r.right-r.left)/step)
    r.h=3+Math.ceil((r.front-r.back)/step)
    r.top=height
    height+=r.h
    width=Math.max(width,r.w)
  }
  const data=new Uint8Array(width*height)
  const crest=standing(survival)
  const {position:q,edgeCode}=wall.geometry.attributes
  const idx=wall.geometry.index.array
  for(let i=0;i<idx.length;){
    const start=i,a=idx[i],b=a+1,c=a+2,d=a+3
    do{i+=3}while(i<idx.length&&idx[i]===a)
    const code=edgeCode?.getX(a)
    if(i-start!==6||idx[i-1]!==d||code===2||code===3)continue
    const low=q.getY(a),high=q.getY(c)
    if(low!==q.getY(b)||high!==q.getY(d)||high-low<.06)continue
    const x=q.getX(a),z=q.getZ(a),X=q.getX(b),Z=q.getZ(b)
    if(x!==q.getX(d)||z!==q.getZ(d)||X!==q.getX(c)||Z!==q.getZ(c))continue
    const dx=X-x,dz=Z-z,d2=dx*dx+dz*dz
    if(d2<.0001)continue
    for(const r of rows){
      if(low>r.y+.024||high<r.y+.03)continue
      const first=Math.max(0,Math.floor((Math.min(x,X)-1.5-r.left)/step)+1)
      const last=Math.min(r.w-1,Math.ceil((Math.max(x,X)+1.5-r.left)/step)+1)
      const back=Math.max(0,Math.floor((Math.min(z,Z)-1.5-r.back)/step)+1)
      const front=Math.min(r.h-1,Math.ceil((Math.max(z,Z)+1.5-r.back)/step)+1)
      if(first>last||back>front)continue
      const limit=code===1?survival.limit:code>=4?(code-4)/6:Infinity
      const samples=Math.max(1,Math.ceil(Math.sqrt(d2)/step))
      const shade=new Float32Array(samples+1)
      for(let j=0;j<=samples;j++)shade[j]=Math.min(
        crest(x+j*dx/samples,-z-j*dz/samples),high,limit)-r.y
      for(let k=back;k<=front;k++)for(let j=first;j<=last;j++){
        const u=r.left+step*(j-1)-x,v=r.back+step*(k-1)-z
        const t=Math.min(1,Math.max(0,(u*dx+v*dz)/d2))
        const a=u-t*dx,b=v-t*dz,dd=a*a+b*b
        if(dd>=2.25)continue
        const h=shade[Math.round(t*samples)]
        if(h<=0)continue
        const scale=Math.min(.75,h+.042),radius=Math.min(1.5,h*2.8+.072)
        if(dd>=radius*radius)continue
        const light=(1-Math.sqrt(dd/(dd+scale*scale)))*(1-dd/(radius*radius))
        const offset=j+(r.top+k)*width
        data[offset]=Math.max(data[offset],Math.round(255*light))
      }
    }
  }
  // Encode 64 light levels per texel before bilinear filtering.
  const coded=Uint8Array.from(data,x=>Math.round(x*63/255))
  if(!coded.some(Boolean))return
  return {width,height,step,levels:rows.map(r=>[r.y,r.left,r.back,r.top]),
    pixels:gzipSync(coded,{level:9}).toString('base64')}
}
