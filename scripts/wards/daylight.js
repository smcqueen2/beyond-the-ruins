import * as T from 'three'

// Rasterise the upper envelope of actual triangles, including tilted
// roofs, broken walls and stepped courts. Coordinates here are Three XZ.
// This field estimates diffuse skylight. The actual sun still casts a
// separate depth-tested shadow and all moving geometry is excluded.
export function envelope(objects,size=192){
  const bounds=new T.Box3()
  for(const mesh of objects){
    const g=mesh.geometry
    if(!g.boundingBox)g.computeBoundingBox()
    bounds.union(g.boundingBox)
  }
  const {min,max}=bounds
  const x0=min.x-7,z0=min.z-7
  const dx=(max.x-min.x+14)/size,dz=(max.z-min.z+14)/size
  const field=new Float32Array(size*size).fill(-Infinity)
  for(const mesh of objects){
    const {attributes:{position:{array:p}},index}=mesh.geometry
    const count=index?.count??p.length/3
    for(let i=0;i<count;i+=3){
      const a=(index?index.array[i]:i)*3,b=(index?index.array[i+1]:i+1)*3,c=(index?index.array[i+2]:i+2)*3
      const x=(p[a]-x0)/dx-.5,z=(p[a+2]-z0)/dz-.5
      const ux=(p[b]-p[a])/dx,uz=(p[b+2]-p[a+2])/dz
      const vx=(p[c]-p[a])/dx,vz=(p[c+2]-p[a+2])/dz
      const det=ux*vz-uz*vx
      if(Math.abs(det)<1e-7)continue
      const first=Math.ceil(x+Math.min(0,ux,vx)),last=Math.floor(x+Math.max(0,ux,vx))
      const low=Math.ceil(z+Math.min(0,uz,vz)),high=Math.floor(z+Math.max(0,uz,vz))
      for(let j=low;j<=high;j++)for(let k=first;k<=last;k++){
        const u=((k-x)*vz-(j-z)*vx)/det,v=((j-z)*ux-(k-x)*uz)/det
        if(u<-.0001||v<-.0001||u+v>1.0001)continue
        const offset=j*size+k
        field[offset]=Math.max(field[offset],p[a+1]*(1-u-v)+p[b+1]*u+p[c+1]*v)
      }
    }
  }
  return {field,size,dx,dz,x0,z0,minY:Math.min(-3,min.y),maxY:max.y+2}
}

// For each voxel take the largest elevation angle in each sector. Integrate
// cos-weighted blocked sky over the hemisphere, retaining a little bounce
// in completely enclosed cells. One filtered texture lookup at draw time.
export function skylight({field,size:n,dx,dz,minY,maxY},depth=14){
  const data=new Uint8Array(n*n*depth)
  const increment=(maxY-minY)/(depth-1)
  const rays=[]
  for(let a=0;a<12;a++){
    const angle=a*Math.PI/6,ray=[]
    for(const d of [.88,1.84,3.6,6.6,11.4,19,28]){
      const u=Math.round(Math.cos(angle)*d/dx),v=Math.round(Math.sin(angle)*d/dz)
      if(u||v)ray.push([u,v,1/Math.hypot(dx*u,dz*v)])
    }
    rays.push(ray)
  }
  const highest=new Float32Array(depth),sum=new Float32Array(depth)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    sum.fill(0)
    for(const ray of rays){
      highest.fill(0)
      for(const [u,v,r] of ray){
        if(i+u<0||j+v<0||i+u>=n||j+v>=n)continue
        const delta=field[(j+v)*n+i+u]-minY-.26
        for(let k=0;k<depth&&delta>increment*k;k++){
          highest[k]=Math.max(highest[k],(delta-k*increment)*r)
        }
      }
      for(let k=0;k<depth;k++)sum[k]+=1/(1+highest[k]*highest[k])
    }
    for(let k=0;k<depth;k++)data[(k*n+j)*n+i]=Math.round(255*sum[k]/rays.length)
  }
  return data
}

// Adapt the camera beneath roofs and vaulted passages. A weighted patch
// avoids a sudden exposure jump at a lintel or a narrow wall above the eye.
export function cover({field,size,dx,dz,x0,z0},{x,y,z}){
  const atX=(x-x0)/dx-.5,atZ=(z-z0)/dz-.5
  const h=(i,j)=>i<0||j<0||i>=size||j>=size?0:T.MathUtils.smoothstep(field[j*size+i]-y,.15,.96)
  const mix=T.MathUtils.lerp
  let sum=0,weight=0
  for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){
    const w=1/(1+a*a+b*b)
    const u=atX+a*.67/dx,v=atZ+b*.67/dz,i=Math.floor(u),j=Math.floor(v)
    sum+=w*mix(mix(h(i,j),h(i+1,j),u-i),mix(h(i,j+1),h(i+1,j+1),u-i),v-j)
    weight+=w
  }
  return T.MathUtils.smoothstep(sum/weight,.39,.95)
}

export function lightField(objects,modest){
  const n=modest?104:168,depth=14
  const grid=envelope(objects,n)
  const data=skylight(grid,depth)
  const map=new T.Data3DTexture(data,n,n,depth)
  map.format=T.RedFormat
  map.minFilter=map.magFilter=T.LinearFilter
  map.unpackAlignment=1
  map.needsUpdate=true
  const {dx,dz,x0,z0,minY,maxY}=grid
  const span=new T.Vector3(n*dx,n*dz,(maxY-minY)*depth/(depth-1))
  const origin=new T.Vector3(x0,z0,minY-span.z/(2*depth))
  const strength={value:1}
  const done=new Set()
  function add(object){
    const m=object.material
    if(done.has(m)||!m?.isMeshStandardMaterial)return
    done.add(m)
    const prior=m.onBeforeCompile,key=m.customProgramCacheKey()
    m.customProgramCacheKey=()=>key+'-sky-access'
    m.onBeforeCompile=function(shader,renderer){
      prior.call(this,shader,renderer)
      Object.assign(shader.uniforms,{access:{value:map},skySpan:{value:span},skyOrigin:{value:origin},skyFill:strength})
      shader.fragmentShader=`
        uniform highp sampler3D access;
        uniform vec3 skySpan,skyOrigin;
        uniform float skyFill;
      `+shader.fragmentShader.replace('#include <lights_physical_fragment>',`
        // Read once before lighting so wet ground can use the same sky
        // visibility for its reflection and its indirect illumination.
        vec3 atSurface=cameraPosition-vViewPosition*mat3(viewMatrix);
        vec3 beyond=normalize(vNormal)*mat3(viewMatrix)*(gl_FrontFacing?1.:-1.);
        vec3 cell=((atSurface+beyond*.74).xzy-skyOrigin)/skySpan;
        float within=step(0.,min(cell.x,cell.y))*step(max(cell.x,cell.y),1.);
        float occluded=(1.-texture(access,cell).r)*within*skyFill;
        #include <lights_physical_fragment>
      `).replace('#include <aomap_fragment>',`
        #include <aomap_fragment>
        reflectedLight.indirectDiffuse*=vec3(1.)-occluded*vec3(.43,.47,.51);
        reflectedLight.indirectSpecular*=1.-.26*occluded;
      `)
    }
  }
  for(const mesh of objects)add(mesh)
  return {strength,add,cover:p=>cover(grid,p)}
}
