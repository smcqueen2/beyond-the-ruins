// Sweep both tracking cameras through the restored castle, including the
// ends of each patrol where the camera can pass through a wall or merlon.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {runInNewContext} from 'node:vm'
import {relief} from './relief.mjs'
import {walkEye,watchEye} from './resident-views.mjs'

const here=fileURLToPath(new URL('./',import.meta.url)),root=join(here,'../../')
const og=join(root,'castles/ogmore/threejs'),require=createRequire(join(og,'package.json'))
const {Box3,Ray,Texture,Vector3}=require('three')
const {ruins}=runInNewContext(await readFile(join(root,'assets/ruins.js'),'utf8')+'\n;catalogue')
// Use the viewer's construction routines and both terrain profiles, without
// the browser-only textures or planting. Reset the scene and seed per site.
const bundle=await require('esbuild').build({
  stdin:{resolveDir:here,contents:[
    "export {construct} from './fabric.js'",
    "export {landscape} from './landscape.js'",
    "export {scene,tex,V} from '@og/model.js'"
  ].join('\n')},
  alias:{'@og':join(og,'src')},platform:'node',format:'cjs',bundle:true,write:false,external:['three'],
  plugins:[{name:'sightlines',setup(api){
    api.onResolve({filter:/^\.\/land\.js$/},()=>({path:join(here,'level.js')}))
    api.onLoad({filter:/[\\/]architecture\.js$/},async({path})=>({contents:await readFile(path,'utf8')+'\nexport {wall,quoins,course}'}))
    api.onLoad({filter:/[\\/]surfaces\.js$/},()=>({contents:'export function surfaces(){}'}))
    api.onLoad({filter:/[\\/]habitat\.js$/},()=>({contents:'export function habitat(){}'}))
  }}]
})
const initialise=new Function('module','require',bundle.outputFiles[0].text)

// Only keep triangles within the box swept out by the camera and subject.
// Check both faces, even if the camera starts inside the masonry.
function nearby(meshes,box){
  const a=new Vector3(),b=new Vector3(),c=new Vector3(),bounds=new Box3(),triangles=[]
  for(const {geometry:g} of meshes){
    const p=g.attributes.position,index=g.index.array
    for(let i=0;i<index.length;i+=3){
      a.fromBufferAttribute(p,index[i])
      b.fromBufferAttribute(p,index[i+1])
      c.fromBufferAttribute(p,index[i+2])
      bounds.min.copy(a).min(b).min(c)
      bounds.max.copy(a).max(b).max(c)
      if(box.intersectsBox(bounds))triangles.push([a.clone(),b.clone(),c.clone()])
    }
  }
  return triangles
}

let walks=0,watches=0,rays=0
for(const {id,preview} of ruins){
  if(!preview?.endsWith('/Explore.html'))continue
  const dir=new URL('../../castles/'+id+'/',import.meta.url)
  const site={...(await import(new URL('scene.mjs',dir))).default,id}
  const grid=JSON.parse(await readFile(new URL('evidence/terrain/grid.json',dir),'utf8'))
  const bytes=await readFile(new URL('evidence/terrain/context.bin',dir))
  const sample=relief(grid,Uint8Array.from(bytes).buffer)
  const lib={}
  initialise(lib,require)
  const {construct,landscape,scene,tex,V}=lib.exports
  for(const key of ['leafy_grass-Diffuse','leafy_grass-nor_gl','stony_dirt_path-nor_gl'])tex[key]=new Texture()
  construct(site)
  const meshes=scene.children.filter(m=>m.isMesh&&!m.userData.option)
  const lands=[false,true].map(modest=>landscape(site,modest,sample))
  meshes.push(...lands.map(t=>t.land))

  function check(role,eye,mid,span){
    const origin=V(...eye),hit=new Vector3()
    assert.ok(origin.distanceTo(mid)>2,id+' '+role+' camera distance')
    const box=new Box3().setFromPoints([origin,mid])
    box.expandByVector(new Vector3(Math.abs(span.x)/2,0,Math.abs(span.z)/2))
    box.max.y=Math.max(box.max.y,mid.y+1.65)
    const triangles=nearby(meshes,box.expandByScalar(.1))
    const steps=Math.max(16,Math.ceil(span.length()/.2))
    for(let i=0;i<=steps;i++){
      const offset=span.clone().multiplyScalar(i/steps-.5)
      const from=origin.clone().add(offset),to=mid.clone().add(offset)
      // The walker follows the actual path. The lookout uses a level deck.
      if(role==='walker')for(const {height} of lands){
        assert.ok(Math.abs(height(to.x,-to.z)-to.y)<.04,id+' uneven path at '+i)
      }
      for(const h of [.12,1,1.61]){
        const target=to.clone()
        target.y+=h
        const length=from.distanceTo(target),ray=new Ray(from,target.sub(from).normalize())
        for(const [a,b,c] of triangles){
          if(!ray.intersectTriangle(a,b,c,false,hit))continue
          const distance=from.distanceTo(hit)
          if(distance>=.08&&distance<length)assert.fail(id+' '+role+' obscured at '+i+'/'+steps+
            ', height '+h+' m, obstruction '+distance.toFixed(2)+' m from eye')
        }
        rays++
      }
    }
  }
  const [x,y,u,v,,base=0,end=0]=site.paths[0],length=Math.hypot(u-x,v-y)
  assert.ok(length>2&&Math.abs(base-end)<.04,id+' missing level walk')
  const span=V(u-x,v-y,0).multiplyScalar(1-2*Math.min(.22,1/length))
  check('walker',walkEye(id,site.paths[0]),V((x+u)/2,(y+v)/2,base),span)
  walks++
  const gate=site.watch??site.gates.find(([,,w,d,h])=>w>3.8&&d>3.5&&h>=6)
  if(gate){
    const [x,y,w,,h,angle=0,z=0]=gate,a=angle*Math.PI/180
    check('lookout',watchEye(id,gate),V(x,y,h+z),V(Math.cos(a),Math.sin(a),0).multiplyScalar(w*.56))
    watches++
  }
}
assert.ok(walks&&watches)
console.log(walks,'ward walks and',watches,'lookout patrols clear at',rays,'sightlines across both terrain profiles.')
