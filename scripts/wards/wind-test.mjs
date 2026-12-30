import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {entranceFor} from './entrances.mjs'
import pennard from '../../castles/pennard/scene.mjs'

const dir=fileURLToPath(new URL('./',import.meta.url)),og=join(dir,'../../castles/ogmore/threejs')
const require=createRequire(join(og,'package.json')),T=require('three')
// Use the same batches and foliage generator. An empty texture stands
// in for the compact viewer's canvas, preserving the planting stream.
const bundle=await require('esbuild').build({
  stdin:{resolveDir:dir,contents:"export {habitat} from './habitat.js';export {scene,tex} from '@og/model.js';export {breeze} from '@og/breeze.js';export {sprig} from './sprig.js'"},
  alias:{'@og':join(og,'src')},platform:'node',format:'cjs',write:false,bundle:true,external:['three'],
  plugins:[{name:'plants',setup(api){
    api.onResolve({filter:/^\.\/land\.js$/},()=>({path:join(dir,'level.js')}))
    api.onLoad({filter:/habitat\.js$/},async({path})=>{
      if(path===join(og,'src/habitat.js'))return {
        contents:await readFile(path,'utf8')+'\nconst texture=()=>new T.Texture();export {texture as brush,Batch,thinLeaves}'
      }
    })
  }}]
})
function close(a,b){
  assert.ok(Math.abs(a-b)<.0001,'inconsistent plant attachment')
}
function compile(material,depth=false){
  const pass={...(depth?T.ShaderLib.depth:T.ShaderLib.lambert),uniforms:{}}
  material.onBeforeCompile(pass)
  return pass
}
function checkLeaves(map,threshold){
  const {data,width:n,height}=map.image
  assert.equal(n,384)
  assert.equal(n,height)
  assert.equal(data.byteLength,384*384*4)
  assert.ok(map.generateMipmaps)
  assert.equal(map.minFilter,T.LinearMipmapLinearFilter)
  assert.equal(map.magFilter,T.LinearFilter)
  assert.equal(map.anisotropy,4)
  // Check the silhouette down to the distant treeline. Cutouts must
  // neither disappear nor turn into opaque quads with distance.
  for(let step=1;step<=128;step*=2){
    let kept=0,dense=0
    for(let y=0;y<n;y+=step)for(let x=0;x<n;x+=step){
      let coverage=0
      for(let j=y;j<y+step;j++)for(let i=x;i<x+step;i++){
        coverage+=data[4*(i+j*n)+3]
      }
      if(coverage>threshold*255*step*step)kept++
      if(coverage>.91*255*step*step)dense++
    }
    const fraction=kept*step*step/(n*n)
    assert.ok(fraction>.26&&fraction<.49)
    if(step===16)assert.ok(dense<.14*(n/step)**2,'overlapping twigs formed a solid panel')
  }
}
// The narrowest projections of a nearby leaf fade first. Evaluate
// both orientations and retain the original distant coverage.
function coverage(x,y){
  const area=1/(x*y),sliver=area/(1/(x*x)+1/(y*y))
  return Math.max(T.MathUtils.smoothstep(sliver,.012,.206),
    T.MathUtils.smoothstep(sliver*area,.00011,.00059))
}
for(const width of [104,186,367]){
  assert.equal(coverage(width,1),0)
  assert.equal(coverage(width,1),coverage(1,width))
  assert.equal(coverage(width,width*.4),1)
  assert.ok(coverage(width,width*.09)>.1&&coverage(width,width*.09)<.5)
}
for(const width of [3,7,21,30])assert.equal(coverage(width,1),1)
for(const modest of [false,true]){
  const lib={}
  new Function('module','require',bundle.outputFiles[0].text)(lib,require)
  const {habitat,scene,tex,breeze}=lib.exports
  tex['medieval_wood-Diffuse']=new T.Texture()
  const site={...pennard,id:'pennard',entrance:entranceFor('pennard')}
  const tick=habitat(site,()=>[0,0,12],modest)
  const grass=scene.getObjectByName('Seed grass'),wood=scene.getObjectByName('Woodland')
  const branches=scene.getObjectByName('Branches')
  const {position:p,uv,blade}=grass.geometry.attributes
  assert.equal(grass.castShadow,false)
  assert.equal(p.count%20,0)
  assert.equal(grass.geometry.index.count,p.count/5*9)
  assert.equal(blade.array.byteLength,p.count*4)
  const base=new T.Vector3(),knee=new T.Vector3(),tip=new T.Vector3(),q=new T.Vector3()
  const pair=(out,p,i)=>out.fromBufferAttribute(p,i).lerp(q.fromBufferAttribute(p,i+1),.5)
  // The wind shader relies on exactly these rest lengths, UV axes and
  // signs. Test the generated geometry, including the smallest clumps.
  for(let i=0;i<p.count;i+=5){
    pair(base,p,i)
    pair(knee,p,i+2)
    tip.fromBufferAttribute(p,i+4)
    const height=blade.getX(i+4),u=uv.getX(i),v=uv.getY(i),lean=Math.hypot(u,v)
    assert.ok(height>0&&lean>0)
    const width=j=>Math.hypot(p.getX(j)-p.getX(j+1),p.getZ(j)-p.getZ(j+1))
    assert.ok(width(i)>.003&&width(i)<.0341)
    if(height<.12)assert.ok(width(i)<.016)
    assert.ok(Math.abs(width(i+2)-.61*width(i))<.00008)
    assert.equal(blade.getX(i),0)
    assert.equal(blade.getX(i+1),0)
    assert.equal(blade.getX(i+2),-height)
    assert.equal(blade.getX(i+3),-height)
    close(knee.y-base.y,height*.62)
    close(tip.y-base.y,height)
    close(knee.x-base.x,u*(.27+.005/lean))
    close(knee.z-base.z,-v*(.27+.005/lean))
    close(tip.x-base.x,u*(1-.009/lean))
    close(tip.z-base.z,-v*(1-.009/lean))
  }
  const {stem,position:leaf}=wood.geometry.attributes
  const {uv:g,position:b}=branches.geometry.attributes
  assert.equal(stem.array.byteLength,leaf.count*4)
  assert.ok(stem.normalized)
  let sprays=0,shrubs=0
  for(let i=0;i<leaf.count;i+=4){
    if(!stem.getY(i)){
      shrubs++
      assert.equal(stem.getW(i),0)
      assert.equal(stem.getW(i+1),0)
      // Each shrub shoot's middle spray should reach through the flat
      // ground even 15% in from the sparse edge of its cutout.
      if(shrubs%3===2)for(const [low,high] of [[i,i+3],[i+1,i+2]]){
        assert.ok(leaf.getY(low)<0&&.85*leaf.getY(low)+.15*leaf.getY(high)<0,'floating shrub spray')
      }
      continue
    }
    const j=Math.floor(sprays++/5)*4
    assert.equal(g.getY(j),0)
    assert.equal(g.getY(j+1),0)
    pair(tip,b,j+2)
    base.fromBufferAttribute(leaf,i).lerp(q.fromBufferAttribute(leaf,i+2),.5)
    close(tip.distanceTo(base),0)
    close(g.getX(j+2),stem.getX(i)*Math.PI)
    close(g.getY(j+2),stem.getY(i)*.08)
    close(stem.getW(i),-stem.getW(i+2))
    close(stem.getW(i+1),-stem.getW(i+3))
  }
  assert.ok(shrubs>=3&&sprays>0)
  assert.equal(sprays,b.count/4*5)
  const depth=wood.customDepthMaterial
  assert.equal(depth.map,wood.material.map)
  assert.equal(depth.alphaTest,wood.material.alphaTest)
  const blades=compile(grass.material),twigs=compile(branches.material)
  const leaves=compile(wood.material),shadow=compile(depth,true)
  if(modest){
    assert.ok(!depth.map.isDataTexture)
    assert.ok(leaves.fragmentShader.includes('#include <normal_fragment_begin>'))
  }else{
    assert.deepEqual(depth.map.image.data,lib.exports.sprig().image.data)
    checkLeaves(depth.map,wood.material.alphaTest)
    checkLeaves(depth.map,.39)
    assert.ok(!leaves.fragmentShader.includes('normal *= faceDirection;'))
    assert.ok(!leaves.fragmentShader.includes('#include <normal_fragment_begin>'))
    const normal=wood.geometry.attributes.normal
    for(let i=0;i<normal.count;i++){
      close(q.fromBufferAttribute(normal,i).length(),1)
      assert.ok(q.y>0)
    }
  }
  assert.ok(blades.vertexShader.includes('if(blade==0.)return vec3(0.)'))
  assert.ok(blades.fragmentShader.includes('normal+.31*viewMatrix[1].xyz'))
  assert.ok(blades.fragmentShader.includes('fwidth(across)'))
  assert.ok(twigs.vertexShader.includes('position+limb(uv)'))
  for(const pass of [leaves,shadow]){
    assert.ok(pass.vertexShader.includes('position+movement(position)'))
    const f=pass.fragmentShader,cut=f.indexOf('float sliver=')
    const feather=f.indexOf('leafOpacity*fwidth(diffuseColor.a)'),fade=f.indexOf('diffuseColor.a*=leafOpacity')
    assert.ok(f.indexOf('#include <map_fragment>')<cut&&cut<feather&&feather<fade)
    assert.ok(f.indexOf('alphaTest + leafWidth')>fade)
    assert.doesNotMatch(f.slice(fade),/fwidth\(\s*diffuseColor\.a\s*\)/)
    assert.ok(f.indexOf('if ( diffuseColor.a < alphaTest ) discard;')>fade)
    assert.ok(f.includes('max(smoothstep(.012,.206,sliver),smoothstep(.00011,.00059,sliver*cardArea))'))
    assert.ok(f.includes('mix(.21+.19*sampledDiffuseColor.g,1.,exposedLeaf)'))
  }
  for(const pass of [twigs,blades])assert.ok(!pass.fragmentShader.includes('float sliver='))
  for(const t of [0,1.25,1.25,0]){
    tick(t)
    for(const pass of [blades,twigs,leaves,shadow]){
      assert.equal(pass.uniforms.clock,breeze.clock)
      assert.equal(pass.uniforms.clock.value,t)
      assert.equal(pass.uniforms.heading,breeze.heading)
    }
  }
  console.log(modest?'Compact':'Full',p.count/5,'blades,',b.count/4,'branch tips,',leaf.count/4,'sprays')
}
