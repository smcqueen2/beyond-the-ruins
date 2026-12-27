import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFile} from 'node:fs/promises'
import {runInNewContext} from 'node:vm'

const root=new URL('../../',import.meta.url)
const require=createRequire(new URL('castles/ogmore/threejs/package.json',root))
const T=require('three')
const source=await readFile(new URL('./reflection-view.js',import.meta.url),'utf8')
const module={}
new Function('module','require',require('esbuild').transformSync(source,{format:'cjs'}).code)(module,require)
const {reflectionView}=module.exports
const water=g=>new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}))
const plane=(w,d)=>{
  const m=water(new T.PlaneGeometry(w,d))
  m.rotation.order='YXZ'
  m.rotation.x=-Math.PI/2
  m.updateMatrixWorld()
  return m
}

// No vertex of the narrow crossing or offshore plane is in the viewport.
const top=new T.OrthographicCamera(-1,1,1,-1,.08,2000)
top.up.set(0,0,-1)
top.position.y=4
top.lookAt(0,0,0)
top.updateMatrixWorld()
const river=plane(5200,.002),sea=plane(5200,4092)
const visible=reflectionView([river],0)
assert.ok(visible(top))
assert.ok(reflectionView([sea],0)(top))
river.position.z=1.005
river.updateMatrixWorld()
assert.ok(visible(top),'grazing edge')
river.position.z=3
river.updateMatrixWorld()
assert.ok(!visible(top))
top.setViewOffset(400,400,0,600,400,400)
assert.ok(visible(top),'shifted view')
top.clearViewOffset()
sea.position.y=-.003
sea.updateMatrixWorld()
assert.ok(reflectionView([river,sea],0)(top),'second linked surface')
sea.position.y=-1
sea.updateMatrixWorld()
assert.ok(!reflectionView([river,sea],0)(top),'separate water level')
river.geometry=river.geometry.toNonIndexed()
assert.ok(!visible(top))
river.geometry.attributes.position.setX(2,NaN)
assert.ok(visible(top),'invalid vertex')
assert.ok(reflectionView([water(new T.BufferGeometry())],0)(top))
assert.ok(reflectionView([],0)(top))
assert.ok(reflectionView([plane(2,2)],0)(null))

// Sweep the real landmark cameras. A screen ray that hits any linked
// triangle must keep the reflection, regardless of terrain or obstructions.
const {ruins}=runInNewContext(await readFile(new URL('assets/ruins.js',root),'utf8')+';catalogue',{})
const camera=new T.PerspectiveCamera(48,1.6,.08,2000),ray=new T.Raycaster()
camera.setViewOffset(960,600,-.134*960,.036*600,960,600)
const V=([x,y,z])=>new T.Vector3(x,z,-y)
let views=0,eligible=0,skipped=0,hits=0
for(const {id,preview} of ruins){
  if(!preview?.endsWith('/Explore.html'))continue
  const {views:marks,water:river,pool}=(await import(new URL('castles/'+id+'/scene.mjs',root))).default
  views+=marks.length
  if(!river&&!pool)continue
  const level=river?.[3]??pool[1],meshes=[]
  if(river){
    const [x,y,degrees,,width=9999]=river,d=Math.min(4000,width)+92
    const m=plane(5200,d),angle=degrees*Math.PI/180
    m.rotation.y=angle
    m.position.copy(V([x+(d/2-46)*Math.sin(angle),y-(d/2-46)*Math.cos(angle),level]))
    meshes.push(m)
  }
  if(pool){
    const m=water(new T.ShapeGeometry(new T.Shape(pool[0].map(p=>new T.Vector2(...p)))))
    m.rotation.x=-Math.PI/2
    m.position.y=pool[1]
    meshes.push(m)
  }
  for(const m of meshes)m.updateMatrixWorld()
  const test=reflectionView(meshes,level)
  const linked=meshes.filter(m=>Math.abs(m.position.y-level)<.01)
  for(const [key,,eye,look] of marks){
    camera.position.copy(V(eye))
    camera.lookAt(V(look))
    camera.updateMatrixWorld()
    const h=eye[2]-level
    const f=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    if(h<=.08||h>=95||!linked.some(m=>f.intersectsObject(m)))continue
    eligible++
    const show=test(camera)
    if(!show)skipped++
    for(let x=-8;x<=8;x++)for(let y=-8;y<=8;y++){
      ray.setFromCamera({x:x/8,y:y/8},camera)
      for(const hit of ray.intersectObjects(linked,false)){
        const z=hit.point.project(camera).z
        if(z< -1||z>1)continue
        hits++
        assert.ok(show,id+' '+key+' lost water')
      }
    }
  }
}
assert.ok(skipped>0&&hits>0)
console.log(views,'landmarks,',eligible,'eligible reflections,',skipped,'offscreen,',hits,'water hits retained.')
