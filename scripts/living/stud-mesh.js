// Build one skinned draw per horse, including tack, cargo and rotating wheels.
// The profile sections and fibre map follow Ogmore's flock and fleece.
import {coatField,hideVertex,hideFragment,undercoat,gloss} from './stud-coat.js'
const {sin,cos,PI,exp}=Math
const tau=PI*2
const maps=new WeakMap()

function nap(T){
  if(maps.has(T))return maps.get(T)
  const n=128,data=new Uint8Array(4*n*n)
  let seed=94713
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const height=new Float32Array(n*n)
  const at=(x,y)=>(x&127)+(y&127)*n
  for(let i=0;i<5100;i++){
    const x=random()*n,y=random()*n,length=3+random()*12
    const drift=.12*sin(y*.098)+.15*sin(x*.098)+.25*(random()-.5)
    for(let j=0;j<length;j++)height[at(x+j*drift,y+j)]+=sin(PI*j/length)*.41
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=at(x,y),a=height[at(x-1,y)]-height[at(x+1,y)],b=height[at(x,y-1)]-height[at(x,y+1)]
    const k=125/Math.hypot(a,b,1)
    data[4*i]=128+k*a;data[4*i+1]=128+k*b;data[4*i+2]=128+k
    data[4*i+3]=Math.min(255,52+79*height[i]+random()*27)
  }
  // The alpha channel carries the broad changes between hair whorls.
  // Tile them on a different scale from the individual directional hairs.
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x*tau/n,v=y*tau/n
    const a=sin(4*u+2*v+sin(7*v))+sin(3*v-5*u+.4*cos(3*u))
    const b=cos(9*u+12*v+.7*sin(19*v))+cos(17*u-12*v+sin(18*u))
    data[4*at(x,y)+3]=128+34*a+17*b+28*(random()-.5)
  }
  const map=new T.DataTexture(data,n,n)
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
  map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=map.needsUpdate=true
  maps.set(T,map)
  return map
}

function surface(T,lite,coat,seed){
  const material=new T.MeshStandardMaterial({roughness:.74,vertexColors:true})
  // Hounds, hawks and poultry borrow the same skinning builder.
  // Only the horse carries the pigment map and per-vertex coverage.
  if(lite&&!coat)return material
  const uniforms=coat&&coatField(T,coat,seed)
  if(!lite)material.normalMap=nap(T)
  material.customProgramCacheKey=()=>!coat?'animal-nap-1':lite?'horse-compact-2':'horse-full-2'
  material.onBeforeCompile=shader=>{
    const shared='varying float nap;\n'
    let fields='attribute float fibre;'+shared,values='nap=fibre;'
    if(coat){
      Object.assign(shader.uniforms,uniforms)
      fields=(lite?'attribute vec2 brush;':'attribute float brush; attribute float fibre;')+hideVertex
      values=lite?'nap=(brush.y-64.)/32.; coatPoint=vec4(position,brush.x/255.);':
        'nap=fibre; coatPoint=vec4(position,brush/255.);'
      values+='coatSide=smoothstep(.24,.79,abs(normal.x));'
    }
    shader.vertexShader=fields+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n'+values)
    // The horse barrel stores its own roughness above the plank range.
    // Dulling the shine mustn't also remove the fine direction of the hair.
    shader.fragmentShader=(coat?hideFragment:shared)+shader.fragmentShader
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        bool horseCoat=nap>3.;
        bool boardGrain=!horseCoat&&nap>1.5;
        roughnessFactor=horseCoat?nap-3.:boardGrain?.84:nap<0.?mix(.72,.19,min(1.,-nap)):mix(.88,.41,nap);
        ${coat?undercoat:''}`)
      .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
        metalnessFactor=nap < -1.1?.36:0.;`)
    if(coat)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',gloss)
    if(lite)return
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <normal_fragment_maps>',`
        vec4 locks=texture2D(normalMap,vNormalMapUv);
        float amount=horseCoat?.81:boardGrain?.24:max(0.,nap);
        vec3 hairs=vec3((locks.xy-.5)*.77,locks.z*2.-1.);
        normal=normalize(mix(normal,tbn*hairs,amount*.48));
        // Seven fine tiles and two broad ones meet at the back seam.
        vec2 grainUv=vNormalMapUv*(boardGrain?vec2(1.,.27):vec2(horseCoat?2./7.:.281,.281));
        float whorl=texture2D(normalMap,grainUv).a-.5;
        if(horseCoat)roughnessFactor+=.13*whorl;
        float variation=(locks.a-.50)*(.33*amount+.09)+
          whorl*(boardGrain?.74:.14+amount*.53);
        diffuseColor.rgb*=1.+variation${coat?'*(1.-.64*coatPoint.w)':''};
        if(boardGrain)diffuseColor.rgb*=.96+.079*sin(116.*vNormalMapUv.x+7.*whorl);`)
      .replace('#include <opaque_fragment>',`
        float rim=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
        outgoingLight+=diffuseColor.rgb*(.12*amount*rim*rim);
        #include <opaque_fragment>`)
  }
  return material
}

export function sculpt(T,lite,coat,seed){
  const pos=[],uv=[],colours=[],weights=[],joints=[],pile=[],indices=[],bones=[],seams=[]
  const brush=[]
  const joins=[]
  let torsoCount=0
  function endTorso(){torsoCount=pos.length/3}
  function count(){return pos.length/3}
  function soften(strength,start=0,end=torsoCount,range=.035,falloff=221){
    if(strength>0)joins.push([count()-1,strength,start,end,range,falloff])
  }
  const tint=new T.Color(),point=new T.Vector3(),axis=new T.Vector3()
  function bone(name,x=0,y=0,z=0,parent){
    const b=new T.Bone()
    b.name=name;b.position.set(x,y,z)
    b.userData.index=bones.length
    bones.push(b)
    if(parent)parent.add(b)
    return b
  }
  // The second bone is optional. Its weight can vary across a single ring.
  function vertex(x,y,z,colour,light,nap,u,v,a,b,k=0,hair=0){
    pos.push(x,y,z)
    tint.set(colour).multiplyScalar(light)
    colours.push(tint.r,tint.g,tint.b)
    if(coat){
      brush.push(Math.round(255*hair))
      // Only two bytes for a compact horse. The second byte separates
      // metal, wet skin, leather, boards and hair in the shared draw.
      if(lite)brush.push(Math.max(0,Math.min(255,Math.round(64+32*nap))))
    }
    if(!lite){pile.push(nap);uv.push(u,v)}
    joints.push(a.userData.index,b?.userData.index??0,0,0)
    weights.push(1-k,k,0,0)
  }
  function grid(rows,cols,at,flip=false,close=true){
    for(let i=0;i<=rows;i++){
      const start=pos.length/3
      for(let j=0;j<=cols;j++){
        const t=j/cols,angle=t*tau
        const d=start+j,c=d-1,a=c-cols-1,b=a+1
        at(i,i/rows,t,sin(angle),cos(angle))
        if(i&&j){
          if(flip)indices.push(a,c,b,b,c,d)
          else indices.push(a,b,c,b,d,c)
        }
      }
      if(close)seams.push([start,start+cols])
    }
  }
  function oval(b,colour,x,y,z,w,h,d,nap=0,tilt=0,n=lite?6:10,shade=1){
    grid(n/2,n,(_,t,u,s,c)=>{
      const a=(t-.5)*PI,v=sin(a),r=cos(a)
      const dy=h*v,dz=d*c*r
      vertex(x+w*s*r,y+dy*cos(tilt)-dz*sin(tilt),z+dz*cos(tilt)+dy*sin(tilt),
        colour,shade*(.87+.15*v),nap,u,t,b)
    })
  }
  // Parallel transport keeps thin straps flat as the centre line bends.
  // A point can override radius multiplier, bone, blend target and blend.
  function cord(b,colour,path,w,h=w,nap=0,n=lite?4:6,normal=[1,0,0]){
    const side=new T.Vector3(...normal),other=new T.Vector3(),next=new T.Vector3()
    grid(path.length-1,n,(i,t,u,s,c)=>{
      if(u===0){
        axis.fromArray(path[Math.min(path.length-1,i+1)]).sub(next.fromArray(path[Math.max(0,i-1)])).normalize()
        // End caps share their neighbour's centre, but change radius.
        if(!axis.lengthSq())axis.fromArray(path[path.length-1]).sub(next.fromArray(path[0])).normalize()
        if(Math.abs(side.dot(axis))>.99){
          if(Math.abs(axis.y)<.9)side.set(0,1,0)
          else side.set(0,0,1)
        }
        other.crossVectors(side,axis).normalize()
        side.crossVectors(axis,other).normalize()
      }
      const p=path[i],r=p[3]??1
      point.fromArray(p).addScaledVector(side,s*w*r).addScaledVector(other,c*h*r)
      vertex(point.x,point.y,point.z,colour,.87+.12*c,nap,u,t*2,p[4]||b,p[5],p[6])
    })
  }
  // Boards and metal bands share 4 planar faces and two ends.
  function plank(b,colour,start,end,w,h,nap=.11,shade=1){
    const up=new T.Vector3(),side=new T.Vector3(),origin=new T.Vector3().fromArray(start)
    axis.fromArray(end).sub(origin)
    if(Math.abs(axis.y)>Math.abs(axis.x)+Math.abs(axis.z))up.set(0,0,1)
    else up.set(0,1,0)
    side.crossVectors(up,axis).normalize()
    up.crossVectors(axis,side).normalize()
    const l=axis.length()
    side.multiplyScalar(w/2);up.multiplyScalar(h/2)
    for(const quad of [[0,2,3,1],[4,5,7,6],[0,4,6,2],[1,3,7,5],[2,6,7,3],[0,1,5,4]]){
      const j=pos.length/3
      for(const id of quad){
        point.copy(origin).addScaledVector(axis,id>>2).addScaledVector(side,(id&1)?1:-1).addScaledVector(up,(id&2)?1:-1)
        vertex(point.x,point.y,point.z,colour,shade*((id&2)?1:.76),nap>0?2:nap,(id&1)+((id&2)?.4:0),(id>>2)*l,b)
      }
      indices.push(j,j+1,j+2,j,j+2,j+3)
    }
  }
  function finish(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colours,3))
    if(coat)g.setAttribute('brush',new T.Uint8BufferAttribute(brush,lite?2:1))
    if(!lite){
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      g.setAttribute('fibre',new T.Float32BufferAttribute(pile,1))
    }
    g.setIndex(indices)
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
    g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
    g.computeVertexNormals()
    const normals=g.attributes.normal
    for(const [i,j] of seams){
      axis.fromBufferAttribute(normals,i).add(point.fromBufferAttribute(normals,j)).normalize()
      normals.setXYZ(i,axis.x,axis.y,axis.z)
      normals.setXYZ(j,axis.x,axis.y,axis.z)
    }
    // Blend each moving shoulder into the barrel and the rims of the
    // eyelids and nose into the surrounding skin, in the bind pose.
    const col=g.attributes.color
    for(const [i,strength,start,end,range,falloff] of joins){
      const x=pos[3*i],y=pos[3*i+1],z=pos[3*i+2]
      let r=0,green=0,b=0,w=0
      axis.set(0,0,0)
      for(let j=start;j<end;j++){
        const dx=pos[3*j]-x,dy=pos[3*j+1]-y,dz=pos[3*j+2]-z
        const d=dx*dx+dy*dy+dz*dz
        if(d>range)continue
        const a=exp(-d*falloff)
        w+=a
        axis.addScaledVector(point.fromBufferAttribute(normals,j),a)
        r+=a*colours[3*j];green+=a*colours[3*j+1];b+=a*colours[3*j+2]
      }
      if(!w)continue
      point.fromBufferAttribute(normals,i).lerp(axis.normalize(),strength).normalize()
      normals.setXYZ(i,point.x,point.y,point.z)
      point.fromBufferAttribute(col,i).lerp(axis.set(r/w,green/w,b/w),strength)
      col.setXYZ(i,point.x,point.y,point.z)
    }
    const mesh=new T.SkinnedMesh(g,surface(T,lite,coat,seed))
    for(const b of bones)if(!b.parent)mesh.add(b)
    mesh.updateMatrixWorld(true)
    mesh.bind(new T.Skeleton(bones))
    mesh.castShadow=mesh.receiveShadow=true
    return mesh
  }
  return {bone,grid,vertex,oval,cord,plank,endTorso,count,soften,finish,lite}
}
