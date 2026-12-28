import {blows,cuttingEdge,guilds,workshopTime} from './guilds.mjs'

// The yard shadows are much coarser than the width of the chisel.
// Darken only the surface below each tool, leaving unrelated objects,
// global illumination and the skinned costumes alone.
function toolContact(T,root){
  const tip=new T.Vector3(),palm=new T.Vector3(),face=new T.Vector3()
  const seen=new WeakSet()
  root.traverse(mesh=>{
    const m=mesh.material
    if(!m?.isMeshStandardMaterial||m.transparent||seen.has(m))return
    seen.add(m)
    const previous=m.onBeforeCompile,key=m.customProgramCacheKey()
    m.customProgramCacheKey=()=>key+'-contact-1'
    m.onBeforeCompile=(shader,renderer)=>{
      previous.call(m,shader,renderer)
      Object.assign(shader.uniforms,{
        workFrame:{value:root.matrixWorld},workTip:{value:tip},
        workPalm:{value:palm},workFace:{value:face}
      })
      shader.fragmentShader=`
        uniform mat4 workFrame;
        uniform vec3 workTip, workPalm, workFace;
        float workShade(vec3 off, float radius){
          vec2 lateral=off.xz-vec2(.14,-.08)*off.y;
          float r=radius+.19*max(0.,off.y);
          return exp(-dot(lateral,lateral)/(r*r)-.6*abs(off.y)/radius);
        }
      `+shader.fragmentShader.replace('#include <opaque_fragment>',`
        {
          mat4 frame=viewMatrix*workFrame;
          vec3 p=(-vViewPosition-frame[3].xyz)*mat3(frame);
          float shade=.73*workShade(workTip-p,.019)
                     +.54*workShade(workPalm-p,.079)
                     +.4*workShade(workFace-p,.096);
          outgoingLight*=1.-min(.82,shade);
        }
        #include <opaque_fragment>`)
    }
  })
  return actor=>{
    actor.tip(tip)
    actor.palm(palm)
    actor.striker(face)
  }
}

const clouds=new WeakMap()
function dustMap(T){
  if(clouds.has(T))return clouds.get(T)
  const n=32,data=new Uint8Array(n*n*4)
  for(let i=0;i<n*n;i++){
    const x=2*((i%n+.5)/n)-1,y=2*((Math.floor(i/n)+.5)/n)-1
    const a=Math.max(0,1-x*x-y*y)
    data.set([255,255,255,Math.round(255*a*a)],4*i)
  }
  const map=new T.DataTexture(data,n,n)
  map.magFilter=map.minFilter=T.LinearFilter
  map.needsUpdate=true
  clouds.set(T,map)
  return map
}

// Every flight is a function of elapsed scene time. No simulation step,
// accumulated velocity or per-frame random calls. A blow at a peg or
// hoop disturbs settled dust without knocking chips out of the vessel.
export function cuttings(T,root,{id,seed},worker,lite){
  if(lite)return ()=>{}
  const shade=toolContact(T,root)
  const {role,chip,rate}=guilds[id]
  const stone=role==='mason',notch=id==='pennard'
  const count=notch?4:stone?id==='grosmont'?4:7:0
  const flecks=stone?13:7
  const origin=new T.Vector3(...cuttingEdge)
  function random(){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    return seed/4294967296
  }
  const flights=blows.map((_,i)=>Array.from({length:flecks},()=>{
    const impulse=(.75+.53*random())*(i===1?.76:i===2?1.06:.94)
    const a=(random()-.5)*2.43
    return {x:Math.sin(a)*impulse,z:Math.cos(a)*impulse,y:impulse,
      roll:6.28*random(),spin:11+random()*34,size:.003+.0045*random()}
  }))
  const dust=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({
    color:new T.Color(chip).lerp(new T.Color(0xf9e4bc),.27),transparent:true,
    map:dustMap(T),depthWrite:false
  }))
  const motes=new T.BufferAttribute(new Float32Array(flecks*3),3).setUsage(T.DynamicDrawUsage)
  dust.geometry.setAttribute('position',motes)
  dust.geometry.boundingSphere=new T.Sphere(origin,.75)
  dust.name='Dust at the cut'
  dust.visible=false
  root.add(dust)
  let fragments
  if(count){
    const piece=notch?new T.BoxGeometry():new T.TetrahedronGeometry()
    fragments=new T.InstancedMesh(piece,new T.MeshStandardMaterial({color:chip,roughness:.92}),count)
    fragments.name=stone?'Stone flakes':'Wood splinters'
    fragments.instanceMatrix.setUsage(T.DynamicDrawUsage)
    fragments.boundingSphere=new T.Sphere(origin,.52)
    fragments.visible=false
    root.add(fragments)
  }
  const pose=new T.Object3D()
  return (time,near)=>{
    shade(worker)
    const phase=workshopTime(id,time)
    const beat=phase>=blows[2]?2:phase>=blows[1]?1:0
    const t=(phase-blows[beat])/rate
    const air=near&&t>=0&&t<.57
    dust.visible=air
    if(fragments)fragments.visible=air&&t<.35
    if(!air)return
    const q=1-t/.57
    dust.material.opacity=(stone?.25:notch?.15:.088)*q*q*Math.min(1,t*23)
    dust.material.size=.038+.149*t
    const cloud=flights[beat]
    let drawn=0
    for(let i=0;i<flecks;i++){
      const {x,y,z,size,roll,spin}=cloud[i]
      const spread=t/(1+3*t)
      motes.setXYZ(i,origin.x+spread*x*.49+t*.062,
        origin.y+spread*y*(.63+.36*Math.sin(roll))+.055*t,
        origin.z+spread*z*.78)
      if(i>=count)continue
      // A small forward fan of lateral fragments. Thin chips shrink
      // into the contact plane before they can pass through the bench.
      const h=t*(1.19*y-4.905*t)
      if(h<=0)continue
      const r=size*Math.min(1,h/.013)
      pose.position.set(origin.x+x*t*.64,origin.y+h,origin.z+z*t*.53)
      pose.rotation.set(roll+spin*t,spin*t*.7,roll-4*t)
      pose.scale.set(r*(notch?3.5:1.41),r*(notch?.38:.62),r)
      pose.updateMatrix()
      fragments.setMatrixAt(drawn++,pose.matrix)
    }
    motes.needsUpdate=true
    if(fragments){
      fragments.count=drawn
      fragments.visible=!!drawn
      fragments.instanceMatrix.needsUpdate=true
    }
  }
}
