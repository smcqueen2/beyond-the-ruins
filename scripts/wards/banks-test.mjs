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
    const paint=approach(site,scene),group=scene.children.at(-1),bank=group.children[0]
    assert.equal(bank.material,land.material)
    const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader}
    bank.material.onBeforeCompile(shader)
    assert.ok(shader.fragmentShader.includes('track=wearRG.r*clamp(1.+trace.x,0.,1.)'))
    assert.ok(attrs.wear.array.every(v=>v>=0))
    assert.deepEqual(Object.values(attrs).map(a=>a.array),original)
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
    assert.ok(contacts>0)
    if(id==='pennard')assert.ok(oldRise>.04&&newRise<.35*oldRise,'steep lip at Pennard')
    console.log(id,modest?'compact':'desktop',contacts,'matching ground contacts',
      id==='pennard'?'lip '+oldRise.toFixed(3)+' m to '+newRise.toFixed(3)+' m':'')
  }
}
