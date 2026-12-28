import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {cast} from './cast.mjs'

// Use the actual portrait loader and compact cut. As in people-test.mjs,
// stub image decoding only. No model, material or skin is written out.
const og=new URL('../../castles/ogmore/threejs/',import.meta.url)
const require=createRequire(new URL('package.json',og))
const T=require('three')
const bundle=require('esbuild').buildSync({
  stdin:{resolveDir:fileURLToPath(new URL('./',import.meta.url)),contents:
    "export {scenes} from './company.js';export {headdress} from './headwear.js';export {person} from './people.js'"},
  platform:'node',format:'cjs',bundle:true,write:false,external:['three']
})
const lib={}
new Function('module','require',bundle.outputFiles[0].text)(lib,require)
const {scenes,headdress,person}=lib.exports
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
globalThis.ProgressEvent??=class extends Event{}
const data=await readFile(new URL('assets/carrier.glb',og))
const urls={carrier:'data:model/gltf-binary;base64,'+data.toString('base64')}
const shapes={},peak={portrait:0,distance:0}
const eyeSpace=new T.Box3(new T.Vector3(-.045,.132,.082),new T.Vector3(.045,.152,.15))
const triangle=new T.Triangle()
let fits=0
function inspect(body,mode,shape,label){
  const {index,attributes}=body.geometry
  const {skinIndex:joint,position:p,_surface:kind}=attributes
  const crown=[]
  for(let i=0;i<index.count;i+=3){
    const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2)
    if(joint.getX(a)!==2||kind.getX(a)===4)continue
    triangle.setFromAttributeAndIndices(p,a,b,c)
    assert.ok(!eyeSpace.intersectsTriangle(triangle),label+' eye clearance')
    crown.push(a,b,c)
  }
  peak[mode]=Math.max(peak[mode],crown.length/3)
  const g=new T.BufferGeometry()
  g.setAttribute('position',p)
  g.setIndex(crown)
  const mesh=new T.Mesh(g,body.material)
  // Ignore unreferenced vertices from the rest of the costume.
  const box=new T.Box3()
  const v=new T.Vector3()
  for(const i of crown)box.expandByPoint(v.fromBufferAttribute(p,i))
  assert.ok(box.max.y>.242&&box.max.y<.282&&box.min.y>-.136,label+' crown height')
  assert.ok(box.min.x>-.18&&box.max.x<.18&&box.min.z>-.191&&box.max.z<.145,label+' width')
  // At the top of the head linen must conceal the hair. This catches
  // locks coming through the veil without assuming identical patterns.
  const bare=shape==='plaits'||shape==='fillet'
  const ray=new T.Raycaster()
  for(let j=0;j<24;j++){
    const a=j*Math.PI/12
    ray.ray.direction.set(-Math.sin(a),0,-Math.cos(a))
    const side=!bare&&shape!=='kerchief'&&j>=7&&j<=17
    for(const y of side?[.096,.118,.218,.239]:[.218,.239]){
      ray.ray.origin.set(0,y,.011).addScaledVector(ray.ray.direction,-.32)
      const hit=ray.intersectObject(mesh,false)[0]
      assert.ok(hit&&hit.distance<.3,label+' open crown')
      if(!bare)assert.notEqual(kind.getX(hit.face.a),8,label+' hair through linen at '+j+' '+y)
    }
  }
  g.dispose()
  fits++
}
for(const site of Object.keys(cast)){
  for(const plan of scenes(site,()=>0)){
    for(const [i,role] of [plan.role,plan.guest].entries()){
      if(!role)continue
      const seed=(plan.seed+(i+1)*7919)>>>0
      const item=person(T,{role,seed,urls,coat:plan.colour,trim:plan.trim})
      item.update(1)
      if(!item.ready)continue
      assert.ok(await item.ready)
      const {shape}=headdress({seed,rich:role==='lady'})
      shapes[shape]=(shapes[shape]||0)+1
      for(const mode of ['portrait','distance']){
        const body=item.group.getObjectByName(role+' · '+mode)
        inspect(body,mode,shape,[site,role,mode,shape].join(' '))
      }
    }
  }
}
assert.ok(Object.keys(shapes).length===6&&fits>=80)
assert.ok(peak.portrait<=9000&&peak.distance<=1300,'Headwear triangle budget')
console.log({fits,shapes,peak})
