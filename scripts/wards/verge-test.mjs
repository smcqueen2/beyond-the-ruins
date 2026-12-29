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
  stdin:{resolveDir:dir,contents:"export {verge} from './verge.js';export {scene,tex} from '@og/model.js';export {landscape} from './landscape.js';export {riverBanks} from './river-banks.js'"},
  alias:{'@og':join(og,'src')},platform:'node',format:'cjs',write:false,bundle:true,external:['three'],
  plugins:[{name:'growth',setup(api){
    api.onResolve({filter:/^\.\/land\.js$/},()=>({path:join(dir,'level.js')}))
    api.onLoad({filter:/landscape\.js$/},async({path})=>({contents:
      (await readFile(path,'utf8')).split('  const land=new T.Mesh(g,mat)')[0]+
      '  return groundAt(axis,g.attributes.position.array,g.attributes.wear.array,grade)\n}'}))
    api.onLoad({filter:/habitat\.js$/},async({path})=>({contents:path===join(og,'src/habitat.js')?
      (await readFile(path,'utf8'))+'\nexport {Batch,thinLeaves}':'export function habitat(){}'}))
  }}]
})
const lib={}
new Function('module','require',bundle.outputFiles[0].text)(lib,require)
const {scene,tex,landscape,verge,riverBanks}=lib.exports
for(const key of ['leafy_grass-Diffuse','leafy_grass-nor_gl'])tex[key]=new T.Texture()
const ids=process.argv.length>2?process.argv.slice(2):Object.keys(JSON.parse(await readFile(join(dir,'routes.json'))))
let total=0,triangles=0,skipped=0,flowers=0,leaves=0,stalks=0
const peak={compact:0,desktop:0}
for(const id of ids){
  const site={...(await import('../../castles/'+id+'/scene.mjs')).default,id,entrance:entranceFor(id)}
  site.bounce=JSON.parse(await readFile(join(dir,'../../castles',id,'threejs/bake/bounce.json')))
  const wet=wetMargins(site)
  const base=join(dir,'../../castles',id,'evidence/terrain')
  const grid=JSON.parse(await readFile(join(base,'grid.json')))
  const bytes=await readFile(join(base,'context.bin'))
  const heights=riverBanks(site,relief(grid,Uint8Array.from(bytes).buffer))
  const excluded=site.terrain==='dunes'||id==='swansea'
  for(const modest of [true,false]){
    scene.clear()
    const grade=landscape(site,modest,heights)
    verge(site,grade,modest)
    if(excluded){assert.equal(scene.children.length,0);continue}
    if(!scene.children.length){skipped++;continue}
    assert.equal(scene.children.length,1)
    const mesh=scene.children[0]
    assert.equal(mesh.name,'Wayside plants')
    assert.ok(!mesh.castShadow&&mesh.receiveShadow)
    const {position:p,uv,color,lobe}=mesh.geometry.attributes
    assert.ok(lobe.normalized&&lobe.array instanceof Int8Array)
    assert.equal(lobe.array.byteLength,3*p.count)
    const corners=mesh.geometry.index.array
    for(let j=0;j<corners.length;j+=3){
      const a=corners[j],b=corners[j+1],c=corners[j+2],kind=lobe.getZ(a)
      assert.equal(kind,lobe.getZ(b))
      assert.equal(kind,lobe.getZ(c))
      if(kind===-1){
        assert.equal(lobe.getX(a)+lobe.getY(a),0)
        assert.equal(lobe.getX(b)+lobe.getX(c),1)
        assert.equal(lobe.getY(b)+lobe.getY(c),1)
        flowers++
      }else if(kind===1){
        // Each face spans the central vein. The sections across the
        // blade sit clear of its base and tip, with no missing quads.
        const side=[a,b,c].map(i=>lobe.getX(i)),run=[a,b,c].map(i=>lobe.getY(i))
        assert.equal(Math.min(...side),-1)
        assert.equal(Math.max(...side),1)
        const length=Math.max(...run)-Math.min(...run)
        assert.ok(length>.3&&length<.37)
        assert.ok(Math.min(...run)>=0&&Math.max(...run)<=1)
        leaves++
      }else assert.equal(kind,0)
    }
    const shader={...T.ShaderLib.lambert,uniforms:{}}
    mesh.material.onBeforeCompile(shader)
    assert.ok(shader.vertexShader.includes('vLobe=lobe;'))
    assert.ok(shader.fragmentShader.includes('vec2 width=fwidth(part);'))
    assert.ok(shader.fragmentShader.includes('normal=normalize(normal-side*fold);'))
    assert.ok(shader.fragmentShader.includes('ring>.885'))
    const count=mesh.geometry.index.count/3
    const layout=modest?'compact':'desktop'
    peak[layout]=Math.max(peak[layout],count)
    assert.ok(count<=(modest?5400:14400),id+' '+layout+' '+count+' triangles')
    triangles+=count
    assert.equal(uv.count,p.count)
    assert.equal(color.count,p.count)
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=-p.getZ(i),z=p.getY(i)
      assert.ok(Number.isFinite(x+y+z+uv.getX(i)+uv.getY(i)))
      // A stalk starts with three vertices on the soil and ends in
      // a narrower ring centred directly under the swaying flower.
      if(lobe.getZ(i)===0&&uv.getY(i)<.00001&&lobe.getZ(i-1)===1){
        const span=j=>Math.hypot(p.getX(j)-p.getX(j+1),p.getZ(j)-p.getZ(j+1))
        assert.ok(span(i)>span(i+3)&&span(i+3)>span(i+6)&&span(i+6)>.001)
        for(let j=0;j<9;j++){
          assert.equal(lobe.getZ(i+j),0)
          assert.equal(uv.getX(i+j),uv.getX(i))
          assert.equal(uv.getY(i+j),uv.getY(i+3*Math.floor(j/3)))
        }
        if(lobe.getZ(i+9)===-1){
          assert.equal(uv.getY(i+9),uv.getY(i+6))
          for(const axis of [0,2]){
            const coord=j=>p.getComponent(i+j,axis)
            const centre=(coord(6)+coord(7)+coord(8))/3
            assert.ok(Math.abs(centre-coord(9))<.00003,id+' detached flower')
          }
        }
        stalks++
      }
      if(uv.getY(i)>.00501)continue
      const [h,w,shore]=grade(x,y)
      assert.ok(Math.abs(z-h+.04)<.008,id+' detached')
      assert.ok(w<.056&&shore>.51&&!wet(x,y,h,.169),id+' on track or in water')
      total++
    }
  }
}
if(process.argv.length===2)assert.ok(total>5000&&flowers>0&&leaves>0&&stalks>0)
assert.equal(flowers%10+leaves%24,0)
console.log(ids.length,'sites,',total,'stem and leaf roots,',stalks,'stalks,',
  triangles,'triangles,',skipped,'empty approaches, peak',peak)
