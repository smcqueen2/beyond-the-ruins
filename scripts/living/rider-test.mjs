// Use the viewer's stationary pair, its actual clocks and both fitted
// costumes. saddle-test.mjs covers the eleven separate moving circuits.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {cast} from './cast.mjs'

const og=new URL('../../castles/ogmore/threejs/',import.meta.url)
const require=createRequire(new URL('package.json',og)),T=require('three')
const source=await readFile(new URL('company.js',import.meta.url),'utf8')
const code=require('esbuild').buildSync({
  stdin:{resolveDir:fileURLToPath(new URL('.',import.meta.url)),
    contents:source+'\nexport {company}\nexport {mounting} from "./rider-motion.js"'},
  platform:'node',bundle:true,write:false,format:'cjs',external:['three']
})
const lib={}
new Function('module','require',code.outputFiles[0].text)(lib,require)
const {company,scenes,mounting}=lib.exports
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
globalThis.ProgressEvent??=class extends Event{}
const urls={}
for(const key of ['watchman','shepherd','walker']){
  const bytes=await readFile(new URL('assets/'+key+'.glb',og))
  urls[key]='data:model/gltf-binary;base64,'+bytes.toString('base64')
}
const {min,max,abs}=Math
const v=(...args)=>new T.Vector3(...args)
const a=v(),b=v(),c=v(),hit=v(),ray=new T.Ray()
const distance=(body,i)=>body.skeleton.bones[i].matrixWorld
const look=body=>v(0,0,1).transformDirection(distance(body,2))
const eyes=body=>v(0,.148,.094).applyMatrix4(distance(body,2))

// The seat and skirt use the same parent bone. Cast vertical rays onto
// the actual saddle top in its neutral construction frame, in metres.
function fit(body,horse){
  const {position,skinIndex,_surface}=body.geometry.attributes
  const points=horse.geometry.attributes.position,indices=horse.geometry.index.array
  const seat=[]
  for(let i=0;i<indices.length;i+=3){
    a.fromBufferAttribute(points,indices[i])
    if(abs(a.x)>.19||a.y<1.35||abs(a.z)>.26)continue
    seat.push([a.clone(),v().fromBufferAttribute(points,indices[i+1]),v().fromBufferAttribute(points,indices[i+2])])
  }
  let penetration=-1,tested=0
  // Compact soles can span the entire tread between two vertices.
  // Probe the triangles rather than requiring a vertex on the iron.
  const index=body.geometry.index.array
  for(const side of [-1,1]){
    ray.origin.set(.33*side,0,.18)
    ray.direction.set(0,1,0)
    let sole=1
    for(let j=0;j<index.length;j+=3){
      if(skinIndex.getX(index[j])!==0||position.getY(index[j])>.13)continue
      a.fromBufferAttribute(position,index[j])
      b.fromBufferAttribute(position,index[j+1])
      c.fromBufferAttribute(position,index[j+2])
      if(ray.intersectTriangle(a,b,c,false,hit))sole=min(sole,hit.y)
    }
    assert(abs(sole+.723-.815)<.006,'boot on tread '+sole)
  }
  for(let i=0;i<position.count;i++){
    if(skinIndex.getX(i)!==0)continue
    const x=position.getX(i),y=position.getY(i)+.723,z=position.getZ(i)
    if(_surface.getX(i)!==0||y<1.48||y>1.61||abs(x)>.164||abs(z)>.2)continue
    ray.origin.set(x,1.75,z)
    ray.direction.set(0,-1,0)
    let top=-1
    for(const tri of seat)if(ray.intersectTriangle(...tri,false,hit))top=max(top,hit.y)
    if(top>1.44){tested++;penetration=max(penetration,top-y)}
  }
  assert(tested>8&&penetration>-.02&&penetration<.012,'seat '+[tested,penetration])
  return penetration
}

// Check front sightlines through the full helm, or along the edge of
// the opening in a hood. At distance the dark sight must still cover
// both eyes, stop before the temples and stay in front of the steel.
function sight(body,visor,lite){
  const {position,skinIndex,_surface}=body.geometry.attributes,index=body.geometry.index.array
  for(const side of [-1,1]){
    let sight=-1,plate=-1
    ray.origin.set(side*.029,.148,.105)
    ray.direction.set(0,0,1)
    for(let i=0;i<index.length;i+=3){
      if(skinIndex.getX(index[i])!==2)continue
      a.fromBufferAttribute(position,index[i])
      b.fromBufferAttribute(position,index[i+1])
      c.fromBufferAttribute(position,index[i+2])
      const found=ray.intersectTriangle(a,b,c,false,hit)
      if(!lite||!visor){
        assert(!found,'blocked brow '+hit.toArray())
        continue
      }
      const kind=_surface.getX(index[i])
      if(kind===2&&a.y>.132&&a.y<.169)assert(a.z>.09,'sight extending behind temple')
      if(found&&kind===2)sight=max(sight,hit.z)
      if(found&&kind===6)plate=max(plate,hit.z)
    }
    if(lite&&visor){
      assert(plate>.124&&sight>plate&&sight-plate<.003,'sight and cheek plate '+[sight,plate])
    }
  }
}

let fabric
function armour(body,lite){
  const {skinIndex:joint,_surface:cut,position:p}=body.geometry.attributes
  const {vertexShader,fragmentShader}=T.ShaderLib.standard
  const shader={uniforms:{},vertexShader,fragmentShader}
  body.material.onBeforeCompile(shader)
  assert(shader.vertexShader.includes('varying float mailRows;'))
  assert(shader.fragmentShader.includes('varying float mailRows;'))
  assert(!shader.uniforms.mailRows)
  assert(shader.fragmentShader.includes('round(dx.x/mailRows)'))
  if(lite){
    assert(shader.fragmentShader.includes('hemisphereLights[0].skyColor'))
    fabric??=shader.uniforms.smallFabric.value
    assert.equal(fabric,shader.uniforms.smallFabric.value)
    assert.deepEqual(Object.keys(shader.uniforms).sort(),['smallFabric','smallFit'])
  }
  const sleeves=new Set(),cups=new Set()
  for(let i=0;i<p.count;i++){
    const bone=joint.getX(i),surface=cut.getX(i)
    if(surface===5&&(bone===3||bone===6))sleeves.add(bone)
    if(bone===0&&surface===6&&p.getY(i)>.495&&p.getY(i)<.567&&p.getZ(i)>.288){
      cups.add(Math.sign(p.getX(i)))
    }
  }
  assert.equal(sleeves.size,2,'both upper sleeves carry mail')
  assert.equal(cups.size,2,'both knees carry steel')
}

// Measure the raised mail sleeve directly under the cloth. Sample only
// the top of the shoulder. Lower edges hang loose and can lift away.
function mantle(body){
  const {position,skinIndex,_surface}=body.geometry.attributes
  const index=body.geometry.index.array,cloth=[],sleeves=[]
  for(let j=0;j<index.length;j+=3){
    const i=index[j]
    if(skinIndex.getX(i)!==1||_surface.getX(i)!==0)continue
    cloth.push([i,index[j+1],index[j+2]])
  }
  for(let i=0;i<position.count;i++){
    if([3,6].includes(skinIndex.getX(i))&&position.getY(i)>=-.04)sleeves.push(i)
  }
  assert(cloth.length>=196&&sleeves.length)
  const inverse=new T.Matrix4()
  return ()=>{
    inverse.copy(distance(body,1)).invert().multiply(body.matrixWorld)
    const panels=cloth.map(row=>row.map(i=>body.getVertexPosition(i,v()).applyMatrix4(inverse)))
    ray.direction.set(0,-1,0)
    for(const i of sleeves){
      const p=body.getVertexPosition(i,a).applyMatrix4(inverse)
      if(p.y<.34)continue
      ray.origin.set(p.x,.7,p.z)
      let top=0
      for(const tri of panels)if(ray.intersectTriangle(...tri,false,hit))top=max(top,hit.y)
      if(top>0)assert(p.y-top<.001,'sleeve through mantle '+(p.y-top))
    }
  }
}

let casts=0,frames=0,overlap=-1,bend=0,opens=0,aim=0
const helmets=new Set(),cuts=new Set(),triangles=[0,0]
for(const id of Object.keys(cast)){
  const plan=scenes(id,(x,n)=>.008*x-.006*n).find(p=>p.kind==='mount')
  if(!plan)continue
  const lookAt={mounted:true}
  mounting(T,lookAt,{id,patrol:false,role:plan.role})
  helmets.add(lookAt.rider.head)
  cuts.add(lookAt.rider.cut)
  for(const lite of [true,false]){
    const {promise,resolve}=Promise.withResolvers(),registered=[]
    const register=body=>{registered.push(body);if(registered.length===2)resolve()}
    const group=new T.Group(),run=company(T,group,plan,{urls,lite,register})
    const pose=t=>{run(t,!lite);group.updateMatrixWorld(true)}
    pose(0)
    if(!lite)await promise
    pose(0)
    const find=role=>group.getObjectByName(role+(lite?' · distance':' · portrait'))
    const rider=find('rider'),mate=find(plan.role),horse=group.getObjectByName('Horse and tack')
    const lead=horse.getObjectByName('Lead knot')
    const cost=rider.geometry.index.count/3
    assert(cost<(lite?6500:27000),id+' triangles '+cost)
    triangles[+lite]=max(triangles[+lite],cost)
    overlap=max(overlap,fit(rider,horse))
    armour(rider,lite)
    sight(rider,lookAt.visor,lite)
    const checkMantle=lookAt.rider.cut==='mantle'?mantle(rider):null
    const original=[rider,mate].map(body=>body.skeleton.bones.map(b=>b.matrixWorld.clone()))
    const speak=body=>body.getObjectByName('Face')
    const profile=()=>{
      const face=speak(rider)
      return ['lookout','archer','bowman','sentry'].map(k=>face.morphTargetInfluences[face.morphTargetDictionary[k]])
    }
    const initial=lite?null:profile()
    if(!lite){
      assert(initial.every(w=>w>=0&&w<=1)&&initial.reduce((a,b)=>a+b,0)<=1+1e-8,id+' overlapping identities')
      assert(initial.filter(Boolean).length<=2,id+' unintended profile')
      if(id==='ogmore')assert.deepEqual(initial,[0,0,0,0],id+' neutral face')
    }
    let greeting=0,reply=0,listening=0,release=0,open=0,closest=2
    let glance=0,gather=0
    for(let j=0;j<=380;j++){
      pose(j/20)
      frames++
      const point=eyes(mate).sub(eyes(rider))
      const down=look(rider).angleTo(point)
      const error=max(down,look(mate).angleTo(point.negate()))
      closest=min(closest,error)
      if(error<.246)listening++
      if(error>.54)release++
      if(j===0)assert(error<.32,id+' opening '+error)
      if(j===0&&!lookAt.visor)assert(down<.13,id+' listening angle '+down)
      // The rider checks the reins before loading the left arm. The
      // wrist counter-rotation must wait for the glance at both LODs.
      const phase=(j/20+lookAt.rider.phase)%16.9,bones=rider.skeleton.bones
      const pressure=bones[8].rotation.x-bones[5].rotation.x
      if(phase>=5.58&&phase<=5.68){
        assert(bones[2].rotation.x>.56&&abs(pressure)<1e-6,id+' early grip')
        glance++
      }
      if(phase>=6.22&&phase<=6.48){
        assert(glance&&pressure>.18,id+' missed reins')
        gather++
      }
      if(j%24===0)checkMantle?.()
      if(lead)assert(mate.skeleton.bones[5].getWorldPosition(a).distanceTo(lead.getWorldPosition(b))<1e-6)
      for(const start of [3,6]){
        const wrist=a.set(0,-.562,0).applyMatrix4(distance(rider,start+1))
        b.set(start===3?-.013:.013,0,-.064).applyMatrix4(distance(rider,start+2))
        assert(wrist.distanceTo(b)<1e-6,id+' wrist')
        const fist=b.set(0,0,.025).applyMatrix4(distance(rider,start+2))
        const elbow=c.set(0,-.303,0).applyMatrix4(distance(rider,start))
        bend=max(bend,fist.sub(wrist).angleTo(wrist.sub(elbow)))
      }
      if(!lite){
        assert.deepEqual(profile(),initial,id+' identity changed during speech')
        const lip=body=>speak(body).morphTargetInfluences[speak(body).morphTargetDictionary.Speak]
        const up=lip(rider),down=lip(mate)
        assert(up*down<.001,id+' simultaneous reply')
        if(up>.1)reply++
        if(down>.1)greeting++
        if(speak(rider).morphTargetInfluences[0]<.25)open++
      }
    }
    assert(glance&&gather&&listening>80&&release>45,id+' meeting '+[listening,release])
    if(!lite){
      assert(reply>25&&greeting>25&&open>300,id+' expressions')
      if(!lookAt.visor)opens++
    }
    aim=max(aim,closest)
    pose(0)
    for(const [i,body] of [rider,mate].entries())body.skeleton.bones.forEach((bone,j)=>{
      assert(bone.matrixWorld.equals(original[i][j]),id+' replay '+j)
    })
    casts++
  }
}
assert.equal(casts,22)
assert(helmets.size>=6&&cuts.size>=4&&opens>=6&&bend<.62)
console.log({casts,frames,triangles,helmets:helmets.size,cuts:cuts.size,opens,
  seatOverlapMm:Math.round(1000*overlap),wristDegrees:Math.round(bend*180/Math.PI),
  closestMutualAimDegrees:Math.round(aim*180/Math.PI)})
