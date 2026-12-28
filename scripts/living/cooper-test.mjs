import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {cast} from './cast.mjs'
import {guilds,cuttingEdge} from './guilds.mjs'

const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T=require('three')
const built=await require('esbuild').build({
  stdin:{resolveDir:fileURLToPath(new URL('./',import.meta.url)),
    contents:"export {cooper} from './cooper.js'; export {person} from './people.js'; export {scenes} from './company.js'"},
  bundle:true,write:false,format:'cjs',platform:'node',external:['three']
})
const mod={}
new Function('module','require',built.outputFiles[0].text)(mod,require)
const {cooper,person,scenes}=mod.exports
const tex={'medieval_wood-Diffuse':new T.Texture(),'medieval_wood-nor_gl':new T.Texture()}
const benches={'castell-y-bere':[0,1.462,-.136,.602],montgomery:[.636,.556,-.086,.558],cilgerran:[0,1.748,-.126,.516]}
const v=(...p)=>new T.Vector3(...p),origin=v(),point=v(),ray=new T.Raycaster()
const down=v(0,-1,0),up=v(0,1,0)
const peak=[0,0]
let count=0
const earBoxes=[new T.Box3(),new T.Box3()]
for(const lite of [true,false]){
  const variants=new Set()
  for(const [site,[mid,width,rear,front]] of Object.entries(benches)){
    for(const seed of [1,732,11893,52949371]){
      const sign=seed%2?1:-1
      const ground=(x,z)=>seed===1?0:sign*(.008*x-.005*z+.001*Math.sin(4*z))
      const opts={site,seed,ground,lite,colour:guilds[site].coat,trim:cast[site][2],tex:seed===1?undefined:tex}
      const {root}=cooper(T,opts)
      root.updateMatrixWorld(true)
      assert.equal(root.children.length,3)
      const wood=root.getObjectByName('Jointed oak'),goods=root.getObjectByName('Wares')
      const contact=root.getObjectByName('Bench and tool contacts')
      assert.ok(contact.material.transparent&&!contact.material.depthWrite)
      assert.equal(wood.material.map,opts.tex?.['medieval_wood-Diffuse']??null)
      let tris=0
      for(const mesh of root.children){
        const {attributes,index}=mesh.geometry
        tris+=index.count/3
        assert.equal(mesh.castShadow,!lite&&mesh!==contact)
        assert.ok(index.array.every(i=>i<attributes.position.count))
        for(const attr of Object.values(attributes)){
          assert.equal(attr.count,attributes.position.count)
          assert.ok(attr.array.every(Number.isFinite))
        }
        for(let i=0;i<attributes.position.count;i++){
          const {x,y,z}=point.fromBufferAttribute(attributes.position,i)
          assert.ok(Math.abs(x)<1&&z>=-.25&&z<.82,site+' footprint '+[x,y,z])
          assert.ok(y>ground(x,z)-.032&&y<1.034,site+' ground contact or height '+[x,y,z])
          if(mesh!==contact&&Math.abs(x)<.26)assert.ok(z>=-.188,site+' boot clearance')
          if(site==='castell-y-bere'&&y>.926)earBoxes[Number(x>cuttingEdge[0])].expandByPoint(point)
          if(y>.926&&Math.abs(x+.067)<.123)assert.ok(z>.002,site+' drift and mallet clearance')
        }
      }
      if(seed===1)console.log(site,lite?'compact':'full',tris)
      assert.ok(tris<(lite?5300:13800),site+' triangle count '+tris)
      peak[+lite]=Math.max(peak[+lite],tris)
      // Probe the exact working point on the exposed hoop or head.
      ray.set(origin.set(cuttingEdge[0],1.26,cuttingEdge[2]),down)
      const [strike]=ray.intersectObjects([wood,goods])
      assert.ok(strike&&strike.point.distanceTo(v(...cuttingEdge))<.00001,site+' strike '+strike?.point.y)
      for(const s of [-1,1])for(const t of [-1,1]){
        const x=mid+s*(width*.5-.082),z=t<0?rear+.071:front-.071
        const floor=ground(x,z)
        ray.set(origin.set(x,floor-.07,z),up)
        const [foot]=ray.intersectObject(wood)
        assert.ok(foot&&foot.point.y<floor&&foot.point.y>floor-.018,site+' leg '+foot?.point.y)
      }
      // Both camera approaches must see over the rim of the workpiece.
      const target=v(...cuttingEdge).add(v(0,.022,0))
      for(const [x,z,y] of [guilds[site].eye,guilds[site].near]){
        origin.set(x,y,z)
        ray.set(origin,point.subVectors(target,origin).normalize())
        const [first]=ray.intersectObjects([wood,goods])
        assert.ok(!first||first.distance>=origin.distanceTo(target)-.003,site+' drift obscured')
      }
      if(seed===1){
        const replay=cooper(T,opts).root.getObjectByName('Wares')
        const points=goods.geometry.attributes.position.array
        assert.deepEqual(points,replay.geometry.attributes.position.array)
        variants.add(points.reduce((a,b)=>a+b,0))
      }
      count++
    }
  }
  assert.equal(variants.size,3)
}
// Probe the hand and tool vertices through a complete gesture. The two
// boxes conservatively enclose the raised ears and the bail above the rim
// at both detail levels. The distance costume shares the worker's pose.
const site='castell-y-bere',plan=scenes(site,()=>0).find(p=>p.role==='cooper')
const {rate}=guilds[site]
assert.ok(earBoxes.every(b=>!b.isEmpty()&&b.max.y>1))
let closest=Infinity
for(const dy of [-.012,.012]){
  const actor=person(T,{role:'cooper',seed:(plan.seed+7919)>>>0,artisan:{site,dy}})
  actor.group.position.set(0,-dy,-.478)
  const body=actor.group.getObjectByName('cooper · distance')
  const {position,skinIndex}=body.geometry.attributes
  const hands=[]
  for(let i=0;i<position.count;i++)if([5,8].includes(skinIndex.getX(i))){
    hands.push([v().fromBufferAttribute(position,i),body.skeleton.bones[skinIndex.getX(i)]])
  }
  assert.ok(hands.length>20)
  for(let i=0;i<=160;i++){
    actor.update(i/(20*rate),false)
    for(const [p,bone] of hands){
      point.copy(p).applyQuaternion(bone.quaternion).add(bone.position).add(actor.group.position)
      for(const box of earBoxes)closest=Math.min(closest,box.distanceToPoint(point))
    }
  }
}
assert.ok(closest>.042,'handle clearance '+closest)
console.log('Smallest gap from the sampled hand and tool vertices to the pail ears',Math.round(1000*closest),'mm.')
console.log('Verified',count,'cooper stations, exact drift contact, leg clearances and working sightlines. Peak triangles',peak[0],'full and',peak[1],'compact.')
