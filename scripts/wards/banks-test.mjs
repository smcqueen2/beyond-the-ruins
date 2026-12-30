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

// Intersect the actual indexed faces in the root's grid cell. Restrict
// the ray to those faces to keep full blade-by-blade checks inexpensive.
function soil(bank){
  const {attributes:{position:p},index,parameters:{widthSegments:w,heightSegments:d}}=bank.geometry
  const ray=new T.Ray(new T.Vector3(),new T.Vector3(0,-1,0))
  const face=new T.Triangle(),target=new T.Vector3()
  return (x,z)=>{
    const u=Math.floor(w*(x-p.getX(0))/(p.getX(w)-p.getX(0)))
    const v=Math.floor(d*(z-p.getZ(0))/(p.getZ(p.count-1)-p.getZ(0)))
    const i=(v*w+u)*6
    assert.ok(u>=0&&u<w&&v>=0&&v<d)
    ray.origin.set(x,2,z)
    for(let j=i;j<i+6;j+=3){
      face.a.fromBufferAttribute(p,index.getX(j))
      face.b.fromBufferAttribute(p,index.getX(j+1))
      face.c.fromBufferAttribute(p,index.getX(j+2))
      if(ray.intersectTriangle(face.a,face.b,face.c,false,target))return target.y
    }
    assert.fail('root off the bank')
  }
}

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
    // Only the full viewer supplies a meadow material.
    if(id==='skenfrith'){
      const lite=new T.Scene()
      lite.add(new T.Mesh(land.geometry,land.material.clone()))
      approach(site,lite,modest)
      assert.equal(lite.getObjectByName('Bank grass'),undefined)
    }
    const meadow=new T.Mesh()
    meadow.name='Meadow grass'
    scene.add(meadow)
    const paint=approach(site,scene,modest),group=scene.children.at(-1),bank=group.children[0]
    assert.equal(bank.material,land.material)
    const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader}
    bank.material.onBeforeCompile(shader)
    assert.ok(shader.fragmentShader.includes('track=wearRG.r*clamp(1.+trace.x,0.,1.)'))
    const sill=shader.uniforms.outerBank?.value
    assert.equal(Boolean(sill),id==='skenfrith')
    if(sill){
      const bridge=site.paths.find(p=>p[7]==='bridge')
      assert.deepEqual(sill.toArray(),[bridge[2],-bridge[3],bridge[4],1])
      assert.ok(shader.fragmentShader.includes('endWear*=mix('))
    }
    assert.ok(attrs.wear.array.every(v=>v>=0))
    assert.deepEqual(Object.values(attrs).map(a=>a.array),original)
    const grass=bank.getObjectByName('Marram'),dunes=site.terrain==='dunes'
    const cover=bank.getObjectByName('Bank grass'),height=soil(bank)
    assert.equal(Boolean(cover),id==='skenfrith')
    if(cover){
      assert.equal(cover.parent,bank)
      assert.equal(cover.material,meadow.material)
      const {position:roots}=cover.geometry.attributes
      const triangles=cover.geometry.index.count/3
      assert.ok(triangles>100&&triangles<=(modest?2800:5300))
      const lines=[...site.paths,...site.walls.map(([a,b,u,v,,w])=>[a,b,u,v,w])]
      const l=new T.Vector3(),r=new T.Vector3(),point=new T.Vector3()
      for(let i=0;i<roots.count;i+=4){
        l.fromBufferAttribute(roots,i)
        r.fromBufferAttribute(roots,i+1)
        for(const t of [0,.25,.5,.75,1]){
          const {x,y:h,z}=point.lerpVectors(l,r,t)
          const gap=height(x,z)-h
          assert.ok(gap>0&&gap<.04,'sward root must sit just below the surface')
          for(const [a,b,u,v,width] of lines){
            const dx=u-a,dy=v-b,s=T.MathUtils.clamp(((x-a)*dx+(-z-b)*dy)/(dx*dx+dy*dy||1),0,1)
            assert.ok(Math.hypot(x-a-s*dx,-z-b-s*dy)>width*.5,id+' root in path or wall')
          }
        }
      }
      console.log('Skenfrith bank',triangles,'triangles')
    }
    assert.equal(shader.fragmentShader.includes('vec2 duneWind='),dunes)
    assert.equal(Boolean(grass),dunes,id+' only the covered dune approaches have marram')
    if(grass){
      assert.equal(grass.parent,bank)
      const g=grass.geometry,{position:blades,blade,uv}=g.attributes
      assert.ok(g.index.count/3<=(modest?6000:11000))
      for(let i=0;i<blades.count;i+=5){
        assert.equal(blade.getX(i),0)
        assert.equal(blade.getX(i+2),-blade.getX(i+4))
        assert.ok(Math.hypot(uv.getX(i),uv.getY(i))>.09)
        const x=(blades.getX(i)+blades.getX(i+1))*.5,z=(blades.getZ(i)+blades.getZ(i+1))*.5
        assert.ok(height(x,z)>=blades.getY(i)-.005,id+' root above sand')
        for(const [a,b,u,v,width] of site.paths){
          const dx=u-a,dy=v-b,t=T.MathUtils.clamp(((x-a)*dx+(-z-b)*dy)/(dx*dx+dy*dy||1),0,1)
          assert.ok(Math.hypot(x-a-t*dx,-z-b-t*dy)>width*.5,id+' root in path')
        }
      }
    }
    paint(0)
    assert.ok(group.visible&&group.position.y===0)
    if(sill){
      paint(.16)
      assert.ok(sill.w>0&&sill.w<1)
    }
    paint(.3)
    assert.ok(group.visible&&group.position.y<0)
    if(sill)assert.equal(sill.w,0)
    paint(.38)
    assert.ok(!group.visible)
    paint(1)
    assert.ok(!group.visible)
    if(sill){
      assert.equal(sill.w,0)
      paint(0)
      assert.equal(sill.w,1)
    }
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
