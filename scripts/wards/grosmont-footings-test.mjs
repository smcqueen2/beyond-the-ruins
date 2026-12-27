import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import record from '../../castles/grosmont/scene.mjs'
import {entranceFor} from './entrances.mjs'
import {relief} from './relief.mjs'

const input=fileURLToPath(new URL('./',import.meta.url)),castles=join(input,'../../castles')
const og=join(castles,'ogmore/threejs'),require=createRequire(join(og,'package.json'))
const T=require('three')
const {outputFiles}=await require('esbuild').build({
  stdin:{resolveDir:input,contents:[
    "export {dressCourt} from './props.js'",
    "export {approach} from './approach.js'",
    "export {landscape} from './landscape.js'",
    "export {scene,surface,flush,tex} from '@og/model.js'",
    "export {prepare} from '@og/masonry.js'"
  ].join('\n')},
  alias:{'@og':join(og,'src')},platform:'node',format:'cjs',write:false,bundle:true,external:['three'],
  plugins:[{name:'level',setup(api){
    api.onResolve({filter:/^\.\/land\.js$/},()=>({path:join(input,'level.js')}))
    api.onLoad({filter:/habitat\.js$/},()=>({contents:'export function habitat(){}'}))
  }}]
})
const lib={}
new Function('module','require',outputFiles[0].text)(lib,require)
const {landscape,scene,tex,prepare,flush,dressCourt,approach,surface}=lib.exports
const site={...record,id:'grosmont',entrance:entranceFor('grosmont')}
const [gx,gy,,,,angle]=site.gates[0]
const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
const gate=(x,y)=>[(x-gx)*c+(y-gy)*s,(x-gx)*s-(y-gy)*c]
const world=(v,u)=>[gx+c*v+s*u,gy+s*v-c*u]
function bounds([loop,base,top]){
  const pts=loop.map(([x,y])=>gate(x,y)),side=pts[0][0]>0?1:-1
  const xs=pts.map(([x])=>side*x),ys=pts.map(([,y])=>y)
  return {side,inside:Math.min(...xs),outside:Math.max(...xs),start:Math.min(...ys),end:Math.max(...ys),base,top}
}
const find=base=>site.solids.filter(([,z,,m])=>z===base&&m==='stone').map(bounds)
const cheeks=find(-3.2),feet=find(-4.5)
assert.equal(cheeks.length,2)
assert.equal(feet.length,2)
for(const side of [-1,1]){
  const cheek=cheeks.find(p=>p.side===side),foot=feet.find(p=>p.side===side)
  // Each foot penetrates its own wall. All new vertical faces stay
  // strictly inside the original outline and its top is buried.
  assert.ok(foot.top>cheek.base+.03&&foot.top<cheek.base+.06)
  assert.ok(foot.start>cheek.start&&foot.end-foot.start<.9)
  for(const gap of [foot.inside-cheek.inside,cheek.outside-foot.outside,cheek.end-foot.end]){
    assert.ok(gap>.01&&gap<.02)
  }
}
const terrain=join(castles,'grosmont/evidence/terrain')
const grid=JSON.parse(await readFile(join(terrain,'grid.json'),'utf8'))
const sample=relief(grid,Uint8Array.from(await readFile(join(terrain,'context.bin'))).buffer)
for(const key of ['leafy_grass-Diffuse','leafy_grass-nor_gl','stony_dirt_path-nor_gl'])tex[key]=new T.Texture()
for(const modest of [false,true]){
  const {height}=landscape(site,modest,sample)
  let below=Infinity,bearing=Infinity
  for(const f of feet){
    const cheek=cheeks.find(p=>p.side===f.side)
    // Check the entire sole and the return into the bank at centimetre spacing.
    for(let i=0;i<=91;i++){
      const v=f.side*(f.inside+(f.outside-f.inside)*i/91)
      for(let j=0;j<=83;j++){
        const u=f.start+(f.end-f.start)*j/83
        below=Math.min(below,height(...world(v,u))-f.base)
      }
      for(let j=0;j<=650;j++){
        const u=cheek.start+(f.start-cheek.start)*j/650
        bearing=Math.min(bearing,height(...world(v,u))-cheek.base)
      }
    }
  }
  assert.ok(below>.09&&bearing>.15)
  console.log(modest?'Compact':'Desktop','minimum embedment',below.toFixed(3),'m, bank cover',bearing.toFixed(3),'m')
}
scene.clear()
const [,,,oak,dark,iron]=Array.from({length:6},()=>surface(null,1))
prepare()
const paths=site.paths.filter(p=>p[7]==='bridge')
const hinges=dressCourt({paths},{oak,dark,iron})
flush()
assert.equal(hinges.length,1)
// Rotation about the lateral hinge axis preserves lateral distance
// exactly, so the moving envelope is valid at every gate angle.
const pivot=hinges[0]
assert.ok(Math.abs(pivot.dx*c+pivot.dy*s)<1e-6)
const min=Math.min(...feet.map(v=>v.inside))
const clearance={fixed:Infinity,moving:Infinity,present:Infinity}
const pt=new T.Vector3(),matrix=new T.Matrix4()
function inspect(mesh,kind,transform){
  const p=mesh.geometry.attributes.position
  for(let i=0;i<p.count;i++){
    pt.fromBufferAttribute(p,i)
    if(transform)pt.applyMatrix4(transform)
    const [v]=gate(pt.x,-pt.z)
    clearance[kind]=Math.min(clearance[kind],min-Math.abs(v))
  }
}
for(const m of scene.children)inspect(m,m.userData.option?'moving':'fixed')
const modern=new T.Scene()
approach(site,modern,false)
modern.traverse(m=>{
  if(m.isInstancedMesh)for(let i=0;i<m.count;i++){
    m.getMatrixAt(i,matrix)
    inspect(m,'present',matrix)
  }
})
for(const [kind,gap] of Object.entries(clearance)){
  assert.ok(Number.isFinite(gap)&&gap>.12)
  console.log(kind,'minimum lateral clearance',gap.toFixed(3),'m')
}
