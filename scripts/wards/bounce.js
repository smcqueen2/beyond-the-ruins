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

export function bindBounce(data,meshes,land){
  if(!data)return null
  const {meta,sky,sun,uv}=data
  if(meshes.length!==meta.ranges.length||meshes.some(({geometry:g,material},i)=>{
    const [m,v,n]=meta.ranges[i]
    return m!==material.surfaceId||v!==g.attributes.position.count||n!==g.index.count
  })||uv.length!==2*meta.ranges.reduce((n,r)=>n+r[1],0))return null
  let start=0
  for(const {geometry:g} of meshes){
    const end=start+2*g.attributes.position.count
    g.setAttribute('energyUV',new T.BufferAttribute(uv.subarray(start,end),2,true))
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
