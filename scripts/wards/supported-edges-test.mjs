import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {readFile} from 'node:fs/promises'
import {entranceFor} from './entrances.mjs'
import assert from 'node:assert/strict'

const here=fileURLToPath(new URL('./',import.meta.url))
const og=join(here,'../../castles/ogmore/threejs')
const require=createRequire(join(og,'package.json')),T=require('three')
// Build actual geometry and use the model's face callback to retain the
// source of every face before the viewer batches objects by material.
const bundle=await require('esbuild').build({
  stdin:{contents:"export {construct} from './fabric.js';export {restoration} from './restoration.js';export {scene,zone,collect} from '@og/model.js'",resolveDir:here},
  alias:{'@og':join(og,'src')},platform:'node',format:'cjs',bundle:true,write:false,
  nodePaths:[join(og,'node_modules')],external:['three'],
  plugins:[{name:'headless',setup(api){
    api.onResolve({filter:/^\.\/land\.js$/},()=>({path:join(here,'level.js')}))
    api.onLoad({filter:/architecture\.js$/},async({path})=>({contents:await readFile(path,'utf8')+'\nexport {wall,quoins,course}'}))
    api.onLoad({filter:/surfaces\.js$/},()=>({contents:'export function surfaces(){}'}))
    api.onLoad({filter:/approach\.js$/},()=>({contents:'export function approach(){return ()=>{}}'}))
  }}]
})
const sourcesAllowed={
  dinefwr:/^walls6$/,
  chepstow:/^(walls[0-3]|towers[01])$/,
  kidwelly:/^(towers11|solids18[5-8]|solids23[4-7]|solids240)$/,
  criccieth:/^(towers0|walls8)$/,
  cilgerran:/^(walls8|gates0)$/,
  rhuddlan:/^halls4$/,
  grosmont:/^none$/,
  pennard:/^none$/
}
const opened={chepstow:[0,1],criccieth:[0],kidwelly:[11]}
for(const [id,allowed] of Object.entries(sourcesAllowed)){
  const lib={},document={body:{dataset:{}},getElementById:()=>({style:{setProperty(){}}})}
  new Function('module','require','document','cancelAnimationFrame',bundle.outputFiles[0].text)(lib,require,document,()=>{})
  const {construct,restoration,scene,zone,collect}=lib.exports
  const site=structuredClone({...(await import('../../castles/'+id+'/scene.mjs')).default,id,entrance:entranceFor(id)})
  const sources=new Map()
  collect((key,name,m,pts,col,b)=>{
    if(!sources.has(m))sources.set(m,new Map())
    sources.get(m).set(b.v.length/3,name)
  })
  for(const name of ['walls','towers','gates','halls','solids']){
    const items=site[name]
    if(!items)continue
    items[Symbol.iterator]=function*(){
      for(let i=0;i<items.length;i++){zone(name+i);yield items[i]}
      zone('')
    }
  }
  construct(site)
  collect(null)
  const model=scene.children.filter(o=>o.isMesh)
  for(const m of model)m.geometry.computeBoundingBox()
  const original=model.map(({geometry:g})=>[g.attributes.position.array.slice(),g.index.array.slice()])
  const era=restoration(site,scene,model,()=>{},true,false)
  era.reset(true)
  for(const [i,m] of model.entries()){
    assert.deepEqual(m.geometry.attributes.position.array,original[i][0])
    assert.deepEqual(m.geometry.index.array,original[i][1])
  }
  const ownerCounts={},actions={}
  let bytes=0
  for(const m of model){
    const {edgeCode:codes,position}=m.geometry.attributes
    if(!codes)continue
    bytes+=codes.array.byteLength
    const index=m.geometry.index.array
    assert.equal(codes.count,position.count)
    assert.equal(codes.array.BYTES_PER_ELEMENT,1)
    assert.ok(!m.userData.option)
    for(let i=0;i<index.length;){
      const start=index[i]
      do{i+=3}while(i<index.length&&index[i]===start)
      const code=codes.getX(start)
      for(let j=start;j<=index[i-1];j++)assert.equal(codes.getX(j),code,'mixed face')
      if(!code)continue
      const key=sources.get(m.material)?.get(start)
      ownerCounts[key]=(ownerCounts[key]||0)+1
      actions[code]=(actions[code]||0)+1
      assert.match(key,allowed,id+' unexpected ownership '+key)
    }
    for(const [material,shader] of [[m.material,T.ShaderLib.standard],[m.customDepthMaterial,T.ShaderLib.depth]]){
      const pass={...shader,uniforms:{}}
      material.onBeforeCompile(pass)
      assert.ok(pass.vertexShader.includes('vEdge=edgeCode'))
      assert.ok(pass.fragmentShader.includes('crest=min(crest,wallLimit)'))
      assert.ok(pass.fragmentShader.includes('if(vEdge>2.5)crest=lowerLimit'))
      assert.equal(pass.uniforms.restored.value,0)
    }
  }
  if(id==='pennard'||id==='grosmont')assert.equal(bytes,0)
  else assert.ok(bytes>0&&bytes<450000)
  if(id==='dinefwr')assert.ok(ownerCounts.walls6)
  if(id==='chepstow')assert.ok(ownerCounts.walls0&&ownerCounts.walls3)
  if(id==='criccieth')assert.ok(ownerCounts.walls8)
  if(id==='kidwelly')assert.ok(actions[2])
  if(id==='rhuddlan')assert.equal(actions[3],ownerCounts.halls4)
  const cap=scene.children.find(m=>m.name.includes('Exposed rubble'))
  const probe=(x,y)=>new T.Raycaster(new T.Vector3(x,32,-y),new T.Vector3(0,-1,0)).intersectObject(cap)
  for(const i of opened[id]??[]){
    assert.ok(ownerCounts['towers'+i])
    const [,x,y]=site.towers[i]
    assert.equal(probe(x,y).length,0,id+' chamber roofed over')
  }
  if(id==='grosmont'){
    // A disconnected cluster formerly occupied the breach next to the chimney.
    assert.ok(!probe(10.72,-3.12).some(h=>h.point.y>6))
  }
  const gate=scene.children.find(m=>m.name.includes('Exposed cut'))
  if(id==='cilgerran'){
    assert.equal(ownerCounts.gates0,46)
    assert.ok(gate.visible&&gate.castShadow&&gate.receiveShadow)
    assert.equal(gate.customDepthMaterial,model.find(m=>m.material.surfaceId===0).customDepthMaterial)
    const {index,attributes:{position:p},drawRange:{start,count}}=gate.geometry
    assert.equal(cap.geometry.drawRange.count,start)
    assert.ok(count>0&&count+start===index.count)
    const [x,y,w,d,h,angle,z,width]=site.gates[0]
    const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
    const r=width/2,spring=z+Math.min(2.9,h-r-.7)
    for(let i=start;i<start+count;i++){
      const j=index.getX(i),dx=p.getX(j)-x,dy=-p.getZ(j)-y
      const u=dx*c+dy*s,v=dy*c-dx*s
      assert.ok(Math.abs(u)<=w/2+.0001&&Math.abs(v)<=d/2+.0001)
      if(Math.abs(u)<r-.0001)assert.ok(p.getY(j)>=spring+Math.sqrt(r*r-u*u)-.0001)
    }
    era.compare(.25,false)
    assert.ok(gate.visible&&cap.visible)
    era.compare(.7,false)
    assert.ok(!gate.visible&&!cap.visible)
  }else assert.ok(!gate)
  era.reset(false)
  assert.ok(!cap.visible)
  era.reset(true)
  assert.ok(cap.visible&&(!gate||gate.visible))
  console.log(id,bytes,'bytes on source faces,',Object.keys(ownerCounts).length,'matched components')
}
