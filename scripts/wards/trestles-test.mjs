import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'

const input=fileURLToPath(new URL('./',import.meta.url)),castles=join(input,'../../castles')
const og=join(castles,'ogmore/threejs'),require=createRequire(join(og,'package.json'))
const T=require('three')
const {outputFiles}=await require('esbuild').build({
  stdin:{resolveDir:input,contents:[
    "export {dressCourt} from './props.js'",
    "export {trestles} from './trestles.js'",
    "export {scene,surface,flush} from '@og/model.js'",
    "export {prepare} from '@og/masonry.js'"
  ].join('\n')},
  alias:{'@og':join(og,'src')},platform:'node',format:'cjs',write:false,bundle:true,external:['three'],
  plugins:[{name:'level',setup(api){
    api.onResolve({filter:/^\.\/land\.js$/},()=>({path:join(input,'level.js')}))
  }}]
})
const catalogue=JSON.parse(await readFile(join(input,'routes.json'),'utf8'))
const close=(a,b)=>Math.abs(a-b)<.0001
let spans=0,moving=0,supports=0
for(const id of Object.keys(catalogue)){
  const lib={}
  new Function('module','require',outputFiles[0].text)(lib,require)
  const {dressCourt,trestles,scene,surface,flush,prepare}=lib.exports
  const record=(await import(pathToFileURL(join(castles,id,'scene.mjs')))).default
  const paths=record.paths.filter(path=>path[7]==='bridge')
  const site={id,paths}
  // Build the same oak batches as fabric.js without the main castle.
  const [,,,oak,dark,iron]=Array.from({length:6},()=>surface(null,1))
  prepare()
  const hinges=dressCourt(site,{oak,dark,iron})
  flush()
  spans+=paths.length
  moving+=hinges.length
  const model=scene.children.slice(),fixed=model.filter(mesh=>!mesh.userData.option)
  const pile=fixed.find(mesh=>mesh.material===dark)
  // Test a deep dry bed, a flooded cut and a bed already touching every
  // foot. Varying the ground underneath must never alter the baked spans.
  const bed=Math.min(0,...paths.flatMap(row=>[row[5]??0,row[6]??0]))-7.1
  const before=model.map(m=>m.geometry.attributes.position.array.slice())
  const [extra]=trestles(site,scene,fixed,()=>bed)
  if(!pile){assert.equal(extra,undefined,id);continue}
  assert.equal(extra.material,dark)
  assert.ok(extra.castShadow&&extra.receiveShadow)
  assert.ok(!model.includes(extra))
  const positions=pile.geometry.attributes.position,p=extra.geometry.attributes.position
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
  let posts=0,feet=0
  // Locate each original support by its measured vertical faces, rather
  // than repeating the path formula or making assumptions about leaf sign.
  for(let i=0;i<positions.count;i+=24){
    const a=new T.Vector3().fromBufferAttribute(positions,i)
    const b=new T.Vector3().fromBufferAttribute(positions,i+1)
    const c=new T.Vector3().fromBufferAttribute(positions,i+5)
    const d=new T.Vector3().fromBufferAttribute(positions,i+3)
    if(!close(a.distanceTo(b),.24)||!close(b.distanceTo(c),.26)||!close(d.y-a.y,4.12))continue
    ray.ray.origin.lerpVectors(a,c,.5)
    ray.ray.origin.y+=.24
    const hits=ray.intersectObject(extra).map(hit=>hit.point.y)
    assert.ok(hits.some(y=>y>a.y&&y<a.y+.05),id+' upper splice')
    assert.ok(Math.min(...hits)<bed,id+' lower seat')
    posts++
  }
  for(let i=0;i<p.count;i+=24){
    let low=Infinity
    for(let j=i;j<i+24;j++)low=Math.min(low,p.getY(j))
    if(low<bed)feet++
  }
  assert.equal(feet,posts,id)
  supports+=feet
  assert.deepEqual(trestles(site,scene,fixed,()=>10),[])
  if(id==='chepstow'){
    // Both crossings have full-height masonry piers. The middle pile
    // pairs are already embedded. Test only those stations over a void.
    const cut=(x,y)=>Math.abs(x+89.5)<.36||Math.abs(x+124.6)<.36?-6:8
    assert.ok(trestles(site,scene,fixed,cut).length)
    assert.deepEqual(trestles({...site,solids:record.solids},scene,fixed,cut),[])
  }
  const plane=new T.Mesh(new T.PlaneGeometry(1800,1800),new T.MeshBasicMaterial())
  plane.rotation.x=-Math.PI/2
  plane.position.y=5
  plane.material.userData.clock={value:0}
  scene.add(plane)
  assert.deepEqual(trestles(site,scene,fixed,()=>bed),[])
  scene.remove(plane)
  const shape=new T.Shape()
  shape.moveTo(-500,-500);shape.lineTo(500,-500);shape.lineTo(500,500);shape.lineTo(-500,500)
  const pool=new T.Mesh(new T.ShapeGeometry(shape),new T.MeshBasicMaterial({side:T.DoubleSide}))
  pool.rotation.x=-Math.PI/2
  pool.position.y=5
  scene.add(pool)
  assert.deepEqual(trestles({...site,pool:[[],5]},scene,fixed,()=>bed),[])
  for(const [i,m] of model.entries())assert.deepEqual(m.geometry.attributes.position.array,before[i])
}
assert.equal(spans,40)
assert.equal(moving,21)
assert.equal(supports,168)
console.log(spans,'bridge runs,',moving,'lifting decks,',supports,'fixed piles verified')
