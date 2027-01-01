import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {readFile} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
import {rings} from './coursing.mjs'
import {edgeMap} from './edge-map.mjs'
import {profile,storeys,lightsFor,towerFace} from './tower.mjs'

const root=fileURLToPath(new URL('../../',import.meta.url)),og=join(root,'castles/ogmore/threejs')
const require=createRequire(join(og,'package.json')),T=require('three'),sharp=require('sharp')
const bundle=await require('esbuild').build({
  stdin:{resolveDir:join(root,'scripts/wards'),contents:"export {stonework} from './stone.js';export {bindBounce} from './bounce.js';export {surfaces} from '@og/surfaces.js';export {Frame,surface,flush,scene} from '@og/model.js'"},
  alias:{'@og':join(og,'src')},platform:'node',format:'cjs',write:false,bundle:true,external:['three'],
  plugins:[{name:'wards',setup(api){
    api.onResolve({filter:/^\.\/land\.js$/},()=>({path:join(root,'scripts/wards/level.js')}))
  }}]
})
const lib={}
new Function('module','require',bundle.outputFiles[0].text)(lib,require)
const {stonework,surfaces,bindBounce}=lib.exports
const tex={}
for(const name of ['old_stone_wall-Diffuse','old_stone_wall-nor_gl','relief-nor_gl','rock_pitted_mossy-Diffuse','white_plaster_rough_01-Diffuse'])tex[name]=new T.Texture()
const material=new T.MeshStandardMaterial({map:tex['old_stone_wall-Diffuse'],normalMap:tex['old_stone_wall-nor_gl']})
const scale=2.98
Object.assign(material,{surfaceId:0,scaleM:scale})
const scene=new T.Scene(),g=new T.BoxGeometry(),wall=new T.Mesh(g,material),floor=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial())
const {position,uv}=g.attributes,original=uv.array.slice()
scene.add(wall)
surfaces(scene,tex)
stonework({towers:[],gates:[]},[wall],tex)
function compile(m){
  const shader={...T.ShaderLib.standard,uniforms:{}}
  m.onBeforeCompile(shader)
  return shader
}
// Compile against the actual Ogmore material so changed injection points,
// extra texture lookups or mismatched normal and relief blends fail here.
const plain=compile(material),fs=plain.fragmentShader
assert.equal(plain.uniforms.grainMap.value,tex['rock_pitted_mossy-Diffuse'])
assert.equal(plain.uniforms.reliefMap.value,tex['relief-nor_gl'])
assert.equal(fs.match(/textureLod\(grainMap,/g).length,2)
assert.equal(fs.match(/texture2D\(grainMap,/g).length,5)
assert.ok(fs.indexOf('p.y+=cap*')<fs.indexOf('float rough=texture2D'))
assert.ok(fs.includes('q.y+=cap*(.88*P.x+.46*P.z)'))
assert.ok(fs.includes('q*vec2(.41,mix(.047,.37,cap))'))
assert.ok(fs.includes('vec2 keep=smoothstep(.12,.52,span+abs(wallAxis.y))'))
const broad='clamp(.342+.69*(salt-.56)+.83*(grain.g-.342),0.,1.)'
const trails='clamp(.342+.31*(salt-.56)+.63*(runnel-.342)+.18*(rough-.342),0.,1.)'
assert.ok(fs.includes('stain=mix('+broad+',stain,.12+.88*keep.y)'))
assert.ok(fs.includes('run=mix('+trails+',run,keep.y)'))
assert.ok(fs.indexOf('vec2 grain=')<fs.indexOf('stain=mix(')&&fs.indexOf('stain=mix(')<fs.indexOf('float runnel='))
assert.ok(fs.indexOf('float runnel=')<fs.indexOf('run=mix('))
// On level stone the second axis in each projection has the same
// length as the first and turns through a right angle.
assert.ok(fs.includes('p.y+=cap*(-.519*P.x+.722*P.z)'))
for(const [x,z,u,v] of [[.82,.59,-.071-.519,.098+.722],[.46,-.88,.88,.46]]){
  assert.ok(Math.abs(x*u+z*v)<1e-6)
  assert.ok(Math.abs(Math.hypot(x,z)-Math.hypot(u,v))<1e-6)
}
// A steeply foreshortened field always has a usable crossing one.
// The left face of Raglan's keep (25 degrees in XZ) is a hard case.
function spans(degrees){
  const a=degrees*Math.PI/180,x=Math.sin(a),z=-Math.cos(a)
  return [Math.abs(.59*x-.82*z),Math.abs(.88*x+.46*z)]
}
assert.ok(spans(25)[1]<.05&&spans(25)[0]>.99)
// At the town approach, Denbigh's polygonal towers almost collapse the
// second projection. The opposite projection still spans the full face.
assert.ok(spans(30)[1]<.05&&spans(30)[0]>.99)
for(let a=0;a<180;a+=.1)assert.ok(Math.max(...spans(a))>.52)
assert.equal(fs.match(/texture2D\(reliefMap,/g).length,4)
assert.equal(fs.match(/float areaMix=/g).length,1)
assert.ok(fs.includes('smoothstep(-overlap,overlap,spreading-grain.g'))
assert.ok(fs.indexOf('float pointing=')>fs.indexOf('vec3 laid=mix(wallA,wallB,areaMix)'))
assert.ok(fs.includes('iron*(1.-pointing)*(1.-wash)'))
assert.ok(fs.indexOf('float iron=')<fs.indexOf('laid=mix(laid,vec3(dot(laid,'))
for(const pair of ['leftBed,rightBed','wallA,wallB','texture2D(normalMap,stoneUV),texture2D(normalMap,patched)']){
  assert.ok(fs.includes('mix('+pair+',areaMix)'))
}
// Check the branch selected for the wall. The object-space branch comes
// first in Three's shader chunk and is not used for these tangent maps.
assert.equal(material.normalMapType,T.TangentSpaceNormalMap)
const tangent=fs.split('#elif defined( USE_NORMALMAP_TANGENTSPACE )')[1].split('#elif')[0]
assert.match(tangent,/vec3 mapN = mix\(texture2D\(normalMap,stoneUV\),texture2D\(normalMap,patched\),areaMix\)/)
assert.doesNotMatch(tangent,/vNormalMapUv/)
assert.ok(fs.includes('normalScale*(1.-.61*wash)')&&fs.includes('nearStone*(1.-wash)'))
assert.ok(fs.includes('stoneUV=vMapUv+runShift')&&fs.includes('patched=vMapUv+vec2(.406+.046*p.x,.173+.072*vMapUv.y)-runShift'))
assert.doesNotMatch(fs,/skyFace/)
// The joint follows the parallax-corrected bed. Steepen both axes
// together, before the lime and paving masks soften the stone normal.
const joints=fs.match(/float jointDetail=[\s\S]*?(?=float cavities=)/)[0]
const slopes=tangent.match(/mapN\.xy\*=1\.\+\.55\*jointDetail[^;]+;\s*/)[0]
assert.ok(fs.indexOf(joints)>fs.indexOf('float pointing=')&&fs.indexOf(joints)<fs.indexOf('#include <color_fragment>'))
assert.ok(tangent.indexOf(slopes)>tangent.indexOf('vec3 mapN = mix(')&&tangent.indexOf(slopes)<tangent.indexOf('normalScale*'))
assert.doesNotMatch(joints+slopes,/texture\w*\(|sampler|dFdx|dFdy|fwidth/)
assert.ok(joints.includes('surfaceDetail*(1.-wash)*(1.-smoothstep(.35,.89,abs(wallAxis.y)))'))
assert.ok(joints.includes('pointing*(1.-smoothstep(.38,.70,ledge.r))'))
assert.ok(joints.includes('.24*pointing-.069-.15*recess*seam'))
assert.ok(slopes.includes('max(recess,4.*pointing*(1.-pointing))'))
// Even at the steepest transition, the adjustment turns the normal
// through less than 13 degrees. Flat stone and horizontal caps stay flat.
for(let i=0;i<=64;i++)for(let j=0;j<=64;j++){
  const p=i/64,depth=p*(1-T.MathUtils.smoothstep(j/64,.38,.70))
  const gain=1+.55*Math.max(depth,4*p*(1-p))
  const maxTurn=Math.atan(Math.sqrt(gain))-Math.atan(1/Math.sqrt(gain))
  assert.ok(maxTurn>=0&&maxTurn<13*Math.PI/180)
  assert.ok(1+.24*p-.069-.15*depth>=.93&&1+.24*p-.069<=1.18)
}
const atlas=new Uint16Array(2*position.count).fill(310)
const meta={width:32,height:32,ranges:[[0,position.count,g.index.count]],ground:{x:1,y:1,width:6,bound:10}}
const maps={meta,uv:atlas,sky:new T.Texture(),sun:new T.Texture()}
const bounce=bindBounce(maps,[wall],floor)
const {uniforms,fragmentShader}=compile(material)
assert.equal(uniforms.wardSky.value,maps.sky)
assert.equal(uniforms.wardBounce.value,maps.sun)
assert.match(fragmentShader,/if\(wardMix>0[.] && wardCoord.z>.999\)[^}]*normal-nonPerturbedNormal[^}]*energy\*=[^}]*float bounce=dot\(solar\*solar,wardSun\)/)
assert.doesNotMatch(compile(floor.material).fragmentShader,/skyFace/)
// The sky tint applies to the shaded side of upright exposed masonry.
// Keep both the direct light and the solar bounce independent of it.
assert.doesNotMatch(compile(floor.material).fragmentShader,/skyShare/)
assert.ok(fragmentShader.includes('dot(nonPerturbedNormal,directionalLights[0].direction)'))
assert.ok(fragmentShader.includes('dot(wardSun,vec3(1.))*exposedWall*shadowSide*upright'))
assert.ok(fragmentShader.includes('energy*skyTint+bounce*vec3(1.05,.9,.69)'))
assert.equal(fragmentShader.match(/texture2D\(ward(?:Sky|Bounce),/g).length,2)
bounce.set(1,3)
assert.deepEqual(uniforms.wardSun.value.toArray(),[0,0,0])
bounce.set(0,1)
assert.equal(uniforms.wardMix.value,0)
assert.deepEqual(uniforms.wardSun.value.toArray(),[0,1,0])
assert.deepEqual(g.attributes.energyUV.array,atlas)
assert.deepEqual(uv.array,original)

// A mapped wall beside two small stair fronts and an overlapping panel.
// Keep each lookup on that one chart. Opposing, separated and angled
// rectangles must never carry light through to the shaded side.
for(const surfaceId of [0,12]){
  const pos=[],index=[]
  function panel(x,y,u,v,z=0,end=z){
    const i=pos.length/3
    pos.push(x,y,z,u,y,end,u,v,end,x,v,z)
    index.push(i,i+1,i+2,i,i+2,i+3)
  }
  panel(0,0,1,2)
  panel(1,0,1.25,1.5)
  panel(1.25,0,1.5,1)
  panel(.25,.5,.5,1,.018)
  panel(.5,.5,.25,1,.005) // opposite face
  panel(.25,.5,.5,1,.04) // behind a gap
  panel(.25,.5,.5,1,0,.02) // different angle
  panel(1.52,0,1.75,1) // detached
  panel(1,1.5,1.25,2.25) // only partly against the mapped wall
  const g=new T.BufferGeometry(),m=new T.MeshStandardMaterial(),count=pos.length/3
  g.setIndex(index)
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.computeVertexNormals()
  m.surfaceId=surfaceId
  const src=new Uint16Array(2*count)
  src.set([1000,2000,3000,2000,3000,4000,1000,4000])
  const before=src.slice(),expected=src.slice(),ranges=[[surfaceId,count,index.length]]
  const land=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial())
  assert.ok(bindBounce({...maps,meta:{...meta,ranges},uv:src},[new T.Mesh(g,m)],land))
  if(surfaceId===0){
    expected.set([3000,2000,3000,2000,3000,3500,3000,3500],8)
    expected.set([3000,2000,3000,2000,3000,3000,3000,3000],16)
    expected.set([1500,2500,2000,2500,2000,3000,1500,3000],24)
  }
  assert.deepEqual(g.attributes.energyUV.array,expected)
  assert.deepEqual(src,before)
  assert.deepEqual(g.attributes.position.array,new Float32Array(pos))
  assert.deepEqual(Array.from(g.index.array),index)
}

// Flint gallery above the arrow slits. A course begins at a different
// angle above the lintel. The facing vault wall and the sunlit outer
// wall are controls, as are an offset or a non-touching reference chart.
for(const [id,detail] of [['flint',true],['flint',false],['harlech',true]]){
  const pos=[],index=[]
  function band(r,angle,base,height,outward=false){
    const i=pos.length/3,point=(a,h)=>[33+r*Math.cos(a),h,36-r*Math.sin(a)]
    const mid=angle*Math.PI/180,half=(outward?-1:1)*Math.PI/60
    pos.push(...point(mid+half,base),...point(mid-half,base),
      ...point(mid-half,base+height),...point(mid+half,base+height))
    index.push(i,i+1,i+2,i,i+2,i+3)
  }
  band(7.92,0,2.62,1.68)
  band(7.92,2.5,2.22,.4)
  band(7.92,2.5,2.22,.4,true)
  band(11.22,2.5,2.22,.4,true)
  band(7.92,8,2.22,.4)
  band(7.92,-2.5,2.18,.4)
  const g=new T.BufferGeometry(),count=pos.length/3,m=new T.MeshStandardMaterial()
  m.surfaceId=0
  g.setIndex(index)
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.computeVertexNormals()
  if(detail)g.setAttribute('edgeUnits',new T.BufferAttribute(new Uint16Array(count*4),4))
  const src=new Uint16Array(2*count)
  src.set([1000,2000,3000,2000,3000,4000,1000,4000])
  const before=src.slice(),ranges=[[0,count,index.length]]
  const land=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial())
  assert.ok(bindBounce({...maps,meta:{...meta,id,ranges},uv:src},[new T.Mesh(g,m)],land))
  const mapped=g.attributes.energyUV.array
  assert.deepEqual(before,src)
  if(id!=='flint'||!detail){assert.deepEqual(mapped,src);continue}
  assert.deepEqual(mapped.slice(0,8),src.slice(0,8))
  assert.deepEqual(mapped.slice(16),src.slice(16))
  assert.equal(mapped[8],1000)
  assert.ok(mapped[10]>2000&&mapped[10]<3000)
  assert.deepEqual([...mapped.slice(8,16)],[1000,2000,mapped[10],2000,mapped[10],2000,1000,2000])
}

// A curtain socket is narrower than a slot. An unrelated block of the
// same size elsewhere, an incomplete box and a lightweight view are controls.
for(const [lite,width=.149,depth=.055,broken=false] of [
  [false],[true],[false,.148],[false,.149,.053],[false,.149,.055,true]
]){
  const {Frame,surface,flush,scene}=lib.exports,frame=new Frame(0,0)
  const m=surface(null,1,0x161412)
  frame.box(m,1.725,-.52,3.71,width,depth,.128)
  frame.box(m,2.65,-.52,3.71,.149,.055,.128)
  flush()
  const mesh=scene.children.at(-1),g=mesh.geometry,p=g.attributes.position
  m.surfaceId=8
  if(broken)p.setY(13,p.getY(13)+.02)
  const before=p.array.slice(),uv=g.attributes.uv.array.slice(),index=g.index.array.slice()
  stonework({walls:[[0,0,3.45,0,5,1]]},[mesh],tex,lite)
  const mouth=g.attributes.socketUV,enabled=!lite&&width===.149&&depth===.055&&!broken
  assert.deepEqual(g.attributes.uv.array,uv)
  assert.deepEqual(g.index.array,index)
  if(!enabled){assert.deepEqual(p.array,before);assert.equal(mouth,undefined);continue}
  for(let i=0;i<p.count;i++){
    assert.equal(p.getX(i),before[3*i])
    assert.equal(p.getY(i),before[3*i+1])
    assert.ok(Math.abs(p.getZ(i)-before[3*i+2]+(i<24?.046:0))<.00001)
  }
  assert.deepEqual([...mouth.array.slice(0,8)],[1,1,2,1,2,2,1,2])
  assert.ok(mouth.array.slice(8).every(v=>v===0))
  const shader=compile(m)
  assert.equal(shader.uniforms.socketRock.value,tex['old_stone_wall-Diffuse'])
  assert.equal(shader.fragmentShader.match(/texture2D\(socketRock,/g).length,1)
  assert.match(shader.vertexShader,/attribute vec2 socketUV/)
  assert.match(shader.fragmentShader,/max\(abs\(aperture.zw\),vec2\(\.001\)\)/)
}

// A continuous low curtain turns either way. Only the six copies
// per tip may move, and only if both complete adjoining boxes are present.
const curtains=[['harlech',4.8,.61],['kenfig',4.5,.625],['dinefwr',3.2,.56],
  ['dinefwr',7.6,.9,false],['tenby',4.8,.61,false]]
for(const [id,height,radius,enabled=true] of curtains)for(const [lite,turn=1,gap=0,step=0,broken=false] of [
  [false],[false,-1],[false,1,.1],[false,1,0,.2],[false,1,0,0,true],[true]
]){
  const walls=[[-3,0,0,0,height,2*radius],[gap,0,2.4+gap,turn*1.8,height+step,2*radius]],pos=[],index=[]
  for(const [x,z,u,v,top,d] of walls){
    const l=Math.hypot(u-x,v-z),dx=(u-x)/l,dz=(v-z)/l,box=[]
    for(const y of [-2.4,top])for(const [a,b] of [[-.06,d/2],[l+.06,d/2],[l+.06,-d/2],[-.06,-d/2]]){
      box.push([x+a*dx+b*dz,y,-z-a*dz+b*dx])
    }
    for(const face of [[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[3,2,1,0],[4,5,6,7]]){
      const i=pos.length/3
      for(const k of face)pos.push(...box[k])
      index.push(i,i+1,i+2,i,i+2,i+3)
    }
  }
  if(broken)pos[3]+=.01
  const g=new T.BufferGeometry(),p=new T.Float32BufferAttribute(pos,3),original=p.array.slice()
  g.setAttribute('position',p);g.setAttribute('uv',new T.BufferAttribute(new Float32Array(p.count*2),2))
  g.setIndex(index);g.computeVertexNormals()
  const m=Object.assign(new T.MeshStandardMaterial(),{surfaceId:0,scaleM:scale})
  stonework({id,walls,towers:[],gates:[]},[new T.Mesh(g,m)],tex,lite)
  let changed=0
  for(let i=0;i<p.count;i++){
    assert.equal(p.getY(i),original[3*i+1])
    if(p.getX(i)===original[3*i]&&p.getZ(i)===original[3*i+2])continue
    assert.equal(p.getX(i),Math.fround(radius/3))
    assert.equal(p.getZ(i),Math.fround(turn*radius))
    changed++
  }
  assert.equal(changed,enabled&&!lite&&!gap&&!step&&!broken?12:0)
}

// One Flint drum facet crosses the atan2 seam. Two narrower facets
// rest on it. Covering the full rim suppresses its artificial bevel,
// while opening a slit above it leaves the sill and lid bevel intact.
for(const [gap,lite,id,r=11.22] of [[0,false,'flint'],[.5,false,'flint'],[0,true,'flint'],
  [0,false,'tenby'],[0,false,'flint',-9.19],[.5,false,'flint',-7.92],[0,false,'flint',7.92]]){
  const pos=[],index=[]
  // Reverse the winding for inner shells. The stepped vault has the
  // same radius as the gallery but faces outwards and stays untouched.
  const at=(a,h,d=Math.abs(r))=>[33+d*Math.cos(a*Math.PI/180),h,36-Math.sign(r)*d*Math.sin(a*Math.PI/180)]
  function band(a,b,lo,hi){
    const i=pos.length/3
    const back=Math.abs(r)-Math.sign(r)
    for(const pt of [at(a,lo),at(b,lo),at(b,hi),at(a,hi),
      at(b,lo),at(a,lo),at(a,lo,back),at(a,hi),at(b,hi),at(a,hi,back)])pos.push(...pt)
    index.push(i,i+1,i+2,i,i+2,i+3,i+4,i+5,i+6,i+7,i+8,i+9)
  }
  band(177,183,0,2)
  band(177,180-gap,2,4)
  band(-180+gap,-177,2,4)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.BufferAttribute(new Float32Array(60),2))
  g.setIndex(index);g.computeVertexNormals()
  const m=new T.MeshStandardMaterial(),model=[new T.Mesh(g,m)]
  Object.assign(m,{surfaceId:0,scaleM:scale})
  const arrises=edgeMap(model)
  stonework({id,arrises,towers:[],gates:[]},model,tex,lite)
  const {uv,edgeUnits:e}=g.attributes
  const mapped=!lite&&id==='flint'&&r!==7.92
  if(!mapped)assert.equal(uv.getX(1),0)
  else{
    const turns=Math.round(Math.abs(r)*2*Math.PI/scale)
    assert.equal(uv.getX(0),uv.getX(3));assert.equal(uv.getX(1),uv.getX(2))
    assert.ok(Math.abs(uv.getX(1)-uv.getX(0)-turns/60)<.00001)
    assert.ok(Math.abs(uv.getX(1)-uv.getX(21)-(gap||r<0?turns:0))<.00001)
  }
  if(lite){assert.equal(e,undefined);continue}
  assert.equal(e.getZ(2),gap||!mapped?0:65535)
  assert.equal(e.getX(7),e.getZ(2))
  assert.equal(e.getX(0),0)
  assert.equal(e.getZ(12),0)
}

// Denbigh's gatehouse inlays. Include both faces of every lime solid
// so the back, projecting details and two porches remain controls.
const denbigh=(await import('../../castles/denbigh/scene.mjs')).default
for(const [id,lite] of [['denbigh',false],['denbigh',true],['flint',false]]){
  const pos=[],index=[],front=[]
  for(const [poly,low,high,kind] of denbigh.solids){
    if(kind!=='lime')continue
    for(const j of [0,2]){
      const i=pos.length/3
      const [x,y]=poly[j],[u,v]=poly[j+1]
      pos.push(x,low,-y,u,low,-v,u,high,-v,x,high,-y)
      index.push(i,i+1,i+2,i,i+2,i+3)
      if(j===2&&Math.abs(high-low-.53)<.006&&!lite&&id==='denbigh')front.push(i)
    }
  }
  const g=new T.BufferGeometry(),m=new T.MeshStandardMaterial()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(pos.map(()=>1),3))
  g.setAttribute('uv',new T.BufferAttribute(new Float32Array(pos.length*2/3),2))
  g.setIndex(index);g.computeVertexNormals()
  Object.assign(m,{surfaceId:1,scaleM:1.4})
  stonework({id},[new T.Mesh(g,m)],tex,lite)
  const {color,uv}=g.attributes
  assert.equal(front.length,id==='denbigh'&&!lite?108:0)
  if(front.length){
    assert.equal(front.filter(i=>color.getX(i)>1.6).length,42)
    assert.equal(front.filter(i=>color.getX(i)<1.6).length,66)
  }
  for(let i=0;i<color.count;i++){
    const treated=front.includes(i-i%4)
    assert.equal(uv.getX(i)!==0,treated)
    assert.equal(color.getX(i)>1,treated)
    if(treated)assert.ok(color.getZ(i)>color.getY(i)&&color.getY(i)>color.getX(i))
    else assert.equal(color.getY(i)+color.getZ(i),2)
  }
}

// The two stair cheeks at Bere share their material with outcrops and
// well furniture. Follow one cap across the corner and leave the rest.
const bere=(await import('../../castles/castell-y-bere/scene.mjs')).default
const caps=bere.solids.filter(([,lo,hi,k])=>k==='rock'&&Math.abs(hi-lo-.1)<.001)
assert.equal(caps.length,40)
for(const [id,lite] of [['castell-y-bere',false],['castell-y-bere',true],['tenby',false]]){
  const [[[x,y],[u,v],,[a,b]],lo,hi]=caps[0]
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([
    x,hi,-y,u,hi,-v,a,hi,-b,    x,hi,-y,x,lo,-y,u,lo,-v,
    x,hi,-y,x,lo,-y,a,lo,-b,    x+20,hi,-y,u+20,hi,-v,a+20,hi,-b
  ],3))
  g.computeVertexNormals()
  const map=tex['rock_pitted_mossy-Diffuse'],m=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.006})
  m.surfaceId=20
  stonework({...bere,id},[new T.Mesh(g,m)],tex,lite)
  const {vertexShader,fragmentShader}=compile(m)
  if(lite||id==='tenby'){
    assert.ok(!g.attributes.capUnits&&!fragmentShader.includes('coping'))
    continue
  }
  assert.deepEqual([...g.attributes.capUnits.array],[
    -109,-87,109,-87,-109,87,   -109,25,-109,-25,109,-25,
    -87,25,-87,-25,87,-25,      0,0,0,0,0,0])
  assert.ok(vertexShader.includes('coping=.002*vec4(capUnits,abs(capUnits))'))
  assert.ok(fragmentShader.includes('if(coping.z>.01)'))
  assert.doesNotMatch(fragmentShader,/texture\w*\(/)
}

// Share the bump lookup only when its source and UV transform are
// identical to the stone colour's. Keep the four existing reads.
for(const [id,lite,other] of [[12,false,false],[13,false,false],[12,true,false],[12,false,true],[20,false,false]]){
  const map=tex['rock_pitted_mossy-Diffuse'],bumpMap=other?new T.Texture():map
  const m=new T.MeshStandardMaterial({map,bumpMap,bumpScale:.006})
  m.surfaceId=id
  stonework({},[new T.Mesh(g,m)],tex,lite)
  const {fragmentShader:cut}=compile(m)
  if(lite||other||id===20){
    assert.equal(cut,T.ShaderLib.standard.fragmentShader)
    assert.equal(m.polygonOffset,false)
    continue
  }
  assert.equal(m.polygonOffset,id===12)
  assert.equal(m.polygonOffsetUnits,id===12?-1:0)
  assert.equal(m.polygonOffsetFactor,0)
  assert.equal(cut.match(/texture(?:2D|Lod)\(\s*(?:bumpMap|map),/g).length,4)
  assert.ok(cut.includes('dHdxy_fwd(float centre)')&&cut.includes('float Hll = bumpScale * centre;'))
  assert.ok(cut.includes('dHdxy_fwd(pits.r)*.44/max(vec2(.003)'))
  assert.equal(m.bumpScale,.006)
  assert.equal(m.map,m.bumpMap)
}

// Three complete texture periods along each type of drainage course.
// Face, top and underside join. The separate battlement ends advance
// from bay to bay. Leave unrelated profiles and the lite path untouched.
for(const [surfaceId,scaleM,h,d] of [[12,1.7,.113,.21],[13,1.36,.174,.18]])for(const lite of [false,true]){
  const pos=[],uv=[],index=[],length=scaleM*3
  function bed(y,z,dy,dz,l=length){
    const i=pos.length/3
    for(const [x,t] of [[0,0],[l,0],[l,1],[0,1]]){
      pos.push(x,y+t*dy,z+t*dz)
      uv.push(x/scaleM,(dy?y+t*dy:Math.sign(dz)*z+t*Math.abs(dz))/scaleM)
    }
    index.push(i,i+1,i+2,i,i+2,i+3)
  }
  bed(2,1,h,0);bed(2+h,1,0,-d);bed(2,1-d,0,d)
  bed(2,1,h,0,scaleM);bed(2,1,h+.01,0)
  const ends=surfaceId===12?[[.586,.78],[.607,.076]]:[[.682,.144]]
  for(const [w,rise] of ends)bed(2,1,rise,0,w+.001)
  const first=pos.length/3
  for(const [w,rise] of ends)for(const z of [1,3])bed(2,z,rise,0,w)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(index);g.computeVertexNormals()
  const map=tex['rock_pitted_mossy-Diffuse'],m=new T.MeshStandardMaterial({map,bumpMap:map})
  const attr=g.attributes.uv,original=attr.array.slice()
  stonework({},[new T.Mesh(g,Object.assign(m,{surfaceId,scaleM}))],tex,lite)
  if(lite){
    assert.deepEqual(attr.array,original)
    continue
  }
  assert.deepEqual(attr.array.slice(24,2*first),original.slice(24,2*first))
  for(let i=first;i<attr.count;i+=8){
    assert.ok(Math.abs(attr.getX(i+4)-attr.getX(i)-.62)<1e-6)
    for(let j=i;j<i+8;j++){
      assert.equal(attr.getY(j),original[j*2+1])
      assert.ok(Math.abs(attr.getX(j)-original[j*2]-(j<i+4?.31:.93))<1e-6)
    }
  }
  const span=(i,j)=>Math.hypot(attr.getX(i)-attr.getX(j),attr.getY(i)-attr.getY(j))
  assert.ok(span(3,4)<1e-6&&span(2,5)<1e-6&&span(0,11)<1e-6&&span(1,10)<1e-6)
  assert.ok(Math.abs(span(0,1)-3)<1e-6&&Math.abs(span(4,7)*scaleM-d)<1e-6)
  assert.ok(Math.abs(attr.getY(1)-attr.getY(0))>.7)
}

// A square tower with two windows above one broad strip. Use the actual
// builder for the bevels, reveals, opposite skin and the opening above.
// Only the outside face below the row should pick up the drip pattern.
for(const [arrowTowers,lite,w] of [[false,false,9],[true,false,9],[false,true,9],[false,false,874]]){
  const d=8,h=7.77,site={arrowTowers,towers:[['square',0,0,w,d,h]],gates:[]}
  const {levels,ratio}=storeys(w,d,0,h)
  const [a,b]=profile('square',w,d),lights=lightsFor(0,w,w,h,levels)
  if(arrowTowers)for(const l of lights){l.r=.08;l.h=.95}
  const pos=[],uv=[],index=[]
  towerFace(a,b,a.map(v=>v*ratio),b.map(v=>v*ratio),1.32,h-.31,lights,(points,tone,texels)=>{
    const i=pos.length/3
    for(const [x,y,z] of points)pos.push(x,z,-y)
    for(const [s,t] of texels||points)uv.push(s/scale,t/scale)
    index.push(i,i+1,i+2,i,i+2,i+3)
  })
  const g=new T.BufferGeometry(),m=material.clone(),scene=new T.Scene()
  Object.assign(m,{surfaceId:0,scaleM:scale})
  g.setIndex(index)
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  const count=pos.length/3
  site.arrises={count,data:gzipSync(Buffer.alloc(count*8,255)).toString('base64')}
  scene.add(new T.Mesh(g,m))
  surfaces(scene,tex)
  stonework(site,scene.children,tex,lite)
  const parts=g.attributes.sillUnits,shader=compile(m)
  assert.deepEqual(g.attributes.position.array,new Float32Array(pos))
  assert.deepEqual(Array.from(g.index.array),index)
  // A synthetic row of 257 openings would overflow the count byte.
  if(lite||lights[0].n>255){
    assert.equal(parts,undefined)
    assert.ok(!shader.vertexShader.includes('sillUnits')&&!shader.fragmentShader.includes('float trail='))
    continue
  }
  assert.equal(parts.array.byteLength,count*4)
  assert.deepEqual(m.defaultAttributeValues.sillUnits,[0,0,0,0])
  assert.ok(parts.array.slice(16).every(v=>v===0))
  for(let i=0;i<4;i++){
    assert.equal(parts.getX(i),i===1||i===2?2:0)
    assert.equal(parts.getY(i),i<2?Math.round((pos[7]-pos[1])*64):0)
    assert.equal(parts.getZ(i),4.5*32)
    assert.equal(parts.getW(i),Math.round((arrowTowers?.31:.48)*256))
  }
  assert.ok(shader.fragmentShader.includes('inside*trail*'))
  assert.equal(shader.fragmentShader.match(/texture\w*\(/g).length,fs.match(/texture\w*\(/g).length)
}

// Match the exterior of each rotated end, leaving the perpendicular
// eaves, an inner return and a shorter wall on the same plane alone.
const chambers=(await import('../../castles/dolwyddelan/scene.mjs')).default
for(const [x,y,w,d,z,,degrees] of chambers.roofs){
  const c=Math.cos(degrees*Math.PI/180),s=Math.sin(degrees*Math.PI/180),half=w/2+.47
  const pos=[],uv=[],index=[]
  function panel(u,v,a,b,top=z){
    const i=pos.length/3
    for(const [l,t,h] of [[u,v,-.3],[a,b,-.3],[a,b,top],[u,v,top]]){
      pos.push(x+c*l-s*t,h,-y-s*l-c*t)
      uv.push(0,h/scale)
    }
    index.push(i,i+1,i+2,i,i+2,i+3)
  }
  panel(half,-d/2,half,d/2)
  panel(-half,d/2,-half,-d/2)
  panel(-half,-d/2,half,-d/2)
  panel(half-.65,-d/2,half-.65,d/2)
  panel(half,-d/2,half,d/2,z-1)
  const g=new T.BufferGeometry(),m=new T.MeshStandardMaterial()
  Object.assign(m,{surfaceId:0,scaleM:scale})
  g.setIndex(index)
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.computeVertexNormals()
  stonework({...chambers,id:'dolwyddelan'},[new T.Mesh(g,m)],{},true)
  const exposure=g.attributes.exposureM
  for(let i=0;i<8;i++)assert.equal(exposure.getX(i),10)
  for(const i of [10,14,18])assert.equal(exposure.getX(i),0)
  for(let i=0;i<exposure.count;i++)assert.equal(exposure.getY(i),g.attributes.position.getY(i))
}

// A rotated curtain, the same cap with the wrong depth, a narrow wall
// and triangles on and off the Harlech pier. Only the occupied width
// between the parapet and the low rear curb should carry the tread.
for(const lite of [true,false]){
  const site={id:'harlech',walls:[[0,0,0,6,5.5,2,3],[4,0,4,6,8.5,1]],towers:[],gates:[]}
  const pos=[],index=[]
  for(const [x,r] of [[0,1],[0,.95],[4,.5]]){
    const i=pos.length/3
    pos.push(x+r,8.5,.06,x+r,8.5,-6.06,x-r,8.5,-6.06,x-r,8.5,.06)
    index.push(i,i+1,i+2,i,i+2,i+3)
  }
  for(const x of [40,54]){
    const i=pos.length/3
    pos.push(x,0,1.65,x+1,0,0,x,0,-1.65)
    index.push(i,i+1,i+2)
  }
  const g=new T.BufferGeometry(),m=material.clone(),scene=new T.Scene(),count=pos.length/3
  Object.assign(m,{surfaceId:0,scaleM:scale})
  g.setIndex(index)
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.BufferAttribute(new Float32Array(2*count),2))
  g.computeVertexNormals()
  scene.add(new T.Mesh(g,m))
  surfaces(scene,tex)
  stonework(site,scene.children,tex,lite)
  const {exposureM:e}=g.attributes,walk=compile(m).fragmentShader
  assert.equal(walk.includes('float jointDetail='),!lite)
  assert.equal(walk.includes(slopes),!lite)
  assert.deepEqual(g.attributes.position.array,new Float32Array(pos))
  assert.deepEqual(Array.from(g.index.array),index)
  for(let i=0;i<count;i++){
    assert.equal(e.getY(i),pos[3*i+1])
    if(lite||i>=4&&(i<12||i>=15))assert.equal(e.getX(i),10)
  }
  if(lite){
    assert.equal(walk,fs.replace(joints,'').replace(slopes,'').replace(broad,'.342+.23*(salt-.56)').replace(trails,'.342+.14*(salt-.56)+.24*(rough-.342)'))
    continue
  }
  const across=d=>e.getX(0)+(e.getX(3)-e.getX(0))*d/2
  assert.ok(Math.abs(across(.55)-255)<.00002&&Math.abs(across(2-.205)-257)<.00002)
  assert.deepEqual([12,13,14].map(i=>e.getX(i)),[257,256,255])
  assert.ok(walk.includes('float path=cap*step(240.,masonryHeight.x)'))
  assert.ok(walk.includes('stoneUV*=walkScale')&&walk.includes('patched*=walkScale'))
  assert.ok(walk.indexOf('patched*=walkScale')<walk.indexOf('vec3 leftBed='))
  assert.ok(walk.includes('ray*=walkScale*')&&walk.includes('normalScale*(1.-.61*wash)*(1.-'))
  assert.ok(walk.includes('(1.-path)*washStrength')&&walk.includes('roughnessFactor-.13*tread'))
  assert.equal(walk.match(/texture\w*\(/g).length,fs.match(/texture\w*\(/g).length)
}

// A rotated flight and flush landing, a separate shelf, an adjacent
// timber block and a second landing at a different height.
for(const lite of [false,true]){
  const pos=[],index=[],solids=[]
  for(const [x,top,run=.3,mat] of [[0,.19],[.3,.38],[.6,.38,1],[2,.57],[2.3,.76,.3,'wood'],[-1,.14,1]]){
    const poly=[[x,-1],[x+run,-1],[x+run,1],[x,1]].map(([u,v])=>[.6*u-.8*v,.8*u+.6*v])
    solids.push([poly,-1,top,mat])
    if(mat==='wood')continue
    for(const j of [0,1,2,0,2,3]){
      const [x,y]=poly[j]
      index.push(pos.length/3)
      pos.push(x,top,-y)
    }
  }
  const g=new T.BufferGeometry(),m=material.clone(),scene=new T.Scene()
  Object.assign(m,{surfaceId:0,scaleM:scale})
  g.setIndex(index)
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.BufferAttribute(new Float32Array(index.length*2),2))
  g.computeVertexNormals()
  const arrises={count:index.length,data:gzipSync(Buffer.alloc(index.length*8,255)).toString('base64')}
  scene.add(new T.Mesh(g,m))
  surfaces(scene,tex)
  stonework({solids,towers:[],arrises},scene.children,tex,lite)
  const steps=compile(m).fragmentShader
  assert.equal(steps.includes('stain=mix(.342+.23*(salt-.56),stain,.12+.88*keep.y)'),lite)
  assert.equal(steps.includes('run=mix(.342+.14*(salt-.56)+.24*(rough-.342),run,keep.y)'),lite)
  assert.equal(steps.includes('float stairs=step(264.,masonryHeight.x)'),!lite)
  assert.equal(steps.includes('(.25+.46*stairs*tread)*bend'),!lite)
  assert.equal(steps.match(/texture\w*\(/g).length,fs.match(/texture\w*\(/g).length)
  const e=g.attributes.exposureM,sides=[271,271,273,271,273,273]
  for(let i=0;i<index.length;i++){
    assert.equal(e.getX(i),lite||i>=18?10:sides[i%6])
    assert.equal(e.getY(i),Math.fround(pos[3*i+1]))
  }
}

// A bilinear colour derivative is affine within each mip cell. Its
// maximum norm is bounded by the four corners, including wrap seams.
// Compare the two shifts with the original UV gradient in repeats/metre.
const routes=JSON.parse(await readFile(join(root,'scripts/wards/routes.json')))
let limit=1/(scale*Math.SQRT2) // plan + course height on oblique reveals
for(const id of Object.keys(routes)){
  const site=(await import(new URL('../../castles/'+id+'/scene.mjs',import.meta.url))).default
  for(const e of rings(site,scale))limit=Math.min(limit,e.frequency)
}
const large=await sharp(join(og,'assets/rock_pitted_mossy-Diffuse.jpg')).resize({width:2048,withoutEnlargement:true}).jpeg({quality:91,chromaSubsampling:'4:4:4'}).toBuffer()
const compact=await sharp(large).resize({width:1024,withoutEnlargement:true}).jpeg({quality:88,chromaSubsampling:'4:4:4'}).toBuffer()
const linear=Array.from({length:256},(_,i)=>T.ColorManagement.colorSpaceToWorking(new T.Color(i/255,0,0),T.SRGBColorSpace).r)
const n=32
assert.ok(fs.includes('courseHeight=2.98*vMapUv.y')&&fs.includes('textureSize(grainMap,0).x>1024?6.:5.'))
assert.ok(fs.includes('spreading-grain.g+.125*(rightBed.r-leftBed.r)+.17*(salt-.56)+.05*(rough-.342)'))
assert.ok(fs.includes('vec2(.058*P.x+.026*P.z-.021*courseHeight,.054*P.z-.022*P.x+.071*courseHeight)'))
assert.ok(fs.includes('runShift=(grain-vec2(.56,.342))*vec2(.20,.12)'))
for(const data of [large,compact]){
  const {data:pixels,info:{width,height}}=await sharp(data).flip().raw().toBuffer({resolveWithObject:true})
  assert.ok(width===height&&[1024,2048].includes(width))
  const k=width/n,r=new Float64Array(n*n),g=new Float64Array(n*n)
  for(let y=0;y<width;y++)for(let x=0;x<width;x++){
    const i=Math.floor(y/k)*n+Math.floor(x/k),j=3*(y*width+x)
    r[i]+=linear[pixels[j]]/(k*k)
    g[i]+=linear[pixels[j+1]]/(k*k)
  }
  const mean=a=>a.reduce((v,s)=>v+s)/a.length
  assert.ok(Math.abs(.17*(mean(r)-.56)+.05*(mean(g)-.342))<.001)
  let peak=0
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)for(const i of [0,1])for(const j of [0,1]){
    function slope(a,shift){
      const at=(u,v)=>a[((y+v)%n)*n+(x+u)%n]
      const u=n*shift*(at(1,j)-at(0,j)),v=n*shift*(at(i,1)-at(i,0))
      return [.058*u-.022*v,.026*u+.054*v,-.021*u+.071*v]
    }
    const [a,b,c]=slope(r,.20),d=slope(g,.12)
    peak=Math.max(peak,Math.hypot(a,b,c,...d),Math.hypot(.046*.82-a,.046*.59-b,c,...d))
  }
  assert.ok(peak<limit*.9)
  console.log(data===large?'Desktop':'Compact','stone shift',peak.toFixed(3),'below',limit.toFixed(3),'repeats/m')
}
