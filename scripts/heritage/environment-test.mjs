import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { routes } from './tour/routes.mjs'
import { margin } from './margin.mjs'
import { heightAt, planting } from './groves.mjs'
import { horizon, outlyingGroves } from './horizon.mjs'
import { tracks } from './tracks.mjs'
import { checkScene } from './model.mjs'

// Diagonal courses have opposing slopes. Keep the roots on the same
// triangles as the viewer, including near the edge of each square.
const terrain = {step:1,size:101,heights:Array.from({length:101*101},(_,i)=>i%2 ? .4 : 0)}
assert.ok(Math.abs(heightAt(terrain,.25,-.25)-.2)<1e-8)
assert.ok(Math.abs(heightAt(terrain,.75,-.5)-.3)<1e-8)
assert.equal(heightAt(terrain,51,0),-Infinity)
const groves = [[0,0,43,7],[14,0,30,8],[-21,5,27,7],[0,0,29,5]]
const views = [{eye:[-50,-7,2],look:[50,-7,2]}]
const parts = [
  {material:'water',at:[22,0,0],size:[21,90,2],phase:'past'},
  {material:'stone',at:[-19,0,0],size:[8,50,16],phase:'present'},
  {material:'path',at:[0,8,0],size:[100,4,1],rotate:45},
]
const trees = planting(terrain,groves,views,parts,false)
const phone = planting(terrain,groves,views,parts,true)
assert(trees.length>15 && phone.length>10)
assert.deepEqual(planting(terrain,groves,views,parts,false),trees)
const mobileSeeds = new Set(phone.map(r=>r[4]))
assert.deepEqual(trees.filter(r=>mobileSeeds.has(r[4])),phone)
for (const [i,[x,y,z,h]] of trees.entries()) {
  assert.equal(z,heightAt(terrain,x,y))
  assert(Math.abs(y+7)>=.8*h+3)
  assert(Math.abs(x-22)>10.5 || Math.abs(y)>45)
  assert(Math.abs(x+19)>=4+h*.46 || Math.abs(y)>=25+h*.46)
  assert(Math.abs(y-8-x)>Math.SQRT2*2)
  for (const [a,b,,k] of trees.slice(0,i)) assert(Math.hypot(a-x,b-y)>=.155*(k+h))
}

// A level contour behind Ewloe's closing strip. Changing the inland
// level must move the next rise without changing the supplied slope,
// the seam or any point towards the distant horizon.
for (const compact of [false,true]) {
  const flat = {...terrain,heights:terrain.heights.map(()=>0)}
  const model = {...flat,heights:flat.heights.map((_,i)=>
    Math.min(14,i%101,100-i%101,Math.floor(i/101),100-Math.floor(i/101)))}
  const raised = horizon('ewloe',model,compact), low = horizon('ewloe',flat,compact)
  assert.equal(raised.heights,model.heights)
  assert.equal(heightAt(raised,50,0),0)
  assert.ok(heightAt(raised,68,0)>heightAt(low,68,0)+8)
  assert.deepEqual(raised.rings.filter(r=>r.radius>=164),low.rings.filter(r=>r.radius>=164))
  assert.deepEqual(outlyingGroves('dinas-bran',model),[])
  const scarp = {...terrain,heights:terrain.heights.map((_,i)=>(i%101)*2)}
  assert.deepEqual(planting(scarp,groves,[],[],compact,0),[])
}

// A T-junction across eras and a pitched, diagonal track. Where a route
// does not exist in one era, its coverage must never cross into that era.
const path = (at,size,phase,rotate=0,pitch=0)=>({at,size,phase,rotate,pitch,material:'path'})
for (const compact of [false,true]) {
  const paths = [
    path([0,0,1],[22,3,.17],'past'), path([0,0,1],[3,18,.17],'present'),
    path([33,0,1],[22,3,1],'both',45,21)
  ]
  const {field,n,x0,y0,width} = tracks(paths,compact)
  assert(field.length===2*n*n && n<=(compact ? 512 : 896))
  const read = (x,y) => {
    const i = Math.floor((x-x0)*n/width), j = Math.floor((y0-y)*n/width)
    const k = 2*(i+j*n)
    return [field[k],field[k+1]]
  }
  assert.deepEqual(read(0,0),[255,255])
  assert.deepEqual(read(5,0),[255,0])
  assert.deepEqual(read(0,5),[0,255])
  assert.deepEqual(read(6,5),[0,0])
  assert.deepEqual(read(38,5),[255,255])
  assert.deepEqual(read(38,-5),[0,0])
  assert.deepEqual(field,tracks([...paths].reverse(),compact).field)
  assert.equal(tracks([],compact),undefined)
  assert.equal(tracks(Array(97).fill(paths[0]),compact),undefined)
  assert.equal(tracks([path([0,0,0],[1000,1,1])],compact),undefined)
}
console.log('PASS woodland roots, sightlines, era clearance, overlapping paths and mobile budgets')

// A rotated shoreline with a dry, disappearing platform. A well or
// water that dries up must not produce a fixed line of rushes.
const bank = {step:1,size:101,heights:Array.from({length:101*101},(_,i)=>(i%101-50)*.18)}
const water = {type:'floor',material:'water',at:[0,0,-1],size:[24,95,1],rotate:30}
const quay = {type:'floor',material:'timber',at:[0,5,0],size:[6,4,.5],phase:'past'}
const sample = (p,mobile=false)=>margin(bank,p,[],mobile,.71)
const {stones,rushes} = sample([water,quay])
const small = sample([water,quay],true)
for (const [full,lite] of [[stones,small.stones],[rushes,small.rushes]]) {
  assert.ok(full.length>12)
  assert.deepEqual(lite,full.filter((_,i)=>i%3===0))
  for (const [x,y,z] of full) {
    assert.equal(z,heightAt(bank,x,y))
    assert.ok(Math.abs(y-5)>2 && Math.abs(Math.cos(Math.PI/6)*x+.5*y)<12)
  }
}
for (const change of [{type:'column'},{phase:'present'},{phase:'past'},{size:[6,40,1]}]) {
  assert.deepEqual(sample([{...water,...change}]),{stones:[],rushes:[]})
}

// Use the viewer's Three.js dependency. A real visitor opens one
// environment per document, so isolate the shared shader chunks here.
const require = createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T = require('three')
const chunks = {...T.ShaderChunk}
const bundle = require('esbuild').buildSync({
  stdin:{contents:`
    export {welshEnvironment} from './welsh-environment.js'
    export {paleGlass} from './chapel-glass.js'
    export {batchParts} from './finish.js'
    export {restoration} from './restoration.js'`,resolveDir:import.meta.dirname},
  bundle:true,write:false,platform:'node',format:'cjs',external:['three','three/*']
})
const library = {}
new Function('module','require',bundle.outputFiles[0].text)(library,require)
const {welshEnvironment,batchParts,restoration,paleGlass} = library.exports

// Full windows and partial panels (upper lights or arched heads). Keep
// both the glazing and the deliberate omissions under review by site.
const expectedPanels = {
  abergavenny:16, aberystwyth:4, beaumaris:4, caernarfon:10, caerphilly:4,
  carew:12, conwy:44, 'dinas-bran':19, dolbadarn:0, dryslwyn:6, ewloe:0,
  holt:21, llandovery:0, llansteffan:4, llawhaden:24, loughor:0,
  'newcastle-emlyn':18, newport:15, oystermouth:10, pembroke:13, tretower:0, weobley:5
}
for (const [id,count] of Object.entries(expectedPanels)) {
  const {parts,glazing=[]} = require('../../../sites/'+id+'/scene.json')
  assert.equal(glazing.length,count,id)
  if (!count) continue
  const sky = new T.Texture()
  for (const [mobile,finish] of [[false,{sky}],[true,{sky}],[false,null]]) {
    const panes = paleGlass(glazing,finish,mobile)
    assert.equal(panes.windows.length,count)
    const raw = new T.Group().add(...panes.windows)
    const {children} = batchParts(raw)
    assert.equal(children.length,1,id)
    const [mesh] = children
    const reveal = restoration(children)
    reveal('present')
    assert.equal(mesh.visible,false,id)
    reveal('past')
    assert(mesh.visible && mesh.material.transparent && !mesh.material.depthWrite,id)
    assert.equal(mesh.material.clippingPlanes.length,1)
    const shader = {...T.ShaderLib.basic,uniforms:{}}
    mesh.material.onBeforeCompile(shader)
    assert.equal(shader.uniforms.chapelSky?.value,finish && !mobile ? sky : undefined)
    assert(!shader.fragmentShader.includes('tone<.064'),'No chapel blues in pale glass')
    const light = new T.DirectionalLight()
    light.position.set(0,0,1)
    panes.light(light)
    assert.equal(shader.uniforms.chapelSun.value.z,1)
    for (const {at:[x,y,z],rotate,width,height,rise} of glazing) {
      const a = rotate*Math.PI/180
      const front = new T.Vector3(Math.sin(a),0,Math.cos(a))
      const eye = new T.Vector3(x,z+height*.64,-y).addScaledVector(front,-.08)
      const ray = new T.Raycaster(eye,front,0,.16)
      const hit = () => ray.intersectObject(mesh).length>0
      assert(hit(),id+' sill')
      if (rise) {
        eye.y = z+height+rise*.4
        assert(hit(),id+' head')
      }
      eye.y = z+height+rise+.08
      assert(!hit(),id+' above arch')
      eye.y = z+height*.52
      eye.x += Math.cos(a)*(width/2+.04)
      eye.z -= Math.sin(a)*(width/2+.04)
      assert(!hit(),id+' outside jamb')
    }
  }
  if (id==='dryslwyn') {
    const scene = glazing=>checkScene({finish:'castle',parts,glazing})
    scene(glazing)
    for (const bad of [{phase:'present'},{width:NaN},{height:0},{rise:-1},{rotate:Infinity}])
      assert.throws(()=>scene([{...glazing[0],...bad}]))
    assert.throws(()=>scene(Array(97).fill(glazing[0])))
  }
}

// As in the reconstruction's masonry check, look through each of the
// eleven light centres. Only the restored chapel should intercept the rays.
function checkGlass(args) {
  const sky = new T.Texture()
  for (const [mobile,finish] of [[false,{sky}],[true,{sky}],[false,null]]) {
    const env = welshEnvironment('oystermouth')
    const raw = new T.Group()
    const {windows,replaced} = env.glaze(args.parts,finish,mobile)
    assert.equal(windows.length,5)
    assert.equal(replaced.size,11)
    for (const p of replaced) assert.equal(p.phase,'past')
    // A structurally similar opening without its full set of authored
    // markers falls back to the original parts, never inferred glazing.
    const [first] = replaced
    const incomplete = args.parts.filter(p=>p!==first)
    assert.equal(env.glaze(incomplete,finish,mobile).windows.length,4)
    raw.add(...windows)
    const {children} = batchParts(raw)
    assert.equal(children.length,1)
    const [mesh] = children
    const reveal = restoration(children)
    reveal('present')
    assert(!mesh.visible)
    reveal('past')
    assert(mesh.visible && mesh.material.clippingPlanes.length===1)
    assert(mesh.material.transparent && !mesh.material.depthWrite && mesh.material.forceSinglePass)
    assert(mesh.geometry.attributes.position.count<=(mobile ? 300 : 540))
    const hits = (x,z,dx,dz,height=25.16)=>new T.Raycaster(new T.Vector3(x,height,z),
      new T.Vector3(dx,0,dz),0,2).intersectObject(mesh).length
    for (const y of [-1.03,0,1.03]) assert.equal(hits(19.91,-.2-y,1,0),1)
    for (const y of [-1.88,1.88]) assert.equal(hits(19.91,-.2-y,1,0),0)
    assert.equal(hits(19.91,-.2,1,0,27.5),1)
    assert.equal(hits(19.91,-.2,1,0,28.5),0)
    for (const x of [10.23,17.15]) for (const side of [-1,1]) {
      for (const u of [-.48,.48]) assert.equal(hits(x+u,-.2+2.75*side,0,side),1)
      assert.equal(hits(13.69,-.2+2.75*side,0,side),0)
      assert.equal(hits(x,-.2+2.75*side,0,side,26.6),1)
    }
    const shader = {...T.ShaderLib.basic,uniforms:{}}
    mesh.material.onBeforeCompile(shader)
    assert.match(shader.fragmentShader,/quarryHash\(seed\)/)
    assert.equal(shader.fragmentShader.includes('refract('),!!finish && !mobile)
    assert.equal(shader.uniforms.chapelSky?.value,finish && !mobile ? sky : undefined)
    const climate = env(args)
    for (const index of [1,3,0]) {
      climate.light(index)
      assert.equal(shader.uniforms.chapelSun.value.w,args.light.intensity)
    }
  }
}

// Check each exposed bed before the renderer applies the part's tilt
// and placement. The polygonal ledges must fit all original faces, even
// at the narrowing tip of a cone. Leave the cave supports untouched.
function checkOutcrops(id,parts,outcrop) {
  let triangles = 0
  for (const p of parts.filter(p=>p.material==='rock')) {
    const g = outcrop(p)
    if (id==='holt' ? p.type!=='box' : p.type==='box' && !p.pitch) {
      assert.equal(g,undefined)
      continue
    }
    const {position,normal,uv} = g.attributes
    assert.deepEqual(position.array,outcrop(p).attributes.position.array)
    assert.ok(normal.array.every(Number.isFinite) && uv.array.every(Number.isFinite))
    triangles += position.count/3
    const [w,d,h] = p.size
    for (let i=0;i<position.count;i++) {
      const x = 2*position.getX(i)/w, y = position.getY(i)/h, z = 2*position.getZ(i)/d
      assert.ok(y>=0 && y<=1.00001)
      if (p.type==='box') assert.ok(Math.max(Math.abs(x),Math.abs(z))<=1.00001)
      else for (let k=0;k<p.sides;k++) {
        const angle = (2*k+1)*Math.PI/p.sides
        const limit = Math.cos(Math.PI/p.sides)*(p.type==='cone' ? 1-y : 1)
        assert.ok(x*Math.cos(angle)-z*Math.sin(angle)<=limit+.00001)
      }
    }
  }
  assert.ok(triangles>0 && triangles<=14000)
  if (id==='holt') {
    const banks = parts.filter(p=>p.material==='grass' && p.type==='roof')
    assert.equal(banks.length,6)
    for (const p of banks) {
      const [w,d,h] = p.size
      const {position,normal,uv} = outcrop(p).attributes
      assert.ok(position.count<600 && normal.array.every(Number.isFinite) && uv.array.every(Number.isFinite))
      assert.equal(outcrop({...p,phase:'past'}),undefined)
      for (let i=0;i<position.count;i++) {
        const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
        assert.ok(y>=0 && Math.abs(x)<=w/2+.00001 && y/h+2*Math.abs(z)/d<=1.00001)
        if (Math.abs(x)>w/2-.01) assert.ok(Math.abs(z)<.02*d)
      }
    }
  }
}

// Exercise both banks in their final position, including the tilt about
// the base. The unfilled ditch must never carry the modern verge detail.
function checkApproach(env,args) {
  const raw = new T.Group(), grass = new T.MeshStandardMaterial({name:'grass'})
  for (const part of args.parts.filter(p=>p.material==='grass' && p.phase==='present')) {
    const [w,d,h] = part.size, [x,y,z] = part.at
    const group = new T.Group()
    group.position.set(x,z,-y)
    group.rotation.set(0,part.rotate*Math.PI/180,part.pitch*Math.PI/180)
    group.userData.phase = part.phase
    group.add(new T.Mesh(new T.BoxGeometry(w,h,d).translate(0,h/2,0),grass))
    raw.add(group)
  }
  const meshes = batchParts(raw).children
  for (const mobile of [false,true]) {
    const scene = new T.Scene()
    const {restore} = env({...args,scene,meshes,mobile,finish:{sky:new T.Texture()}})
    const cover = scene.getObjectByName('Track chips and stubble')
    assert(cover && cover.geometry.index.count>0 && cover.geometry.index.count<24000)
    const p = cover.geometry.attributes.position
    const path = args.parts.find(p=>p.material==='earth' && p.phase==='present')
    const a = path.rotate*Math.PI/180
    for(let i=0;i<p.count;i++) {
      const side = (p.getX(i)-path.at[0])*Math.cos(a)-(p.getZ(i)+path.at[1])*Math.sin(a)
      assert(Math.abs(side)>path.size[0]/2 && p.getY(i)>20.6,'cover on path or under bank')
    }
    for (const t of [0,.1,1,.5,0]) {
      restore(t===1?'past':'present',t)
      assert.equal(cover.parent.visible,t===0)
    }
  }
}

for (const [id,{entrance}] of Object.entries(routes)) {
  if (id==='newport') continue
  const data = require('../../../sites/'+id+'/scene.json')
  const original = require('../../../sites/'+id+'/terrain.json')
  const env = welshEnvironment(id,entrance)
  assert.equal(!!env.outcrop,['pembroke','holt','dryslwyn','ewloe'].includes(id),id)
  assert.equal(!!env.glaze,id==='oystermouth',id)
  if (env.outcrop) checkOutcrops(id,data.parts,env.outcrop)
  const scene = new T.Scene(), light = new T.DirectionalLight(), ambient = new T.HemisphereLight()
  const args = {scene,light,ambient,center:new T.Vector3(),radius:96,
    meshes:[],base:{material:new T.MeshStandardMaterial()},parts:data.parts,views:data.views,mobile:true,grid:original}
  if (env.glaze) checkGlass(args)
  const lite = env(args)
  assert.ok(!lite.sky && !lite.time && !lite.mirror && !scene.children.length,id)
  if (id==='abergavenny') checkApproach(env,args)
  for (const mobile of [false,true]) {
    const grid = env.surround(original,mobile)
    if (original.rings) assert.equal(grid,original,id)
    assert.equal(grid.heights,original.heights,id)
    assert.ok(grid.rings.at(-1).heights.every(h=>h===0),id)
    if (outlyingGroves(id,grid).length) {
      const roots = env.woodland.planting(grid,data.groves,data.views,data.parts,mobile)
      const extra = roots.filter(r=>r[4]>=data.groves.length*34)
      assert.ok(extra.length>0 && extra.length<=(mobile ? 420 : 580),id)
      for (const [x,y,z,h] of extra) {
        const r = .052*h
        assert.equal(heightAt(grid,x,y),z,id)
        for (const [u,v] of [[r,0],[-r,0],[0,r],[0,-r]])
          assert.ok(heightAt(grid,x+u,y+v)>=z-.055*h,id)
      }
    }
    const r = (grid.size-1)*grid.step/2
    for (const x of [-r,r]) for (const y of [-r,r]) {
      const edge = heightAt(grid,x,y)
      assert.ok(Number.isFinite(edge) && Math.abs(edge-heightAt(grid,x*1.000001,y*1.000001))<.01,id)
    }
  }
  const climate = env({...args,finish:{sky:new T.Texture()}})
  try {
    const mist = []
    for (const index of [1,0,2,3,0,3,2,1]) {
      climate.light(index)
      assert.equal(light.intensity>0,index!==3,id)
      assert.ok(ambient.intensity>0 && scene.fog.density>0,id)
      const direction = light.position.clone().normalize()
      assert.ok(direction.distanceTo(climate.sky.uniforms.keyDir.value)<1e-8,id)
      if (mist[index]!==undefined) assert.equal(scene.fog.density,mist[index],id)
      mist[index] = scene.fog.density
    }
    const water = data.parts.some(p=>p.material==='water')
    assert.equal(!!climate.time,water,id)
    assert.equal(!!climate.mirror,water,id)
    assert.ok((scene.getObjectByName('Shingle')?.count||0)<=484,id)
    assert.ok((scene.getObjectByName('Rushes')?.geometry.index.count||0)<=140*9*9,id)
  } finally {
    Object.assign(T.ShaderChunk,chunks)
  }
}
console.log('PASS Wogan rock profiles, pale panels, Oystermouth chapel glazing, shoreline clearance, terrain continuity, lite fallback and repeated lighting across Welsh tours')
