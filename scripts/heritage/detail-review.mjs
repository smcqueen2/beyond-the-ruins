// Fixed cameras without the reader, residents or moving water.
// Use a fresh page for each variant to isolate shader chunks and shadows.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {routes} from './tour/routes.mjs'
import {packSurfaces} from './surfaces.mjs'

const group = process.argv[2]
const shots = {
  setting:[['dolbadarn','pass'],['carew','millpond'],['ewloe','hollow'],['dolbadarn','pass','phone']],
  masonry:[['dolbadarn','threshold'],['dolbadarn','turn','phone','present',3],
    ['dolbadarn','hall'],['carew','wrong-door'],['tretower','crown']]
}
assert(Object.hasOwn(shots,group),'Choose setting or masonry')
const root = join(import.meta.dirname,'../..')
const deps = join(root,'castles/ogmore/threejs')
const require = createRequire(join(deps,'package.json'))
const out = join(root,'docs/review/preview-tours',group)
const maps = join(root,'_build/detail-review',group)
await mkdir(out,{recursive:true})
await packSurfaces(maps)

const code = require('esbuild').buildSync({
  stdin:{resolveDir:import.meta.dirname,contents:`
    import * as T from 'three'
    import {architecture,position} from './architecture.js'
    import {welshEnvironment} from './welsh-environment.js'
    window.capture = async ({id,key,era,light,mobile,entrance,group,before}) => {
      const start = performance.now()
      const renderer = new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
      renderer.localClippingEnabled = true
      renderer.shadowMap.enabled = true
      renderer.shadowMap.type = T.PCFSoftShadowMap
      renderer.toneMapping = T.ACESFilmicToneMapping
      renderer.setSize(innerWidth,innerHeight)
      const scene = new T.Scene()
      const env = group==='setting' && before ? undefined : welshEnvironment(id,entrance)
      if (env && before) env.fabric = false
      const model = await architecture(scene,mobile,env)
      if (!model.textured) throw Error('Missing castle finish')
      const {eye,look} = model.views.find(v=>v.key===key)
      const camera = new T.PerspectiveCamera(mobile?80:48,innerWidth/innerHeight,.045,model.radius*100)
      camera.position.copy(position(eye))
      camera.lookAt(position(look))
      model.era(era)
      model.light?.(light)
      renderer.toneMappingExposure = 1.1+1.1*(model.shelter?.(era,camera.position)||0)
      model.contact(renderer,scene,camera,era,model.reflect)
      renderer.render(scene,camera)
      const image = renderer.domElement.toDataURL('image/webp',.91)
      const {calls,triangles} = renderer.info.render
      return {image,calls,triangles,elapsed:Math.round(performance.now()-start)}
    }
  `},
  bundle:true,write:false,nodePaths:[join(deps,'node_modules')]
}).outputFiles[0].text

const browser = await require('playwright-core').chromium.launch({channel:process.env.CHANNEL || 'msedge'})
try {
  console.log('Chromium',browser.version())
  for (const [id,key,format='desktop',era='past',light=1] of shots[group]) for (const before of [true,false]) {
    const mobile = format==='phone'
    const viewport = mobile ? {width:390,height:844} : {width:1280,height:800}
    const page = await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',e=>{if (e.type()==='error') errors.push(e.text())})
    await page.route(/^https?:/,route=>{
      const {pathname} = new URL(route.request().url())
      if (pathname==='/') return route.fulfill({contentType:'text/html',body:
        '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><body>'})
      if (/^\/(scene|terrain)\.json$/.test(pathname)) return route.fulfill({path:join(root,'sites',id,pathname)})
      if (/^\/surfaces\/[a-z-]+\.jpg$/.test(pathname)) return route.fulfill({path:join(maps,pathname.slice(10))})
      return route.abort()
    })
    await page.goto('http://127.0.0.1/')
    await page.addScriptTag({content:code})
    const {image,...stats} = await page.evaluate(args=>window.capture(args),
      {id,key,era,light,mobile,entrance:routes[id].entrance,group,before})
    assert.deepEqual(errors,[])
    assert.match(image,/^data:image\/webp;base64,/)
    const file = [id,key,format,before?'before':'after'].join('-')+'.webp'
    await writeFile(join(out,file),Buffer.from(image.split(',')[1],'base64'))
    console.log(file,stats)
    await page.close()
  }
} finally {
  await browser.close()
}
