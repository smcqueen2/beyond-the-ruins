import {outcrops,flightGround} from './outcrops.js'
import {ground} from './ground.js'
import {rainOnTracks} from './rain-on-tracks.js'
import {water} from './water.js'
import {moatBoundary} from './margins.mjs'
import {rushes} from './rushes.js'
import {stonework} from './stone.js'
import {glazing,slateWindows} from './glazing.js'
import {wardCloth} from '../living/ward-cloth.js'
import {trestles} from './trestles.js'
import {timber} from './timber.js'
import {roofs} from './roofs.js'
import {countryside} from './countryside.js'
import {horizon} from './aerial.js'
import {headland,stacks,summitCover} from './tenby.js'
import {teifiBank} from './teifi.js'
import {riverBanks} from './river-banks.js'
import {passageLight,meter} from './passage-light.js'
import {passage} from './passage.mjs'
import {doors} from './threshold.js'
import {clouds} from './clouds.js'
import {cloudLight} from './cloud-light.js'
import {daylight as atmosphere} from '@og/daylight.js'
import {steelLight} from '@og/watchman.js'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {watchOrbit} from '../orbit-clearance.js'
import {scene,V,tex} from '@og/model.js'
import {washStrength} from '@og/surfaces.js'
import {flight} from '@og/flight.js'
import {finish} from '@og/finish.js'
import rig from '@og/rig.json'
import {guide} from './guide.js'
import {caption,write,guideURL,listening} from './reading.js'
import {marks,shot,ease} from './shots.mjs'
import {lighting,bindBounce} from './bounce.js'
import {lightField} from './daylight.js'
import {sunlight} from './sunlight.mjs'
import {section} from './section.js'
import {restoration} from './restoration.js'
import {courtLight} from './courts.js'
import {timberBeds} from './timber-beds.js'
import {stoneContact} from './stone-contact.js'
import {construct} from './fabric.js'
import {relief} from './relief.mjs'
import {landscape} from './landscape.js'
import {towerBanks} from './tower-banks.js'
import {greenstone} from './greenstone.js'
import {landing} from './landing.js'
import {keepBank,keepStair} from './skenfrith.js'
import {craft} from '../living/craft.mjs'
import {careFrame,careView} from '../living/horse-care.mjs'
import {roadView,roadFrame} from '../living/road.mjs'
import {meetingFrame} from '../living/riding-party.mjs'
import {scenes,delivery,viewpoints,settlement,riding,wagonFrame} from '../living/company.js'
import {population} from './life.js'
import {treeShade} from './habitat.js'
import {lowShade} from './root-light.js'
import template from './view.html'
import {localLoader} from '../journey-loader.mjs'
import {tourEra} from '../tour-era.js'

const $=s=>document.querySelector(s),params=new URLSearchParams(location.search)
const archive=window.WARD_ARCHIVE
const id=archive?.site.id||location.pathname.split('/').at(-3),base='../../../assets/ward-runtime/'
if(WARD_LOCAL&&!window.journey)localLoader(id)
const journey=window.journey
document.body.insertAdjacentHTML('beforeend',template)
for(const link of document.querySelectorAll('.back'))link.href=(archive?.home||'../../../')+'ruin.html?castle='+id
$('.home').href=(archive?.home||'../../../index.html')+'#explore'
if(archive){
  for(const link of document.querySelectorAll('a[href]')){
    const name=link.getAttribute('href').split('/').pop()
    if(!Object.hasOwn(archive.notices,name))continue
    link.href=URL.createObjectURL(new Blob([archive.notices[name]],{type:'text/plain;charset=utf-8'}))
    link.target='_blank'
  }
}
$('.evidence').href='https://github.com/smcqueen2/beyond-the-ruins/blob/main/castles/'+id+'/evidence/README.md'
async function main(){
  journey.progress(.1,'Reading the site plan')
  await journey.paint()
  let site=archive?.site
  if(!site){
    try{
      const response=await fetch(base+id+'.json?entrance=6')
      if(!response.ok)throw Error('Scene unavailable ('+response.status+')')
      site=await response.json()
    }catch(error){return journey.fail(error,'assets')}
  }
  const lite=params.has('lite'),canvas=$('canvas')
  const modest=lite||innerWidth<750||navigator.deviceMemory<=4||matchMedia('(pointer:coarse)').matches
  const preference=matchMedia('(prefers-reduced-motion: reduce)')
  const reduced=preference.matches
  let renderer
  try{renderer=new T.WebGLRenderer({canvas,powerPreference:modest?'default':'high-performance'})}
  catch(error){return journey.fail(error,'graphics')}
  const baked=lighting(site,base,archive)
  const heights=site.grid&&fetch(archive?.terrain||base+site.grid.url).then(async r=>{
    if(!r.ok)throw Error('Missing terrain')
    return relief(site.grid,await r.arrayBuffer())
  }).catch(error=>{console.warn(error);return null})
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.shadowMap.enabled=!lite
  renderer.shadowMap.type=T.PCFShadowMap
  const camera=new T.PerspectiveCamera(48,1,.08,2000)
  const control=new OrbitControls(camera,canvas)
  control.minDistance=.46
  control.maxDistance=600
  control.maxPolarAngle=Math.PI*.95
  const loader=new T.TextureLoader()
  const textures=Object.entries(modest?WARD_COMPACT:WARD_MEDIA).filter(([,uri])=>uri.endsWith('.jpg'))
  journey.progress(.17,'Loading the landscape and stonework')
  let loaded=0
  try{
    await Promise.all(textures.map(async ([key,url])=>{
      const t=tex[key]=await loader.loadAsync(archive?.media[key]||url)
      if(!key.endsWith('nor_gl'))t.colorSpace=T.SRGBColorSpace
      t.wrapS=t.wrapT=T.RepeatWrapping
      t.anisotropy=modest?2:4
      journey.progress(.17+.42*(++loaded/textures.length))
    }))
  }catch(error){return journey.fail(error,'assets')}
  const sky=tex['kloppenheim_03_puresky-tonemapped']
  const light=new T.HemisphereLight(rig.skyColor,rig.groundColor,1.6)
  const sun=new T.DirectionalLight()
  const reuseSun=sunlight(scene,sun,canvas)
  const length=Math.max(44,Math.min(155,Math.max(...site.radius)*1.17))
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-length,right:length,bottom:-length,top:length,near:1,far:length*5})
  sun.shadow.mapSize.setScalar(modest?1536:3072)
  sun.shadow.bias=-.00013;sun.shadow.normalBias=.035
  scene.add(sun,sun.target,light)
  journey.progress(.6,'Preparing the terrain and light maps')
  const [sample,maps]=await Promise.all([heights,baked])
  await journey.paint()
  const slider=construct(site)
  keepStair(site,scene)
  journey.progress(.76,'Building the walls and surroundings')
  await journey.paint()
  const build=section(scene,renderer,requestSection,reduced)
  function requestSection(){queueMicrotask(request)}
  const model=scene.children.filter(m=>m.isMesh)
  const fixed=model.filter(m=>!m.userData.option)
  stonework(site,model,tex,lite)
  // The sky dome belongs outside the static lightmap receiver list.
  const alignSky=atmosphere(scene,sky)
  const cloudDrift=clouds(scene)
  horizon(T.ShaderChunk,site)
  const skyAccess=lightField(fixed,modest)
  document.body.dataset.context=sample?'lidar':'fallback'
  $('#context').textContent=sample?'The surrounding hills use modern LiDAR. The yards, approaches and water levels are interpretations.':'The terrain data could not load. An illustrative landscape is shown.'
  site=moatBoundary(site)
  const land=landscape(site,modest,riverBanks(site,sample))
  // Balance the pasture against the same warm sun used on the masonry.
  // Keep a lighter straw colour around the dune sites.
  if(site.terrain==='dunes')land.land.material.color.setRGB(.74,.83,.98)
  else land.land.material.color.setRGB(.49,.72,.96)
  const lanes=ground(site,land.land,lite)
  if(!lite)lowShade(scene,land.land,sun,lanes)
  if(!lite)cloudLight(T.ShaderChunk,site.entrance.look,land.land,sun)
  treeShade(land.land)
  if(!lite)rushes(site,land.land,modest)
  const shadeGroves=lite?null:countryside(site,scene,land,modest)
  const saddle=headland(site,scene,land,sample)
  const cliffs=!lite&&outcrops(site,scene,land)
  const ledges=!lite&&stacks(site,scene,land,modest)
  const summit=site.id==='tenby'&&fixed.find(m=>m.material.surfaceId===20)
  if(summit)summitCover(summit.material,tex)
  const banks=greenstone(site,land,modest)
  const height=flightGround(land.height,cliffs,ledges,summit,landing(site,land.land),
    keepBank(site,land),towerBanks(site,land.land),banks,
    sample&&teifiBank(site,scene,land))
  skyAccess.add(land.land)
  const cycles=bindBounce(maps,fixed,land.land)
  glazing(site,scene,model)
  const furnished=model.concat(trestles(site,scene,fixed,land.height),wardCloth(T,site,scene,fixed,land.height,tex,modest))
  const era=restoration(site,scene,furnished,request,reduced,modest)
  const contact=stoneContact(land.land,fixed,era.survival,modest,site.id)
  const shadedCourt=courtLight(fixed,site.courtLight,contact)
  timberBeds(site,fixed,tex)
  // Autoplay is optional. A visitor stepping through the guide manually
  // can still compare eras. Direct exploration and flight have no switch.
  const direct=['fly','section','explore'].some(name=>params.get(name)==='1')
  let guided=params.get('tour')==='1'&&!direct
  const comparison=tourEra($('#timeline'),(t,settled)=>{
    era.compare(t,settled)
    $('#section').disabled=!settled||t!==1
    if(settled&&t===1)advance()
  },{after:$('#arrival h1'),pause:stop,entry:site.household})
  function compareStop(intro=false){
    $('#section').disabled=false
    $('#guide').setAttribute('aria-pressed',String(guided&&!fly))
    if(guided&&!fly){
      if(document.body.dataset.ready)daily.startTour()
      comparison.show(intro,intro?step:undefined,entrance)
    }
    else comparison.hide()
  }
  $('#name').textContent=site.name
  let entrance=false,walking=false,walkTime=0,hold=false,speed=1,arrived=false
  let walkSeconds,playBeforeWalk,move
  const points=marks(site)
  const chapters=new Map(site.chapters.map(item=>[item.key,item]))
  const narrator=listening(site,archive,$,advance)
  const ticks=$('.ticks'),sheet=$('#sheet')
  function expand(on){
    sheet.classList.toggle('expanded',on)
    $('#expand').setAttribute('aria-expanded',String(on))
    $('#expand').textContent=on?'Collapse':'Expand'
    request()
  }
  $('#expand').onclick=()=>{expand(!sheet.classList.contains('expanded'));pauseTour()}
  function counter(number){
    const bonus=number>site.landmarks+1
    $('.kicker small').textContent=bonus?'Life at the castle':number?'Stop '+String(number).padStart(2,'0')+' / '+String(site.landmarks+1).padStart(2,'0'):'Introduction'
    $('#book').href=guideURL(number===0?'ruins':number===1?'restored':bonus?'plan':views[index][0])
    ticks.replaceChildren()
    for(let i=1;i<=site.landmarks+1;i++){
      const tick=document.createElement('i')
      tick.classList.toggle('lit',i===number)
      ticks.append(tick)
    }
    expand(false)
    $('#text').scrollTop=0
  }
  document.body.dataset.bake=cycles?'cycles':'fallback'
  $('#baked').parentElement.hidden=!cycles
  $('#baked').onchange=request
  $('#lighting').textContent=cycles?'This castle has its own baked sky and reflected sunlight. Cutting away the walls switches off the bake.':'Using live daylight and estimated sky visibility.'
  const air=passageLight(modest)
  const post=!lite&&renderer.extensions.has('EXT_color_buffer_float')?finish(renderer,scene,camera,sun,air):null
  if(post)post.mist.value=0
  rainOnTracks(site,scene,land.land,fixed,tex,{shadedCourt,modest,lite,screen:!!post})
  const tide=water(site,scene,saddle||land.land,tex,modest,post,lite?null:skyAccess)
  let frame=0,paused=true,last=0,time=0,index=0,until=0,touring=false,fly=false,open=1,desired=1,moving=false
  const route=passage(site),shut=doors(route)
  timber(site,scene,furnished,tex,modest)
  roofs(site,model,tex,modest)
  slateWindows(site,scene,model)
  const {tick:animate,tracks,rehearsal}=population(site,land,request,route)
  const life=scenes(site.id,land.height),porter=delivery(life)
  const falconer=life.find(plan=>plan.kind==='falcon')
  const wagons=new Map(life.filter(p=>p.carriage).map(p=>[p.key,wagonFrame(p)]))
  const handlers=new Map()
  for(const plan of life){
    const care=careView(plan)
    if(care)handlers.set(care.key,careFrame(plan))
    if(plan.kind==='mount')handlers.set('daily-meeting',meetingFrame(plan.id))
    if(plan.carriage)handlers.set(roadView(plan.id).key,roadFrame(plan.id))
  }
  const shots=site.views.filter(([key])=>['household-walk','practice-yard','provisions'].includes(key))
    .map(([key,,eye,look])=>({key,eye,look,path:key==='household-walk'?site.paths[0]:null}))
  const daily=settlement(T,scene,life,{
    shots,urls:archive?.media||WARD_MEDIA,tex,lite,compact:modest,redraw:request})
  const everyday=viewpoints(life)
  const exchange=everyday.find(v=>v.key==='daily-exchange')
  if(exchange)handlers.set(exchange.key,{offset:0,scale:1.11})
  for(const {key,label,eye,look,note} of everyday)site.views.push([key,label,eye,look,note])
  const ride=riding(site.id,land.height)
  if(ride){
    site.views.push(['daily-ride',ride.label,ride.eye,ride.look(0),ride.note])
    const {key,label,eye,look,note}=ride.seat
    site.views.push([key,label,eye,look,note])
  }
  const portraits=new Map([['household-walk','walker'],['provisions','carrier'],['practice-yard','drill'],['watch','lookout']])
  const offset=new T.Vector3()
  let track
  const flags=scene.children.filter(o=>o.userData.option==='streamer').map(o=>[o.geometry.attributes.position,o.geometry.attributes.position.array.slice()])
  const story=guide(site,camera,manual,showRuins,stop)
  $('#pins').onchange=request
  const select=$('#stops'),look=$('#light')
  const {views}=site
  views.forEach(([key,label],i)=>select.add(new Option((i<site.landmarks?String(i+2).padStart(2,'0'):'Life')+'  ·  '+label,key)))
  rig.lights.forEach(([label],i)=>look.add(new Option(label,String(i))))
  let haze=0
  function daylight(){
    const mode=+look.value
    const [,dir,col,power,skyPower]=rig.lights[mode]
    sun.position.copy(V(...dir)).normalize().multiplyScalar(length*2.1)
    sun.color.setHex(col);sun.intensity=power
    if(power)shadeGroves?.(sun.position)
    steelLight.value=mode
    alignSky(mode,sun.position.clone().normalize())
    // Broad sites such as Kenfig need a longer clear foreground.
    haze=scene.fog.density*Math.min(1,95/Math.max(...site.radius))
    light.intensity=skyPower*1.13
    request()
  }
  // Only lower the camera-motion budget on known slow adapters. An
  // unidentified GPU keeps the normal settings, as does a stationary
  // visitor playing the scene. Allocate once at draw time so a wheel
  // step or repeated flight inputs cannot reset an unchanged buffer.
  const gl=renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info')
  const slow=/Intel.*HD Graphics [45]\d{3}|SwiftShader|llvmpipe/i.test(
    gl.getParameter(info?.UNMASKED_RENDERER_WEBGL||gl.RENDERER))
  const viewport=new T.Vector2()
  function resolution(travelling){
    const width=innerWidth,height=innerHeight
    const pixels=lite?440000:slow&&travelling?430000:travelling||!paused?690000:modest?1150000:2350000
    const ratio=Math.min(devicePixelRatio,Math.sqrt(pixels/(width*height)))
    renderer.getSize(viewport)
    if(viewport.x!==width||viewport.y!==height||renderer.getPixelRatio()!==ratio)
      renderer.setDrawingBufferSize(width,height,ratio)
  }
  // Widen the lens on phones instead of moving the camera backwards
  // through the wall. Interpolate the lens and reading offset with the shot.
  function optics(i,inside=entrance&&arrived){
    const r=camera.aspect
    if(fly)return [1,0,0]
    if(i<0){
      const zoom=site.entrance.zoom??.84,h=innerHeight
      if(r>=1)return [zoom,h<=540?-.18:-.105,.045]
      let scale=Math.min(zoom,Math.max(.47,r*1.28)),y=.134
      // Leave the gate walk's interior endpoint alone. Use the same
      // exterior framing for both dates, including throughout the reveal.
      const compact=innerWidth<=480&&h<=680
      if(!inside&&innerWidth<=900&&h>540&&(compact||h>680)){
        // Bottom of the era switch and top of the collapsed reading panel.
        const top=compact?166:189,bottom=h-(compact?147+.18*h:175+Math.min(.25*h,219))
        if(id==='kenfig'){
          // At unit zoom the gate spans .53 frame heights. Its midpoint
          // is .087 above the sight line. Fit it with a small margin.
          scale=Math.min(scale,(bottom-top-14)/(.535*h))
          y=(h-bottom-top)/(2*h)-.087*scale
        }else if(id==='criccieth'||id==='rhuddlan'){
          // Keep the threshold visible between the flanking towers.
          const drop=id==='criccieth' ? .39 : .335
          y=Math.max(y,Math.min(compact ? .236 : .267,.5+drop*scale-(bottom-24)/h))
        }
      }
      return [scale,0,y]
    }
    const [key,,eye,look]=views[i],people=i>=site.landmarks
    const phone=innerWidth<=900&&innerHeight>540
    let zoom=key==='practice-yard'?Math.min(1,r*.815):
      people?Math.min(1,Math.max(.68,r*1.16)):Math.min(1,Math.max(.66,r*1.56))
    if(key===porter.key){
      // Keep both hands inside even narrow portrait viewports.
      const scale=Math.min(phone?.395:.49,(exchange?.71:.79)*r)
      if(document.body.classList.contains('clean')||document.body.classList.contains('muted'))return [scale,0,0]
      if(!phone)return [.49,-.12,.085]
      return [scale,0,sheet.classList.contains('expanded')?.15:.052]
    }
    if(key==='daily-saddle'){
      const clean=document.body.classList.contains('clean')||document.body.classList.contains('muted')
      if(clean)return [.435,0,0]
      if(!phone)return [.46,-.145,.115]
      const bottom=sheet.getBoundingClientRect().top/innerHeight
      return [.375,0,T.MathUtils.clamp(.90-bottom,.095,.16)]
    }
    // Leave room for the horse to toss its head, including when the
    // visitor hides the controls. Keep the camera clear of the walls.
    const handler=handlers.get(key)
    const pair=phone&&r<1&&(wagons.get(key)||handler)
    const shift=pair?pair.offset/r:0
    if(pair)zoom=Math.min(zoom,r*pair.scale)
    // View Kenfig's inspection through the open end of the awning.
    // Keep the hand and the apple at the same apparent size from here.
    if(key===exchange?.key&&site.id==='kenfig')zoom*=1.48
    const radius=key==='daily-ride'?Math.hypot(eye[0]-look[0],eye[1]-look[1]):0
    if(radius)zoom*=Math.min(1,radius/4.25)
    if(r<1&&Math.hypot(...eye.map((x,j)=>x-look[j]))>24)zoom/=Math.min(2.18,1.03*zoom/r)
    if(document.body.classList.contains('muted')||people&&document.body.classList.contains('clean'))return [zoom,shift*zoom,0]
    if(people&&!phone)zoom*=.88
    if(people&&!sheet.classList.contains('expanded')){
      // Extents above and below the target at unit zoom. Allow for the
      // swinging foot, upraised weapons and the basket on the ground.
      // On phones keep the wing tips inside the view and leave room
      // below the fish seller for the two inclined trays. The crown
      // of the visiting clerk's hat needs space below the date.
      const [above,below]=phone&&key==='daily-passenger'?[.361,.345]:
        phone&&key===falconer?.key?[.37,.40]:
        phone&&key==='daily-craft'&&craft[site.id][0]==='fish'?[.33,.515]:
        key==='provisions'?[.29,.48]:key==='household-walk'?[.32,.45]:
        key==='watch'?[.42,.35]:radius?[1.55/radius,1.65/radius]:[.33,.36]
      const h=innerHeight,top=$('#timeline').getBoundingClientRect().bottom
      let bottom=(phone?sheet:$('footer')).getBoundingClientRect().top
      if(bottom>top+50){
        let fit=Math.min(zoom,(bottom-top-18)/((above+below)*h))
        let x=phone?shift*fit:handler?-.087:-.184
        if(key==='practice-yard'&&!phone){
          // The two guards reach .49 frame heights left and .56 right
          // of the target at unit zoom. Keep the rear boot off the text.
          const panel=sheet.getBoundingClientRect()
          const centre=(.5-x)*innerWidth
          if(panel.right>0&&(centre-.49*fit*h<panel.right+12||centre+.56*fit*h>innerWidth-12)){
            const beside=(innerWidth-panel.right-24)/(1.05*h)
            const over=(panel.top-top-18)/((above+below)*h)
            // If neither area fits the margins, keep the original lens.
            if(over>0&&over>beside){
              // Square windows often have more room above the panel.
              bottom=panel.top
              fit=Math.min(fit,over)
              x=0
            }else if(beside>0){
              fit=Math.min(fit,beside)
              x=(.07*fit*h-panel.right)/(2*innerWidth)
            }
          }
        }
        const low=.5+below*fit-(bottom-8)/h,high=.5-above*fit-(top+8)/h
        return [fit,x,T.MathUtils.clamp(phone?.12:.012,low,high)]
      }
    }
    return [zoom,phone?shift*zoom:handler?-.087:people?-.184:-.134,phone?.12:people?.012:.036]
  }
  let wheel=0
  function lens(){
    clearTimeout(wheel);wheel=0
    camera.aspect=innerWidth/innerHeight
    const [zoom,x,y]=optics(entrance?-1:index)
    let values=[zoom,x,y]
    if(walking){
      // A walk from the entrance to itself ends inside the gate.
      const t=walkTime/walkSeconds,end=optics(move.to,entrance&&move.to===-1)
      const weight=1-.8*Math.sin(Math.PI*t)**2
      values=values.map((v,k)=>T.MathUtils.lerp(v,end[k],ease(t))*(k?weight:1))
    }
    camera.zoom=values[0]
    camera.setViewOffset(innerWidth,innerHeight,values[1]*innerWidth,values[2]*innerHeight,innerWidth,innerHeight)
  }
  let steering=false
  const busy=()=>walking||(document.body.dataset.era==='building'&&!comparison.moving)
  // Castle Hill's sea is a polygon around the headland. Give it the
  // same camera clearance as the open coastal water planes.
  const seaLevel=site.id==='tenby'?site.pool[1]:site.water?.[3]??-100
  const leave=flight({camera,canvas,control,height,floor:seaLevel+.3,
    request,busy,resize:on=>{
      steering=!!on
      // Flight requests its own moving frames, but its settle timer
      // only calls resize. Present the full-quality view on that frame.
      if(!steering)request()
    },mode:on=>{
      fly=on;steering=false;track=null;lens();stop()
      const intro=entrance&&document.body.dataset.view==='ruins'
      if(!era.whole||comparison.moving||intro)era.reset(!on&&intro)
      compareStop(intro)
      $('details').open=false;request()
    },resume:request})
  function request(){
    if(!frame&&!document.hidden)frame=requestAnimationFrame(draw)
  }
  function draw(now){
    frame=0
    const dt=Math.min(.11,(now-last)/1000)
    last=now
    if(walking&&!hold&&!$('dialog[open]')&&!$('details').open)advanceWalk(dt)
    // Hold the eye on moving household stops while their subjects are absent.
    if(!paused&&era.whole&&!comparison.moving)time+=dt
    if(open!==desired)open=reduced?desired:open+Math.sign(desired-open)*Math.min(Math.abs(desired-open),dt*.43)
    const complete=build.whole&&era.whole
    if(complete&&!wasWhole)recover()
    wasWhole=complete
    const shade=build.whole?era.shade:0
    skyAccess.strength.value=$('#shade').checked?shade:0
    contact.value=build.whole&&$('#shade').checked?1-shade:0
    cycles?.set($('#baked').checked?shade:0,+look.value)
    washStrength.value=$('#wash').checked?era.shade:0
    slider(open)
    shut(complete,open)
    document.body.dataset.gates=open===1?'open':open===0?'closed':'moving'
    land.tick(time)
    cloudDrift.at(time)
    for(const [p,original] of flags){
      for(let i=0;i<p.count;i++)p.setZ(i,original[3*i+2]+.113*Math.sin(3.5*time+original[3*i]*3.78+original[i*3+1]*.74))
      p.needsUpdate=true
    }
    // Exclude the wearer's headgear only in first-person views.
    const near=track===porter.carry ? .29 : ride&&track===ride.aboard ? .36 : .08
    if(camera.near!==near){camera.near=near;camera.updateProjectionMatrix()}
    if(track===porter.carry||ride&&track===ride.aboard||exchange?.track&&track===exchange.track){
      const {eye,look}=track(time)
      camera.position.copy(V(...eye))
      control.target.copy(V(...look))
      camera.lookAt(control.target)
    }else if(exchange&&track===exchange){
      control.target.copy(V(...exchange.follow(time)))
      camera.lookAt(control.target)
    }else if(track===ride&&ride){
      control.target.copy(V(...ride.look(time)))
      camera.lookAt(control.target)
    }else if(track){
      const next=track(time)
      camera.position.sub(offset).add(next)
      control.target.sub(offset).add(next)
      offset.copy(next)
    }
    story.project(!entrance&&!fly&&!walking&&(index===0||views[index][0]==='plan'))
    const showPeople=complete&&$('#people').checked
    const distance=camera.position.distanceTo(control.target)
    const subject=post&&showPeople&&!fly&&!entrance&&!walking&&distance<6&&portraits.get(views[index][0])
    animate(camera,time,showPeople,open,subject)
    daily(camera,time,showPeople,!entrance&&!walking&&!fly&&views[index][0])
    // A distant overhead stop can sit several hundred metres from the
    // plan. Cap optical depth there while retaining haze on distant hills.
    scene.fog.density=fly?haze:Math.min(haze,.38/Math.max(1,camera.position.distanceTo(control.target)))
    // Match the exposure latitude used in Ogmore's enclosed rooms.
    const {here,inside}=shade?meter(camera,skyAccess.cover):{here:0,inside:0}
    air.set(shade*inside)
    renderer.toneMappingExposure=1+shade*(1.85*here+.6*(inside-here))
    if(steering&&busy())steering=false
    const travelling=(walking&&!hold)||moving||!!wheel
    resolution(travelling||steering)
    const fast=travelling||!paused||open!==desired||document.body.dataset.era==='building'
    if(!lite)reuseSun(time,look.value,open,build.whole?document.body.dataset.era:'section')
    tide(time,fast)
    if(post){
      post.focus.value=subject?distance:0
      const cast=document.body.dataset
      const blades=subject==='drill'&&!paused&&cast.drill==='full'&&cast.partner==='full'
      post.expose(time,blades?1:0,rehearsal)
      const preview=fast||slow&&steering
      post(null,preview,{moving:preview})
    }else renderer.render(scene,camera)
    if(!paused&&era.whole||open!==desired||walking&&!hold)request()
    if(!document.body.dataset.ready){
      if(gl.isContextLost()||!gl.drawingBufferWidth||!gl.drawingBufferHeight||gl.getError()!==gl.NO_ERROR)
        return journey.fail(Error('Could not render the first frame'),'graphics')
      document.body.dataset.ready='yes'
      journey.ready()
      if(guided&&!fly)daily.startTour()
    }
  }
  function pauseTour(){
    touring=false;clearTimeout(until)
    $('#tour').setAttribute('aria-pressed','false');$('#tour').textContent='Autoplay'
  }
  function stop(){
    pauseTour()
    narrator.stop()
  }
  function transcript(){
    const panel=$(entrance?'#arrival':'#caption')
    return [panel.querySelector('h1').textContent+'.',panel.querySelector('p').textContent,
      panel.querySelector('.detail').textContent].filter(Boolean).join(' ')
  }
  function narrate(){
    clearTimeout(until)
    narrator.read(entrance&&arrived?'inside':document.body.dataset.view,transcript())
  }
  function advance(delay){
    clearTimeout(until)
    if(!touring||narrator.busy)return
    until=setTimeout(()=>{
      if(document.hidden||!era.whole||comparison.moving||$('details').open||$('dialog[open]')){advance(600);return}
      if(index===site.landmarks-1)story.finish()
      else travel(index+1)
    },delay??Math.max(8400,transcript().length*66))
  }
  function frameStop(){
    const [key,,eye,look]=views[index]
    lens()
    track=key===porter.key?porter.carry:key==='daily-ride'?ride:key==='daily-saddle'?ride?.aboard:
      key===exchange?.key?exchange.track||exchange:tracks.get(key)
    offset.setScalar(0)
    camera.position.copy(V(...eye));control.target.copy(V(...look))
    syncCamera()
  }
  function visit(n){
    cancelWalk()
    leave()
    if(entrance){
      entrance=false
      control.enabled=true
      document.body.classList.remove('entrance')
    }
    if(!era.whole||comparison.moving||!$('#year').textContent)era.reset()
    compareStop()
    index=(n+views.length)%views.length
    const [key,name,,,text]=views[index]
    select.value=key
    counter(index+2)
    caption($('#caption'),chapters.get(key),text,site.history?.[key])
    $('#next span').textContent=index===site.landmarks-1||index===views.length-1?'Finish':'Next stop'
    $('#caption h1').textContent=name
    $('#more').hidden=!site.history?.[key]
    document.body.dataset.view=key
    if(location.hash!=='#'+key)history.replaceState(null,'','#'+key)
    if(tracks.has(key)||key.startsWith('daily-')||['practice-yard','provisions'].includes(key))build.reset()
    frameStop()
    narrate()
    request()
  }
  function manual(i){
    stop()
    if(i<0)atGate(i===-1)
    else visit(i)
  }
  function motion(on){
    paused=!on
    const button=$('#motion')
    button.setAttribute('aria-pressed',String(on))
    button.setAttribute('aria-label',on?'Pause scene motion':'Play scene motion')
    button.querySelector('span').textContent=on?'Pause scene':'Play scene'
    button.querySelector('path').setAttribute('d',on?'M8 4v16M16 4v16':'M6 3l14 9L6 21z')
    last=performance.now();lens();request()
  }
  let wasWhole=true
  // Montgomery's approach banks rise above the stone shelves and
  // remain in both eras. Reuse the same surface as the flight controls.
  const obstacles=banks?[...era.walls,banks]:era.walls
  const {syncCamera,recover}=watchOrbit(control,obstacles,()=>!walking&&!fly,
    (mesh,p,v)=>mesh===banks||era.standingWall(mesh,p,v))
  control.addEventListener('change',request)
  control.addEventListener('start',()=>{stop();track=null;moving=true})
  control.addEventListener('end',()=>{moving=false;request()})
  // OrbitControls emits both start and end before the next animation
  // frame for each wheel step. Group trackpad momentum into one gesture
  // and restore the full still once it settles. Flight owns its own timer.
  canvas.addEventListener('wheel',event=>{
    if(lite||!control.enabled||!event.defaultPrevented)return
    clearTimeout(wheel)
    wheel=setTimeout(()=>{wheel=0;request()},240)
  },{passive:true})
  $('#tour').onclick=()=>startTour()
  function startTour(){
    if(touring){stop();return}
    guided=true
    build.reset()
    touring=true
    $('#tour').textContent='Pause tour';$('#tour').setAttribute('aria-pressed','true')
    visit(index>=site.landmarks-1?0:index)
    playLife()
  }
  function previous(){stop();travel(index-1)}
  function next(){
    stop()
    if(index===site.landmarks-1||index===views.length-1)story.finish()
    else travel(index+1)
  }
  $('#prev').onclick=previous
  $('#next').onclick=next
  $('#guide').onclick=()=>{
    if(fly||walking||!guided){
      guided=true
      if(entrance)atGate(document.body.dataset.view!=='ruins')
      else{build.reset();manual(index);playLife()}
    }else if(entrance)step()
    else $('#map').click()
  }
  // Enable motion from the introduction, including lightweight tours.
  // The clock itself waits for the restoration. Keep explicit pauses.
  let intent
  function playLife(){
    motion(intent??(!preference.matches&&(guided||!lite)&&params.get('play')!=='0'))
  }
  $('#motion').onclick=()=>{intent=paused;motion(intent)}
  select.onchange=()=>manual(select.selectedIndex)
  look.onchange=daylight
  $('#people').onchange=request
  $('#shade').onchange=request
  $('#notes').onchange=e=>{
    document.body.classList.toggle('muted',!e.target.checked)
    lens()
    request()
  }
  $('#voices').onchange=narrate
  $('#listen').onclick=()=>{$('#voices').checked=!$('#voices').checked;narrate()}
  $('#wash').onchange=request
  const bridge=site.paths.some(path=>path[8])
  const gateLabel=()=>bridge?(desired?'Raise bridges and close gates':'Lower bridges and open gates'):(desired?'Lower grilles':'Raise grilles')
  $('#gate').textContent=gateLabel()
  $('#gate').hidden=!site.gates.length&&!bridge
  $('#gate').onclick=()=>{
    desired=1-desired;$('#gate').textContent=gateLabel()
    $('details').open=false
    last=performance.now();request()
  }
  const clean=on=>{
    $('details').open=false;document.body.classList.toggle('clean',on);$('#return').hidden=!on
    if(!entrance&&index>=site.landmarks){lens();request()}
  }
  $('#hide').onclick=()=>clean(true)
  $('#return').onclick=()=>clean(false)
  function arrival(restored){
    document.body.dataset.view=restored?'restored':'ruins'
    compareStop(!restored)
    counter(+restored)
    $('#arrival h1').textContent=restored?(arrived?'Inside the entrance':'At the entrance'):site.name+' today'
    const intro=site.entrance.text,lead=document.createElement('strong')
    const parts=chapters.get(document.body.dataset.view).paragraphs[0]
    if(arrived)lead.textContent=route.inside
    else if(restored)write(lead,parts)
    else write(lead,[...parts.slice(0,-1),parts.at(-1).split(' Step beyond the ruins ')[0]])
    $('#arrival p').replaceChildren(lead,restored?'':intro.slice(lead.textContent.length))
    $('#arrival .detail').textContent=restored&&!arrived?site.summary:''
    $('#walk').hidden=!restored
    $('#walk').textContent=arrived?'Replay entry':'Enter gate'
    $('#gate').disabled=walking
    narrate()
    $('#step span').textContent=restored?'Next stop':'Step beyond the ruins'
    $('#today').hidden=!restored
    $('#photo-link').hidden=restored
    $('#step').disabled=false
    history.replaceState(null,'',restored?'#restored':'#ruins')
    request()
  }
  function atGate(restored,inTour=true){
    cancelWalk();stop();leave();clean(false)
    guided=inTour
    arrived=false
    $('details').open=false
    entrance=true
    document.body.classList.add('entrance')
    index=0;track=null
    open=desired=1
    $('#gate').textContent=gateLabel()
    build.reset()
    era.reset(!restored)
    camera.position.copy(V(...site.entrance.eye))
    control.target.copy(V(...site.entrance.look))
    control.enabled=true
    syncCamera()
    arrival(restored)
    playLife()
  }
  function showRuins(){atGate(false)}
  function step(){
    if(walking||fly||$('#step').disabled)return
    if(document.body.dataset.view==='restored'){travel(0);return}
    narrator.stop()
    comparison.hide()
    $('#step').disabled=true
    control.enabled=false
    era.restore(()=>{
      control.enabled=true
      arrival(true)
      playLife()
      $('#step').focus({preventScroll:true})
    })
  }
  function cancelWalk(){
    if(!walking)return
    walking=false
    move=null
    canvas.style.opacity=''
    document.body.classList.remove('walking')
    $('#journey').hidden=true
    $('#gate').disabled=false
    control.enabled=true
    motion(playBeforeWalk)
  }
  function advanceWalk(dt){
    walkTime=Math.min(walkSeconds,walkTime+dt*speed)
    const t=walkTime/walkSeconds
    const {eye,look,opacity=1}=move.sample(t)
    camera.position.copy(V(...eye))
    control.target.copy(V(...look))
    camera.lookAt(control.target)
    canvas.style.opacity=String(opacity)
    lens()
    $('#journey progress').value=t
    $('#remaining').textContent=Math.ceil((walkSeconds-walkTime)/speed)+'s'
    if(t===1){
      const {finish}=move
      cancelWalk()
      finish()
      $(entrance?'#step':'#next').focus({preventScroll:true})
    }
  }
  function playMove(to,title,clip,finish){
    if(walking)return
    clearTimeout(until)
    narrator.stop()
    comparison.hide()
    build.reset()
    era.reset()
    track=null
    $('details').open=false
    clean(false)
    open=desired=1
    $('#gate').textContent=gateLabel()
    if(preference.matches){finish();return}
    $('#gate').disabled=true
    move={...clip,to,finish}
    walkSeconds=move.seconds
    playBeforeWalk=!paused
    walkTime=0;walking=true;hold=false
    document.body.classList.add('walking')
    $('#journey').hidden=false
    $('#destination').textContent=title
    $('#pause').textContent='Pause'
    $('#pause').focus({preventScroll:true})
    control.enabled=false
    motion(true)
    advanceWalk(0)
  }
  function travel(to){
    if(walking)return
    const from=entrance?-1:index
    const finish=()=>to===-1?atGate(true,guided):visit(to)
    if(!guided||Math.max(from,to)>=site.landmarks){finish();return}
    const leg=Math.max(from,to)
    const profile=site.shots[views[leg][0]]
    // Visitors who chose to explore the inside of the gate are now
    // beneath a roof. Leave that interior with a short, separate edit.
    const clip=entrance&&arrived?shot(route.pose(1),points[1],null):
      shot(points[leg],points[leg+1],profile)
    const sample=t=>clip.sample(from<to?t:1-t)
    playMove(to,to<0?'At the entrance':views[to][1],{...clip,sample},finish)
  }
  $('#walk').onclick=()=>{
    if(!entrance||document.body.dataset.view!=='restored'||walking||fly)return
    stop()
    playMove(-1,'Inside the entrance',{
      seconds:Math.max(5,Math.min(12,route.distance/3)),
      sample:t=>route.pose(ease(t))
    },()=>{arrived=true;const {eye,look}=route.pose(1)
      camera.position.copy(V(...eye));control.target.copy(V(...look));syncCamera()
      lens();arrival(true)
    })
  }
  $('#pause').onclick=()=>{
    hold=!hold;$('#pause').textContent=hold?'Resume':'Pause'
    motion(!hold)
  }
  function pace(value){
    speed=value
    for(const b of document.querySelectorAll('[data-speed]'))b.setAttribute('aria-pressed',String(+b.dataset.speed===value))
    if(walking)advanceWalk(0)
  }
  for(const b of document.querySelectorAll('[data-speed]'))b.onclick=()=>pace(+b.dataset.speed)
  $('#skip').onclick=()=>advanceWalk(walkSeconds)
  preference.addEventListener('change',()=>{
    if(preference.matches){
      if(walking)$('#skip').click()
      intent=false
      motion(false)
    }
  })
  $('#step').onclick=step
  $('#today').onclick=showRuins
  $('#fullscreen').hidden=!document.fullscreenEnabled
  $('#fullscreen').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
  canvas.addEventListener('pointerdown',()=>$('details').open=false)
  addEventListener('keydown',e=>{
    if($('dialog[open]')||fly||e.target.matches('select,input'))return
    if(walking){
      if(['Escape','ArrowRight','ArrowLeft'].includes(e.key)&&!e.repeat){e.preventDefault();$('#skip').click()}
      if(['1','2','4'].includes(e.key))pace(+e.key)
      return
    }
    if(entrance){
      if(e.repeat)return
      if(e.key==='ArrowRight')step()
      if(e.key==='ArrowLeft'||e.key==='Escape')showRuins()
      return
    }
    if(e.repeat)return
    if(e.key==='Escape'){stop();clean(false)}
    if(e.key==='ArrowRight')next()
    if(e.key==='ArrowLeft')previous()
    if(e.key.toLowerCase()==='b'&&(site.gates.length||bridge))$('#gate').click()
  })
  addEventListener('resize',()=>{if(!walking&&!entrance&&!fly&&!moving)frameStop();else lens();request()})
  addEventListener('pagehide',stop)
  canvas.addEventListener('webglcontextlost',stop)
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){if(narrator.busy)stop()}
    else{last=performance.now();request()}
  })
  const opening=key=>['entrance','ruins','tour-ruins'].includes(key)||(!key&&!direct)
  const hash=()=>{
    const key=location.hash.slice(1)
    if(key==='restored')return atGate(true)
    if(opening(key))return showRuins()
    manual(Math.max(0,views.findIndex(view=>view[0]===key)))
  }
  addEventListener('hashchange',hash)
  // Light the outside of the entrance with the site's available presets.
  const {eye,look:target}=site.entrance
  if(opening(location.hash.slice(1))||location.hash==='#restored'){
    const x=eye[0]-target[0],y=eye[1]-target[1]
    if(y>-.5*Math.abs(x))look.value=x>0?'1':'2'
  }
  journey.progress(.94,'Lighting the first view')
  $('.kicker small').dataset.period='c. '+site.entrance.year
  lens();daylight();hash()
  if(!entrance&&(guided||location.hash.startsWith('#daily-')))playLife()
  if(!entrance&&params.get('section')==='1')$('#section').click()
  if(!entrance&&params.get('fly')==='1')$('#fly').click()
}
main().catch(error=>journey.fail(error))
