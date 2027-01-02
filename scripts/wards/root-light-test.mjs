import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {entranceFor} from './entrances.mjs'
import {relief} from './relief.mjs'
import {wetMargins} from './margins.mjs'

const dir=fileURLToPath(new URL('./',import.meta.url)),og=join(dir,'../../castles/ogmore/threejs')
const require=createRequire(join(og,'package.json')),T=require('three')
const bundle=await require('esbuild').build({
  stdin:{resolveDir:dir,contents:`
    export {tracks} from './ground.js'
    export {rootField,lowShade} from './root-light.js'
    export {habitat} from './habitat.js'
    export {scene,tex} from '@og/model.js'
    export {landscape} from './landscape.js'
    export {riverBanks} from './river-banks.js'
    export {gravelShadows} from './rain-on-tracks.js'
    export {clearGround} from './meadow.js'
    export {groundScatter} from '@og/ground-scatter.js'`},
  alias:{'@og':join(og,'src')},platform:'node',format:'cjs',write:false,bundle:true,external:['three'],
  plugins:[{name:'growth',setup(api){
    api.onLoad({filter:/[\\/]ground\.js$/},async({path})=>({contents:await readFile(path,'utf8')+'\nexport {tracks}'}))
    api.onResolve({filter:/^\.\/land\.js$/},()=>({path:join(dir,'level.js')}))
    api.onLoad({filter:/landscape\.js$/},async({path})=>({contents:
      (await readFile(path,'utf8')).split('  const land=new T.Mesh(g,mat)')[0]+
      '  return Object.assign(groundAt(axis,g.attributes.position.array,g.attributes.wear.array,grade),{geometry:g})\n}'}))
    api.onLoad({filter:/habitat\.js$/},async({path})=>({contents:path===join(og,'src/habitat.js')?
      (await readFile(path,'utf8'))+'\nconst texture=()=>new T.Texture();export {texture as brush,Batch,thinLeaves}':await readFile(path,'utf8')}))
  }}]
})
const lib={}
new Function('module','require',bundle.outputFiles[0].text)(lib,require)
const {scene,tex,tracks,landscape,habitat,rootField,lowShade,riverBanks}=lib.exports
const {gravelShadows,groundScatter}=lib.exports
for(const key of ['rock_pitted_mossy-Diffuse','medieval_wood-Diffuse','leafy_grass-Diffuse','leafy_grass-nor_gl'])tex[key]=new T.Texture()
const ids=Object.keys(JSON.parse(await readFile(join(dir,'routes.json'))))
let total=0,inside=0,peak=0,flowers=0,gravel=0,maxTrunks=0
let patches=0,maxPatches=0,short=0
const peaks=[0,0]
for(const id of ids){
  const site={...(await import('../../castles/'+id+'/scene.mjs')).default,id,entrance:entranceFor(id)}
  site.bounce=JSON.parse(await readFile(join(dir,'../../castles',id,'threejs/bake/bounce.json')))
  const base=join(dir,'../../castles',id,'evidence/terrain')
  const grid=JSON.parse(await readFile(join(base,'grid.json')))
  const bytes=await readFile(join(base,'context.bin'))
  const heights=riverBanks(site,relief(grid,Uint8Array.from(bytes).buffer))
  for(const modest of [true,false]){
    scene.clear()
    const grade=landscape(site,modest,heights)
    habitat(site,grade,modest)
    const logs=scene.getObjectByName('Tree trunks')
    assert.ok(logs.isInstancedMesh&&logs.count<=logs.instanceMatrix.count)
    if(modest){
      assert.equal(logs.material.map,tex['medieval_wood-Diffuse'])
      assert.equal(logs.geometry.index.count/3,28)
    }else{
      maxTrunks=Math.max(maxTrunks,logs.count)
      assert.ok(logs.material.map.isDataTexture&&logs.material.vertexColors)
      assert.equal(logs.material.map.repeat.x,1)
      const {position:p,color,normal,uv}=logs.geometry.attributes
      assert.equal(color.count,p.count)
      assert.equal(logs.geometry.index.count/3,64)
      for(let i=0;i<4;i++){
        const j=i*9
        for(const field of [p,normal,color]){
          const a=new T.Vector3().fromBufferAttribute(field,j)
          const b=new T.Vector3().fromBufferAttribute(field,j+8)
          assert.ok(a.distanceTo(b)<1e-6,id+' bark seam')
        }
        assert.equal(uv.getX(j+8)-uv.getX(j),1)
        assert.ok(Math.abs(uv.getY(j)-(p.getY(j)+2.18)/4.36)<1e-6)
      }
      assert.ok(p.getY(27)<-1.54&&p.getY(18)>-1.54)
      assert.ok(p.getZ(27)>p.getZ(18)&&color.getY(27)<color.getY(18))
    }
    const grass=scene.getObjectByName('Seed grass'),plants=scene.getObjectByName('Wayside plants')
    const {position:roots,uv,blade}=grass.geometry.attributes
    const roadside=grass.userData.roadside
    if(site.terrain==='dunes'||id==='swansea')assert.equal(roadside,0)
    assert.ok(roadside>=0&&roadside<=(modest?32:96))
    const clear=lib.exports.clearGround(site,.059),wet=wetMargins(site)
    if(id==='candleston'){
      function floor(x,y){
        assert.ok(!(x>=11.65&&x<=20.56&&y>=-15.4&&y<=-8.67),'Tower floor '+[x,y])
        assert.ok(!(x>=11&&x<=18&&y>=-9&&y<=16.8),'Hall floor '+[x,y])
      }
      for(let i=0;i<roots.count;i++)floor(roots.getX(i),-roots.getZ(i))
      const stones=scene.getObjectByName('Road gravel'),matrix=new T.Matrix4()
      for(let i=0;i<stones.count;i++){
        stones.getMatrixAt(i,matrix)
        floor(matrix.elements[12],-matrix.elements[14])
      }
    }
    if(id==='kenfig'){
      // The lower stands replace tufts from the outer scatter. Verify
      // contacts on both actual grids, including the narrow bridge gap.
      const [gx,gy]=site.gates[0],level=site.water[3],open=lib.exports.clearGround(site,.229)
      assert.ok(roots.count/20<=(modest?2870:8159),'Kenfig seed grass budget')
      let damp=0,shallow=0
      for(let i=0;i<roots.count;i+=20){
        const d=.009/Math.hypot(uv.getX(i),uv.getY(i))
        const x=.5*(roots.getX(i)+roots.getX(i+1))-uv.getX(i)*d
        const y=-.5*(roots.getZ(i)+roots.getZ(i+1))-uv.getY(i)*d
        const h=roots.getY(i)+.037
        if(Math.hypot(x-gx,y-gy)>39||h>level+.561)continue
        assert.ok(h>level+.058&&open(x,y)&&!wet(x,y,h,.058))
        assert.ok(Math.abs(grade(x,y)[0]-h)<.0001)
        for(let k=i;k<i+20;k+=5){
          for(const j of [k,k+1])assert.ok(grade(roots.getX(j),-roots.getZ(j))[0]>roots.getY(j))
        }
        damp++
        if(h<level+.14)shallow++
      }
      assert.ok(damp>(modest?110:220)&&shallow>10,'Kenfig low bank cover')
    }
    for(let i=roots.count-20*roadside;i<roots.count;i+=20){
      // Recover the planting point from the blade's buried lower edge.
      const d=.009/Math.hypot(uv.getX(i),uv.getY(i))
      const x=.5*(roots.getX(i)+roots.getX(i+1))-uv.getX(i)*d
      const y=-.5*(roots.getZ(i)+roots.getZ(i+1))-uv.getY(i)*d
      const [z,w]=grade(x,y)
      assert.ok(w>.074&&w<.481&&clear(x,y)&&!wet(x,y,z,.249),id+' grass on wet or worn ground')
      assert.ok(Math.abs(roots.getY(i)+.037-z)<.0001)
      for(let j=i;j<i+20;j+=5){
        for(const k of [j,j+1])assert.ok(grade(roots.getX(k),-roots.getZ(k))[0]>roots.getY(k),id+' floating blade')
        assert.ok(blade.getX(j+4)<.213)
      }
    }
    short+=roadside
    peaks[+modest]=Math.max(peaks[+modest],roadside*12)
    const stones=scene.getObjectByName('Road gravel')
    if(stones){
      const {position,normal,color}=stones.geometry.attributes
      const {material}=stones
      assert.equal(position.count,108)
      assert.equal(position.count,color.count)
      assert.equal(normal.count,color.count)
      const v=new T.Vector3(),u=new T.Vector3()
      for(let j=0;j<position.count;j++){
        v.fromBufferAttribute(normal,j)
        u.fromBufferAttribute(position,j)
        assert.ok(u.length()>.78&&u.length()<=1,'stone outside its original bounds')
        assert.ok(Math.abs(v.length()-1)<1e-5&&v.dot(u.normalize())>.95)
        if(u.y>.72)assert.ok(color.getX(j)>1.)
        if(u.y<-.23)assert.ok(color.getX(j)<.3)
      }
      const shader={...T.ShaderLib.standard,uniforms:{}}
      material.onBeforeCompile(shader)
      assert.equal(shader.uniforms.aggregate.value,tex['rock_pitted_mossy-Diffuse'])
      assert.ok(shader.vertexShader.includes('instanceMatrix[3].xz'))
      assert.ok(material.vertexColors&&stones.isInstancedMesh)
      const matrix=new T.Matrix4(),scale=new T.Vector3()
      for(let j=0;j<stones.count;j++){
        stones.getMatrixAt(j,matrix)
        v.setFromMatrixPosition(matrix)
        scale.setFromMatrixScale(matrix)
        const [soil]=grade(v.x,-v.z)
        assert.ok(v.y<soil&&soil-v.y<scale.y*.31,id+' gravel not embedded')
        assert.ok(scale.y>=.389*scale.x&&scale.y<.751*scale.x)
      }
      gravel+=stones.count
    }else assert.equal(id,'swansea')
    const contacts=Array.from(gravelShadows(scene,grade.geometry,modest))
    if(modest||!stones)assert.equal(contacts.length,0)
    patches+=contacts.length
    maxPatches=Math.max(maxPatches,contacts.length)
    for(const {x,y,z,dx,dy,c,s,r,b,h} of contacts){
      assert.ok(Math.abs(Math.hypot(c,s)-1)<.00001&&h>0&&b>0&&r>0)
      // The original grid axis is double precision, the drawn axis Float32.
      assert.ok(Math.abs(grade(x,y)[0]-z)<.00002)
      for(const u of [-.5,.5])for(const v of [-.5,.5]){
        const a=c*r*u-s*b*v,d=s*r*u+c*b*v
        const gap=grade(x+a,y+d)[0]-(z+a*dx+d*dy)
        assert.ok(Math.abs(gap)<.004,id+' contact crosses a steep crease '+gap)
      }
    }
    const empty=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([],3))
    const result=groundScatter(new T.Scene(),empty,{bounds:[0,0,1,1],cover:()=>0,contacts})
    assert.deepEqual(result,{chips:0,tufts:0,triangles:2*contacts.length})
    const {map}=tracks(site),previous=map.image.data
    const scale=rootField(grass,plants,map)
    const {data,width,height}=map.image
    peak=Math.max(peak,data.length)
    assert.equal(map.format,T.RGBAFormat)
    assert.equal(data.length,width*height*4)
    assert.ok(width<=1024&&height<=1024)
    for(let i=0;i<width*height;i++){
      if(data[4*i]!==previous[2*i]||data[4*i+1]!==previous[2*i+1])assert.fail('Worn road changed')
      if(data[4*i+3]>data[4*i+2])assert.fail('Upper cover exceeds roots')
    }
    const pos=grass.geometry.attributes.position
    let hits=0
    const check=(x,z)=>{
      const ix=Math.floor((x*scale.x+.5)*width),iz=Math.floor((z*scale.y+.5)*height)
      assert.ok(ix>=1&&ix<width-1&&iz>=1&&iz<height-1,'grid boundary')
      assert.ok(data[4*(ix+iz*width)+2]>0,'Missing contact at '+id)
    }
    for(let i=0;i<pos.count;i+=20){
      check(.5*(pos.getX(i)+pos.getX(i+1)),.5*(pos.getZ(i)+pos.getZ(i+1)))
      hits++
    }
    assert.ok(hits>10)
    inside+=hits
    total+=pos.count/20
    if(plants){
      const {position:p,uv}=plants.geometry.attributes
      for(let i=0;i<p.count;i++)if(Math.abs(uv.getY(i)-.005)<.0001){
        check(p.getX(i),p.getZ(i))
        flowers++
      }
    }
    for(const side of [0,(height-1)*width]){
      for(let i=0;i<width;i++)assert.equal(data[(side+i)*4+2],0)
    }
    if(id==='raglan'){
      const mesh=new T.Mesh(new T.PlaneGeometry(),new T.MeshStandardMaterial())
      const sun=new T.DirectionalLight()
      const road=tracks(site).map
      lowShade(scene,mesh,sun,road)
      const shader={...T.ShaderLib.standard,uniforms:{}}
      mesh.material.onBeforeCompile(shader)
      assert.equal(shader.uniforms.grassSun.value,sun.position)
      assert.deepEqual(road.image.data,data)
      assert.ok(shader.fragmentShader.includes('reflectedLight.directDiffuse*=1.-lowShadow'))
      assert.equal(shader.fragmentShader.match(/texture2D\(lanes,/g).length,3)
    }
    for(let i=0;i<width*height;i+=width)assert.equal(data[i*4+2]+data[(i+width-1)*4+2],0)
  }
}
assert.ok(flowers>0&&gravel>0&&patches>0)
assert.ok(short>0&&peaks.every(x=>x>0))
assert.equal(inside,total)
console.log(ids.length,'sites,',total,'grass clumps,',flowers,'basal leaves,',gravel,'pebbles, peak bytes',peak)
console.log(maxTrunks,'near trees maximum,',maxTrunks*36,'additional desktop triangles')
console.log(patches,'gravel shadows,',maxPatches*2,'peak additional desktop triangles')
console.log(short,'short clumps,',peaks[0],'desktop and',peaks[1],'compact triangles maximum')
