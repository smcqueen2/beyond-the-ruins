import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import {readFile} from 'node:fs/promises'
import {workshop} from './trade-workshop.js'
import {furnish} from './yard-kit.js'
import {cast} from './cast.mjs'

const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T=require('three')
// Resolve the viewer's copy of Three, then use the same keys, ground
// sampler and layout as the company that attaches these fittings.
const source=await readFile(new URL('./company.js',import.meta.url),'utf8')
const built=require('esbuild').buildSync({
  stdin:{resolveDir:fileURLToPath(new URL('.',import.meta.url)),contents:source+'\nexport {company}'},
  platform:'node',bundle:true,write:false,format:'cjs',external:['three']
})
const lib={}
new Function('module','require',built.outputFiles[0].text)(lib,require)
const {scenes,company}=lib.exports
const tex={'medieval_wood-Diffuse':new T.Texture(),'medieval_wood-nor_gl':new T.Texture()}
function top(mesh,x,z){
  const ray=new T.Raycaster(new T.Vector3(x,2,z),new T.Vector3(0,-1,0))
  return ray.intersectObject(mesh,false)[0]?.point.y
}

let map,gap=Infinity,poses=0
const p=new T.Vector3()
const totals=[]
for(const lite of [false,true]){
  const signatures=new Set()
  let peak=0
  for(const site of Object.keys(cast)){
    const plans=scenes(site,(x,z)=>.013*Math.sin(x-z))
    for(const plan of plans){
      const {key,kind,seed,indoors}=plan
      if(kind!=='stable')continue
      const group=new T.Group()
      const run=company(T,group,plan,{lite,tex})
      const root=group.getObjectByName('Household · stable')
      const w=workshop(T,kind,seed,lite,tex)
      furnish(Object.assign(w,{site,key,indoors}))
      const kit=w.finish()
      const box=new T.Box3().setFromObject(kit)
      const triangles=root.children.reduce((sum,m)=>m.geometry.index.count/3+sum,0)
      peak=Math.max(peak,triangles)
      const name=site+' '+key
      assert.ok(triangles<(lite?4500:14500),name+' triangles '+triangles)
      assert.equal(root.children.length,4,name+' draws')
      for(const m of root.children){
        const {attributes,index}=m.geometry
        for(const a of Object.values(attributes))assert.ok(a.array.every(Number.isFinite),name)
        assert.ok(index.array.every(k=>k<attributes.position.count),name)
      }

      // Keep the fittings on the front peg or the outer rail of the aisle.
      // The handler braces on top of the rail, aft of the fittings.
      const {min,max}=box
      assert.ok(!box.isEmpty()&&min.y>.55&&max.y<1.048,name)
      if(indoors){
        assert.ok(min.z>.9&&max.z<1.3&&Math.max(-min.x,max.x)<1.27,name)
        assert.ok(key==='daily-life-6'?max.x< -1.14:min.x>1.14,name)
      }else{
        assert.ok(min.z>1.35&&max.z<1.59&&min.x>.75&&max.x<1.12,name)
      }
      // The kit is appended to the same batches as its rail, so it
      // must come through the production builder without extra draws.
      for(const m of kit.children){
        const actual=root.getObjectByName(m.name).geometry.attributes.position.array
        const expected=m.geometry.attributes.position.array
        assert.deepEqual(actual.subarray(-expected.length),expected,name)
      }
      signatures.add(kit.children.map(m=>m.geometry.attributes.position.array.join(',')).join('|'))

      const straw=root.getObjectByName('Pressed straw')
      map??=straw.material.map
      assert.ok(map?.isDataTexture)
      assert.equal(straw.material.map,map)
      assert.equal(straw.material.bumpMap,lite?null:map)
      const bite=top(straw,-.899,.871)
      assert.ok(bite>1.111&&bite<1.16,name+' hay '+bite)
      for(const x of [-.16,.16])for(const z of [-.562,.54]){
        const h=top(straw,x,z)-plan.ground(x,z)
        assert.ok(h>.002&&h<.007,name+' hoof clearance '+h)
      }
      const water=top(root.getObjectByName('Wares'),.79,.931)
      assert.ok(Math.abs(water-.438*.86)<.001,name+' water '+water)

      // Include the skinned lead, along with both bodies, throughout
      // the feeding arc. Work in the frame of the stationary rail.
      const bodies=['Horse and tack','groom · distance'].map(n=>group.getObjectByName(n))
      for(let j=0;j<24;j++){
        run(j*.92,false)
        group.updateMatrixWorld(true)
        for(const mesh of bodies)for(let i=0;i<mesh.geometry.attributes.position.count;i++){
          mesh.getVertexPosition(i,p).applyMatrix4(mesh.matrixWorld)
          gap=Math.min(gap,box.distanceToPoint(p))
        }
        assert.ok(gap>.05,name+' clearance '+gap)
        poses++
      }
    }
  }
  assert.equal(signatures.size,9,'Distinct fittings')
  totals.push(peak)
}
console.log('Nine stable fittings passed in both modes. Peak triangles '+totals[0]+' detailed, '+totals[1]+' lighter, four draws each.')
console.log(poses+' poses. Sampled distance to the fitting bounds was at least '+Math.floor(1000*gap)+' mm.')
