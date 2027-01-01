// Read the same sources as the catalogue and builders. Keep chapters distinct
// from optional activities, journey segments and individual camera positions.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {runInNewContext,Script} from 'node:vm'
import {join} from 'node:path'
import {legacy,records,root,checkID} from '../community/content.mjs'
import {wardSite} from '../wards/readings.mjs'
import {passage} from '../wards/passage.mjs'
import {validate} from '../wards/validate.mjs'
import {key as bakeKey,hash} from '../wards/bake-key.mjs'
import {relief,groundAt} from '../wards/relief.mjs'
import {entranceFor} from '../wards/entrances.mjs'
import {loadModel} from '../heritage/model.mjs'
import {court,householdWidth} from '../heritage/placement.mjs'
import {heightAt} from '../heritage/groves.mjs'
import {routes} from '../heritage/tour/routes.mjs'
import {opening,stops} from '../../castles/ogmore/threejs/src/stories.js'
import {stops as coity} from '../../castles/coity/threejs/src/stories.js'
import {chapters as newcastle} from '../../castles/newcastle/threejs/src/chapters.mjs'

const individual = new Map([['ogmore',[opening,...stops]],['coity',coity],['newcastle',newcastle]])
const read = file => readFile(join(root,file),'utf8')
const metres = n => Number.isFinite(n) ? +n.toFixed(3) : null
const require=createRequire(join(root,'castles/ogmore/threejs/package.json'))
const contextOptions={timeout:30000,contextCodeGeneration:{strings:false,wasm:false}}

function section(source,start,end) {
  const a=source.indexOf(start),b=source.indexOf(end,a+start.length)
  assert(a>=0 && b>a,'Review the camera adapter for '+start)
  return source.slice(a,b)
}

// Reuse the viewer functions that resolve the lens for the opening. The
// Ogmore phone view expands the frustum again after its FOV adjustment.
// Other view offsets only shift the optical centre. Use a notional 3 m
// segment perpendicular to the line of sight at the focus distance. This
// compares framing, not a particular gate, its depth, visibility or size.
async function openingLenses() {
  const T=require('three')
  const app=await read('castles/ogmore/threejs/src/app.js')
  const viewer=await read('scripts/wards/viewer.js')
  const tour=await read('scripts/heritage/tour/camera.js')
  const ogmore=new Script(section(app,'function frameTour(','function resize(')+
    section(app,'const lens=walkLens',';request()'))
  const ward=new Script(section(viewer,'function optics(','  let steering=')+'\nlens()')
  const heritage=new Script(section(tour,'function shot(','  function set(')+
    "\nframe(shot('entrance').fov,shift('entrance',false))")
  const baseFov=+viewer.match(/new T\.PerspectiveCamera\(([\d.]+),/)?.[1]
  assert.ok(baseFov>0,'Review the ward lens')
  return (id,{family,approach,threshold})=>{
    function measure(width,height,pose) {
      const camera=new T.PerspectiveCamera(pose.fov ?? baseFov,width/height)
      const context={T,camera,innerWidth:width,innerHeight:height}
      if (family==='ward') {
        ward.runInNewContext({...context,id,site:{entrance:entranceFor(id)},fly:false,
          entrance:true,arrived:false,walking:false,clearTimeout},contextOptions)
      } else if (family==='ogmore') {
        ogmore.runInNewContext({...context,width,height,walkLens:pose.fov,featured:null,
          views:[[]],current:0,porter:{},tracking:null,tour:{active:true},
          document:{body:{classList:{contains:()=>false}}}},contextOptions)
      } else if (family==='heritage' || family==='newport') {
        const {entrance,portraitDistance,portraitWidth={}}=routes[id]
        heritage.runInNewContext({...context,newport:id==='newport',portraitDistance,portraitWidth,
          canvas:{clientWidth:width,clientHeight:height},views:new Map([['entrance',entrance]]),
          placements:[],householdWidth,position:([x,y,z])=>new T.Vector3(x,z,-y)},contextOptions)
      }
      const target=pose.look ?? approach.look
      const distance=Math.hypot(...pose.eye.map((v,i)=>target[i]-v))
      const scale=camera.projectionMatrix.elements[5]
      assert.ok(distance>0 && scale>0,id+' opening projection')
      const result={distance:metres(distance),verticalFov:+(360/Math.PI*Math.atan(1/scale)).toFixed(2),
        span3m:+(1.5*height*scale/distance).toFixed(2)}
      if(family==='ward'){
        // Project only the threshold of the opening used by Enter gate.
        // No assumption about the width, roof or shape of a flanking tower.
        const point=([x,y,z])=>new T.Vector3(x,z,-y)
        camera.position.copy(point(pose.eye))
        camera.lookAt(point(target))
        camera.updateMatrixWorld()
        const p=point(threshold).project(camera)
        result.threshold={x:metres((1+p.x)*width/2),y:metres((1-p.y)*height/2)}
      }
      return result
    }
    return {desktop:measure(1280,800,approach),phone:measure(412,763,approach.portrait ?? approach)}
  }
}

// Resolve the custom camera controls, including orbit clamps. Use the same
// source modules as the three sites' camera path tests. Report east, north,
// height in metres relative to the local model and clearance over the terrain
// triangles. A clamp can raise an eye well above its design offset.
async function individualApproach(id) {
  const dir=join(root,'castles',id,'threejs')
  const contents={
    ogmore:"export {walkStop} from './src/walk.js'; export {height,surfaceHeight} from './src/land.js'",
    coity:"export {viewpoint} from './src/views.js'; export {surfaceHeight} from './src/ground.js'",
    newcastle:"export {viewpoint} from './src/routes.js'; export {surface} from './src/finish.js'"
  }[id]
  const {outputFiles}=await require('esbuild').build({
    stdin:{contents,resolveDir:dir},loader:{'.bin':'binary'},
    bundle:true,platform:'node',target:'es2020',packages:'external',write:false
  })
  const module={},context={module,require,atob,Buffer}
  if (id==='coity') context.GROUND=await readFile(join(dir,'assets/ground.bin'),'base64')
  if (id==='ogmore') context.ASSETS={land:await readFile(join(dir,'assets/land.bin'),'base64')}
  runInNewContext(outputFiles[0].text,context,contextOptions)
  const api=module.exports
  const local=p=>[p.x,-p.z,p.y]
  function sample(w,h) {
    const frame=id==='ogmore' ? api.walkStop(opening.key,api.height,w/h) :
      id==='coity' ? api.viewpoint(coity[0].view,w/h,true) : api.viewpoint('entrance',w,h,true)
    const eye=id==='ogmore' ? frame.eye : local(frame.eye || frame.position)
    const look=id==='ogmore' ? frame.aim : local(frame.target)
    const [x,y,z]=eye
    const floor=id==='newcastle' ? api.surface(x,-y) : api.surfaceHeight(x,y)
    assert([...eye,...look,floor].every(Number.isFinite),id+' opening camera')
    return {eye:Array.from(eye,metres),look:Array.from(look,metres),fov:frame.fov,terrainGap:metres(z-floor)}
  }
  return {...sample(1280,800),portrait:sample(412,763)}
}

// Sample just the entrance cell, reusing the ward renderer's actual grade,
// adaptive grid and triangle interpolation. As in entrance-optics-test.mjs
// this adapter must be revisited if the source sections move.
async function wardTerrain() {
  const source=await read('scripts/wards/landscape.js')
  const grade=section(source,'const {smoothstep,','  const mat=new T.MeshStandardMaterial')
  const axis=section(source,'  const n=modest?','  const g=new T.BufferGeometry(),pos=')
  const code=grade.replace('export function landscape','function landscape')+axis+'return {axis,grade}\n}\nlandscape'
  return runInNewContext(code,{T:{MathUtils:require('three').MathUtils},pi:Math.PI},contextOptions)
}

async function wardApproach(site,terrain) {
  const {eye,look,bridge}=site.entrance
  const [x,y,z]=eye
  const dir=join(root,'castles',site.id,'evidence','terrain')
  const grid=JSON.parse(await readFile(join(dir,'grid.json'),'utf8'))
  const bytes=await readFile(join(dir,'context.bin'))
  assert.equal(hash(bytes),grid.sha256,site.id+' terrain')
  const survey=relief(grid,Uint8Array.from(bytes).buffer)
  function gap(compact) {
    const {axis,grade}=terrain(site,compact,survey)
    const i=axis.findLastIndex(v=>v<=x),j=axis.findLastIndex(v=>v<=y)
    assert(i>=0 && j>=0 && i+1<axis.length && j+1<axis.length,site.id+' outside ward terrain')
    const xyz=[],wear=[]
    for (const u of [i,i+1]) for (const v of [j,j+1]) {
      const [h,w]=grade(axis[u],axis[v]),k=v*axis.length+u
      xyz[k*3+1]=Math.fround(h)
      wear[k*2]=Math.fround(w)
    }
    return metres(z-groundAt(axis,xyz,wear,grade)(x,y)[0])
  }
  const overDeck=bridge.some(([u,v,,X,Y,,w])=>{
    const dx=X-u,dy=Y-v,along=((x-u)*dx+(y-v)*dy)/(dx*dx+dy*dy)
    return along>=0 && along<=1 && Math.hypot(x-u-along*dx,y-v-along*dy)<=w/2
  })
  return {eye,look,terrainGap:gap(false),compactTerrainGap:gap(true),overDeck}
}

// Heights at the authored introduction only. High cameras can be intentional.
// The column test bounds openings as solids and omits procedural landscaping.
// The source does not identify the surface as a public walking route.
function approach(scene,terrain,{eye,look},portraitDistance=1) {
  const parts=scene.parts.filter(p=>p.phase!=='past').map(p=>({...p,phase:'both'}))
  const {column}=court({parts},terrain)
  function sample([x,y,z]) {
    const spans=column(x,y)
    // Newport looks back from above the river. Its portrait camera is
    // outside the regular grid but still over the outer terrain rings.
    const ground=heightAt(terrain,x,y)
    spans[0][1]=ground
    const support=spans.filter(([,h,kind])=>Number.isFinite(h) && h<=z && kind!=='water').sort((a,b)=>b[1]-a[1])[0]
    const overWater=spans.some(([,h,kind])=>kind==='water' && h<=z && h>support?.[1])
    return {
      terrainGap:metres(z-ground),overWater,
      surfaceGap:metres(z-support?.[1]),
      surface:support?.[2] ?? null
    }
  }
  const portrait=eye.map((v,i)=>+(look[i]+(v-look[i])*portraitDistance).toFixed(6))
  return {eye,look,...sample(eye),...(portraitDistance===1 ? {} : {portrait:{eye:portrait,look,...sample(portrait)}})}
}

async function community(record) {
  const {dir,chapters,entry:{id}}=record
  const route=routes[id]
  assert.ok(route,id+' needs a guided viewer adapter')
  const {scene,terrain}=await loadModel(dir,chapters)
  assert.equal(scene.finish,'castle',id+' surface set')
  assert.deepEqual(scene.views.map(v=>v.key),chapters.map(c=>c.key),id+' guide and camera order')
  const guide=[route.opening,...chapters]
  const keys=guide.map(c=>c.key)
  assert.deepEqual(Object.keys(route.features).sort(),[...keys].sort(),id+' confidence mapping')
  for (const chapter of guide) {
    const note=record.entry.confidence.find(n=>n.feature===route.features[chapter.key])
    assert.ok(note && (note.sources.length || chapter.sources?.length),id+' evidence for '+chapter.key)
  }
  return {
    family:id==='newport'?'newport':'heritage',keys,stops:keys,
    approach:approach(scene,terrain,route.entrance,route.portraitDistance?.entrance),
    parts:scene.parts.length,
    brokenCourses:scene.parts.filter(p=>p.broken).length,
    visits:chapters.filter(c=>c.encounter).length
  }
}

async function historic(entry,terrain) {
  const {id}=entry
  const dedicated=individual.get(id)
  if (dedicated) {
    const keys=dedicated.map(c=>c.key)
    return {family:id,keys,stops:keys.map((key,i)=>i?'tour-'+key:'entrance'),chapters:dedicated,
      approach:await individualApproach(id)}
  }
  const site=await wardSite(entry)
  validate(id,site)
  const keys=site.chapters.map(c=>c.key)
  assert.deepEqual(keys,['ruins','restored',...site.views.map(v=>v[0])],id+' guide and camera order')
  // The same metadata and payloads as the production builder, without
  // generating a bake or touching the staged site.
  const dir=join(root,'castles',id,'threejs','bake')
  const bake=JSON.parse(await readFile(join(dir,'bounce.json'),'utf8'))
  assert.equal(bake.id,id)
  assert.equal(bake.source,await bakeKey(id),id+' stale bake')
  assert.ok(bake.engine==='Cycles' && bake.charts>0 && bake.receivers>0,id+' lighting coverage')
  for (const file of ['charts.gz','sky.png','sun.png']) {
    const bytes=await readFile(join(dir,file))
    assert.equal(hash(bytes),bake.resources[file].sha256,id+' '+file)
    assert.equal(bytes.length,bake.resources[file].bytes,id+' '+file)
  }
  const route=passage({...site,id,entrance:entranceFor(id)})
  return {family:'ward',keys,stops:keys,chapters:site.chapters,bake:bake.engine,
    approach:await wardApproach(site,terrain),threshold:route.at(0,route.front,0)}
}

// stops are viewer fragments without #, guide keys are the source ids.
// To visit a stop, set URL.hash, replacing any existing #entrance.
export async function inventory() {
  const result=[],ids=new Set(),paths=new Set()
  const terrain=await wardTerrain()
  const framing=await openingLenses()
  for (const record of [...legacy.map(entry=>({entry})),...records()]) {
    const {entry}=record
    const {id,name,destination:path,confidence}=entry
    checkID(id)
    assert(!ids.has(id),'Duplicate site '+id)
    ids.add(id)
    assert.equal(entry.status,'ready',id+' needs an explicit review of publication stage')
    assert.ok(path && !paths.has(path),id+' missing or duplicate guided route')
    paths.add(path)
    const {chapters,...metadata}=entry.community ? await community(record) : await historic(entry,terrain)
    const base=entry.community?'sites/'+id+'/':'castles/'+id+'/threejs/'
    const viewer=entry.community?'Explore.html':metadata.family==='ward'?'Explore.html?tour=1':
      id[0].toUpperCase()+id.slice(1)+'.html#entrance'
    assert.equal(path,base+viewer,id+' unexpected guided route')
    if (chapters) for (const c of chapters) {
      assert.ok(c.source || c.sources?.length,id+' evidence for '+c.key)
    }
    const evidence=entry.community?'sites/'+id+'/README.md':'castles/'+id+'/evidence/README.md'
    assert((await read(evidence)).trim(),id+' missing evidence notes')
    const levels={documented:0,inferred:0,speculative:0}
    assert.ok(confidence.length,id+' missing confidence notes')
    for (const note of confidence) {
      assert.ok(Object.hasOwn(levels,note.level) && note.basis.trim(),id+' confidence level')
      assert.ok(note.level==='speculative' || note.sources.length,id+' missing confidence sources')
      levels[note.level]++
    }
    assert.ok(metadata.stops.length>1 && metadata.stops.every(key=>/^[a-z0-9-]+$/.test(key)),id+' guided fragments')
    assert.equal(new Set(metadata.stops).size,metadata.stops.length,id+' duplicate fragment')
    for (const pose of [metadata.approach,metadata.approach.portrait].filter(Boolean)) {
      assert(Number.isFinite(pose.terrainGap) && pose.terrainGap>0,id+' opening must clear the terrain')
      if (pose.compactTerrainGap!==undefined)
        assert(pose.compactTerrainGap>0,id+' opening must clear compact terrain')
    }
    result.push({id,name,path,evidence,levels,...metadata,framing:framing(id,metadata)})
  }
  assert.ok(ids.has('ogmore'),'Missing reference tour')
  return result.sort((a,b)=>a.id.localeCompare(b.id,'en'))
}

if (import.meta.main) console.log(JSON.stringify(await inventory(),null,2))
