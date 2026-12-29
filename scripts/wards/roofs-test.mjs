import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {runInNewContext} from 'node:vm'
import {fileURLToPath} from 'node:url'
import {profile} from './tower.mjs'

// Construct the same indexed faces used in the viewer. Use the real
// surface slots and reveal hooks without a canvas or texture downloads.
const dir=fileURLToPath(new URL('./',import.meta.url)),root=join(dir,'../..')
const og=join(root,'castles/ogmore/threejs')
const require=createRequire(join(og,'package.json')),T=require('three')
const bundle=await require('esbuild').build({
  stdin:{resolveDir:dir,contents:`
    export {construct} from './fabric.js'
    export {scene,tex} from '@og/model.js'
    export {roofs} from './roofs.js'
    export {slateWindows} from './glazing.js'
    export {reveal} from './restoration.js'`},
  alias:{'@og':join(og,'src')},platform:'node',format:'cjs',write:false,bundle:true,external:['three'],
  plugins:[{name:'roofs',setup(api){
    api.onResolve({filter:/^\.\/land\.js$/},()=>({path:join(dir,'level.js')}))
    api.onLoad({filter:/[\\/]architecture\.js$/},async({path})=>({contents:await readFile(path,'utf8')+'\nexport {wall,quoins,course}'}))
    api.onLoad({filter:/[\\/]restoration\.js$/},async({path})=>({contents:await readFile(path,'utf8')+'\nexport {reveal}'}))
  }}]
})

function fingerprint(model){
  const hash=createHash('sha256')
  for(const {geometry:g,material:m} of model){
    hash.update(m.uuid)
    hash.update(g.index.array)
    for(const [key,attr] of Object.entries(g.attributes)){
      if(['roofPart','flueCorner','gableFit'].includes(key))continue
      if(m.surfaceId===2&&key==='uv'||m.surfaceId===16&&key==='color')continue
      hash.update(attr.array)
    }
  }
  return hash.digest('hex')
}

// Compare the changed corners against the design planes, independently
// of the detector which uses neighbouring faces in the timber batches.
const close=(a,b)=>Math.abs(a-b)<.0001
// Move a straight slate joint through the pixel grid. Its total
// coverage per tile should remain constant as the camera moves.
for(const pixels of [4,7,16,31])for(const phase of [0,.18,.5,.75]){
  let coverage=0
  for(let i=0;i<pixels;i++){
    const x=(i+phase)/pixels,w=Math.min(x,1-x),r=.5/pixels
    coverage+=Math.max(0,Math.min(.012,w+r)-Math.max(-.012,w-r))/(2*r)
  }
  assert.ok(close(coverage/pixels,.024))
}
function profileCheck([x,y,w,d,z,h,degrees=0]){
  const angle=degrees*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle),D=d/2+.32
  const pitch=Math.hypot(D,h),cos=D/pitch
  let studs=0
  for(let i=-Math.floor(d/2);i<=d/2;i++)if(h*(1-Math.abs(i)/D)>.13)studs+=2
  return {
    rows:Math.ceil(pitch/.262),ridge:Math.ceil((w+.64)/.51),
    studs,boards:.075-.067*cos<.032?4:0,
    matches(p,i,fit,slot){
      const dx=p.getX(i)-x,dy=-p.getZ(i)-y,level=p.getY(i)-z
      const u=Math.abs(dx*c+dy*s)-w/2,v=Math.abs(dy*c-dx*s)
      const clearance=level+fit.getX(i)/32768-h*(1-v/D)
      if(slot===16)return close(Math.abs(u-.055),.066)&&close(Math.abs(v-Math.round(v)),.063)&&close(clearance,-.004)
      if(slot===4)return close(Math.abs(u-.32),.071)&&close(clearance*cos,.032)
      const edge=Math.abs((dy-fit.getZ(i)/32768)*c-(dx+fit.getX(i)/32768)*s)
      return slot===0&&close(Math.abs(u-.145),.325)&&close(edge,Math.min(d/2,Math.max(.007,D*(1-level/h)-.008)))
    }
  }
}

const {ruins}=runInNewContext(await readFile(join(root,'assets/ruins.js'),'utf8')+';catalogue',{})
let sites=0,pitched=0,studs=0,boards=0,stones=0,lips=0,windows=0
for(const {id,preview} of ruins){
  if(!preview?.endsWith('/Explore.html'))continue
  const site={...(await import('../../castles/'+id+'/scene.mjs')).default,id}
  const lib={}
  new Function('module','require',bundle.outputFiles[0].text)(lib,require)
  const {construct,scene,tex,roofs,reveal}=lib.exports
  tex['roof_slates_03-Diffuse']=new T.Texture()
  construct(site)
  const model=scene.children.filter(o=>o.isMesh)
  const slate=model.find(m=>m.material.surfaceId===2)
  const previous=slate?.geometry.attributes.uv.array.slice()
  const restored={value:1},depth=[new T.MeshDepthMaterial(),new T.MeshDepthMaterial()]
  depth.forEach((m,i)=>reveal(m,!!i,{restored}))
  for(const m of model){
    const masonry=m.material.surfaceId===0
    m.customDepthMaterial=depth[+masonry]
    if(!m.userData.option)reveal(m.material,masonry,{restored})
  }
  const original=fingerprint(model)
  roofs(site,model,tex,false)
  const part=slate?.geometry.attributes.roofPart,prior=part?.array.slice()
  const originalKey=slate?.material.customProgramCacheKey()
  const sky=new T.Object3D(),panorama={value:new T.Texture()}
  sky.name='Sky'
  sky.material={uniforms:{panorama}}
  scene.add(sky)
  lib.exports.slateWindows(site,scene,model)
  if(id==='laugharne'){
    // Three west-facing tiers and one south-facing oriel. A separate
    // tile solid caps the fountain. Its slab and all roof data stay put.
    const {position,normal}=slate.geometry.attributes
    const fronts=[]
    let selected=0
    for(let i=0;i<part.count;i++){
      if(prior[i*4]||!part.getW(i))continue
      const tier=fronts.push(position.getY(i).toFixed(2))
      for(const [k,u,v] of [[0,0,0],[1,1,0],[2,1,1],[3,0,1]]){
        const j=i+k
        assert.ok(tier<4?normal.getX(j)<-.91:normal.getZ(j)>.99)
        assert.ok(close(position.getY(j),position.getY(i)+2.14*v))
        assert.ok(close(Math.hypot(position.getX(j)-position.getX(i),position.getZ(j)-position.getZ(i)),3.38*u))
        assert.deepEqual(prior.slice(4*j,4*j+4),new Uint8Array(4))
        prior.set([0,u,v,tier],4*j)
        selected++
      }
      i+=3
    }
    assert.deepEqual(fronts,['5.88','8.93','11.98','5.00'])
    assert.equal(selected,16)
    assert.notEqual(slate.material.customProgramCacheKey(),originalKey)
  }else if(id==='kidwelly'){
    // Six chapel lights in three directions and two over the gate.
    // Each straight shaft and its five or six arch slices must share
    // the centre, scale and sill, including the overlapped head joints.
    const {position:p,normal:n}=slate.geometry.attributes
    const openings=new Map()
    for(let i=0;i<part.count;i++){
      if(prior[i*4]||!part.getW(i))continue
      const chapel=p.getZ(i)<20,y=p.getY(i)
      const sill=chapel?(y<6?68:148):(y<9?129:201)
      const x=(p.getX(i)+p.getX(i+1))/2,z=(p.getZ(i)+p.getZ(i+1))/2
      const key=[x.toFixed(3),z.toFixed(3),sill].join(',')
      openings.set(key,(openings.get(key)||0)+1)
      if(chapel)assert.ok(n.getX(i)>.43&&x>22)
      else assert.ok(n.getZ(i)>.99&&close(x,5.9)&&close(z,51.0865))
      for(let k=0;k<4;k++){
        const j=i+k
        const half=Math.round(200*Math.hypot(p.getX(j)-x,p.getZ(j)-z))
        assert.ok(half>0&&half<=84)
        assert.deepEqual(prior.slice(4*j,4*j+4),new Uint8Array(4))
        prior.set([0,128+(k===1||k===2?half:-half),half,sill],4*j)
      }
      i+=3
    }
    assert.deepEqual([...openings.values()].sort(),[6,6,6,6,6,6,7,7])
    assert.notEqual(slate.material.customProgramCacheKey(),originalKey)
  }else assert.equal(slate?.material.customProgramCacheKey(),originalKey)
  assert.deepEqual(part?.array,prior,id+' existing slate attributes')
  assert.equal(fingerprint(model),original,id+' changed a baked face or unrelated attribute')
  const halls=site.halls.map(([x,y,w,d,z,a,b=0,k])=>[x,y,w,d,z+b,Math.min(w*.74,d*(k==='chapel'?.72:.51)),a])
  const shapes=[...halls,...site.roofs||[]].map(profileCheck)
  const count=key=>shapes.reduce((n,r)=>n+r[key],0)

  // Count hall bays independently of the dimensions of their backs.
  // The entrance on the first elevation occupies one or two bays.
  let expected=0
  for(const [,,w,d,h,,,kind] of site.halls){
    const rows=Math.max(1,Math.floor(h/3.3))
    if(h/rows<=2.12)continue
    for(const [i,l] of [w,d,w,d].entries()){
      const n=Math.floor((l-.4)/(kind==='chapel'?2.4:3.2))
      for(let j=0;j<n;j++){
        const entrance=i===0&&l>2&&h>=2.6&&Math.abs(l*((j+.5)/n-.5))<1.56
        expected+=rows-Number(entrance)
      }
    }
  }
  const recess=model.find(m=>m.material.surfaceId===8)
  const map=recess?.geometry.attributes.flueCorner
  let found=0
  if(map)for(let i=0;i<map.count;i++){
    if(map.getX(i)<4)continue
    assert.equal(map.getX(i),[4,5,5,4][found%4])
    assert.equal(map.getY(i),[0,0,1,1][found%4])
    assert.equal(recess.geometry.attributes.normal.getY(i),0)
    found++
  }
  assert.equal(found,4*expected,id+' window recesses')
  if(found){
    const shader={...T.ShaderLib.standard,uniforms:{}}
    recess.material.onBeforeCompile(shader)
    assert.equal(shader.fragmentShader.match(/texture2D\(flueStone,/g)?.length,1)
    assert.ok(shader.fragmentShader.includes('throat-vec2(4.5,.33)'))
    assert.ok(shader.fragmentShader.includes('if(throat.x>.5&&throat.x<3.5)'))
  }
  windows+=expected

  // Tile infill, steps and windows retain their original display UVs.
  const plain=(site.solids||[]).filter(o=>o[3]==='tile').reduce((n,[p])=>n+4*p.length+6*(p.length-2),0)
  const caps=site.towers.filter(t=>t[8]==='cap').reduce((n,[k,,,w,d])=>n+3*profile(k,w,d).length,0)
  const wells=(site.details||[]).filter(d=>d[0]==='well').length
  const classes=[0,0,0,0,0]
  let tops=0,stacks=0
  if(slate){
    const {uv,roofPart,position,normal}=slate.geometry.attributes
    if(roofPart){
      const shader={...T.ShaderLib.standard,uniforms:{}}
      slate.material.onBeforeCompile(shader)
      assert.equal(shader.uniforms.hallSky,id==='laugharne'||id==='kidwelly'?panorama:undefined)
      assert.equal(shader.fragmentShader.includes('hallUV=slatePart.yz'),id==='laugharne')
      assert.equal(shader.fragmentShader.includes('slatePart.y-128.'),id==='kidwelly')
      assert.ok(shader.fragmentShader.includes('lapFade=smoothstep('))
      assert.ok(shader.fragmentShader.includes('mix(normal,tbn[1]'))
      assert.ok(shader.fragmentShader.includes('mapN.xy*normalScale+tilt'))
      assert.ok(shader.fragmentShader.includes('ridgeShade=1.-smoothstep('))
      assert.ok(shader.fragmentShader.includes('soot=max(soot,.56*trail'))
      assert.ok(shader.fragmentShader.includes('min(.012,width+radius)-max(-.012,width-radius)'))
      assert.ok(!shader.vertexShader.includes('lapFade'))
    }
    for(let i=0;i<uv.count;i++){
      const type=roofPart?.getX(i)||0
      classes[type]++
      if(!type)assert.ok(uv.getX(i)===previous[2*i]&&uv.getY(i)===previous[2*i+1],id+' infill')
      else assert.ok(Number.isFinite(uv.getX(i))&&Number.isFinite(uv.getY(i)),id+' invalid UV')
      if(type===1&&uv.getX(i)===0&&uv.getY(i)===roofPart.getZ(i)-1){
        // Measure the actual run of the top slate. The .175 m cap
        // covers most of that course without reaching the next lip.
        const run=Math.hypot(position.getX(i+3)-position.getX(i),position.getZ(i+3)-position.getZ(i))
        assert.ok(.175/run>.67&&.175/run<1,id+' ridge contact')
        if(roofPart.getW(i)%4)stacks++
        tops++
      }
      // The distant lip borrows its parent pitch from the increasing V
      // direction. Verify the orientation on every front and rear pitch.
      if(type===2&&uv.getX(i)===0&&Number.isInteger(uv.getY(i))){
        const a=new T.Vector3().fromBufferAttribute(position,i)
        const rise=new T.Vector3().fromBufferAttribute(position,i+3).sub(a)
        const above=new T.Vector3().fromBufferAttribute(normal,i-4)
        assert.equal(roofPart.getX(i-4),1)
        assert.ok(close(uv.getY(i+3)-uv.getY(i),.134))
        assert.ok(close(rise.length(),.042))
        assert.ok(rise.normalize().dot(above)>.98,id+' lip normal')
        lips++
      }
    }
  }
  assert.deepEqual(classes,[plain,8*count('rows'),8*count('rows'),30*count('ridge'),caps+8*wells],id+' roof classes')
  assert.equal(tops,2*shapes.length,id+' top slate courses')
  assert.equal(stacks,2*site.halls.filter(h=>h[2]>5&&h[7]!=='chapel').length,id+' slopes beside stacks')
  const matched={0:0,4:0,16:0}
  for(const mesh of model){
    const {position:p,gableFit:fit}=mesh.geometry.attributes,slot=mesh.material.surfaceId
    if(!fit)continue
    assert.ok(slot===4||slot===16||slot===0&&id==='dolwyddelan',id+' unexpected gable')
    for(let i=0;i<p.count;i++){
      if(!fit.getX(i)&&(slot!==0||!fit.getZ(i)))continue
      assert.ok(shapes.some(r=>r.matches(p,i,fit,slot)),id+' pitch at '+slot+'/'+i)
      matched[slot]++
    }
    for(const m of [mesh.material,mesh.customDepthMaterial]){
      const shader={...T.ShaderLib[m.isMeshDepthMaterial?'depth':'standard'],uniforms:{}}
      m.onBeforeCompile(shader)
      assert.equal(shader.vertexShader.match(/attribute \w+ gableFit;/g)?.length,1)
      assert.match(shader.vertexShader,/transformed\.(?:xz|y)\+=gableFit[\s\S]+ruinPoint=/)
      assert.ok(m.defaultAttributeValues.gableFit.every(q=>q===0))
      if(slot===0)assert.equal(shader.uniforms.gablePhase,restored)
    }
  }
  // Each of a post's four head corners also belongs to two side faces.
  assert.equal(matched[16],12*count('studs'),id+' posts')
  assert.equal(matched[4],12*count('boards'),id+' bargeboards')
  if(id==='dolwyddelan')assert.equal(matched[0],28*2*(37+27),'both ends of both stone chambers')
  sites++;pitched+=shapes.length;studs+=count('studs');boards+=count('boards');stones+=matched[0]
}
assert.ok(lips>0)
console.log({sites,pitched,studs,boards,stones,lips,windows})
