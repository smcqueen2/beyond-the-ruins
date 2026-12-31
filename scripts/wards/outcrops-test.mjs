import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {relief} from './relief.mjs'
import {marks,shot} from './shots.mjs'
import {entranceFor} from './entrances.mjs'

const here=fileURLToPath(new URL('./',import.meta.url)),root=join(here,'../../castles')
const og=join(root,'ogmore/threejs')
const require=createRequire(join(og,'package.json')),T=require('three')
const json=async file=>JSON.parse(await readFile(file,'utf8'))
const profiles=await json(join(here,'routes.json'))
const bundle=await require('esbuild').build({
  stdin:{resolveDir:here,contents:[
    "export {landscape} from './landscape.js'",
    "export {ground} from './ground.js'",
    "export {outcrops,flightGround} from './outcrops.js'",
    "export {riverBanks} from './river-banks.js'",
    "export {tex,scene} from '@og/model.js'"
  ].join('\n')},
  alias:{'@og':join(og,'src')},platform:'node',format:'cjs',bundle:true,write:false,external:['three'],
  plugins:[{name:'terrain',setup(api){
    api.onLoad({filter:/[\\/]habitat\.js$/},()=>({contents:'export function habitat(){}'}))
  }}]
})
const lib={}
new Function('module','require',bundle.outputFiles[0].text)(lib,require)
const {landscape,outcrops,flightGround,scene,tex,riverBanks,ground}=lib.exports
for(const id of ['leafy_grass-Diffuse','leafy_grass-nor_gl','stony_dirt_path-nor_gl'])tex[id]=new T.Texture()

let active=0,peak=0,samples=0,flight=0
for(const [id,shots] of Object.entries(profiles)){
  const record=(await import('../../castles/'+id+'/scene.mjs')).default
  const site={...record,id,shots,landmarks:record.views.length,entrance:entranceFor(id)}
  if(!['coast','ridge','hill'].includes(site.terrain)){
    assert.equal(outcrops(site),undefined)
    continue
  }
  const folder=join(root,id,'evidence/terrain')
  const grid=await json(join(folder,'grid.json'))
  const source=await readFile(join(folder,'context.bin'))
  const sample=relief(grid,Uint8Array.from(source).buffer)
  site.bounce=await json(join(root,id,'threejs/bake/bounce.json'))
  const stops=marks(site),eyes=[]
  for(let i=1;i<stops.length;i++){
    const path=shot(stops[i-1],stops[i],site.shots[site.views[i-1][0]])
    for(let j=0;j<=180;j++){
      const {eye:[x,y,z]}=path.sample(j/180)
      if(z<6)eyes.push(new T.Vector3(x,z,-y))
    }
  }
  for(const modest of [false,true]){
    scene.clear()
    const terrain=landscape(site,modest,riverBanks(site,sample)),g=terrain.land.geometry
    const p=g.attributes.position
    g.setAttribute('color',new T.BufferAttribute(new Uint8Array(p.count*3).fill(255),3,true))
    if(id==='harlech'){
      ground(site,terrain.land)
      const shader={uniforms:{},vertexShader:'',fragmentShader:''}
      terrain.land.material.onBeforeCompile(shader)
      const map=shader.uniforms.sward.value
      assert.equal(map.image.data.length,256*256*4*2)
      assert.equal(map.wrapS,T.RepeatWrapping)
      assert.equal(map.wrapT,T.RepeatWrapping)
      assert.ok(map.generateMipmaps)
      // Packing the rock detail must leave the original pasture unchanged.
      let seed=37127
      for(let y=0;y<128;y++)for(let x=0;x<128;x++){
        seed=(Math.imul(1664525,seed)+1013904223)>>>0
        assert.equal(map.image.data[4*(y*256+x)],seed>>>24)
      }
    }
    const positions=p.array.slice(),faces=g.index.array.slice()
    const mesh=outcrops(site,scene,terrain)
    assert.deepEqual(p.array,positions)
    assert.deepEqual(g.index.array,faces)
    if(id==='harlech')assert.ok(mesh)
    if(!mesh)continue
    active++
    assert.equal(mesh.material,terrain.land.material,'Use the same sky and ground bounce')
    const m=mesh.geometry,I=m.index.array,q=m.attributes.position
    assert.ok(I.length>0&&I.length<3*(modest?23000:50000),id+' cliff triangle budget')
    peak=Math.max(peak,I.length/3)
    for(const a of Object.values(m.attributes)){
      assert.ok(a.array.every(Number.isFinite),id+' invalid attribute')
      assert.equal(a.count,q.count)
    }
    assert.ok(I.every(i=>i<q.count))
    // Check the actual triangles, including any long edges between the
    // measured ground samples. The camera test runs at six times the
    // density of the display mask and includes automatic doorway cuts.
    const bounds=new T.Box3(),triangle=new T.Triangle(),nearest=new T.Vector3()
    const floor=flightGround(terrain.height,mesh)
    assert.equal(floor(0,0),terrain.height(0,0))
    if(id==='harlech'){
      // The eastern cut's inner slope lies inside the plateau ellipse.
      // Require real relief there and leave the two bridge sills clear.
      let raised=0
      for(let y=-12;y<=12;y+=.5)for(let x=36;x<43;x+=.25){
        if(floor(x,y)>terrain.height(x,y)+.15)raised++
      }
      assert.ok(raised>50,'Missing dry rock cut at the crossing')
      for(const x of [35.8,39.4,53.7,58])assert.equal(floor(x,0),terrain.height(x,0))
    }
    const groups=new Map()
    for(let i=0;i<I.length;i+=3){
      triangle.setFromAttributeAndIndices(q,I[i],I[i+1],I[i+2])
      if(i%81===0){
        const point=triangle.getMidpoint(nearest)
        assert.ok(floor(point.x,-point.z)>=point.y-.0001,id+' flight below cliff')
        flight++
      }
      bounds.setFromPoints([triangle.a,triangle.b,triangle.c]).expandByScalar(.75)
      const x=Math.floor(bounds.min.x/8),z=Math.floor(bounds.min.z/8)
      for(let u=x;u<=Math.floor(bounds.max.x/8);u++){
        for(let v=z;v<=Math.floor(bounds.max.z/8);v++){
          const key=u+','+v
          if(!groups.has(key))groups.set(key,[])
          groups.get(key).push(i)
        }
      }
    }
    for(const eye of eyes){
      samples++
      const key=Math.floor(eye.x/8)+','+Math.floor(eye.z/8)
      for(const i of groups.get(key)||[]){
        triangle.setFromAttributeAndIndices(q,I[i],I[i+1],I[i+2])
        assert.ok(triangle.closestPointToPoint(eye,nearest).distanceTo(eye)>.75,id+' camera intersects cliff')
      }
    }
  }
}
assert.ok(active>=10&&samples>1000)
console.log(active,'cliff meshes, peak',peak,'triangles,',samples,'low cameras and',flight,'free flight checks.')
