import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdir, readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { householdAssets, householdPlugin } from './household-assets.mjs'
import { checkBow } from '../living/check-bow.mjs'

const ogmore = join(import.meta.dirname,'../../castles/ogmore/threejs')
const require = createRequire(join(ogmore,'package.json'))
const { build } = require('esbuild')
const T = require('three')
const args = {bundle:true,write:false,plugins:[householdPlugin],nodePaths:[join(ogmore,'node_modules')]}
const bundle = await build({...args,stdin:{resolveDir:import.meta.dirname,
  contents:"export {household} from './household.js'; export {visits} from './visits.js'"},
  platform:'node',format:'cjs',metafile:true,external:['three','three/*']})
assert(!Object.keys(bundle.metafile.inputs).some(path => /\/(land\.js|household-motion\.json|drill\.json)$/.test(path)))
const library = {}
new Function('module','require',bundle.outputFiles[0].text)(library,require)
const {household,visits} = library.exports
const tasks = ['provisions','watch','archery','counsel']
const placements = tasks.map((task,i) => ({task,at:[i*5,0,0],rotate:30*i}))
const camera = new T.PerspectiveCamera(48,1,.01,250)
for (const {task,rotate} of placements) {
  const scene = new T.Scene()
  const deck = {at:[0,0,-.24/Math.cos(.08)],size:[9,3,.24],rotate:90,pitch:-.08*180/Math.PI}
  const bridge = task==='archery'
  const ground = bridge ? p=>p.z*Math.tan(.08) : p=>p.x*.018-p.z*.023
  const cast = household(scene,[{task,rotate,at:[0,0,0]}],bridge ? ()=>-5 : ground,false,undefined,bridge ? [deck] : [])
  camera.position.set(0,1.48,3.65)
  camera.lookAt(0,1.1,0)
  const mesh = scene.getObjectByName('Household')
  const cord = bridge && checkBow(mesh.geometry,1,16)
  const sole = id => mesh.skeleton.bones[id]
  const sample = () => mesh.skeleton.bones.flatMap(b => b.matrixWorld.toArray())
  assert(!cast.update(camera,'past',0,false))
  assert(cast.shadowDirty)
  const initial = sample()
  assert(!cast.update(camera,'past',0,false))
  assert(!cast.shadowDirty)
  assert.deepEqual(initial,sample())
  for (let i=0;i<140;i++) {
    assert(cast.update(camera,'past',i/10,true))
    assert(!cast.shadowDirty)
    assert(sample().every(Number.isFinite),task)
    if (cord && i>=30 && i<40) {
      // Read the inspecting hand in the bow hand's frame on the sloped deck.
      const p = new T.Vector3().setFromMatrixPosition(sole(10).matrixWorld)
        .applyMatrix4(sole(16).matrixWorld.clone().invert())
      assert(Math.hypot(p.x-cord.x,p.z-cord.z)<1e-6 && p.y>0 && p.y<.2,'Missed bowstring')
    }
    const spear = scene.getObjectByName('Spear shaft')
    if (spear) {
      const heel = spear.localToWorld(new T.Vector3(0,-1.06,0))
      assert(Math.abs(heel.y-ground(heel))<.002,task+' suspended spear')
    }
    const firstCount = task === 'provisions' ? 19 : 17
    for (const index of [7,13,firstCount+7,firstCount+13]) {
      const boot = new T.Vector3(0,-.083,0).applyMatrix4(sole(index).matrixWorld)
      assert(Math.abs(boot.y-ground(boot))<.002,task+' suspended shoe')
    }
  }
  assert.notDeepEqual(sample(),initial)
  const paused = sample()
  assert(!cast.update(camera,'past',13.9,false))
  assert.deepEqual(sample(),paused)
  assert(!cast.update(camera,'present',3,true))
  assert(cast.shadowDirty)
  assert(!mesh.parent.visible)
  camera.lookAt(0,1.5,5)
  assert(!cast.update(camera,'past',2,true))
  assert(!cast.shadowDirty)
  assert(!mesh.parent.visible)
  camera.position.set(0,1.48,50)
  camera.lookAt(0,1.1,0)
  assert(!cast.update(camera,'past',2,true))
  assert(cast.shadowDirty)
  assert(mesh.parent.visible)
}
console.log('Household · 4 encounters, 560 poses on sloping ground, stationary boots, reduced motion, culling and eras')
// Test the full-screen visits independently of Newport's original cast.
// On the compact rig the visible hands are the first figure's left and
// the second's right. A late portrait uses the same target in world space.
for (const [task,goods,held,hand] of [
  ['watch',null,'Sealed roll',33], ['counsel','writing','Sealed roll',10],
  ['counsel','chest','Key',10], ['provisions','casks'], ['provisions','bread'],
  ['provisions','pottery'], ['archery','arrows']
]) {
  const scene = new T.Scene()
  const rows = [{key:'stop',task,goods,offset:.43,rotate:44,at:[0,0,0]}]
  const terrainHeight = p=>p.x*.018-p.z*.023
  const model = {textured:true,terrainHeight,shelter:()=>.42}
  assert.equal(visits(scene,{...model,textured:false},false,null,rows),null)
  const cast = visits(scene,model,false,null,rows)
  assert.equal(cast.view('elsewhere'),undefined)
  const {eye,look} = cast.view('stop')
  camera.position.set(eye[0],eye[2],-eye[1])
  camera.lookAt(look[0],look[2],-look[1])
  assert(!cast.update(camera,'present',0,true))
  assert(!cast.update(camera,'past',0,true,false))
  assert.equal(scene.children.length,0)
  assert(!cast.update(camera,'past',0,false))
  const pair = scene.getObjectByName('Household · '+task)
  assert(pair.visible)
  if (goods) {
    const {craft,position} = pair.getObjectByName('Household · '+goods).geometry.attributes
    const point = new T.Vector3()
    let grounded = 0
    for (let i=0;i<position.count;i++) {
      point.fromBufferAttribute(position,i)
      assert(Number.isFinite(point.lengthSq()))
      if (Math.abs(craft.getY(i))<.001) {
        assert(Math.abs(point.y-terrainHeight(point))<.001,goods+' floating')
        grounded++
      }
    }
    assert(grounded>2,goods+' missing feet')
  }
  if (held) {
    const bone = pair.getObjectByName('Household').skeleton.bones[hand]
    const prop = pair.getObjectByName(held)
    const initial = prop.position.clone()
    for (let i=0;i<140;i++) {
      cast.update(camera,'past',i/10,true)
      const palm = new T.Vector3().setFromMatrixPosition(bone.matrixWorld)
      assert(palm.distanceTo(prop.position)<.0001,held+' detached from hand')
    }
    cast.update(camera,'past',6,false)
    assert(prop.position.distanceTo(initial)>.17,held+' never offered')
    cast.update(camera,'past',0,false)
    assert.deepEqual(prop.position,initial)
  }
  for (const era of ['present','past']) {
    cast.update(camera,era,1,true,era==='present')
    assert(!pair.visible)
  }
}
console.log('Visits · letter and key grips, 6 kinds of goods seated on a slope, partial and present views empty')
if (import.meta.main && process.argv.includes('--browser')) await browserCheck()

async function browserCheck() {
  const {chromium} = require('playwright-core')
  const out = join(import.meta.dirname,'../../_build/household-review')
  await mkdir(out,{recursive:true})
  const files = await householdAssets(out,false)
  const entry = await build({...args,minify:true,stdin:{resolveDir:import.meta.dirname,contents:`
    import * as T from 'three'
    import {household} from './household.js'
    const renderer = new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
    renderer.setSize(720,566)
    renderer.toneMapping = T.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.1
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
    document.body.appendChild(renderer.domElement)
    const camera = new T.PerspectiveCamera(48,720/566,.01,200)
    const scene = new T.Scene()
    scene.background = new T.Color(0xc4cbd3)
    const ground = new T.Mesh(new T.PlaneGeometry(100,100),new T.MeshStandardMaterial({color:0x927c60}))
    ground.rotation.x = -Math.PI/2
    ground.receiveShadow = true
    const sun = new T.DirectionalLight(0xffedd0,2.45)
    sun.position.set(-4,6,4)
    sun.castShadow = true
    sun.shadow.mapSize.set(1024,1024)
    scene.add(ground,new T.HemisphereLight(0xddecff,0xe4c89c,1.7),sun,sun.target)
    const rows = ${JSON.stringify(placements)}.map(p => ({...p,rotate:0}))
    let index = 0
    const cast = household(scene,rows,null,false,() => draw(index))
    function draw(i,t=0,era='past') {
      index = i
      camera.position.set(i*5,1.48,3.65)
      camera.lookAt(i*5,1.1,0)
      sun.target.position.x = i*5
      sun.position.x = i*5-4
      cast.update(camera,era,t,true)
      renderer.render(scene,camera)
      // r188 counts shadow draws in renderer.info. Measure the original
      // camera-pass budget with the same pose and freshly rendered shadow.
      let shadow
      if (t===0 && document.body.dataset.household==='detailed') {
        const {calls,triangles} = renderer.info.render
        renderer.shadowMap.autoUpdate = false
        renderer.render(scene,camera)
        renderer.shadowMap.autoUpdate = true
        shadow = {calls:calls-renderer.info.render.calls,triangles:triangles-renderer.info.render.triangles}
      }
      return {calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
        shadow,gl:renderer.getContext().getError(),state:document.body.dataset.household}
    }
    window.draw = draw
    // Isolate skinning targets and fabric simulation from GPU execution.
    window.poseTimes = () => {
      const times = []
      for (let i=0;i<140;i++) {
        const start = performance.now()
        cast.update(camera,'past',i/10,true)
        times.push(performance.now()-start)
      }
      times.sort((a,b)=>a-b)
      return [times[70],times[132]].map(n => Math.round(n*100)/100)
    }
    draw(0)
  `}})
  const fixture = new Map()
  for (const file of Object.values(files)) fixture.set('/'+file,await readFile(join(out,file)))
  fixture.set('/viewer.js',entry.outputFiles[0].contents)
  fixture.set('/',`<!doctype html><body style="margin:0" data-residents='${JSON.stringify(files)}'><script src="viewer.js"></script>`)
  const server = createServer((req,res) => {
    const path = req.url.split('?')[0]
    const type = path==='/' ? 'text/html' : path.endsWith('.js') ? 'text/javascript' : 'application/octet-stream'
    if (!fixture.has(path)) return res.writeHead(404).end()
    res.writeHead(200,{'Content-Type':type}).end(fixture.get(path))
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  let browser
  try {
    browser = await chromium.launch({channel:process.env.CHANNEL || 'msedge',args:['--enable-unsafe-swiftshader']})
    const page = await browser.newPage({viewport:{width:720,height:566}})
    const url = 'http://127.0.0.1:'+server.address().port+'/'
    const errors = []
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if (m.text().includes('Shader Error')) errors.push(m.text())})
    await page.goto(url)
    for (const [i,task] of tasks.entries()) {
      await page.evaluate(i=>window.draw(i),i)
      await page.waitForFunction(()=>document.body.dataset.household==='detailed')
      for (const t of [0,3.1,6.1,11]) {
        const stats = await page.evaluate(([i,t])=>window.draw(i,t),[i,t])
        assert.equal(stats.gl,0)
        assert.equal(stats.state,'detailed')
        if (t===0) {
          assert(stats.calls<=16 && stats.triangles<=58000)
          assert(stats.shadow.calls>0 && stats.shadow.triangles>0)
          const times = await page.evaluate(()=>window.poseTimes())
          console.log(task,stats,'CPU pose median/p95 in ms',times)
        }
        await page.screenshot({path:join(out,task+'-'+t+'.png')})
      }
    }
    assert.equal((await page.evaluate(()=>window.draw(0,2,'present'))).state,'hidden')
    await page.route('**/carrier.glb',route=>route.abort())
    await page.reload()
    await page.waitForFunction(()=>document.body.dataset.household==='compact')
    assert.equal((await page.evaluate(()=>window.draw(0,6))).gl,0)
    await page.goto(url+'?residents=lite')
    for (const [i,task] of tasks.entries()) {
      const stats = await page.evaluate(i=>window.draw(i,3),i)
      assert.equal(stats.state,'compact')
      assert.equal(stats.gl,0)
      await page.screenshot({path:join(out,task+'-compact.png')})
    }
    assert.deepEqual(errors,[])
    console.log('All four detailed and compact pairs rendered. Missing model fell back to the compact rig.')
  } finally {
    await browser?.close()
    server.close()
  }
}
