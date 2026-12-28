import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {cookfire} from './cookfire.js'
import {stir,cooking} from './cook-motion.mjs'
import {cast} from './cast.mjs'

const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T=require('three')
const tex={'medieval_wood-Diffuse':new T.Texture(),'medieval_wood-nor_gl':new T.Texture()}
const ground=(x,z)=>.037*x-.046*z
const down=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,2)
const recipes=new Set()
let full=0,compact=0,shaft=0,checks=0

function sample(actor,t){
  actor.update(t)
  const broth=actor.root.getObjectByName('Simmering broth')
  const {position,normal}=broth.geometry.attributes
  const fume=actor.root.getObjectByName('Flame and steam')
  const ember=actor.root.getObjectByName('Banked coals')
  return {
    yaw:broth.rotation.y,positions:position.array.slice(),normals:normal.array.slice(),
    glow:ember.material.color.toArray(),clock:fume?.material.uniforms.elapsed.value
  }
}

function footprint(root,site,lite){
  const point=new T.Vector3()
  let triangles=0
  root.updateMatrixWorld(true)
  for(const o of root.children){
    const {geometry:g}=o
    const p=g.attributes.position
    assert(g.index.array.every(i=>i>=0&&i<p.count))
    for(const {array} of Object.values(g.attributes))assert(array.every(Number.isFinite),site+' finite')
    triangles+=g.index.count/3
    if(o.material.isShaderMaterial){
      // Particle positions are unit corners and a particle index in
      // shader space, with a separate object-space culling envelope.
      assert(!lite&&o.material.transparent&&!o.material.depthWrite)
      assert(g.boundingBox.min.z>=-.43&&g.boundingBox.max.x<=.27)
      continue
    }
    for(let i=0;i<p.count;i++){
      const {x,y,z}=point.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld)
      assert(x>=-1.04&&x<=.27&&z>=-.43&&z<=1.04,site+' kitchen footprint')
      assert(y<=.791,site+' moving hands')
      if(o.name==='Split billets')continue
      const r=Math.hypot(x+.16,z)
      assert(r<.385,site+' fire radius')
      if(o.name==='Simmering broth'){
        assert(r<.243&&y<.781,site+' broth inside pot')
      }
      if(o.name==='Cast cauldron'&&y>.587)assert(r>.184,site+' ladle path')
    }
  }
  assert(root.children.length<=(lite?5:6),site+' draws')
  assert(triangles<(lite?6200:20000),site+' triangles')
  if(lite)compact=Math.max(compact,triangles)
  else full=Math.max(full,triangles)
}

function heights(root,site){
  const from=(x,z,mesh)=>{
    down.ray.origin.set(x,1,z)
    return down.intersectObject(root.getObjectByName(mesh),false)[0]?.point.y
  }
  for(let i=0;i<3;i++){
    const a=i*2*Math.PI/3-Math.PI/2
    const at=(r,name)=>from(-.16+r*Math.cos(a),r*Math.sin(a),name)
    const support=at(.286,'Hearth stones')
    assert(support>.055&&support<.21,site+' footing')
    assert(Math.abs(at(.251,'Cast cauldron')-.79)<.002,site+' rim')
    const top=at(.046,'Simmering broth')
    assert(top>.75&&top<.781,site+' contents')
  }
}

// In hearth coordinates the cook stands 56 cm behind the centre and
// the bowl of the spoon is offset by the common 16 cm to the left.
// Sample the shaft along its submerged length and through the lip.
for(let i=0;i<560;i++){
  const time=i*.025,bowl=stir(time)
  assert(bowl.y>.62&&Math.hypot(bowl.x,bowl.z)<.15)
  for(const cut of [0,.5,1]){
    const {left:[x,y,z]}=cooking({cook:{dy:0},cut,fringe:.5},time,time)
    for(let j=0;j<=10;j++){
      const q=j/10,h=(1-q)*bowl.y+q*y
      if(h>.824)continue
      const radius=Math.hypot((1-q)*bowl.x+q*(x+.16),(1-q)*bowl.z+q*(z-.56))
      assert(radius+.023<.231,'ladle near the wall of the pot')
      shaft=Math.max(shaft,radius)
    }
  }
}

for(const [site,entries] of Object.entries(cast)){
  const lines=entries.slice(4),i=lines.findIndex(([s])=>s==='kitchen:cook')
  if(i<0)continue
  let seed=2166136261
  for(const c of site+'/'+lines[i][0]+'/'+i)seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0
  for(const lite of [false,true]){
    const actor=cookfire(T,{site,seed,lite,tex,ground,colour:entries[1]})
    assert.equal(actor.root.name,'Cookfire')
    const start=sample(actor,0)
    footprint(actor.root,site,lite)
    heights(actor.root,site)
    const next=sample(actor,4.123)
    if(lite)assert.deepEqual(start,next)
    else{
      const c=actor.root.getObjectByName('Simmering broth').geometry.attributes.color
      recipes.add([c.getX(0),c.getY(0),c.getZ(0)].join(','))
      assert.notEqual(start.yaw,next.yaw)
      assert.notDeepEqual(start.positions,next.positions)
      assert.notDeepEqual(start.normals,next.normals)
      assert.notDeepEqual(start.glow,next.glow)
      assert.equal(next.clock,4.123)
    }
    assert.deepEqual(next,sample(actor,4.123))
    actor.update(13.91)
    assert.deepEqual(start,sample(actor,0))
    checks++
  }
}
assert.equal(recipes.size,7)
assert.equal(checks,14)
console.log({checks,recipes:recipes.size,full,compact,shaftRadiusMm:Math.round(shaft*1000)})
