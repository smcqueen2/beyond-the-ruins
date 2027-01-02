import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {mkdtemp, mkdir, readdir, readFile, writeFile, rm} from 'node:fs/promises'
import {join, extname, dirname} from 'node:path'
import {tmpdir} from 'node:os'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {extendPlane,ringHeight,shadeRings} from './rings.mjs'
import {checkGLB, checkScene, checkTerrain} from './model.mjs'
import {buildViewer, exampleModel, validateModel} from './build.mjs'
import {shoreField} from './shore.mjs'
import {courses} from './coursed.mjs'
import {fractures,stoneLimit} from './fractures.mjs'
import {cropTerrain} from './terrain.mjs'
import './facing-test.mjs'
import './finish-test.mjs'
import './environment-test.mjs'
import './tour/test.mjs'
import './arrises-test.mjs'
import './carpentry-test.mjs'
import './meadow-test.mjs'
import './recesses-test.mjs'
import './newport-environment-test.mjs'
import './newport/city-test.mjs'
import './newport/passage-test.mjs'
import './newport/detail-test.mjs'
import './placement-test.mjs'
import './household-test.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here,'../..')
const ids = ['valley-abbey','riverside-mill','desert-court','terrace-house']
const chapters = [
  {key:'approach',title:'The approach',text:'Look across the site to see how the building sits on the ground.'},
  {key:'detail',title:'A closer look',text:'Compare both eras from the same viewpoint.'},
  {key:'structure',title:'The structure',text:'Examine the surviving fabric at ground level.'}
]
const raster = [
  'ncols 4', 'nrows 4', 'xllcorner 100', 'yllcorner 200', 'cellsize 2', 'NODATA_value -9999',
  '12 13 14 15', '8 9 10 11', '4 5 6 7', '0 1 2 3'
].join('\r\n')
const params = {size:3,step:2,crs:'EPSG:27700',east:104,north:204,source:'Test raster',licence:'CC0'}
const terrain = cropTerrain(raster, params)
assert.deepEqual(terrain.heights,[3,4,5,-1,0,1,-5,-4,-3])
assert.equal(terrain.datum,7.5)

// Stitch through all four corners and across the last-to-first edge. The
// orbit sampler must agree with the actual plane of every sloping triangle.
const firstRing = {radius:3,heights:[.3,1,3,0,-1,.7,.5,.6]}
const endRing = {radius:5,heights:Array(8).fill(0)}
const apron = checkTerrain({...terrain,rings:[firstRing,endRing]})
for (const rings of [[],[firstRing],[endRing,firstRing],[firstRing,firstRing,endRing],
  [{...firstRing,heights:[1]},endRing],[{...firstRing,heights:Array(8).fill(NaN)},endRing],
  [{...firstRing,extra:true},endRing],Array(49).fill(endRing)]) {
  assert.throws(()=>checkTerrain({...terrain,rings}),/ring|datum/)
}
const near = new Float32Array(apron.heights.flatMap((y,i)=>[i%3*2-2,y,Math.floor(i/3)*2-2]))
const prefix = new Uint16Array([0,3,1,1,3,4])
const {positions,indices} = extendPlane(apron,near,prefix)
assert.deepEqual([...indices.slice(0,prefix.length)],[...prefix])
assert.deepEqual(positions.slice(0,near.length),near)
assert.equal(indices.length,prefix.length+16*6)
let area = 0
for (let i=prefix.length;i<indices.length;i+=3) {
  const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3
  const delta = j=>(positions[b+j]-positions[a+j])*(positions[c+2-j]-positions[a+2-j])
  const twice = delta(2)-delta(0)
  assert(twice>0)
  area+=twice/2
  const at = j=>positions[a+j]*.2+positions[b+j]*.3+positions[c+j]*.5
  assert(Math.abs(ringHeight(apron,at(0),-at(2))-at(1))<1e-5)
}
assert.equal(area,84)
assert.equal(ringHeight(apron,5,5),0)
assert.equal(ringHeight(apron,5.1,0),-Infinity)

// Across the wrap, shade both adjoining arcs equally. Keep the inner
// mesh and the opposite side intact. Overlapping trees cannot erase shade.
const canopy = new Float32Array(positions.length).fill(1)
shadeRings(apron,positions,canopy,-3,3,4)
assert(canopy.slice(0,near.length).every(x=>x===1))
const first = near.length
assert(canopy[first]<canopy[first+3] && canopy[first+3]<1)
assert.equal(canopy[first+3],canopy[first+7*3])
assert.equal(canopy[first+4*3],1)
const initial = canopy.slice()
shadeRings(apron,positions,canopy,-3,3,4)
assert.deepEqual(canopy,initial)
assert(canopy.every(c=>c>0 && c<=1))

assert.throws(() => cropTerrain(raster.replace('10 11','-9999 11'),params),/Missing elevation/)
assert.throws(() => cropTerrain(raster,{...params,size:25}),/outside/)
assert.throws(() => cropTerrain(raster,{...params,step:0}),/spacing/)

// The northern half slopes down from grass into water. The drawn plane
// extends beyond these banks but stops short of the edges of the grid.
const n = 31, mid = 15
const shoreGrid = {size:n,step:1,heights:Array.from({length:n*n},(_,i)=>mid-Math.floor(i/n))}
const pond = {type:'floor',material:'water',at:[0,0,-1],size:[12,22,1]}
const at = (x,y,p=0) => 2*((mid-y)*n+mid+x)+p
const shore = shoreField(shoreGrid,[pond])
assert.equal(shore.length,n*n*2)
assert.equal(shore[at(0,0)],255)
assert.equal(shore[at(0,0,1)],255)
assert.equal(shore[at(0,7)],0)
assert.equal(shore[at(0,-7)],0)
assert.equal(shore[at(15,0)],0)
assert(shore[at(0,1)]>shore[at(0,2)])
assert.equal(shore[at(0,-1)],shore[at(0,1)])
assert.equal(shoreField(shoreGrid,[{...pond,at:[0,-12,-1]}]),null)
assert.equal(shoreField(shoreGrid,[{...pond,type:'column'}]),null)
assert.equal(shoreField(shoreGrid,[{...pond,size:[2,2,1]}]),null)
assert.equal(shoreField(shoreGrid,[{...pond,pitch:13}]),null)
assert.equal(shoreField(shoreGrid,Array(17).fill(pond)),null)
const mixed = [{...pond,phase:'past'}, {...pond,phase:'present',rotate:90,at:[0,2,1]}]
const margins = shoreField(shoreGrid,mixed)
assert.deepEqual(margins,shoreField(shoreGrid,mixed.slice().reverse()))
assert.equal(margins[at(-11,2,1)],255)
assert.equal(margins[at(-11,2)],shore[at(-11,2)])
assert.equal(margins[at(2,0)],255)
assert(margins[at(2,0,1)]<255)
assert.equal(margins[at(0,2,1)],255)
assert(margins[at(0,2)]<255)

const model = exampleModel()
const tile = courses(128)
assert.deepEqual(tile,courses(128))
assert.equal(tile.diffuse.length,128*128*3)
assert.equal(tile.normal.length,tile.diffuse.length)
let relief = false
for (let i=0;i<tile.normal.length;i+=3) {
  const x=tile.normal[i]-128, y=tile.normal[i+1]-128, z=tile.normal[i+2]-128
  assert(z>0 && Math.abs(Math.hypot(x,y,z)-127)<1)
  if (Math.abs(x)+Math.abs(y)>28) relief=true
}
assert(relief)
checkScene(model)
assert.throws(() => checkScene({...model,views:[{eye:[0,0,0],look:[0,0,0]}]}),/too close/)
assert.throws(() => checkScene({...model,views:[{...model.views[0],key:'wrong'}]},chapters),/chapter key/)
assert.throws(() => checkScene({...model,parts:[{...model.parts[0],phase:'uncertain'}]}),/phase/)
assert.throws(() => checkScene({...model,parts:[{...model.parts[0],size:[-1,1,1]}]}),/positive/)
assert.throws(() => checkScene({...model,script:'unsafe'}),/unknown field/)
const drum = {type:'ring', at:[0,0,0], size:[7,7,6], thickness:1, sides:8, pastColour:'#ead7b6'}
const broken = {type:'box',at:[3,-2,1.2],size:[1.8,1.21,.56],material:'stone',phase:'present',broken:true}
const castle = {finish:'castle',parts:[
  broken,
  {...drum,material:'coursed'}, {type:'cone',at:[0,0,6],size:[7.6,7.6,3],sides:8,phase:'past'},
  {type:'ring',material:'metal',at:[0,0,5.79],size:[7.14,7.14,.2],thickness:.16,sides:8},
  {type:'wall',material:'coursed',at:[3,0,2],size:[.8,.55,.45]},
  {type:'arch',material:'coursed',at:[.3,-4,2],size:[2,.35,1.3]},
  {type:'floor',material:'path',at:[5,0,.01],size:[7,1.5,.08],rotate:15},
  {type:'box',material:'path',at:[8,2,.01],size:[1.5,4,.09],phase:'past'},
  {type:'floor',material:'water',at:[0,-6,0],size:[15,4,.15]}
],views:[{eye:[10,-17,9],look:[0,0,3]}]}
checkScene(castle)
for (const bad of [{type:'door'},{phase:'both'},{pitch:9},{broken:1},{size:[1,2,9]},{material:'path'}]) {
  assert.throws(()=>checkScene({...castle,parts:[{...broken,...bad}]}),/broken course/)
}
assert.throws(()=>checkScene({...castle,parts:Array(80).fill(broken)}),/stone budget/)
for (const size of [[.1,.1,.1],broken.size,[4,4,4]]) {
  const {bed,positions} = fractures({...broken,size})
  assert.deepEqual(positions,fractures({...broken,size}).positions)
  assert(0<bed && bed<size[2])
  // Each closed, eight-sided stone has 48 triangles. It must pass into
  // the bed and stay within the authored footprint and maximum height.
  const stride = 48*9
  assert(positions.length && positions.length%stride===0 && positions.length<=stoneLimit(size)*stride)
  for (let start=0;start<positions.length;start+=stride) {
    let min=size[2],max=0
    for (let i=start;i<start+stride;i+=3) {
      const y=positions[i+1]
      assert(Math.abs(positions[i])<=size[0]/2 && Math.abs(positions[i+2])<=size[1]/2)
      assert(y>=0 && y<=size[2])
      min=Math.min(min,y)
      max=Math.max(max,y)
    }
    assert(min<bed && max>bed)
  }
}
assert.throws(() => checkScene({...castle,parts:[{...drum,material:'path'}]}),/path needs/)
assert.throws(() => checkScene({parts:[castle.parts.find(p=>p.material==='path')]}),/path needs/)
assert.throws(() => checkScene({parts:[castle.parts.find(p=>p.material==='coursed')]}),/coursed masonry/)
assert.throws(() => checkScene({...castle,parts:[{...model.parts[0],type:'door',material:'coursed'}]}),/coursed masonry/)
checkScene({...castle,terrain:true,groves:[[20,30,12,6]]})
assert.throws(() => checkScene({...castle,groves:[[20,30,12,6]]}),/groves/)
assert.throws(() => checkScene({...castle,terrain:true,groves:[[20,30,12,-1]]}),/height/)
for (const bad of [{thickness:3.5},{thickness:0},{sides:4},{sides:9.5},{sides:33},
  {type:'box'},{phase:'past'},{pastColour:'red'}]) {
  assert.throws(() => checkScene({parts:[{...drum,...bad}]}))
}
assert.throws(() => checkScene({...castle,finish:'unknown'}),/surface finish/)
checkScene({parts:[{...model.parts[0],type:'box',pitch:12}]})
assert.throws(() => checkScene({parts:[{...drum,pitch:12}]}),/pitch/)

function triangle(override = {}, texture) {
  const xyz = Buffer.from(new Float32Array([-1,0,0,1,0,0,0,2,0]).buffer)
  const json = {
    asset:{version:'2.0'},scenes:[{nodes:[0]}],nodes:[{mesh:0}],scene:0,
    meshes:[{primitives:[{attributes:{POSITION:0}}]}],
    buffers:[{byteLength:36}], bufferViews:[{buffer:0,byteLength:36}],
    accessors:[{bufferView:0,componentType:5126,type:'VEC3',count:3,min:[-1,0,0],max:[1,2,0]}],
    ...override
  }
  let bin = xyz
  if (texture) {
    const uv = Buffer.from(new Float32Array([0,0,1,0,.5,1]).buffer)
    bin = Buffer.concat([xyz,uv,texture,Buffer.alloc((4-texture.length%4)%4)])
    json.buffers[0].byteLength = bin.length
    json.bufferViews.push({buffer:0,byteOffset:36,byteLength:24},{buffer:0,byteOffset:60,byteLength:texture.length})
    json.accessors.push({bufferView:1,componentType:5126,type:'VEC2',count:3})
    json.meshes[0].primitives[0] = {attributes:{POSITION:0,TEXCOORD_0:1},material:0}
    json.images = [{bufferView:2,mimeType:'image/png'}]
    json.textures = [{source:0}]
    json.materials = [{pbrMetallicRoughness:{baseColorTexture:{index:0}}}]
  }
  const text = JSON.stringify(json)
  const body = Buffer.from(text.padEnd(Math.ceil(text.length/4)*4))
  const header = Buffer.alloc(20)
  ;[0x46546c67, 2, 28+body.length+bin.length, body.length, 0x4e4f534a].forEach((v,i)=>header.writeUInt32LE(v,i*4))
  const chunk = Buffer.alloc(8)
  chunk.writeUInt32LE(bin.length)
  chunk.writeUInt32LE(0x004e4942,4)
  return Buffer.concat([header,body,chunk,bin])
}
checkGLB(triangle())
assert.throws(() => checkGLB(triangle({images:[{uri:'https://example.org/texture.png'}]})),/URI/)
assert.throws(() => checkGLB(triangle({nodes:[{mesh:0,children:[0]}]})),/hierarchy/)
assert.throws(() => checkGLB(triangle({extensionsRequired:['KHR_draco_mesh_compression']})),/extensions/)
assert.throws(() => checkGLB(triangle({bufferViews:[{buffer:0,byteLength:12}]})),/accessor/)
assert.throws(() => checkGLB(triangle().subarray(0,25)),/GLB/)

const temp = await mkdtemp(join(tmpdir(),'heritage-test-'))
try {
  for (const id of ids) {
    const dir = join(root,'examples',id), out = join(temp,id)
    const name = id.split('-').map(s=>s[0].toUpperCase()+s.slice(1)).join(' ')
    const site = {id,name,period:id==='desert-court'?'300 BCE':'Around 1800'}
    const data = await validateModel(dir,site,chapters)
    assert.ok(data.parts.length > 5)
    await buildViewer({site,dir,out,chapters})
    const html = await readFile(join(out,'Explore.html'),'utf8')
    assert(html.includes('ruin.html?site='+id) && html.includes('Guide.html#detail'))
    assert(html.includes('id="castle-sound"'))
    assert(html.includes(site.period))
  }
  const src = join(temp,'src')
  const out = join(temp,'glb')
  const site = {id:'glb',name:'Test & model', summary:'<script>doNotRun()</script>'}
  await mkdir(src)
  await writeFile(join(src,'model.glb'),triangle())
  await validateModel(src,site)
  const sharp = createRequire(join(root,'castles/ogmore/threejs/package.json'))('sharp')
  const png = await sharp({create:{width:2,height:2,channels:3,background:'#a44020'}}).png().toBuffer()
  await writeFile(join(src,'model.glb'),triangle({},png))
  await writeFile(join(src,'scene.json'), JSON.stringify({model:{},terrain:true}))
  await assert.rejects(validateModel(src,site),/terrain.json/)
  await writeFile(join(src,'terrain.json'),JSON.stringify(terrain))
  await buildViewer({site,dir:src,out})
  const html = await readFile(join(out,'Explore.html'),'utf8')
  assert(!html.includes('Guide.html') && !html.includes('<script>doNotRun'))
  assert(!html.includes('id="castle-sound"'))
  assert(html.includes('Test raster'))
  console.log('PASS four original models, chapter links, escaped text, GLB validation and local raster import')
  if (process.argv.includes('--browser')) {
    const src = join(temp,'castle-input')
    await mkdir(src)
    await writeFile(join(src,'scene.json'),JSON.stringify(castle))
    await buildViewer({site:{id:'castle',name:'Test court'},dir:src,out:join(temp,'castle')})
    assert((await readFile(join(temp,'castle','Explore.html'),'utf8')).includes('courses and joints'))
    for (const layer of ['coursed','coursed-n']) for (const compact of [true,false]) {
      const file=join(temp,'castle','surfaces',layer+(compact ? '-small' : '')+'.jpg')
      const {width,height}=await sharp(file).metadata()
      assert.equal(width,compact ? 640 : 1280)
      assert.equal(width,height)
    }
    // Keep the flat fixture too. Exercise actual shoreline and verge geometry
    // on a low approach over grass, with a sheltered floor and a lost pool.
    const slope = {...terrain, ...shoreGrid, heights:shoreGrid.heights.map(h=>Math.min(0,h+4))}
    const shoreCourt = {...castle, terrain:true,
      views:[{eye:[10,-9,3],look:[0,0,1]}],
      parts:[...castle.parts.slice(0,-1),{...pond,phase:'past',at:[0,-9,-1.3]}]}
    await writeFile(join(src,'terrain.json'),JSON.stringify(slope))
    await writeFile(join(src,'scene.json'),JSON.stringify(shoreCourt))
    await buildViewer({site:{id:'bank',name:'Test bank'},chapters,dir:src,out:join(temp,'bank')})
    await browserChecks()
  }
} finally {
  await rm(temp,{recursive:true,force:true})
}

async function browserChecks() {
  const require = createRequire(join(root,'castles/ogmore/threejs/package.json'))
  const {chromium} = require('playwright-core')
  const sharp = require('sharp')
  // Serve fixture builds and the two shared site assets they request.
  const fixtures = new Map()
  for (const id of [...ids, 'glb','castle','bank']) {
    for (const file of await readdir(join(temp,id), {withFileTypes:true,recursive:true})) {
      if (file.isFile()) {
        const path = join(file.parentPath,file.name)
        fixtures.set(path.slice(temp.length).replaceAll('\\','/'),path)
      }
    }
  }
  const server = createServer(async (req,res) => {
    const path = req.url.split('?')[0]
    if (path === '/assets/gate.png') return res.writeHead(200, {'Content-Type':'image/png'}).end(await readFile(join(root,'assets/gate.png')))
    if (path === '/assets/audio/folk.mp3') return res.writeHead(200, {'Content-Type':'audio/mpeg'}).end(await readFile(join(root,'assets/audio/folk.mp3')))
    const file = fixtures.get(path)
    if (!file) return res.writeHead(404).end()
    const content = await readFile(file).catch(()=>null)
    if (!content) return res.writeHead(404).end()
    const types = {'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.jpg':'image/jpeg'}
    res.writeHead(200, {'Content-Type':types[extname(path)] || 'application/octet-stream'}).end(content)
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const base = 'http://127.0.0.1:'+server.address().port+'/'
  let browser
  try {
    browser = await chromium.launch({channel:process.env.CHANNEL || 'msedge',args:['--enable-unsafe-swiftshader']})
    const page = await browser.newPage({viewport:{width:1280,height:800}, hasTouch:true, reducedMotion:'reduce'})
    page.setDefaultTimeout(10000)
    const errors = []
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{ if(m.type()==='error') errors.push(m.text()) })
    page.on('request',r=>{if(!r.url().startsWith(base) && !r.url().startsWith('blob:'+base)) errors.push(r.url())})
    for (const id of [...ids,'glb']) {
      await page.goto(base+id+'/Explore.html#approach')
      await page.locator('body.active').waitFor()
      const canvas = page.locator('canvas')
      const before = await canvas.screenshot()
      const stats = await sharp(before).stats()
      assert(stats.channels[0].stdev>12,id+' appears blank')
      if (id === 'glb') {
        assert.equal(await page.locator('#sound-toggle').count(),0)
        break
      }
      const speaker = page.locator('#sound-toggle')
      assert.equal(await speaker.getAttribute('aria-pressed'),'true')
      await speaker.press('Enter')
      const pos = page.locator('#position')
      assert.equal(await pos.textContent(),'1 / 3')
      await page.click('#present')
      assert.notDeepEqual(await canvas.screenshot(),before)
      await page.click('#next')
      assert(page.url().endsWith('#detail'))
      assert.equal(await speaker.getAttribute('aria-pressed'),'false')
      assert(await page.locator('#castle-score').evaluate(score=>score.paused))
      assert.equal(await page.locator('article:visible h2').innerText(),'A closer look')
      await page.click('#flight')
      assert(await page.locator('#eras').isHidden())
      const start = await canvas.screenshot()
      await page.tap('[data-move="forward"]')
      assert.notDeepEqual(await canvas.screenshot(), start)
      await page.keyboard.press('Escape')
      assert(await page.locator('#pad').isHidden())
      await page.setViewportSize({width:390,height:844})
      await page.goto(base+id+'/Explore.html#structure')
      await page.locator('body.active').waitFor()
      assert.equal(await pos.textContent(),'3 / 3')
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth && document.getElementById('tour').scrollWidth<=document.getElementById('tour').clientWidth))
      await page.tap('#prev')
      assert(page.url().endsWith('#detail'))
      // The new fragment is still the same visit. Keep the keyboard mute
      // until the visitor turns the music back on with a tap.
      assert.equal(await speaker.getAttribute('aria-pressed'),'false')
      await speaker.tap()
      await page.waitForFunction(()=>document.getElementById('castle-score').currentTime>0)
      await page.setViewportSize({width:1280,height:800})
    }
    await page.addInitScript(mockSpeech)
    for (const id of ['castle','bank']) for (const mode of ['','?lite']) {
      await page.goto(base+id+'/Explore.html'+mode)
      await page.locator('body.active, #retry:visible').first().waitFor({timeout:30000})
      assert.deepEqual(errors,[])
      assert.equal(await page.locator('body').getAttribute('data-finish'),mode ? 'lite' : 'castle')
      const canvas = page.locator('canvas'), before = await canvas.screenshot()
      assert((await sharp(before).stats()).channels[0].stdev>12)
      await page.click('#present')
      assert.notDeepEqual(await canvas.screenshot(),before)
      if (id === 'bank') {
        // Both upward drags would put the eye below the same bank.
        // The second should barely move the view. Omit the control bars.
        const {x,y,width,height} = await canvas.boundingBox()
        const sample = async () => sharp(await canvas.screenshot())
          .extract({left:100,top:100,width:400,height:400}).resize(80,80).raw().toBuffer()
        const change = (a,b) => a.reduce((sum,v,i)=>sum+Math.abs(v-b[i]),0)/a.length
        const start = await sample()
        await page.mouse.move(x+width/2,y+height*.7)
        await page.mouse.down()
        await page.mouse.move(x+width/2,y+height*.4)
        const low = await sample()
        await page.mouse.move(x+width/2,y+height*.3)
        await page.mouse.up()
        assert(change(start,low)>5,'orbit should respond to a drag')
        assert(change(low,await sample())<2,'orbit should stop at the bank')
        await page.click('#home')
        assert(change(start,await sample())<1,'reset should restore the original view')
        if (!mode) await checkNarration(page)
      }
    }
    await page.addInitScript(()=>{HTMLCanvasElement.prototype.getContext = () => null})
    await page.goto(base+'valley-abbey/Explore.html')
    await page.locator('#retry').waitFor()
    assert.equal(await page.locator('#sound-toggle').count(),0)
    assert.equal(await page.locator('article:visible').count(),3)
    const noJS = await browser.newPage({javaScriptEnabled:false})
    await noJS.goto(base+'terrace-house/Explore.html')
    assert.equal(await noJS.locator('article:visible a.guide').count(),3)
    assert(await noJS.locator('canvas').isHidden())
    await noJS.close()
    assert.deepEqual(errors,[])
    console.log('PASS desktop and touch emulation, era comparison, deep links, flight controls, narration, no-WebGL fallback')
  } finally {
    await browser?.close()
    server.close()
  }
}

// Exercise installed, missing and late voices without playing audio.
function mockSpeech() {
  const speech = new EventTarget()
  const local = {lang:'en-GB',name:'Local English',localService:true}
  let voices = [{lang:'en-GB',name:'Network',localService:false},{lang:'fr-FR',localService:true}]
  speech.getVoices = () => voices
  speech.enable = () => {
    voices = [...voices,{lang:'en-US',localService:true},local]
    speech.dispatchEvent(new Event('voiceschanged'))
  }
  speech.readings = []
  speech.stops = 0
  speech.speak = item => speech.readings.push(item)
  speech.cancel = () => { speech.stops++ }
  Object.defineProperty(window,'speechSynthesis',{value:speech})
  Object.defineProperty(window,'SpeechSynthesisUtterance',{value:class {
    constructor(text) { this.text=text }
  }})
}

async function checkNarration(page) {
  const listen = page.locator('#listen')
  assert(await listen.isHidden())
  await page.evaluate(()=>speechSynthesis.enable())
  await listen.press('Enter')
  const entry = await page.evaluate(()=>{
    const [item] = speechSynthesis.readings
    return [item.voice.name,item.lang,item.text]
  })
  assert.deepEqual(entry,['Local English','en-GB',chapters[0].title+'\n\n'+chapters[0].text])
  await page.tap('#past')
  assert.equal(await listen.innerText(),'Stop')
  await page.tap('#next')
  assert.equal(await page.evaluate(()=>speechSynthesis.stops),1)
  await listen.tap()
  await page.evaluate(()=>speechSynthesis.readings[0].onend())
  assert.equal(await listen.innerText(),'Stop','ignore a late event from the previous chapter')
  await page.evaluate(()=>speechSynthesis.readings[1].onend())
  assert.equal(await listen.innerText(),'Listen')
  await listen.tap()
  await listen.tap()
  assert.equal(await page.evaluate(()=>speechSynthesis.stops),2)
  await listen.press('Enter')
  await page.evaluate(()=>speechSynthesis.readings[3].onerror())
  assert.match(await page.locator('#speech').textContent(),/could not read/)
  await listen.press('Enter')
  await page.tap('#flight')
  assert.equal(await page.evaluate(()=>speechSynthesis.stops),3)
  await page.keyboard.press('Escape')
  assert.equal(await listen.getAttribute('aria-pressed'),'false')
  await listen.press('Enter')
  await page.evaluate(()=>dispatchEvent(new Event('pagehide')))
  assert.equal(await page.evaluate(()=>speechSynthesis.stops),4)
  await page.evaluate(()=>{
    speechSynthesis.getVoices = () => { throw Error('Voice list unavailable') }
    speechSynthesis.dispatchEvent(new Event('voiceschanged'))
  })
  assert(await listen.isHidden())
}
