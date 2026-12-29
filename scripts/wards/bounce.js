import * as T from 'three'
import {gunzipSync} from 'three/addons/libs/fflate.module.js'

// The bake is a scalar transfer of indirect illumination. The live
// directional light continues to cast real-time shadows over the result.
export async function lighting(site,base,archive){
  if(!site.bounce)return null
  try{
    const meta=site.bounce
    const obtain=async name=>{
      const entry=meta.resources[name]
      const r=await fetch(archive?.bounce[name]||base+entry.url)
      if(!r.ok)throw Error('Missing '+name)
      const bytes=await r.arrayBuffer()
      if(bytes.byteLength!==entry.bytes)throw Error('Truncated '+name)
      if(globalThis.crypto?.subtle){
        const digest=await crypto.subtle.digest('SHA-256',bytes)
        const hex=Array.from(new Uint8Array(digest),i=>i.toString(16).padStart(2,'0')).join('')
        if(hex!==entry.sha256)throw Error('Stale '+name)
      }
      if(name==='charts.gz')return new Uint16Array(gunzipSync(new Uint8Array(bytes)).buffer)
      const url=URL.createObjectURL(new Blob([bytes],{type:'image/png'}))
      try{
        const texture=await new T.TextureLoader().loadAsync(url)
        texture.flipY=false
        texture.generateMipmaps=false
        texture.minFilter=texture.magFilter=T.LinearFilter
        const scale=name==='sun.png'?2:1
        if(texture.image.width!==meta.width/scale||texture.image.height!==meta.height/scale)throw Error('Wrong atlas extent')
        return texture
      }finally{URL.revokeObjectURL(url)}
    }
    const [sky,sun,uv]=await Promise.all(['sky.png','sun.png','charts.gz'].map(obtain))
    return {sky,sun,uv,meta}
  }catch(e){
    console.warn('Lighting fallback',e.message)
    return null
  }
}

// Small vertical panels fall below the area threshold in bake-geometry.
// Where they meet a charted face, extend the nearest edge of that chart
// across the missing strip. Preserve the original atlas and every mapped
// vertex. One rectangle always uses one chart, including across triangles.
function masonryLight(g,uv,flint){
  const {position:p,normal:n}=g.attributes,I=g.index?.array
  if(!n||!I||!uv.includes(0))return uv
  const cells=new Map(),pending=[],gallery=[]
  // Flint's donjon in scene.mjs has a narrow ring above the gallery
  // openings. The course directly above is charted, but starts at a
  // different angle. Match both ends and only the inward gallery face.
  function inside(f){
    const x=f.x-33,z=f.z-36
    return x*f.nx+z*f.nz<-7.8&&f.w<.85&&
      Math.abs(Math.hypot(x-f.dx/2,z-f.dz/2)-7.92)<.0001&&
      Math.abs(Math.hypot(x+f.dx/2,z+f.dz/2)-7.92)<.0001
  }
  const cell=(x,z,f)=>(x*4096+z)*512+Math.round(f.nx*8)*17+Math.round(f.nz*8)
  // A candidate is at most two metres wide. Index the available panels
  // by plan position, allowing for a metre from the candidate's centre.
  function add(f){
    const w=Math.abs(f.dx)/2+1.04,d=Math.abs(f.dz)/2+1.04
    for(let x=Math.floor((f.x-w)/4);x<=Math.floor((f.x+w)/4);x++)
      for(let z=Math.floor((f.z-d)/4);z<=Math.floor((f.z+d)/4);z++){
        const key=cell(x,z,f)
        if(!cells.has(key))cells.set(key,[])
        cells.get(key).push(f)
      }
  }
  for(let j=0;j<I.length;){
    const i=I[j]
    do{j+=3}while(j<I.length&&I[j]===i)
    if(I[j-1]!==i+3||Math.abs(n.getY(i))>.00001)continue
    // Only exact upright rectangles. Leave arches, splayed and pitched
    // work alone, even when a corner coincides with a charted wall.
    const across=p.getY(i)===p.getY(i+1),h=across?i+1:i+3,v=across?i+3:i+1
    if(p.getY(h)!==p.getY(i)||p.getY(v)!==p.getY(i+2)||
       p.getX(v)!==p.getX(i)||p.getZ(v)!==p.getZ(i)||
       p.getX(h)!==p.getX(i+2)||p.getZ(h)!==p.getZ(i+2))continue
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const dx=p.getX(h)-x,dy=p.getY(v)-y,dz=p.getZ(h)-z
    const w=Math.hypot(dx,dz),height=Math.abs(dy)
    if(Math.min(w,height)<.015)continue
    const f={i,h,v,dx,dy,dz,x:x+dx/2,y:y+dy/2,z:z+dz/2,w,height,nx:n.getX(i),nz:n.getZ(i),chart:null}
    if(uv[2*i]&&uv[2*h]&&uv[2*v]&&uv[2*i+4]){
      add(f)
      if(flint&&Math.abs(f.y-3.46)<.0001&&Math.abs(height-1.68)<.0001&&inside(f))gallery.push(f)
    }else if(!uv[2*i]&&!uv[2*h]&&!uv[2*v]&&!uv[2*i+4]&&w<=2&&height<=2&&w*height<.57)pending.push(f)
  }
  let result=uv
  for(let pass=1;pass<=5;pass++){
    const next=[]
    for(const f of pending){
      if(f.chart)continue
      let best=Infinity
      const list=cells.get(cell(Math.floor(f.x/4),Math.floor(f.z/4),f))
      if(!list&&!gallery.length)continue
      for(const b of list||[]){
        if(f.nx*b.nx+f.nz*b.nz<.9996)continue
        const x=f.x-b.x,z=f.z-b.z
        const depth=Math.abs(x*b.nx+z*b.nz)+Math.abs(f.dx*b.nx+f.dz*b.nz)/2
        if(depth>.025)continue
        const u=Math.abs(x*b.nz-z*b.nx),v=Math.abs(f.y-b.y)
        const overlap=Math.min(b.w,(f.w+b.w)/2-u),rise=Math.min(b.height,(f.height+b.height)/2-v)
        if(Math.min(overlap,rise)<-.001)continue
        // A touching panel must cover the shared edge. A short return
        // at a landing is no guide to the light on the step above it.
        if((overlap<.001&&rise<f.height-.001)||(rise<.001&&overlap<f.w-.001))continue
        // A curtain shoulder can project just inside a tower at a slight
        // angle. Require actual backing across at least half each side.
        if(depth>.001&&(overlap<f.w*.5||rise<f.height*.5))continue
        // Several thin stair fronts can share a single horizontal bed.
        // Continue only from the original plane, along that same bed.
        const source=b.chart||b
        if(b.chart){
          const x=f.x-source.x,z=f.z-source.z
          if(depth>.001||Math.abs(x*source.nx+z*source.nz)+Math.abs(f.dx*source.nx+f.dz*source.nz)/2>.001||
            Math.abs(f.y-f.height/2-source.y+source.height/2)>.001||source.height<f.height-.001||
            Math.hypot(x,z)>2.1)continue
        }
        const score=Math.max(0,u-b.w/2)+Math.max(0,v-b.height/2)+depth
        if(score<best){best=score;f.chart=source}
      }
      if(!f.chart&&pass===1&&gallery.length&&Math.abs(f.y-2.42)<.0001&&
         Math.abs(f.height-.4)<.0001&&inside(f)){
        // Use a single chart whose lower edge covers this panel's
        // midpoint. The chamber's stepped soffit faces the other way.
        for(const b of gallery){
          const gap=(b.x-f.x)**2+(b.z-f.z)**2
          if(gap<best&&gap<=(b.w/2+.001)**2){f.chart=b;best=gap}
        }
      }
      if(!f.chart)continue
      const a=f.chart
      if(result===uv)result=uv.slice()
      for(let i=f.i;i<=f.i+3;i++){
        const u=Math.max(0,Math.min(1,.5+((p.getX(i)-a.x)*a.dx+(p.getZ(i)-a.z)*a.dz)/(a.w*a.w)))
        const v=Math.max(0,Math.min(1,.5+(p.getY(i)-a.y)/a.dy))
        for(let c=0;c<2;c++){
          const start=uv[2*a.i+c]
          result[2*i+c]=Math.round(start+(uv[2*a.h+c]-start)*u+(uv[2*a.v+c]-start)*v)
        }
      }
      next.push(f)
    }
    if(!next.length||pass===5)break
    cells.clear()
    for(const f of next)add(f)
  }
  return result
}

export function bindBounce(data,meshes,land){
  if(!data)return null
  const {meta,sky,sun,uv}=data
  if(meshes.length!==meta.ranges.length||meshes.some(({geometry:g,material},i)=>{
    const [m,v,n]=meta.ranges[i]
    return m!==material.surfaceId||v!==g.attributes.position.count||n!==g.index.count
  })||uv.length!==2*meta.ranges.reduce((n,r)=>n+r[1],0))return null
  let start=0
  for(const {geometry:g,material} of meshes){
    const end=start+2*g.attributes.position.count,atlas=uv.subarray(start,end)
    const display=material.surfaceId===0?masonryLight(g,atlas,meta.id==='flint'&&!!g.attributes.edgeUnits):atlas
    g.setAttribute('energyUV',new T.BufferAttribute(display,2,true))
    start=end
  }
  const {ground:g,width,height}=meta
  const dims=new T.Vector4((g.x+(g.width-1)/2)/width,(g.y+(g.width-1)/2)/height,
    (g.width-1)/(2*g.bound*width),(g.width-1)/(2*g.bound*height))
  const state={value:1},direction={value:new T.Vector3(1,0,0)}
  const visited=new Set()
  for(const mesh of [...meshes,land]){
    const m=mesh.material
    if(!m.isMeshStandardMaterial||visited.has(m))continue
    visited.add(m)
    const compile=m.onBeforeCompile,key=m.customProgramCacheKey(),terrain=mesh===land
    // A material shared with moving hardware must get zero UVs there.
    m.defaultAttributeValues={...m.defaultAttributeValues,energyUV:[0,0]}
    m.customProgramCacheKey=()=>key+'-cycles-'+terrain
    m.onBeforeCompile=function(s,r){
      compile.call(this,s,r)
      Object.assign(s.uniforms,{wardSky:{value:sky},wardBounce:{value:sun},wardMix:state,wardSun:direction,wardGround:{value:dims}})
      const read=terrain?'vec2 atlas=wardGround.xy+vec2(position.x,-position.z)*wardGround.zw; float valid=step(max(abs(position.x),abs(position.z)),'+Number(g.bound*.955).toFixed(4)+');':'vec2 atlas=energyUV; float valid=step(.00001,energyUV.x);'
      // The bake already contains the broad wall orientation. Only the
      // extra slope from the stone normal, softened by limewash, changes
      // how much sky a facet sees. Leave the traced solar bounce alone.
      const skyRelief=m.surfaceId===0?`
        float skyFace=((normal-nonPerturbedNormal)*mat3(viewMatrix)).y;
        energy*=1.+.83*clamp(skyFace,-.55,.55);`:''
      // On a backlit approach most of the gate sees the open sky.
      // Cool the diffuse sky component on the shaded sides of masonry.
      // Retain the warm light reflected from sunlit ground in the bake.
      const skyColour=[0,12,13].includes(m.surfaceId)?`
          #if NUM_DIR_LIGHTS > 0
            float shadowSide=1.-smoothstep(-.43,.27,dot(nonPerturbedNormal,directionalLights[0].direction));
            float exposedWall=smoothstep(.15,.62,dot(sky,vec3(.25,.63,.12)));
            float upright=1.-smoothstep(.42,.94,abs(dot(nonPerturbedNormal,viewMatrix[1].xyz)));
            float skyShare=dot(wardSun,vec3(1.))*exposedWall*shadowSide*upright;
            skyTint=mix(skyTint,vec3(1.29,1.34,1.39),skyShare);
          #endif`:''
      s.vertexShader='attribute vec2 energyUV; uniform vec4 wardGround; varying vec3 wardCoord;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{'+read+' wardCoord=vec3(atlas,valid);}')
      s.fragmentShader=`varying vec3 wardCoord;
        uniform sampler2D wardSky,wardBounce;
        uniform float wardMix;
        uniform vec3 wardSun;
      `+s.fragmentShader.replace('#include <opaque_fragment>',`
        if(wardMix>0. && wardCoord.z>.999){
          vec3 sky=texture2D(wardSky,wardCoord.xy).rgb;
          vec3 solar=texture2D(wardBounce,wardCoord.xy).rgb;
          vec3 energy=sky*sky*.78;
          ${skyRelief}
          float bounce=dot(solar*solar,wardSun)*1.5;
          vec3 skyTint=vec3(1.11,1.,.89);
          ${skyColour}
          vec3 value=energy*skyTint+bounce*vec3(1.05,.9,.69);
          vec3 lit=diffuseColor.rgb*value;
          // Preserve a little live fill on backfaces and adjoining
          // uncharted stonework while retaining the measured bounce.
          outgoingLight+=(lit-reflectedLight.indirectDiffuse)*(.78*wardMix);
        }
        #include <opaque_fragment>
      `)
    }
  }
  return {set(strength,index){
    state.value=strength
    direction.value.set(+(index===0),+(index===1),+(index===2))
  }}
}
