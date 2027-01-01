import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
const root=new URL('../',import.meta.url)
const require=createRequire(new URL('package.json',root)),T=require('three'),sharp=require('sharp')
const src=new URL('src/',root)
const bundle=await require('esbuild').build({
  stdin:{resolveDir:fileURLToPath(src),contents:await readFile(new URL('surfaces.js',src),'utf8')+`
    export {mineralRelief,sandstone}
    export {courses,compactFacing} from "../../../newcastle/threejs/src/facing.js"
    export {gatePassage,gatePaving,northGateCrossing,gatePortcullis} from "./north-east-gate.js"
    export {slateCover} from "./slate.js"
    export {fittings,fittingUV} from "./fittings.js"
  `},
  define:{GROUND:JSON.stringify((await readFile(new URL('assets/ground.bin',root))).toString('base64'))},
  platform:'node',format:'cjs',external:['three'],bundle:true,write:false
})
let image
const ctx={drawImage(){},getImageData:()=>image,putImageData(){}}
const mod={}
new Function('module','require','document',bundle.outputFiles[0].text)(mod,require,{createElement:()=>({getContext:()=>ctx})})
const {mineralRelief,jointWidth,cutEdges,courses,compactFacing,gatePassage,gatePaving,slateCover,slatePitch}=mod.exports
const {northGateCrossing,crossingGrain}=mod.exports
const disabled=new T.Texture({width:32,height:32})
ctx.getImageData=()=>{throw Error('Canvas readback blocked')}
mineralRelief(disabled)
assert.equal(disabled.version,0)
assert.equal(disabled.userData.coityRelief,undefined)
ctx.getImageData=()=>image
function pack(bytes,width,height){
  image={data:new Uint8ClampedArray(bytes)}
  const texture=new T.Texture({width,height})
  mineralRelief(texture)
  assert.ok(texture.userData.coityRelief)
  mineralRelief(texture)
  assert.equal(texture.version,1)
  const out=image.data
  for(let i=0;i<bytes.length;i+=4){
    assert.equal(out[i],bytes[i])
    assert.equal(out[i+3],bytes[i+3])
  }
  return out
}
// A raised seam should have opposite slopes on its two sides, wrapping
// both coordinates. TextureLoader reverses the image's vertical axis.
const w=32,bytes=new Uint8Array(w*w*4).fill(160)
bytes[0]=198
const p=pack(bytes,w,w)
for(const d of [1,5]){
  assert.ok(p[4*d+1]>188&&p[4*(w-d)+1]<188)
  assert.ok(p[4*w*d+2]<188&&p[4*w*(w-d)+2]>188)
}
assert.equal(p[4*w*10+1],188)
const file=new URL('../../ogmore/threejs/assets/rock_pitted_mossy-Diffuse.jpg',root)
const webp=await sharp(await readFile(file)).resize({width:768,withoutEnlargement:true}).greyscale().webp({quality:78}).toBuffer()
const {data,info:{width,height}}=await sharp(webp).ensureAlpha().raw().toBuffer({resolveWithObject:true})
const packed=pack(data,width,height)
const linear=Array.from({length:256},(_,i)=>T.ColorManagement.colorSpaceToWorking(new T.Color(i/255,0,0),T.SRGBColorSpace).r)
for(const axis of [1,2]){
  let sum=0,square=0
  for(let i=axis;i<packed.length;i+=4){
    const slope=linear[packed[i]]-.5
    sum+=slope
    square+=slope*slope
  }
  const mean=sum/(width*height),rms=Math.sqrt(square/(width*height))
  assert.ok(Math.abs(mean)<.005&&rms>.08&&rms<.16)
  console.log('Slope',axis,'mean',mean.toFixed(4),'RMS',rms.toFixed(4))
}

// Exercise the real material hooks on both rock types. A blocked canvas
// leaves three greyscale channels, never valid directions. Compact uses
// the broad face only, and full detail reuses the existing grain lookup.
for(const compact of [false,true]) for(const rubble of [false,true]){
  const keys=new Set()
  for(const packed of [false,true]){
    const stone=new T.MeshStandardMaterial(), mineral=new T.Texture()
    if(packed)mineral.userData.coityRelief=true
    mod.exports.sandstone(stone,{mineral},new T.Texture(),rubble?1:.81,compact,rubble,{value:1},true)
    const shader={...T.ShaderLib.standard,uniforms:{}}
    stone.onBeforeCompile(shader)
    keys.add(stone.customProgramCacheKey())
    const src=shader.fragmentShader
    assert.equal(shader.uniforms.pits.value,mineral)
    assert.equal(src.match(/texture2D\(pits,/g).length,compact?4:5)
    assert.equal(src.includes("fine.gb"),packed&&!compact)
    assert.equal(src.includes("float lipSky"),packed)
    if(packed)assert.ok(src.indexOf("float lipSky")>src.indexOf("#include <lights_fragment_end>"))
  }
  assert.equal(keys.size,2,"Never share the packed shader with a readback fallback")
}

// Reconstruct the display shader's distances. Offsets from separate
// blocks or a triangle diagonal must never appear as a mortar line.
function unpack(uv,i){
  const pair=k=>{
    const v=k-4194304
    assert.ok(Number.isInteger(v)&&v>=0&&v<4194304)
    return [v%2048,Math.floor(v/2048)].map(n=>n*.002)
  }
  return [...pair(uv.getX(i)),...pair(uv.getY(i))]
}
for(const compact of [false,true]){
  compactFacing(compact)
  const group=new T.Group()
  courses(group,new T.MeshStandardMaterial(),{
    left:-15,right:-12,bottom:1,top:2.5,seed:561,surface:()=>.1,
    runs:y=>[[-15,-14.1],[-13.1+.1*y,-12]]
  })
  const g=group.children[0].geometry, {uv}=g.attributes
  const original=uv.clone(), bytes=uv.array.byteLength
  jointWidth(g,compact)
  assert.equal(uv.array.byteLength,bytes)
  const index=g.index.array
  let count=0
  for(let i=0;i<index.length;){
    const start=index[i]
    do i+=3; while(i<index.length && index[i]===start)
    const end=index[i-1]+1, n=end-start
    const points=Array.from({length:n},(_,k)=>unpack(uv,start+k))
    for(const k of [0,1,2,3])assert.equal(Math.min(...points.map(v=>v[k])),0)
    for(const [k,v] of points.entries()){
      const du=(original.getX(start+k)-original.getX(start))/.69
      const dv=(original.getY(start+k)-original.getY(start))/.69
      assert.ok(Math.abs(v[0]-points[0][0]-du)<=.002)
      assert.ok(Math.abs(v[2]-points[0][2]-dv)<=.002)
      if(!compact)assert.deepEqual(unpack(uv,end+4*k+3),v)
    }
    count++
    if(!compact)i+=6*n
  }
  assert.ok(count>20)
}
const frame=new T.Group(),stone=new T.MeshStandardMaterial()
gatePassage(frame,{mortar:stone,lining:[stone,stone,stone,stone]},{depth:7.15,opening:1.82,spring:2.25,rise:.92})
const box=new T.Mesh(new T.BoxGeometry(.32,3.43,.21),stone)
const wedge=new T.Mesh(new T.ExtrudeGeometry(new T.Shape([
  new T.Vector2(-.12,0),new T.Vector2(.12,0),new T.Vector2(.16,.21),new T.Vector2(-.16,.21)
]),{depth:.32,bevelEnabled:false}),stone)
for(const mesh of [...frame.children.slice(1),box,wedge]){
  const g=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone()
  const {uv,position}=g.attributes
  const surface=position.clone()
  cutEdges(mesh,g)
  assert.deepEqual(position.array,surface.array)
  for(let i=0;i<uv.count;i+=3){
    const values=[0,1,2].map(j=>unpack(uv,i+j))
    for(const v of values)assert.ok(v.filter(d=>d===0).length>=2)
    for(const k of [0,1,2,3])assert.ok(values.some(v=>v[k]>0))
  }
}
console.log("Clipped rubble, cut blocks, wedge and passage tile edge distances verified")

// Apply the same world transform and expansion to triangles as batch().
// Only the buried slots change. The charts were already bound by this point.
const paving=new T.Group()
paving.rotation.y=.86
paving.position.set(23,1,-32)
gatePaving(paving,{mortar:stone,ashlar:[stone,stone,stone,stone]},{depth:7.15})
paving.updateMatrixWorld(true)
const inverse=paving.matrixWorld.clone().invert()
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5)
let farEdge
for(const mesh of paving.children){
  const source=mesh.geometry, original=source.attributes.position.array.slice()
  const id=mesh.userData.bakeSurface.id
  const g=source.toNonIndexed().applyMatrix4(mesh.matrixWorld)
  const p=g.attributes.position, before=p.clone()
  const chart=new T.Float32BufferAttribute(Array.from({length:2*p.count},(_,i)=>i/(2*p.count)),2)
  const uv=chart.array.slice()
  g.setAttribute("gateLightUv",chart)
  cutEdges(mesh,g)
  assert.deepEqual(source.attributes.position.array,original)
  assert.deepEqual(g.attributes.gateLightUv.array,uv)
  if(!/^paving\/(left|right)-/.test(id)){
    assert.deepEqual(p.array,before.array)
    continue
  }
  const bounds=new T.Box3()
  for(let i=0;i<p.count;i++){
    const point=new T.Vector3().fromBufferAttribute(p,i)
    const old=new T.Vector3().fromBufferAttribute(before,i)
    close(point.y,old.y)
    if(source.attributes.position.getY(source.index.getX(i))<0)assert.ok(point.equals(old))
    else bounds.expandByPoint(point.applyMatrix4(inverse))
  }
  if(id.startsWith("paving/left-")){
    close(bounds.min.x,-1.0455)
    farEdge=bounds
  }else{
    close(bounds.max.x,1.0455)
    close(bounds.min.x,farEdge.max.x)
    close(bounds.min.z,farEdge.min.z)
    close(bounds.max.z,farEdge.max.z)
    close(bounds.max.z-bounds.min.z,(7.15-.76)/15)
  }
}
assert.ok(farEdge)
console.log("Flagstone lips meet without changing the source slab, light chart, underside, passage width or sills")

for(const [run,rise] of [[2.6,1.35],[3.2,3.8]]){
  const roof=new T.Group()
  slateCover(roof,stone,5.27,run,6.3,rise)
  const g=roof.children[0].geometry.rotateY(.74).translate(25,3,-19)
  const {position,normal,uv}=g.attributes
  const prior=[position,normal,uv,g.index].map(att=>att.array.slice())
  slatePitch(g)
  const pitch=g.attributes.slatePitch
  assert.equal(pitch.array.byteLength,position.count)
  for(let i=0;i<pitch.count;i++){
    if(i%8<4) assert.equal(pitch.getX(i),0)
    else {
      assert.ok(Math.abs(normal.getY(i))<1e-5)
      assert.ok(Math.abs(pitch.getX(i)-run/Math.hypot(run,rise))<.025)
    }
  }
  for(const [i,att] of [position,normal,uv,g.index].entries())assert.deepEqual(att.array,prior[i])
}
console.log("Slate tails match both roof pitches on each side without changing the geometry or UVs")

for(const grade of [.76,-.31]){
  const bridge=new T.Group(), iron=new T.MeshStandardMaterial()
  northGateCrossing(bridge,{timber:[stone,stone,stone],iron},
    {center:[21.5,-8],outward:[3,2],depth:7.15},.1,()=>grade)
  bridge.updateMatrixWorld(true)
  const deck=bridge.children[0], local=deck.matrixWorld.clone().invert(), seams=[]
  deck.traverse(mesh=>{
    if(!mesh.isMesh || mesh.material===iron)return
    const source=mesh.geometry, original=source.attributes.position.array.slice()
    const g=source.toNonIndexed().applyMatrix4(mesh.matrixWorld)
    const {position:p,uv}=g.attributes, before=p.clone()
    const chart=uv.clone()
    g.setAttribute("gateLightUv",chart)
    const old=chart.array.slice()
    crossingGrain(mesh,g,new T.Vector2(.53,.53))
    assert.deepEqual(source.attributes.position.array,original)
    assert.deepEqual(g.attributes.gateLightUv.array,old)
    if(source.parameters.height!==.12){
      assert.deepEqual(p.array,before.array)
      return
    }
    const pair=[]
    let marked=0
    for(let i=0;i<p.count;i++){
      const q=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(local)
      const r=new T.Vector3().fromBufferAttribute(before,i).applyMatrix4(local)
      close(q.x,r.x)
      const j=source.index.getX(i), side=source.attributes.position.getZ(j)>0 ? 1 : 0
      if(source.attributes.position.getY(j)<0 || !seams.length && !side || seams.length===30 && side) {
        assert.ok(q.equals(r))
      }
      if(source.attributes.normal.getY(j)<.99) {
        assert.ok(uv.getX(i)<128)
        continue
      }
      assert.equal(Math.floor(uv.getX(i)),128+seams.length)
      pair[side]=q
      marked++
    }
    assert.equal(marked,6)
    if(seams.length){
      const prior=seams.at(-1)[1]
      close(prior.y,pair[0].y)
      close(prior.z,pair[0].z)
    }
    seams.push(pair)
  })
  assert.equal(seams.length,31)
}
console.log("All crossing boards meet on rising and falling decks. Open ends, sides, rails and charts preserved.")

// Re-read the packed, batched UVs of the actual fittings. Every board
// keeps one seed, and both face axes still measure the stock in metres.
for(const compact of [false,true]){
  const material=()=>new T.MeshStandardMaterial()
  const timber=Array.from({length:3},material), wood=material(), layers=new Map()
  const maps={mineral:new T.Texture(),"ward-steel":new T.Texture()}
  const pins=material(), steelLight={value:2}
  const palette={wood,iron:material(),gate:{timber,iron:pins,ashlar:Array.from({length:4},material)}}
  const frame=new T.Group()
  mod.exports.gatePortcullis(frame,palette.gate,{depth:7.15})
  let bars=0
  for(const mesh of frame.children){
    if(!timber.includes(mesh.material))continue
    const g=mesh.geometry.toNonIndexed(), {position,uv}=g.attributes
    g.setAttribute('gateLightUv',uv.clone())
    const before=position.array.slice(), chart=uv.array.slice()
    mod.exports.fittingUV(palette,mesh,g)
    assert.deepEqual(position.array,before)
    assert.deepEqual(g.attributes.gateLightUv.array,chart)
    for(let i=0;i<uv.count;i++)assert.ok(uv.getX(i)<-128)
    bars++
  }
  assert.equal(bars,8,'Seven upright bars and their crosspiece')
  mod.exports.fittings(layers,palette,compact,maps,steelLight)
  assert.equal(pins.map,null,'The bridge pins keep their own material')
  const leaves=new Set()
  for(const [id,group] of layers){
    let count=0, faces=0
    const heads=new Set()
    for(const mesh of group.children){
      const {position:p,uv}=mesh.geometry.attributes
      if(mesh.material.map===maps.mineral){
        const shader={...T.ShaderLib.standard,uniforms:{}}
        mesh.material.onBeforeCompile(shader)
        assert.equal(shader.uniforms.steelProbe.value,maps["ward-steel"])
        assert.equal(shader.uniforms.steelLight,steelLight)
        for(let i=0;i<p.count;){
          if(uv.getX(i)<2){i++;continue}
          const w=Math.abs(uv.getX(i)-4), h=Math.abs(uv.getY(i))
          assert.ok(w>.01&&h>.01)
          for(let j=i;j<i+6;j++){
            assert.ok(Math.abs(Math.abs(uv.getX(j)-4)-w)<1e-6)
            assert.ok(Math.abs(Math.abs(uv.getY(j))-h)<1e-6)
          }
          i+=6
          faces++
        }
        continue
      }
      const board=timber.includes(mesh.material)||mesh.material===wood
      for(let i=0;i<p.count;){
        if(uv.getX(i)<-512){
          assert.equal(mesh.material,wood)
          if(Math.abs(uv.getX(i)+528.6)<.00005)heads.add(Math.round(p.getX(i)))
          i++
          continue
        }
        if(uv.getX(i)>-128){i++;continue}
        assert.ok(board,'A stone or iron face was tagged as wood')
        const seed=Math.floor(-uv.getX(i)-128)
        if(Math.abs(Math.abs(uv.getY(i))-2.755/2)<.00001)leaves.add(seed)
        for(let j=i;j<i+36;j+=3){
          const a=new T.Vector3().fromBufferAttribute(p,j)
          const b=new T.Vector3().fromBufferAttribute(p,j+1).sub(a)
          const c=new T.Vector3().fromBufferAttribute(p,j+2).sub(a)
          const u=uv.getX(j), v=uv.getY(j)
          const area=Math.abs((uv.getX(j+1)-u)*(uv.getY(j+2)-v)-(uv.getX(j+2)-u)*(uv.getY(j+1)-v))
          assert.ok(Math.abs(b.cross(c).length()-area)<.00015,'The local grain stretches across a face')
          for(let k=j;k<j+3;k++){
            const offset=-uv.getX(k)-128.5-seed
            assert.ok(Math.abs(offset)<.13,'The selected grain crosses a scanned board joint')
            assert.ok(Math.abs(uv.getY(k)*.041)<.10,'The bump sample meets a printed stud row')
          }
        }
        count++
        i+=36
      }
    }
    if(id==='C06-fittings'){
      assert.equal(count,66)
      assert.equal(heads.size,3,'Each recessed head has transverse timber')
    }
    else assert.ok(count>30)
    assert.equal(faces,6*(id==='C06-fittings'?77:14))
  }
  assert.ok(leaves.size>=14,'The two west leaves repeat the same plank')
}
console.log("Coity domestic fittings and west gate timber keep local grain on all six faces.")
