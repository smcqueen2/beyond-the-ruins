// Bundle the same models, shaders and light maps as the staged site. Only the
// capture browser sees the extra camera controls. No public viewer is modified.
import assert from 'node:assert/strict'
import {readFile,readdir} from 'node:fs/promises'
import {join,resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import {bundleViewer} from '../../../../scripts/wards/bundle.mjs'

const root=fileURLToPath(new URL('../../../../',import.meta.url))
const pages=join(root,'_build/pages')
const ogmore='castles/ogmore/threejs'
const scene=join(pages,ogmore,'scene')

function inject(anchor,code,prepare=text=>text){
  return {name:'film-camera',setup(api){
    api.onLoad({filter:/[\\/](app|viewer)\.js$/},async({path})=>{
      const text=await readFile(path,'utf8')
      assert.equal(text.split(anchor).length,2,'Missing camera setup point in '+path)
      return {contents:prepare(text).replace(anchor,anchor+'\n'+code)}
    })
  }}
}

const lens=`
  camera.position.copy(V(...eye))
  control.target.copy(V(...aim))
  camera.lookAt(control.target)
  camera.fov=fov
  camera.zoom=1
  // Pan around true vertical. An off-axis projection can leave the near
  // edge of the river sampling beyond the reflected camera's viewport.
  camera.clearViewOffset()
  const horizontal=Math.hypot(aim[0]-eye[0],aim[1]-eye[1])
  const pitch=Math.atan2(aim[2]-eye[2],horizontal)
  camera.rotateOnWorldAxis(camera.up,Math.atan(2*pan*camera.aspect*Math.tan(fov*Math.PI/360)/Math.cos(pitch)))
  era.compare(progress,progress===0||progress===1)
`

async function wardSource(){
  const media={}
  for(const file of await readdir(scene)){
    const name=/^(.+)-[a-f0-9]{16}\.(jpg|glb)$/.exec(file)
    if(name)media[name[1]]='../../../'+ogmore+'/scene/'+file
  }
  const hook=inject('lens();daylight();hash()',`
    window.takeFrame=({eye,aim,fov,pan,progress,seconds,light,gateOpen=1,exposure})=>{
      paused=true
      track=null
      time=seconds
      open=desired=gateOpen
      if(+look.value!==light){look.value=light;daylight()}
      ${lens}
      cancelAnimationFrame(frame)
      draw(performance.now(),exposure)
      if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('WebGL capture failed')
    }
  `,text=>text.replace(/const fast=travelling.*/, "const fast=false")
    .replace('function draw(now)','function draw(now,exposure)')
    .replace(/renderer\.toneMappingExposure=(.*)/,'renderer.toneMappingExposure=exposure??($1)'))
  const household=omitPractice(/[\\/]wards[\\/]life\.js$/,'company({practice:true},rehearsal,{drill:practice,partner})')
  const bundle=await bundleViewer(media,media,false,[hook,household])
  return bundle.outputFiles[0].text
}

// Keep the gate watch, trades and moving households. Omit sparring from
// every camera path in the film, including views through open gateways.
function omitPractice(filter,drill){
  return {name:'film-household',setup(api){
    api.onLoad({filter},async({path})=>{
      const text=await readFile(path,'utf8')
      assert.equal(text.split(drill).length,2,'Household schedule changed')
      return {contents:text.replace(drill,'')}
    })
  }}
}

async function ogmoreSource(){
  const hook=inject('window.lab={choose,ball,clay,current:giMode,fallback}',`
    const lowWater=water.position.y
    window.takeFrame=({eye,aim,fov,pan,progress,seconds,light,bridge,tideLevel})=>{
      if(!session.active)session.take(6,light,0,[innerWidth,innerHeight])
      if(fallback()||giMode()!==1)throw Error('Missing baked lighting')
      if(mode!==light)lightAt(light)
      ${lens}
      // Keep the chains, sentry signals and shadows in step with the leaf.
      if(bridge!==positionOnArc){
        positionOnArc=bridge
        turnBridge(bridge)
        live.invalidate()
        renderer.shadowMap.needsUpdate=true
      }
      // Use the tour's illustrative high water and its reflective plane.
      water.position.y=lowWater+(6.12-lowWater)*tideLevel
      pose(seconds)
      render()
      session.sync()
    }
  `)
  const household=omitPractice(/[\\/]household\.js$/,'if(posts.length)drill(detail,t)')
  const bundle=await build({entryPoints:[join(root,ogmore,'src/app.js')],
    nodePaths:[join(root,ogmore,'node_modules')],bundle:true,write:false,minify:true,plugins:[hook,household]})
  const file=(await readdir(scene)).find(f=>/^viewer-.*\.js$/.test(f))
  const staged=await readFile(join(scene,file),'utf8')
  const manifest=staged.indexOf('window.GUIDE_RECORDINGS=')
  const end=staged.indexOf('\n',manifest)
  assert.ok(manifest>0&&end>manifest)
  return staged.slice(0,end+1)+bundle.outputFiles[0].text
}

export async function openViewer(browser,id,width){
  const page=await browser.newPage({viewport:{width,height:width/2},reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const og=id==='ogmore'
  const js=await (og?ogmoreSource():wardSource())
  // Fulfil every request from the build, including fetch() and GLTF requests.
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url())
    if(url.origin!=='http://film.local')return route.abort()
    if(/\/(ward|viewer)-[a-f0-9]+\.js$/.test(url.pathname))
      return route.fulfill({contentType:'text/javascript',body:js})
    const path=resolve(pages,'.'+url.pathname)
    if(!path.startsWith(pages+sep))return route.abort()
    await route.fulfill({path}).catch(()=>route.abort())
  })
  await page.goto('http://film.local/castles/'+id+'/threejs/'+(og?'Ogmore':'Explore')+'.html?residents=full#restored')
  try{
    await page.waitForFunction(()=>document.body.dataset.ready&&window.takeFrame,null,{timeout:60000})
  }catch(error){
    console.log(errors,await page.locator('body').innerText())
    throw error
  }
  const info=await page.evaluate(()=>({...document.body.dataset}))
  if(!og)assert.ok(info.context==='lidar'&&info.bake==='cycles','Missing landscape or light maps')
  console.log(id,info)
  return {
    async capture(shot,warm=false){
      const data=await page.evaluate(({shot,warm})=>{
        window.takeFrame(shot)
        const canvas=document.querySelector('canvas')
        if(canvas.width!==innerWidth||canvas.height!==innerHeight)throw Error('Unexpected capture size')
        return warm?null:canvas.toDataURL('image/png').split(',')[1]
      },{shot,warm})
      assert.deepEqual(errors,[])
      if(warm)await page.waitForLoadState('networkidle')
      else return Buffer.from(data,'base64')
    },
    close:()=>page.close()
  }
}
