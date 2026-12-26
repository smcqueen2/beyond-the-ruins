// Preflight cinematic shots offline. Re-run after moving a stop or a wall.
// Only the chosen crane heights and sideways offsets ship to the browser.
import {createRequire} from 'node:module'
import {readFile,writeFile} from 'node:fs/promises'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import {generate} from './bake-geometry.mjs'
import {entranceFor} from './entrances.mjs'
import {marks,shot} from './shots.mjs'

const root=new URL('../../',import.meta.url)
const {Triangle,Vector3}=createRequire(new URL('castles/ogmore/threejs/package.json',root))('three')
const {ruins}=runInNewContext(await readFile(new URL('assets/ruins.js',root),'utf8')+';catalogue',{})
const file=new URL('./routes.json',import.meta.url)
const routes={}
function clearance(geometry){
  // Use horizontal bins for both the room-size stonework and the much
  // larger triangles at the outer edge of the terrain.
  const cells=new Map(),triangle=new Triangle(),p=new Vector3(),closest=new Vector3()
  const {a,b,c}=triangle
  const bin=x=>Math.floor(x/5)
  const margin=.44
  for(const g of geometry){
    const verts=g.attributes.position,index=g.index.array
    for(let j=0;j<index.length;j+=3){
      a.fromBufferAttribute(verts,index[j]);b.fromBufferAttribute(verts,index[j+1]);c.fromBufferAttribute(verts,index[j+2])
      const x0=Math.min(a.x,b.x,c.x)-margin,x1=Math.max(a.x,b.x,c.x)+margin
      const z0=Math.min(a.z,b.z,c.z)-margin,z1=Math.max(a.z,b.z,c.z)+margin
      const y0=Math.min(a.y,b.y,c.y)-margin,y1=Math.max(a.y,b.y,c.y)+margin
      const entry={x0,x1,z0,z1,y0,y1,verts,index,j}
      for(let x=bin(x0);x<=bin(x1);x++)for(let z=bin(z0);z<=bin(z1);z++){
        const key=x+z*4096
        if(!cells.has(key))cells.set(key,[])
        cells.get(key).push(entry)
      }
    }
  }
  return ([x,north,y])=>{
    const z=-north
    p.set(x,y,z)
    for(const e of cells.get(bin(x)+bin(z)*4096)||[]){
      if(y<e.y0||y>e.y1||x<e.x0||x>e.x1||z<e.z0||z>e.z1)continue
      const {index,verts,j}=e
      a.fromBufferAttribute(verts,index[j]);b.fromBufferAttribute(verts,index[j+1]);c.fromBufferAttribute(verts,index[j+2])
      if(triangle.closestPointToPoint(p,closest).distanceToSquared(p)<margin*margin)return false
    }
    return true
  }
}
function choose(a,b,clear){
  const [x,y,z]=a.eye,[u,v,h]=b.eye
  const span=Math.hypot(x-u,y-v)
  const out=Math.sign((x*v-y*u)*-1)||1
  const bow=out*Math.min(48,Math.round(span*(span>55?.26:.14)))
  // Prefer a quiet lateral track inside a ward and a broader sweep
  // between distant views. Use a higher crane only where necessary.
  for(const lift of [...new Set([Math.min(14,Math.round(span/6)),0,4,9,14,20,28,38])]){
    for(const side of new Set([bow,0,-bow])){
      const camera=shot(a,b,[lift,side])
      const n=Math.ceil((span*1.5+4*Math.abs(side)+Math.abs(z-h)+4*lift)*8)+2
      let ok=true
      for(let j=0;j<=n;j++)if(!clear(camera.sample(j/n).eye)){ok=false;break}
      if(ok)return [lift,side]
    }
  }
  return null
}
let count=0,cuts=0
for(const {id,preview} of ruins){
  if(!preview?.endsWith('/Explore.html'))continue
  const dir=new URL('castles/'+id+'/',root)
  const source=(await import(new URL('scene.mjs',dir))).default
  const site={...source,id,entrance:entranceFor(id)}
  const grid=JSON.parse(await readFile(new URL('evidence/terrain/grid.json',dir),'utf8'))
  const bytes=await readFile(new URL('evidence/terrain/context.bin',dir))
  const warn=console.warn
  let model
  try{
    console.warn=(...args)=>{if(!String(args[0]).includes('has value of undefined'))warn(...args)}
    model=generate(site,grid,bytes)
  }finally{console.warn=warn}
  const clear=clearance([model.land,...model.objects.map(o=>o.geometry)])
  const points=marks(site),room=[]
  const shots=routes[id]={}
  for(const [i,[key]] of site.views.entries()){
    const a=points[i],b=points[i+1]
    const profile=choose(a,b,clear)
    if(!profile){cuts++;room.push(key)}
    shots[key]=profile
    const move=shot(a,b,profile)
    for(let j=0;j<=60;j++){
      const {eye,look}=move.sample(j/60)
      assert.ok(eye.concat(look).every(Number.isFinite))
    }
    count++
  }
  console.log(id,room.length?'doorway edits: '+room.join(', '):'continuous')
}
if(process.argv.includes('--write'))await writeFile(file,JSON.stringify(routes,null,2)+'\n')
else assert.deepEqual(JSON.parse(JSON.stringify(routes)),JSON.parse(await readFile(file,'utf8')),'Update camera routes after reviewing the new shots')
console.log(count,'transitions,',count-cuts,'continuous shots,',cuts,'doorway edits')
