import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {cast} from './cast.mjs'

const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T=require('three')
const built=await require('esbuild').build({
  entryPoints:[fileURLToPath(new URL('scullery.js',import.meta.url))],
  bundle:true,write:false,format:'esm'
})
const {scullery}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].contents).toString('base64'))
const tex={'medieval_wood-Diffuse':new T.Texture(),'medieval_wood-nor_gl':new T.Texture()}
const menus=['coity','flint','kenfig','kidwelly','newcastle','rhuddlan','tenby']
const point=new T.Vector3(),ray=new T.Raycaster(),origin=new T.Vector3(),target=new T.Vector3()
const down=new T.Vector3(0,-1,0),up=new T.Vector3(0,1,0)
const peak=[0,0]
let count=0
for(const lite of [false,true]){
  const variants=new Set()
  for(const site of menus)for(const seed of [34,1307,10019]){
    const ground=(x,z)=>seed===34?0:.031*x-.022*z+.014*Math.sin(x-z)
    const h=ground(.673,.226)
    const opts={site,seed,ground,lite,colour:cast[site][1],tex:seed===34?undefined:tex}
    const {root}=scullery(T,opts)
    root.updateMatrixWorld(true)
    assert.equal(root.name,'Scullery')
    assert.equal(root.children.length,lite?2:3)
    let tris=0
    for(const mesh of root.children){
      assert.ok(mesh.material.isMeshStandardMaterial&&!mesh.material.transparent)
      assert.equal(mesh.castShadow,!lite)
      const {attributes,index}=mesh.geometry
      assert.ok(index.array.every(i=>i<attributes.position.count))
      for(const a of Object.values(attributes)){
        assert.equal(a.count,attributes.position.count)
        assert.ok(a.array.every(Number.isFinite))
      }
      tris+=index.count/3
      for(let i=0;i<attributes.position.count;i++){
        const {x,y,z}=point.fromBufferAttribute(attributes.position,i)
        assert.ok(x>=.30&&x<=1.04&&z>=-.40&&z<=.85,site+' encroaches on the cook or hearth')
        assert.ok(y>=ground(x,z)-.05&&y<h+1.195,site+' height')
        if(x<.43&&z<-.12)assert.ok(y<.94+h,site+' hand clearance')
      }
    }
    const oak=root.getObjectByName('Jointed oak'),goods=root.getObjectByName('Wares')
    if(opts.tex)assert.equal(oak.material.map,tex['medieval_wood-Diffuse'])
    assert.ok(tris<(lite?3900:11000),site+' triangle count '+tris)
    peak[+lite]=Math.max(peak[+lite],tris)
    // Each of the four splayed feet must intersect its local floor.
    for(const x of [.418,.928])for(const z of [-.22,.67]){
      const floor=ground(x,z)
      ray.set(origin.set(x,floor-.09,z),up)
      const [foot]=ray.intersectObject(oak,false)
      assert.ok(foot&&foot.point.y<floor&&foot.point.y>floor-.044,site+' foot')
    }
    const seat=['flint','kidwelly','rhuddlan'].includes(site)?.828:.518
    ray.set(origin.set(seat,h+1.4,.589),down)
    const [meal]=ray.intersectObject(goods,false)
    assert.ok(meal&&meal.point.y>h+.854&&meal.point.y<h+.895,site+' missing food')
    // Check the visitor can see the meal and the middle of the board
    // from either side. The separate cook and cauldron are not included.
    for(const x of [-1.1,.9])for(const [u,y,z] of [[seat,.861,.589],[.669,.81,.162]]){
      target.set(u,h+y,z)
      origin.set(x,h+1.65,2.9)
      ray.set(origin,point.subVectors(target,origin).normalize())
      const [hit]=ray.intersectObject(root,true)
      assert.ok(!hit||hit.distance>origin.distanceTo(target)-.205,site+' blocked by '+hit?.object.name)
    }
    if(seed===34){
      // Different recipes must still read at the lower detail setting.
      const replay=scullery(T,opts).root.getObjectByName('Wares')
      const p=goods.geometry.attributes.position.array
      assert.deepEqual(p,replay.geometry.attributes.position.array)
      variants.add(p.reduce((sum,x)=>sum+x,0))
    }
    count++
  }
  assert.equal(variants.size,menus.length)
}
console.log(`Verified ${count} sculleries, ${menus.length} menus and both approach angles. Maximum triangles ${peak[0]} full, ${peak[1]} compact.`)
