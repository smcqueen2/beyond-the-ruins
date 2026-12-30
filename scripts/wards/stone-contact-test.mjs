import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'

const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T=require('three')
const {outputFiles}=await require('esbuild').build({
  entryPoints:[fileURLToPath(new URL('./stone-contact.js',import.meta.url))],
  bundle:true,write:false,platform:'node',format:'cjs',external:['three']
})
const lib={}
new Function('module','require',outputFiles[0].text)(lib,require)
const {stoneContact}=lib.exports
function actor(surfaceId){
  const mesh=new T.Mesh(new T.BufferGeometry(),new T.MeshStandardMaterial())
  mesh.material.surfaceId=surfaceId
  return mesh
}

// Build the same indexed quads, plinth offsets and edge flags as the
// batched model. Keep test faces far enough apart to probe each footprint.
function wall(){
  const mesh=actor(0),g=mesh.geometry
  const p=[],index=[],edge=[],shaft=[]
  function face(x,low=-1,top=3,code=0,offset=0,a=-2,b=2){
    const i=p.length/3
    p.push(x,low,-a,x,low,-b,x,top,-b,x,top,-a)
    index.push(i,i+1,i+2,i,i+2,i+3)
    for(let j=0;j<4;j++){
      edge.push(code)
      shaft.push(4096*offset,0,offset?256:0)
    }
  }
  face(-8,-1,3,4)
  face(-4,-1,3,4+6*2)
  face(0)
  face(4,-1,3,3)
  face(8,-1,3,1)
  face(12,.5)
  face(16,-1,-.02)
  face(20,-1,.035)
  face(24)
  face(28,-1,3,0,-7)
  face(32,-1,3,0,0,-3,-1.6)
  face(32,-1,3,0,0,1.6,3)
  face(36,.2,.92)
  // Force the maximum texture size with two high faces clear of the land.
  for(const x of [-96,96])face(x,32,34,0,0,-96,96)
  g.setIndex(index)
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('shaft',new T.Int16BufferAttribute(shaft,3))
  g.setAttribute('edgeCode',new T.Uint8BufferAttribute(edge,1))
  g.computeBoundingBox()
  return mesh
}

const size=384,extent=96
const field=new Uint8Array(size*size).fill(78)
for(let i=0;i<field.length;i++){
  const x=(i%size+.5)*2*extent/size-extent
  if(x>22&&x<30)field[i]=54
}
const survival={map:new T.DataTexture(field,size,size,T.RedFormat),extent,limit:-1,phase:{value:.19}}
for(const modest of [false,true]){
  const n=modest?281:389,mid=(n-1)/2,land=actor(-1),rock=wall()
  const positions=new Float32Array(n*n*3)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=i-mid,y=j-mid,k=3*(j*n+i)
    positions[k]=x
    positions[k+1]=.125*Math.max(0,x-32)
    positions[k+2]=-y
  }
  land.geometry.setAttribute('position',new T.BufferAttribute(positions,3))
  const original=positions.slice(),source=rock.geometry.attributes.position.array.slice()
  const timber=actor(7),moving=actor(0)
  moving.userData.option='door'
  land.material.onBeforeCompile=s=>{s.uniforms.trackPhase={value:1}}
  const gain=stoneContact(land,[timber,moving,rock],survival,modest)
  assert.equal(gain.value,0)
  assert.deepEqual(positions,original)
  assert.deepEqual(rock.geometry.attributes.position.array,source)
  assert.deepEqual(Object.keys(land.geometry.attributes),['position'])
  const pass=mesh=>{
    const shader={uniforms:{},fragmentShader:T.ShaderLib.standard.fragmentShader}
    mesh.material.onBeforeCompile(shader)
    return shader
  }
  const ground=pass(land),stone=pass(rock)
  assert.equal(pass(timber).uniforms.contactLight,undefined)
  assert.equal(pass(moving).uniforms.contactLight,undefined)
  assert.equal(ground.uniforms.contactLight,gain)
  assert.equal(ground.uniforms.trackPhase,survival.phase)
  assert.equal(stone.uniforms.trackPhase,undefined)
  assert.equal(stone.uniforms.contactLight,gain)
  assert.equal(ground.uniforms.soilHeight,stone.uniforms.soilHeight)
  assert.ok(ground.fragmentShader.includes('abs(landPos.y-earthLevel(landPos))'))
  const soil=ground.fragmentShader
  const toe=soil.slice(soil.indexOf('#ifdef WARD_WALL_GRIT'),soil.indexOf('#endif',soil.indexOf('#ifdef WARD_WALL_GRIT')))
  assert.match(toe,/gritBed=loss\*\(1\.-trodden\)\*\(1\.-bank\)/)
  assert.match(toe,/mix\(diffuseColor.rgb,flakes,wallGrit\)/)
  assert.doesNotMatch(toe,/texture|uniform|trodden\s*=/)
  assert.ok(stone.fragmentShader.includes('ruinPoint.y-earthLevel(ruinPoint)'))
  const {stoneContact:mask,soilHeight,footprint}=ground.uniforms
  const {data,width:w,height:h}=mask.value.image,rows=soilHeight.value.image.data
  assert.equal(mask.value.format,T.RedFormat)
  assert.equal(mask.value.generateMipmaps,false)
  assert.equal(data.byteLength,w*h)
  assert.equal(rows.byteLength,2*n*n)
  assert.ok(data.byteLength+rows.byteLength<=(modest?610000:1225000))
  for(let i=0;i<positions.length/3;i++){
    assert.ok(Math.abs(T.DataUtils.fromHalfFloat(rows[i])-positions[3*i+1])<.009)
  }
  const bounds=footprint.value
  const sample=(x,y=0)=>data[Math.floor((x-bounds.x)*bounds.z*w)+w*Math.floor((y-bounds.y)*bounds.w*h)]
  for(const x of [-8,4,8,12,16,24,32])assert.equal(sample(x),0,'unexpected shadow at '+x)
  for(const x of [-4,0,28,36])assert.ok(sample(x)>90,'missing contact at '+x)
  assert.ok(sample(20)>0&&sample(20)<sample(0),'thin stone lip')
  assert.ok(sample(.35)<sample(0))
  assert.equal(sample(1),0)
  assert.ok(sample(32,2)>90)
  for(let i=0;i<w;i++)assert.equal(data[i]+data[i+(h-1)*w],0)
  for(let j=0;j<h;j++)assert.equal(data[j*w]+data[j*w+w-1],0)

  // Probe both bridge piers and the arch over a sloping cut. For the two
  // river sites try submerged footings, exposed banks, steps, a gate with
  // its own floor and nearby masonry outside the affected area.
  function crossing(id){
    const sheet=actor(-1),stone=actor(0),g=stone.geometry
    const samples=positions.slice()
    const bed=(x,y)=>-5+.055*x+.11*y
    for(let i=0;i<samples.length;i+=3)samples[i+1]=bed(samples[i],-samples[i+2])
    sheet.geometry.setAttribute('position',new T.BufferAttribute(samples,3))
    const points=[
      [39.31,-2.59,'harlech'],[39.4,2.5,'harlech'],[45,2.25,'harlech'],
      [48.5,-3.2,'harlech'],[53.79,3.29,'harlech'],[35.8,0],[58,0],[46,3.6],
      [-61.7,-12,'rhuddlan',-5.6],[-48.5,-66.55,'rhuddlan',-5.6],
      [-57,13,'rhuddlan',-1.4],[-35,-63,'rhuddlan',-.5],
      [-57,13,'rhuddlan',-5.6,-5.6],[-39,-20],[-56,-76],[-52,18],
      [22.19,-8.88,'swansea',-4.35],[24,0,'swansea'],[25,5,'swansea'],
      [12,-18],[24,12],[21,-28]
    ]
    const vertices=[],exposure=[]
    for(const [x,y,,,prior=0] of points)for(const z of [-12,0,1.62]){
      vertices.push(x,z,-y)
      exposure.push(10,z-prior)
    }
    g.setIndex([])
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    g.setAttribute('exposureM',new T.Float32BufferAttribute(exposure,2))
    g.computeBoundingBox()
    const before=g.attributes.position.array.slice()
    stoneContact(sheet,[stone],survival,modest,id)
    assert.deepEqual(g.attributes.position.array,before)
    for(let i=0;i<points.length;i++){
      const [x,y,site,target=bed(x,y),prior=0]=points[i]
      const foot=id===site?target:prior
      for(let j=3*i;j<3*i+3;j++){
        assert.equal(g.attributes.exposureM.getX(j),10)
        assert.ok(Math.abs(g.attributes.exposureM.getY(j)-before[3*j+1]+foot)<1e-5,id+' at '+x+','+y)
      }
    }
  }
  for(const id of ['harlech','rhuddlan','swansea','chepstow'])crossing(id)
  console.log(modest?'Compact':'Full',data.byteLength+rows.byteLength,'bytes at maximum footprint')
}
