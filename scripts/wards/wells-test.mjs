import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {readFile} from 'node:fs/promises'
import {runInNewContext} from 'node:vm'
import {fileURLToPath} from 'node:url'
import {entranceFor} from './entrances.mjs'
const root=fileURLToPath(new URL('../../',import.meta.url)),input=join(root,'scripts/wards'),og=join(root,'castles/ogmore/threejs'),source=join(og,'src')
const require=createRequire(join(og,'package.json')),T=require('three'),{build}=require('esbuild')
const {ruins}=runInNewContext(await readFile(join(root,'assets/ruins.js'),'utf8')+';catalogue',{})
const bundle=await build({
  stdin:{contents:"export {construct} from './fabric.js';export {restoration} from './restoration.js';export {scene} from '@og/model.js'",resolveDir:input},
  alias:{'@og':source},platform:'node',format:'cjs',bundle:true,write:false,nodePaths:[join(og,'node_modules')],external:['three'],
  plugins:[{name:'constructors',setup(api){

    api.onResolve({filter:/^\.\/land\.js$/},()=>({path:join(input,'level.js')}))
    api.onLoad({filter:/architecture\.js$/},async({path})=>({contents:await readFile(path,'utf8')+'\nexport {wall,quoins,course}'}))
    api.onLoad({filter:/surfaces\.js$/},()=>({contents:'export function surfaces(){}'}))
    api.onLoad({filter:/approach\.js$/},()=>({contents:'export function approach(){return ()=>{}}'}))
    api.onLoad({filter:/broken-crowns\.js$/},()=>({contents:'export function brokenCrowns(){return ()=>{}}'}))
  }}]
})
const warn=console.warn
console.warn=(...args)=>{if(!/^THREE.Material: parameter '(?:normalMap|map)' has value of undefined/.test(args[0]))warn(...args)}
// Exercise the real dressCourt batches, in the same order as the viewer.
const v=(x,y,h)=>new T.Vector3(x,h,-y)
let sites=0,wells=0,crank=0
for(const {id,preview} of ruins){
  if(!preview?.endsWith('/Explore.html'))continue
  sites++
  const site={...(await import('../../castles/'+id+'/scene.mjs')).default,id,entrance:entranceFor(id)}
  const lib={}
  new Function('module','require','document','cancelAnimationFrame',bundle.outputFiles[0].text)(
    lib,require,{body:{dataset:{}},getElementById:()=>({style:{setProperty(){}}})},()=>{})
  const {construct,scene,restoration}=lib.exports
  construct(site)
  const model=scene.children.slice(),planes=[new T.Plane()]
  for(const mesh of model){
    mesh.geometry.computeBoundingBox()
    mesh.material.clippingPlanes=planes
  }
  const previous=model.slice(),era=restoration(site,scene,model,()=>{},true,false)
  assert.ok(previous.length===model.length&&previous.every((m,i)=>m===model[i]))
  const specs=(site.details||[]).filter(q=>q[0]==='well')
  const added=scene.children.filter(o=>o.name.startsWith('Well '))
  assert.equal(added.length,2*specs.length,id)
  for(const [i,[,x,y,deg=0,z=0]] of specs.entries()){
    const [roof,ring]=added.slice(i*2)
    ++wells
    for(const obj of [roof,ring]){
      assert.ok(obj.castShadow&&obj.receiveShadow&&obj.material.clipShadows)
      assert.equal(obj.material.clippingPlanes,planes)
      const source=model.find(m=>m.material.surfaceId===obj.material.surfaceId)
      assert.equal(obj.customDepthMaterial,source.customDepthMaterial)
      assert.ok(obj.position.distanceTo(v(x,y,z))<1e-6&&Math.abs(obj.rotation.y-deg*Math.PI/180)<1e-6)
      obj.updateMatrixWorld()
      obj.material.side=T.DoubleSide
    }
    for(const t of [0,.12,1,0,1]){
      era.compare(t,t===0||t===1)
      assert.equal(roof.visible,t>0)
      assert.equal(ring.visible,true) // Its dress stones use the same skyline cut.
    }
    const hits=(obj,p,d)=>{
      const a=p.applyMatrix4(obj.matrixWorld),b=d.transformDirection(obj.matrixWorld)
      return new T.Raycaster(a,b).intersectObject(obj).map(h=>h.distance)
    }
    // From each post into the ridge, and from the cross ties to the slate.
    for(const side of [-1,1]){
      const x=.97*side
      const h=hits(roof,v(x,.01,2.76),v(0,0,1))
      assert.ok(h[0]<.08&&h.at(-1)>.387,id+' ridge bearing')
      for(const j of [-1,1]){
        const r=hits(roof,v(x,j*.715,2.24),v(0,0,1))
        assert.ok(r.length>=6&&r[1]<=.34&&r[4]<=r[3]+.006,id+' rafter heel')
      }
    }
    const p=roof.geometry.attributes.position
    for(let k=0;k<p.count;k++)assert.ok(p.getY(k)<3.17-.65*Math.abs(p.getZ(k))/.98,id+' slate penetration')
    // Horizontal beds and all staggered radial joints must close. Check
    // both walls of the shaft and the pitch of their recessed mortar.
    for(let k=0;k<7;k++)for(let j=0;j<14;j++){
      const t=(j+.5+k*.25)*Math.PI/7,c=Math.cos(t),s=Math.sin(t)
      const h=hits(ring,v(0,0,.116+.1125*k),v(c,s,0))
      assert.ok(h[0]>.67&&h[0]<.7&&h.at(-1)>.97&&h.at(-1)<1.005,id+' mortar')
    }
    if(id!=='rhuddlan')continue
    // The crank and drum are already in the source solids. Bound their
    // whole sweep, rather than testing only their parked position.
    const a=deg*Math.PI/180
    const gear=site.solids.filter(([,base,top,k])=>k==='wood'&&base>=1.51&&top<=2.14)
      .flatMap(([loop,low,high])=>loop.flatMap(([u,w])=>[low,high].map(h=>v(u-x,w-y,h-z).applyAxisAngle(v(0,0,1),-a))))
      .filter(p=>Math.abs(p.x)<1.6&&Math.abs(p.z)<.21)
    assert.ok(gear.some(p=>Math.abs(p.x+1.59)<.001))
    const radius=Math.max(...gear.map(p=>Math.hypot(p.z,p.y-1.96)))
    assert.ok(radius>.45&&radius<.46)
    const centre=v(0,0,1.96)
    const pt=j=>new T.Vector3().fromBufferAttribute(p,roof.geometry.index.getX(j)).setX(0)
    for(let j=0;j<roof.geometry.index.count;j+=3){
      for(let n=0;n<3;n++){
        const edge=new T.Line3(pt(j+n),pt(j+(n+1)%3))
        const closest=edge.distanceSq()?edge.closestPointToPoint(centre,true,new T.Vector3()):edge.start
        assert.ok(centre.distanceTo(closest)>radius+.03,'crank interference')
      }
    }
    crank=radius
  }
}
console.warn=warn
assert.equal(sites,ruins.filter(r=>r.preview?.endsWith('/Explore.html')).length);assert.ok(wells>=13);assert.ok(crank>.45)
console.log(sites,'sites,',wells,'well shelters,',crank.toFixed(3),'m crank sweep clear')
