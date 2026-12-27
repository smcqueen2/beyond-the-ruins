import {readFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const here=import.meta.dirname,root=resolve(here,'../../'),og=join(root,'castles/ogmore/threejs')
const require=createRequire(join(og,'package.json')),T=require('three')
const {edgeMap}=await import(pathToFileURL(join(here,'edge-map.mjs')))
const {entranceFor}=await import(pathToFileURL(join(here,'entrances.mjs')))
const bundle=await require('esbuild').build({
  stdin:{contents:[
    "export {scene,tex} from '@og/model.js'",
    "export {construct} from './fabric.js'",
    "export {stonework} from './stone.js'",
    "export {bindBounce} from './bounce.js'",
    "export {restoration} from './restoration.js'",
    "export {timberBeds} from './timber-beds.js'"
  ].join('\n'),resolveDir:here},
  alias:{'@og':join(og,'src')},platform:'node',format:'cjs',bundle:true,write:false,
  nodePaths:[join(og,'node_modules')],external:['three'],plugins:[{name:'headless',setup(api){
    api.onResolve({filter:/^\.\/land\.js$/},()=>({path:join(here,'level.js')}))
    api.onLoad({filter:/architecture\.js$/},async({path})=>({contents:await readFile(path,'utf8')+'\nexport {wall,quoins,course}'}))
    api.onLoad({filter:/surfaces\.js$/},async({path})=>({contents:(await readFile(path,'utf8')).replace('flag.map=chaworth();','flag.map=new T.Texture();')}))
    api.onLoad({filter:/approach\.js$/},()=>({contents:'export function approach(){return ()=>{}}'}))
  }}]
})
function shader(material,type='standard'){
  const out={...T.ShaderLib[type],uniforms:{}}
  material.onBeforeCompile(out)
  return out
}
function protectedData(model){
  const h=createHash('sha256')
  for(const {geometry:g,material:m,userData} of model){
    h.update(String(m.surfaceId)+(userData.option||''));h.update(g.index.array)
    for(const [key,attr] of Object.entries(g.attributes)){
      if(key==='exposureM'&&m.surfaceId===0&&!userData.option)continue
      h.update(key);h.update(attr.array)
    }
  }
  return h.digest('hex')
}

const ids=process.argv.slice(2),all=Object.keys(JSON.parse(await readFile(join(here,'routes.json'))))
let sites=0,marked=0,signature
for(const id of ids.length?ids:all){
  const lib={},document={body:{dataset:{}},getElementById:()=>({style:{setProperty(){}}})}
  new Function('module','require','document','cancelAnimationFrame',bundle.outputFiles[0].text)(lib,require,document,()=>{})
  const {construct,stonework,scene,tex,restoration,bindBounce,timberBeds}=lib.exports
  const site=structuredClone({...(await import(pathToFileURL(join(root,'castles',id,'scene.mjs')))).default,id,entrance:entranceFor(id)})
  const expected=site.halls.filter(h=>h[7]==='timber'&&!h[6])
  for(const key of ['old_stone_wall-Diffuse','old_stone_wall-nor_gl','white_plaster_rough_01-Diffuse',
    'relief-nor_gl','rock_pitted_mossy-Diffuse','stony_dirt_path-Diffuse','leafy_grass-Diffuse'])tex[key]=new T.Texture()
  construct(site)
  const model=scene.children.filter(m=>m.isMesh),fixed=model.filter(m=>!m.userData.option)
  for(const m of model)m.geometry.computeBoundingBox()
  if(expected.length)site.arrises=edgeMap(fixed)
  stonework(site,model,tex)
  const ranges=fixed.map(({material:m,geometry:g})=>[m.surfaceId,g.attributes.position.count,g.index.count])
  const meta={ranges,ground:{x:0,y:0,width:4,height:4,bound:32},width:4,height:4}
  const uv=new Uint16Array(2*ranges.reduce((s,r)=>s+r[1],0)).fill(4369)
  const land=new T.Mesh(new T.PlaneGeometry(),new T.MeshStandardMaterial())
  assert.ok(bindBounce({meta,uv,sky:new T.Texture(),sun:new T.Texture()},fixed,land))
  const era=restoration(site,scene,model,()=>{},true,false)
  era.reset(true)
  const rock=fixed.find(m=>m.material.surfaceId===0)
  const {position:p,uv:texel,exposureM:e}=rock.geometry.attributes
  const snapshot=protectedData(model),prior=e.array.slice(),depth=shader(rock.customDepthMaterial,'depth')
  const before=shader(rock.material),draws=scene.children.length
  const start=performance.now()
  const n=timberBeds(site,fixed,tex)
  const ms=performance.now()-start
  assert.equal(n,expected.length,id+' level timber foundations')
  assert.equal(draws,scene.children.length,id+' no supplemental objects')
  assert.equal(snapshot,protectedData(model),id+' collision data and lighting charts')
  assert.equal(shader(rock.customDepthMaterial,'depth').fragmentShader,depth.fragmentShader)
  const after=shader(rock.material)
  assert.equal(after.vertexShader,before.vertexShader)
  if(!expected.length){
    assert.equal(after.fragmentShader,before.fragmentShader)
    assert.deepEqual(e.array,prior)
    continue
  }
  assert.equal(rock.geometry.attributes.edgeUnits.count,p.count)
  assert.ok(after.fragmentShader.includes('cornerMetres.xy'))
  const tangent='vec3 mapN = mix(texture2D(normalMap,stoneUV),texture2D(normalMap,patched),areaMix)'
  assert.ok(after.fragmentShader.includes(tangent))
  assert.ok(after.fragmentShader.indexOf(tangent)<after.fragmentShader.indexOf('mapN=mix(mapN,bedNormal'))
  const {bedBounds,bedSoil,bedStones,restored}=after.uniforms
  assert.equal(bedBounds.value.length,n)
  assert.equal(bedSoil.value,tex['stony_dirt_path-Diffuse'])
  assert.equal(bedStones.value.wrapS,T.RepeatWrapping)
  assert.equal(bedStones.value.wrapT,T.RepeatWrapping)
  assert.equal(bedStones.value.minFilter,T.LinearMipmapLinearFilter)
  assert.ok(bedStones.value.generateMipmaps)
  const bytes=bedStones.value.image.data
  assert.ok(bytes.length*4/3<=136534)
  const digest=createHash('sha256').update(bytes).digest('hex')
  signature??=digest
  assert.equal(digest,signature)
  const f=after.fragmentShader
  for(const token of ['masonryHeight.x<-.5&&masonryHeight.y==0.','float edge=onBed?10.:masonryHeight.x','bend*=1.-.94*oldBed','oldBed>0.)mapN=mix',
    'roughnessFactor=mix(roughnessFactor,.94','if(onBed&&restored<.48)',
    'uniform vec4 bedBounds['+n+'];','if(restored<1.)','wardMix'])assert.ok(f.includes(token),id+' '+token)
  const found=Array.from({length:n},()=>[])
  for(let j=0;j<p.count;j++){
    assert.equal(e.getY(j),prior[2*j+1])
    assert.ok(prior[2*j]>=-.5)
    if(e.getX(j)===prior[2*j])continue
    assert.equal(p.getY(j),0);assert.equal(prior[2*j],10)
    const owner=-e.getX(j)-1
    found[owner].push(j)
    const box=bedBounds.value[owner],u=rock.material.scaleM*texel.getX(j),v=rock.material.scaleM*texel.getY(j)
    assert.ok(Math.abs(Math.abs(u-box.x)-box.z)<.001&&Math.abs(Math.abs(v-box.y)-box.w)<.001)
  }
  const seen=new Set()
  for(const [i,corners] of found.entries()){
    assert.equal(corners.length,4)
    const x=corners.reduce((s,j)=>s+p.getX(j)*.25,0),y=corners.reduce((s,j)=>s-p.getZ(j)*.25,0)
    const hall=expected.find(([u,v])=>Math.hypot(x-u,y-v)<.0001)
    assert.ok(hall&&!seen.has(hall))
    seen.add(hall)
    const box=bedBounds.value[i]
    assert.ok(Math.abs(2*box.z-hall[2])<.0001&&Math.abs(2*box.w-hall[3])<.0001)
  }
  for(const t of [0,.2,.49,1,.49,.2,0]){era.compare(t,t===0||t===1);assert.equal(restored.value,t)}
  sites++;marked+=n
  console.log(id,n,'footprints,',ms.toFixed(2),'ms')
}
console.log(sites,'sites,',marked,'level timber beds')
