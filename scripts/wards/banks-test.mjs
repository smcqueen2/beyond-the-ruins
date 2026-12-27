import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {entranceFor} from './entrances.mjs'
import {groundAt} from './relief.mjs'

const dir=fileURLToPath(new URL('./',import.meta.url)),og=join(dir,'../../castles/ogmore/threejs')
const require=createRequire(join(og,'package.json')),T=require('three')
const bundle=await require('esbuild').build({
  stdin:{resolveDir:dir,contents:"export {approach} from './approach.js';export {landscape} from './landscape.js';export {ground} from './ground.js';export {scene,tex} from '@og/model.js'"},
  alias:{'@og':join(og,'src')},platform:'node',format:'cjs',write:false,bundle:true,external:['three'],
  plugins:[{name:'banks',setup(api){
    api.onLoad({filter:/[\\/]habitat\.js$/},()=>({contents:'export function habitat(){}'}))
  }}]
})
const lib={}
new Function('module','require',bundle.outputFiles[0].text)(lib,require)
const {approach,landscape,ground,scene,tex}=lib.exports
for(const id of ['leafy_grass-Diffuse','leafy_grass-nor_gl','stony_dirt_path-nor_gl'])tex[id]=new T.Texture()

for(const id of ['pennard','skenfrith','kenfig']){
  const site={...(await import('../../castles/'+id+'/scene.mjs')).default,id,entrance:entranceFor(id)}
  // Without the landscape, the approach produces the original bank.
  const bare=new T.Scene()
  approach(site,bare)
  const reference=bare.children[0].children[0].geometry.attributes.position
  for(const modest of [true,false]){
    scene.clear()
    const {land}=landscape(site,modest)
    ground(site,land)
    const attrs=land.geometry.attributes,p=attrs.position,n=Math.sqrt(p.count)
    const read=groundAt(Array.from({length:n},(_,i)=>p.getX(i)),p.array,attrs.wear.array,()=>[0,0,0])
    land.geometry.setAttribute('color',new T.BufferAttribute(new Uint8Array(3*p.count).fill(234),3,true))
    const original=Object.values(attrs).map(a=>a.array.slice())
    const paint=approach(site,scene,modest),group=scene.children.at(-1),bank=group.children[0]
    assert.equal(bank.material,land.material)
    const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader}
    bank.material.onBeforeCompile(shader)
    assert.ok(shader.fragmentShader.includes('track=wearRG.r*clamp(1.+trace.x,0.,1.)'))
    assert.ok(attrs.wear.array.every(v=>v>=0))
    assert.deepEqual(Object.values(attrs).map(a=>a.array),original)
    const grass=bank.getObjectByName('Marram'),dunes=site.terrain==='dunes'
    assert.equal(shader.fragmentShader.includes('vec2 duneWind='),dunes)
    assert.equal(Boolean(grass),dunes,id+' only the covered dune approaches have marram')
    if(grass){
      assert.equal(grass.parent,bank)
      const g=grass.geometry,{position:blades,blade,uv}=g.attributes
      assert.ok(g.index.count/3<=(modest?6000:11000))
      const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
      for(let i=0;i<blades.count;i+=5){
        assert.equal(blade.getX(i),0)
        assert.equal(blade.getX(i+2),-blade.getX(i+4))
        assert.ok(Math.hypot(uv.getX(i),uv.getY(i))>.09)
        const x=(blades.getX(i)+blades.getX(i+1))*.5,z=(blades.getZ(i)+blades.getZ(i+1))*.5
        ray.ray.origin.set(x,2,z)
        const hit=ray.intersectObject(bank,false)[0]
        assert.ok(hit&&hit.point.y>=blades.getY(i)-.005,id+' root above sand')
        for(const [a,b,u,v,width] of site.paths){
          const dx=u-a,dy=v-b,t=T.MathUtils.clamp(((x-a)*dx+(-z-b)*dy)/(dx*dx+dy*dy||1),0,1)
          assert.ok(Math.hypot(x-a-t*dx,-z-b-t*dy)>width*.5,id+' root in path')
        }
      }
    }
    paint(0)
    assert.ok(group.visible&&group.position.y===0)
    paint(.3)
    assert.ok(group.visible&&group.position.y<0)
    paint(.38)
    assert.ok(!group.visible)
    paint(1)
    assert.ok(!group.visible)
    const {position:q,normal,uv,wear,color}=bank.geometry.attributes
    let contacts=0,oldRise=0,newRise=0
    for(let i=0;i<q.count;i++){
      const x=q.getX(i),y=-q.getZ(i),[ground,road]=read(x,y)
      assert.equal(x,reference.getX(i))
      assert.equal(-y,reference.getZ(i))
      const old=reference.getY(i)-ground,now=q.getY(i)-ground
      assert.ok(Math.abs(now)<=Math.abs(old)+.00002&&old*now>=-.00001)
      if(Math.abs(old)>1)assert.equal(q.getY(i),reference.getY(i))
      if(old>1)assert.equal(wear.getX(i),-1,'visible medieval tracks')
      assert.equal(uv.getX(i),x/4)
      assert.equal(uv.getY(i),y/4)
      assert.ok(Math.abs(new T.Vector3().fromBufferAttribute(normal,i).length()-1)<.00001)
      if(Math.abs(now)<.017){
        assert.ok(Math.abs(wear.getX(i)-road)<.00002)
        assert.ok(Math.abs(color.getX(i)-234/255)<.00001)
        contacts++
      }
      // Pennard phone camera faces the eastern lip at eye level.
      if(id==='pennard'&&y===0&&x>31.35&&x<32.5){
        const rise=a=>Math.abs(Math.max(0,a.getY(i))-Math.max(0,a.getY(i-1)))
        oldRise=Math.max(oldRise,rise(reference))
        newRise=Math.max(newRise,rise(q))
      }
    }
    if(id==='pennard'){
      // At each end of the cover, check the actual face slope. The
      // inherited field normals on the last strip can disguise a cliff.
      const sides=[0,0],face=new T.Triangle(),centre=new T.Vector3(),up=new T.Vector3()
      const ix=bank.geometry.index
      for(let i=0;i<ix.count;i+=3){
        face.a.fromBufferAttribute(q,ix.getX(i))
        face.b.fromBufferAttribute(q,ix.getX(i+1))
        face.c.fromBufferAttribute(q,ix.getX(i+2))
        face.getMidpoint(centre)
        const {x,y:h,z}=centre
        if(Math.abs(z)<4||h-read(x,-z)[0]<.04)continue
        assert.ok(face.getNormal(up).y>Math.SQRT1_2,'steep cut on Pennard ditch')
        sides[z<0?0:1]++
      }
      assert.ok(sides.every(n=>n>0))
    }
    assert.ok(contacts>0)
    if(id==='pennard')assert.ok(oldRise>.04&&newRise<.35*oldRise,'steep lip at Pennard')
    console.log(id,modest?'compact':'desktop',contacts,'matching ground contacts',
      id==='pennard'?'lip '+oldRise.toFixed(3)+' m to '+newRise.toFixed(3)+' m':'')
  }
}
