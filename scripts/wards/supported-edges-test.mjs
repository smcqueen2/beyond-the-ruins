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
  stdin:{contents:"export {construct} from './fabric.js';export {restoration} from './restoration.js';export {scene,zone} from '@og/model.js';export {stonework} from './stone.js';export {supportedEdges} from './supported-edges.js'",resolveDir:here},
  alias:{'@og':join(og,'src')},platform:'node',format:'cjs',bundle:true,write:false,
  nodePaths:[join(og,'node_modules')],external:['three'],
  plugins:[{name:'headless',setup(api){
    api.onResolve({filter:/^\.\/land\.js$/},()=>({path:join(here,'level.js')}))
    // Observe even unlabelled faces. A premature zone('') must not
    // shorten both the captured reference and the actual timber spans.
    api.onLoad({filter:/[\\/]model\.js$/},async({path})=>{
      const src=await readFile(path,'utf8')
      assert.ok(src.includes('if(region&&hook)'))
      return {contents:src.replace('if(region&&hook)','if(hook)')}
    })
    api.onLoad({filter:/architecture\.js$/},async({path})=>({contents:await readFile(path,'utf8')+'\nexport {wall,quoins,course}'}))
    api.onLoad({filter:/surfaces\.js$/},()=>({contents:'export function surfaces(){}'}))
    api.onLoad({filter:/approach\.js$/},()=>({contents:'export function approach(){return ()=>{}}'}))
  }}]
})
const sourcesAllowed={
  dinefwr:/^walls6$/,
  chepstow:/^(walls[0-3]|walls20|walls29|towers[01]|solids32)$/,
  kidwelly:/^(towers11|solids18[5-8]|solids23[4-7]|solids240)$/,
  criccieth:/^(towers0|walls8)$/,
  cilgerran:/^(walls8|gates0)$/,
  rhuddlan:/^solids\d+$/,
  harlech:/^walls(9|12|19|26|31|32|35|36)$/,
  grosmont:/^none$/,
  laugharne:/^solids23$/,
  pennard:/^none$/
}
const opened={chepstow:[0,1],criccieth:[0],kidwelly:[11]}
const footings={skenfrith:[3],'white-castle':[7,8,9],rhuddlan:[0,1,2,3,4,5,6,7]}
for(const id of Object.keys(JSON.parse(await readFile(join(here,'routes.json'))))){
  const allowed=sourcesAllowed[id]
  const lib={},document={body:{dataset:{}},getElementById:()=>({style:{setProperty(){}}})}
  new Function('module','require','document','cancelAnimationFrame',bundle.outputFiles[0].text)(lib,require,document,()=>{})
  const {construct,restoration,scene,zone}=lib.exports
  const site=structuredClone({...(await import('../../castles/'+id+'/scene.mjs')).default,id,entrance:entranceFor(id)})
  if(!allowed&&!site.halls.some(h=>h[7]==='timber'))continue
  const sources=new Map()
  let owner,expected=0,observed=0
  const supports={}
  function inspect(key,name,m,pts,col,b){
    if(!owner)return
    if(!sources.has(m))sources.set(m,new Map())
    const hall=owner.startsWith('halls')&&site.halls[+owner.slice(5)]
    const lost=hall&&hall[7]==='timber'&&([12,13,19].includes(m.surfaceId)||
      (m.surfaceId===0&&pts[0].y>(hall[6]||0)+.1))
    if(lost)expected++
    sources.get(m).set(b.v.length/3,{owner,lost})
  }
  for(const name of ['walls','towers','gates','halls','solids']){
    const items=site[name]
    if(!items)continue
    items[Symbol.iterator]=function*(){
      for(let i=0;i<items.length;i++){owner=name+i;zone(owner);yield items[i]}
      owner=null;zone('')
    }
  }
  construct(site,inspect)
  const model=scene.children.filter(o=>o.isMesh)
  for(const m of model)m.geometry.computeBoundingBox()
  const original=model.map(({geometry:g})=>[g.attributes.position.array.slice(),g.index.array.slice()])
  const era=restoration(site,scene,model,()=>{},true,false)
  era.reset(true)
  for(const [i,m] of model.entries()){
    assert.deepEqual(m.geometry.attributes.position.array,original[i][0])
    assert.deepEqual(m.geometry.index.array,original[i][1])
  }
  // The production viewer dresses stone before classifying surviving
  // courses. A mitred end must not inherit the taller neighbouring drum's
  // cut. Compare every mask byte to the unmodified constructor above.
  if(id==='harlech'||id==='dinefwr'){
    const source=model.filter(m=>!m.userData.option&&[0,12,13].includes(m.material.surfaceId))
    const dressed=source.map(({geometry,material})=>{
      const {surfaceId,scaleM}=material
      return new T.Mesh(geometry.clone(),Object.assign(material.clone(),{surfaceId,scaleM}))
    })
    for(const {geometry} of dressed)geometry.deleteAttribute('edgeCode')
    lib.exports.stonework(site,dressed,{})
    lib.exports.supportedEdges(site,dressed)
    for(const [i,m] of dressed.entries()){
      const expected=source[i].geometry.attributes,actual=m.geometry.attributes
      if(id==='harlech')assert.ok(actual.position.array.some((v,j)=>v!==expected.position.array[j]))
      assert.deepEqual(actual.edgeCode?.array,expected.edgeCode?.array)
    }
  }
  const ownerCounts={},actions={}
  let bytes=0,skyline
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
      const {owner:key,lost}=sources.get(m.material).get(start)
      if(lost){observed++;assert.equal(code,3)}
      else if(key.startsWith('halls')&&footings[id]?.includes(+key.slice(5))){
        const [x,y,w,d,,angle,z,kind]=site.halls[+key.slice(5)]
        const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
        assert.equal(kind,'timber')
        assert.equal(m.material.surfaceId,0)
        assert.equal(code,3)
        assert.equal(index[i-1]-start,3)
        for(let j=start;j<=index[i-1];j++){
          const u=position.getX(j)-x,v=-position.getZ(j)-y
          assert.ok(Math.abs(Math.abs(c*u+s*v)-w/2)<.0001)
          assert.ok(Math.abs(Math.abs(c*v-s*u)-d/2)<.0001)
          assert.ok([z-4,z].includes(position.getY(j)))
        }
        supports[key]=(supports[key]||0)+1
      }else assert.match(key,allowed||/^none$/,id+' unexpected ownership '+key)
      ownerCounts[key]=(ownerCounts[key]||0)+1
      actions[code]=(actions[code]||0)+1
      if(id==='chepstow'){
        const curtain=key==='walls20'?12:key==='walls29'?13:0
        if(curtain)assert.equal(code,4+Math.round(site.entrance.areas[curtain][5]*6))
        else if(key==='solids32')assert.equal(code,3)
        else assert.ok(code<=3)
      }
    }
    for(const [material,shader] of [[m.material,T.ShaderLib.standard],[m.customDepthMaterial,T.ShaderLib.depth]]){
      const pass={...shader,uniforms:{}}
      material.onBeforeCompile(pass)
      assert.ok(pass.vertexShader.includes('vEdge=edgeCode'))
      for(const stage of [pass.vertexShader,pass.fragmentShader]){
        assert.ok(stage.includes('centroid varying vec3 ruinPoint;'),'edge-on silhouettes need an in-face sample')
      }
      assert.ok(pass.fragmentShader.includes('crest=min(crest,wallLimit)'))
      assert.ok(pass.fragmentShader.includes('if(vEdge>2.5)crest=lowerLimit'))
      assert.equal(pass.uniforms.restored.value,0)
      assert.ok(pass.fragmentShader.includes('crest=min(crest,(vEdge-4.)/6.)'))
      skyline=pass.uniforms.skyline.value
    }
  }
  assert.equal(observed,expected,id+' missing detached trim')
  assert.deepEqual(supports,Object.fromEntries((footings[id]||[]).map(i=>['halls'+i,6])))
  if(id==='pennard'||id==='grosmont')assert.equal(bytes,0)
  else assert.ok(bytes>0&&bytes<450000)
  if(id==='harlech'){
    for(const i of [9,12,19,26,31,32,35,36])assert.ok(ownerCounts['walls'+i])
    assert.deepEqual(Object.keys(actions),['1'])
    assert.equal(era.survival.limit,Math.round(site.entrance.rim*6)/6)
  }
  if(id==='laugharne')assert.equal(ownerCounts.solids23,8)
  if(id==='dinefwr')assert.ok(ownerCounts.walls6)
  if(id==='chepstow'){
    assert.ok(ownerCounts.walls0&&ownerCounts.walls3&&ownerCounts.walls20&&ownerCounts.walls29)
    assert.equal(ownerCounts.solids32,8,'all four gallery edges and both deck surfaces')
    // Sample each end's two flanks on both sides of the Great Tower.
    const [,x,y,w,d,,a]=site.towers[12],c=Math.cos(a*Math.PI/180),s=Math.sin(a*Math.PI/180)
    const {data,width:n}=skyline.image
    const extent=Math.max(...site.radius)+20
    for(const side of [-1,1])for(const u of [side*(w/2-.4),side*(w/2-3)])
      for(const v of [-d/2-.65,d/2+.31]){
        const i=Math.floor(n*(.5+(x+c*u-s*v)/(2*extent)))
        const j=Math.floor(n*(.5+(y+s*u+c*v)/(2*extent)))
        assert.equal(data[i+j*n],Math.round((10+(side===1?21.3:25.9))*6))
      }
  }
  if(id==='criccieth')assert.ok(ownerCounts.walls8)
  if(id==='kidwelly')assert.ok(actions[2])
  if(id==='rhuddlan'){
    // Detached opening trim, three chimney boxes and one support per
    // hall, and the bucket's 28 narrow bands return with the timber.
    const expected={}
    for(const [i,n] of [5760,2700,1680,1680,2292,2292,2496,1680].entries())expected['halls'+i]=n+18+6
    for(let i=0;i<14;i++)for(const k of [238,239])expected['solids'+(k+3*i)]=8
    assert.deepEqual(ownerCounts,expected)
    assert.deepEqual(Object.keys(actions),['3'])
  }
  const cap=scene.children.find(m=>m.name.includes('Exposed rubble'))
  const probe=(x,y)=>new T.Raycaster(new T.Vector3(x,32,-y),new T.Vector3(0,-1,0)).intersectObject(cap)
  if(id==='chepstow'){
    // A continuous exposed stone surface remains below the ceiling on
    // each approach curtain, even under the Great Tower's higher cut.
    const {edgeCode}=cap.geometry.attributes
    for(const [wall,area,t] of [[20,12,.01],[29,13,.99]]){
      const [x,y,u,v]=site.walls[wall],height=site.entrance.areas[area][5]
      const hits=probe(x+t*(u-x),y+t*(v-y))
      assert.ok(hits.some(({point,face})=>Math.abs(point.y-height)<.5&&
        edgeCode.getX(face.a)===4+Math.round(height*6)))
    }
  }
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
