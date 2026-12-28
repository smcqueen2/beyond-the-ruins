import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {cast} from './cast.mjs'
import {errands} from './errands.mjs'

// Expose the wardrobe and seed functions only in the in-memory test.
// Keep the viewer's face geometry and morphs, skipping bitmap decoding.
const here=new URL('./',import.meta.url)
const og=new URL('../../castles/ogmore/threejs/',here)
const require=createRequire(new URL('package.json',og))
const T=require('three')
const bundle=await require('esbuild').build({
  stdin:{resolveDir:fileURLToPath(here),contents:
    "export {person,identity} from './people.js';export {scenes,hash,actorSeed} from './company.js'"},
  platform:'node',format:'cjs',bundle:true,write:false,external:['three'],
  plugins:[{name:'coif-test',setup(build){
    build.onLoad({filter:/[\\/](company|people)\.js$/},async({path})=>({
      contents:await readFile(path,'utf8')+'\nexport {'+(path.endsWith('company.js')?'hash,actorSeed':'identity')+'}'
    }))
  }}]
})
const lib={}
new Function('module','require',bundle.outputFiles[0].text)(lib,require)
const {person,identity,scenes,hash,actorSeed}=lib.exports
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
globalThis.ProgressEvent??=class extends Event{}
const urls={}
for(const source of ['watchman','walker','shepherd']){
  const bytes=await readFile(new URL('assets/'+source+'.glb',og))
  urls[source]='data:model/gltf-binary;base64,'+bytes.toString('base64')
}
const sites=new Set(),bases=new Set()
let count=0,seams=0,nearest=1,farthest=0

// Both versions of the cap and the face follow the skull rigidly.
// Work in that bone's coordinates so nodding leaves these gaps invariant.
function inspect(body,mode,name){
  const close=mode==='portrait'
  const model=close?body.getObjectByName('Face'):body
  const {position:p,skinIndex:b,_surface:k}=body.geometry.attributes
  const {index,attributes}=model.geometry
  if(close)model.updateMatrix()
  const point=i=>close?model.getVertexPosition(i,new T.Vector3()).applyMatrix4(model.matrix):
    new T.Vector3().fromBufferAttribute(p,i)
  const triangles=[]
  for(let j=0;j<(index?.count||attributes.position.count);j+=3){
    const i=index?index.getX(j):j
    if(!close&&(b.getX(i)!==2||k.getX(i)!==4))continue
    const tri=new T.Triangle(point(i),point(index?index.getX(j+1):j+1),point(index?index.getX(j+2):j+2))
    if(Math.max(tri.a.y,tri.b.y,tri.c.y)>.16&&Math.max(tri.a.z,tri.b.z,tri.c.z)>.05)triangles.push(tri)
  }
  const ray=new T.Ray(new T.Vector3(),new T.Vector3(0,0,-1))
  const hit=new T.Vector3()
  function gap(x,y,z){
    ray.origin.set(x,y,.31)
    let front=-Infinity
    for(const {a,b,c} of triangles)if(ray.intersectTriangle(a,b,c,false,hit))front=Math.max(front,hit.z)
    return z-front
  }

  const {index:cloth,attributes:{color,skinWeight}}=body.geometry
  const vertex=i=>new T.Vector3().fromBufferAttribute(p,i)
  const linen=i=>b.getX(i)===2&&k.getX(i)===1
  let start=0
  while(start<p.count&&!linen(start))start++
  assert(start<p.count,name+' missing coif')
  // First triangle of the linen panel spans two neighbouring rows.
  let t=0
  while(t<cloth.count&&cloth.getX(t)!==start)t+=3
  const width=cloth.getX(t+2)-start-1
  assert(width>=15,name+' panel width')
  let closure=0
  while(closure<20&&p.getX(start+width*closure)>.0001)closure++
  assert(closure<20,name+' open front')
  for(let side=0;side<2;side++){
    const row=j=>start+j*width+side*(width-1)
    for(let j=closure-3;j<=closure;j++){
      const i=row(j),point=vertex(i),prev=vertex(row(j-1))
      assert(linen(i)&&skinWeight.getX(i)===1,name+' loose edge')
      assert(point.y>prev.y&&point.distanceTo(prev)<.034,name+' flat or angular edge')
      assert(point.y>.17&&point.y<.2,name+' opening height')
      const distance=gap(...point.toArray())
      assert(distance>.001&&distance<.035,name+' edge fit '+distance)
      if(j===closure){
        assert(Math.abs(point.x)<.0001&&distance<.013,name+' centre projection '+distance)
        nearest=Math.min(nearest,distance)
        farthest=Math.max(farthest,distance)
      }
    }
    if(!close)continue
    // Two darker ribbons trace the opening from the ties to the forehead.
    const tail=vertex(row(0))
    let seam=start
    while(seam<p.count&&!(linen(seam)&&color.getX(seam)<.38&&vertex(seam).distanceTo(tail)<.002))seam++
    assert(seam<p.count,name+' missing edging')
    for(let j=0;j<=closure;j++){
      const i=seam+j*2
      const d=vertex(i).distanceTo(vertex(row(j)))
      assert(linen(i)&&Math.abs(d-.001)<.00001,name+' detached seam at '+j)
    }
    seams++
  }
}
async function fit(site,role,seed,options){
  if(!role)return
  const look=identity(role,seed,options.coat,options.trim)
  if(look.lady||(!options.garden?.tall&&look.hat!=='coif'))return
  const item=person(T,{role,seed,urls,...options})
  item.update(0)
  assert(await item.ready)
  for(const mode of ['portrait','distance']){
    inspect(item.group.getObjectByName(role+' · '+mode),mode,[site,role,mode].join(' '))
  }
  sites.add(site)
  bases.add(look.source)
  count++
}
for(const site of Object.keys(cast)){
  for(const plan of scenes(site,()=>0)){
    const options={coat:plan.colour,trim:plan.trim}
    if(plan.bed)options.garden={site,kind:plan.kind,tall:plan.tall,dy:0}
    if(plan.kind==='kitchen')options.cook={site,dy:0}
    if(plan.kind==='workshop')options.artisan={site,dy:0}
    const first=plan.kind==='mount'?2:1
    await fit(site,plan.role,actorSeed(plan.seed,first),options)
    await fit(site,plan.guest,actorSeed(plan.seed,first+1),options)
  }
  for(const [i,[role]] of errands[site].entries()){
    await fit(site,role,hash(site+'/route/'+i),{walking:true,coat:cast[site][1],trim:cast[site][2]})
  }
}
assert(sites.has('kenfig')&&bases.size===3&&count>=30&&seams===2*count)
console.log({coifs:count,sites:sites.size,seams,centreMm:[nearest,farthest].map(d=>+(d*1000).toFixed(2))})
