import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import assert from 'node:assert/strict'

const root=fileURLToPath(new URL('../../',import.meta.url)),og=join(root,'castles/ogmore/threejs')
const require=createRequire(join(og,'package.json')),T=require('three')
const result=await require('esbuild').build({
  entryPoints:[join(root,'scripts/wards/ground.js')],platform:'node',format:'cjs',
  alias:{'@og':join(og,'src')},external:['three'],write:false,bundle:true
})
const mod={}
new Function('module','require',result.outputFiles[0].text)(mod,require)
const {ground}=mod.exports
let previous
for(const id of ['swansea','cilgerran','carreg-cennen','kenfig','pennard','candleston']){
  const scene=(await import(new URL('../../castles/'+id+'/scene.mjs',import.meta.url))).default
  const site={...scene,id}
  const material=new T.MeshStandardMaterial(),land=new T.Mesh(new T.PlaneGeometry(),material)
  const p=land.geometry.attributes.position.array.slice()
  ground(site,land)
  const s={...T.ShaderLib.standard,uniforms:{}}
  material.onBeforeCompile(s)
  assert.deepEqual(land.geometry.attributes.position.array,p)
  // The colour scan and its relief share world +Z. The mesh UVs
  // used to form the tangent frame take their second axis along -Z.
  const full=s.fragmentShader
  assert.equal(full.includes('vec3 slabX='),site.terrain!=='dunes')
  assert.equal(full.includes('tilt+=block*ledge'),site.terrain!=='dunes')
  assert.ok(!full.includes('slabZ=')||full.indexOf('slabZ=')<full.indexOf('tilt+=block*ledge'))
  assert.ok(full.includes('texture2D(normalMap,uv*.25)'))
  assert.ok(full.includes('normalScale*vec2(1.,-1.)'))
  for(const [map,position] of [['normalMap','lowUV,du,dv'],['map','lowUV,du,dv'],['grit','soilUV,ds,dt'],['dirt','soilUV,ds,dt']]){
    assert.ok(full.includes('textureGrad('+map+','+position+')'))
  }
  assert.ok(full.indexOf('dFdx(lowUV)')<full.indexOf('if(nearCover>0.)'))
  assert.equal(full.match(/textureGrad\(/g)?.length,4,'reuse the existing close scans')
  if(site.terrain==='dunes'){
    assert.ok(full.includes('lowUV=uv*.827'))
    assert.doesNotMatch(full,/replaceGrass|sprig|rake|hillTint|slopeCover/)
  }else{
    const [a,b,c,d]=/mat2 rake=mat2\(([^)]+)\)/.exec(full)[1].split(',').map(Number)
    assert.ok(Math.abs(a*d-b*c-1)<.001)
    assert.equal(a*c+b*d,0)
    assert.ok(full.includes('lowUV=rake*uv*')&&full.includes('bladeTilt*rake'))
    assert.ok(full.includes('bedNormal.xy-=(grassBed.xy*2.-1.)*replaceGrass'))
    assert.ok(full.includes('verge+=nearCover*shortGrass*.96*fleck'))
    assert.ok(full.includes('slopeCover=leaRange*meadowBank*(1.-trodden)'))
    assert.ok(full.indexOf('float leaRange=')<full.indexOf('float slopeCover='))
    assert.ok(full.indexOf('float slopeCover=')<full.indexOf('vec3 verge='))
  }
  const light=material.clone(),small={...T.ShaderLib.standard,uniforms:{}}
  ground(site,{material:light},true)
  light.onBeforeCompile(small)
  for(const shader of [full,small.fragmentShader]){
    const cliff=site.terrain!=='dunes'&&shader===full
    const flakes='sampleSward(cliff*vec2(.39,.93)+fold)'
    assert.equal(shader.split(flakes).length,2,'one shared chip texture sample')
    assert.equal(shader.includes('vec2 chipsXY=chipFace.yz-.5'),cliff)
    assert.equal(shader.includes('float faceRange='),cliff)
    assert.equal(shader.includes('vec3 crumbSoil='),cliff)
    assert.equal(shader.includes('float moss=stain*'),cliff)
    if(cliff){
      assert.ok(shader.indexOf('vec3 chipFace=')<shader.indexOf('float chipScale='))
      assert.ok(shader.indexOf('float faceRange=')<shader.indexOf('tilt+=faceRange'))
      const cap=shader.slice(shader.indexOf('if(faceRange>0.)'),shader.indexOf('float wallGrit='))
      assert.match(cap,/shelf=max\(shelf,/)
      assert.doesNotMatch(cap,/texture|dFd[xy]|fwidth/)
    }
    assert.equal(shader.includes('#define WARD_WALL_GRIT'),site.terrain!=='dunes'&&id!=='swansea')
    assert.ok(shader.includes('float wallGrit=0.;'))
    assert.ok(shader.includes('texture2D(grit,p*.36).xyz,mix(trodden,1.,wallGrit)'))
    assert.ok(shader.includes('nearTilt*(1.-wallGrit)'))
    assert.equal(shader.includes('float wornSand='),id==='kenfig')
    assert.equal(shader.includes('float dryBank='),id==='kenfig')
    if(id==='kenfig'){
      const inset=shader.slice(shader.indexOf('float hollow='),shader.indexOf('vec3 verge='))
      assert.match(inset,/waterline/)
      assert.match(inset,/margin=.*-trace\.x.*openGround/)
      assert.doesNotMatch(inset,/texture|uniform/)
      assert.ok(shader.indexOf('verge=mix(verge,earth,trodden)')>shader.indexOf('float wornSand='))
    }
  }
  assert.ok(small.fragmentShader.includes('texture2D(normalMap,uv*.25)'))
  assert.ok(!small.fragmentShader.includes('nearCover'))
  assert.doesNotMatch(small.fragmentShader,/slabX|slabZ|tilt\+=block|replaceGrass|sprig|rake|hillTint|slopeCover/)
  assert.notEqual(light.customProgramCacheKey(),material.customProgramCacheKey())
  const {image:{data,width,height,depth},magFilter,minFilter,wrapS,wrapT,generateMipmaps}=s.uniforms.sward.value
  const dune=site.terrain==='dunes'
  assert.equal(width,dune?128:256)
  assert.equal(height,width)
  assert.equal(depth,dune?1:2)
  assert.equal(data.byteLength,width*height*4*depth)
  assert.ok(full.includes(dune?'texture(sward,vec3(uv,0.))':'texture(sward,vec3(uv*.5,0.))'))
  assert.equal(wrapS,T.RepeatWrapping)
  assert.equal(wrapT,T.RepeatWrapping)
  assert.equal(magFilter,T.LinearFilter)
  assert.equal(minFilter,T.LinearMipmapLinearFilter)
  assert.ok(generateMipmaps)
  // Every copy of the tile must match the original 128-square dune field.
  const tile=new Uint8Array(128*128*4)
  for(let y=0;y<128;y++)tile.set(data.subarray(4*y*width,4*(y*width+128)),4*y*128)
  for(let y=0;y<height;y++)for(let x=0;x<width;x+=128){
    const start=4*(y*width+x),row=4*(y%128)*128
    assert.deepEqual(data.subarray(start,start+512),tile.subarray(row,row+512))
  }
  if(previous)assert.deepEqual(tile,previous)
  previous=tile
  assert.doesNotMatch(s.fragmentShader,/dFd[xy]\(shoulder\)/)
  assert.match(s.fragmentShader,/bend-=normal\*dot\(normal,bend\)/)
  assert.equal(s.fragmentShader.includes('rippleTilt'),site.terrain==='dunes')
}
// Preserve every sample used for turf, sand and faults. Check the two
// slope channels stay centred as they converge to the last mip level.
let seed=37127
for(let i=0;i<previous.length;i+=4){
  seed=(Math.imul(1664525,seed)+1013904223)>>>0
  assert.equal(previous[i],seed>>>24)
}
for(const channel of [2,3]){
  let sum=0,ss=0
  for(let i=channel;i<previous.length;i+=4){
    const slope=previous[i]/255-.5
    assert.ok(Math.abs(slope)<.47)
    sum+=slope
    ss+=slope*slope
  }
  assert.ok(Math.abs(sum/16384)<.01)
  assert.ok(ss/16384>.002&&ss/16384<.09)
}
console.log('Ground relief and pasture repeat the same 16,384 samples with and without the heath layer.')

// The abandonment mask fills in from either shoulder before the wheel
// tracks. It must have no effect on a road that reaches a bridge or gate.
function lane(gate=false,reverse=false){
  const road=reverse?[40,0,0,0,4]:[0,0,40,0,4]
  const site={id:'trial',terrain:'hill',radius:[28,28],paths:[road],gates:gate?[[40,0,6,5]]:[]}
  const map=ground(site,{material:new T.MeshStandardMaterial()})
  const {width:n,data}=map.image
  assert.equal(n,550)
  const sample=(x,y,c)=>data[2*(Math.floor((x+5)*11)+n*Math.floor((y+5)*11))+c]
  return {red:data.filter((_,i)=>!(i%2)),green:data.filter((_,i)=>i%2),sample}
}
for(const reverse of [false,true]){
  const open=lane(false,reverse),gate=lane(true,reverse)
  assert.deepEqual(open.red,gate.red)
  assert.ok(!gate.green.some(Boolean))
  assert.equal(open.sample(10,0,1),0)
  assert.ok(open.sample(40,0,1)>249)
  for(const side of [-1,1]){
    let wheel=0,shoulder=0
    for(let x=29;x<35;x+=.2){
      wheel+=open.sample(x,side*.73,1)
      shoulder+=open.sample(x,side*1.97,1)
    }
    assert.ok(shoulder>wheel*1.7)
  }
}
console.log('Open rural tracks taper on both shoulders and keep the existing wheel profile.')

// Follow two separate wheel lines through a rising right angle. With a
// gate, a crossing or a step at the join, keep both original fading ends.
for(const lite of [false,true]){
  const a=[-12,0,0,0,3.2,-2,0],b=lite?[0,12,0,0,3.2,1,0]:[0,0,0,12,3.2,0,1]
  const bend=(paths,gates=[])=>ground({id:'trial',radius:[28,28],terrain:'hill',paths,gates},
    {material:new T.MeshStandardMaterial()},lite).image
  const {data,width:n}=bend([a,b]),gate=bend([a,b],[[0,0,4,4]]).data
  assert.deepEqual(gate,bend([[...a.slice(0,6),2],b]).data)
  assert.deepEqual(gate,bend([a,b,[0,0,10,0,3.2,0,0,'bridge']]).data)
  assert.equal(n,242)
  const ridges=new Set()
  for(let i=0;i<n*n;i++){
    const x=(i%n+.5)/11-17,y=(Math.floor(i/n)+.5)/11-5
    const r=Math.hypot(x,y)
    assert.equal(data[2*i+1],gate[2*i+1])
    if(r>=3.55)assert.equal(data[2*i],gate[2*i])
    if(r<3.5&&data[2*i]>90)ridges.add(i)
  }
  let count=0
  while(ridges.size){
    const queue=[ridges.values().next().value]
    ridges.delete(queue[0])
    for(const i of queue){
      for(const d of [1,-1,n,-n,n+1,n-1,-n+1,-n-1])if(ridges.delete(i+d))queue.push(i+d)
    }
    assert.ok(queue.some(i=>i%n<14.5*11)&&queue.some(i=>i>7.5*11*n))
    count++
  }
  assert.equal(count,2)
}
console.log('Both ruts continue round uphill bends, clear of gates, steps and bridges.')

// Only dead ends at the conjectural doors grow over. Include a buffer
// for interpolation over the coarser terrain triangles at a junction.
const spurs={rhuddlan:[12,13,14,15],'white-castle':[16,17]}
for(const [id,indices] of Object.entries(spurs)){
  const site={...(await import('../../castles/'+id+'/scene.mjs')).default,id}
  for(const lite of [false,true]){
    const material=new T.MeshStandardMaterial()
    const map=ground(site,{material},lite)
    const reference=ground({...site,id:'trial'},{material:new T.MeshStandardMaterial()},lite)
    assert.deepEqual(map.image.data,reference.image.data)
    const s={...T.ShaderLib.standard,uniforms:{}}
    material.onBeforeCompile(s)
    const ends=s.uniforms.pathEnds.value
    assert.equal(ends.length,indices.length)
    assert.equal(s.uniforms.trackPhase.value,1)
    assert.ok(s.vertexShader.includes('smoothstep(.01,.39,trackPhase)'))
    assert.ok(s.fragmentShader.includes('wearRG.g=max(wearRG.g,regrowth'))
    for(const [i,end] of ends.entries()){
      const [,,x,y]=site.paths[indices[i]],radius=Math.sqrt(1/end.z)
      assert.equal(end.x,x)
      assert.equal(end.y,-y)
      assert.ok(radius>3&&radius<14.00001)
      for(const [j,[a,b,c,d,w]] of site.paths.entries()){
        if(j===indices[i])continue
        const u=c-a,v=d-b
        const t=T.MathUtils.clamp(((x-a)*u+(y-b)*v)/(u*u+v*v),0,1)
        assert.ok(Math.hypot(a+u*t-x,b+v*t-y)>radius+w/2+2,id+' path '+j)
      }
    }
  }
}
console.log('Six lost door approaches fade clear of the remaining routes on both profiles.')
