import {riverCuts} from './margins.mjs'
import {breakers} from './breakers.mjs'
import {cloudProjection} from './clouds.js'
import * as T from 'three'
import {reflectionView} from './reflection-view.js'

// Preserve the water elevations. Sample the ground
// under them, including the curved ditch banks. Use the actual mesh grid so
// phone and desktop shallows stay registered with their respective banks.
function bed(geometry,level,openSea,rocks){
  const p=geometry.attributes.position,n=Math.sqrt(p.count),mid=(n-1)/2
  const across=openSea&&breakers(p,n,level,rocks),stride=openSea?2:1
  const data=new Uint16Array(p.count*stride)
  for(let i=0;i<p.count;i++){
    data[stride*i]=T.DataUtils.toHalfFloat(p.getY(i))
    if(openSea)data[2*i+1]=T.DataUtils.toHalfFloat(across[i])
  }
  const map=new T.DataTexture(data,n,n,openSea?T.RGFormat:T.RedFormat,T.HalfFloatType)
  map.magFilter=map.minFilter=T.LinearFilter
  map.unpackAlignment=1
  map.needsUpdate=true
  // The edge spacing outside the regular grid grows quadratically.
  const step=p.getX(mid+1),uniform=mid-40
  return {bedHeight:{value:map},bedGrid:{value:new T.Vector3(uniform*step,uniform,n)}}
}

// Sum periodic wind waves of different wavelengths. Store horizontal slopes
// and curvature, not a picture of water. Mips integrate the smallest ripples
// before they can shimmer on long views.
function ripples(){
  const n=128,rgba=new Uint8Array(n*n*4)
  const field=new Float32Array(n*n*3)
  for(let i=0;i<21;i++){
    const a=i*2.39996,k=3+((i*13)%31)
    const u=Math.round(k*Math.cos(a)),v=Math.round(k*.57*Math.sin(a))
    const rate=2*Math.PI/n,weight=.068/Math.hypot(u,v)
    const row=Float32Array.from({length:n},(_,j)=>Math.sin(j*rate+2.31*i)*weight)
    for(let y=0,m=0;y<n;y++)for(let x=0;x<n;x++,m+=3){
      const index=(x*u+y*v)&127
      field[m]+=u*row[index]
      field[m+1]+=v*row[index]
      field[m+2]+=k*row[(index+32)&127]*.53
    }
  }
  for(let i=0;i<n*n;i++){
    for(let j=0;j<3;j++)rgba[4*i+j]=Math.round(255*T.MathUtils.clamp(.5+field[3*i+j],0,1))
    rgba[4*i+3]=255
  }
  const map=new T.DataTexture(rgba,n,n)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.generateMipmaps=map.needsUpdate=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  return map
}

// One reflected view, shared by a connected river and moat. Reflect the
// camera in the water and reverse its right vector to keep a right-handed
// basis. The near plane clips the underside of the landscape. Include the
// off-axis lens used to frame the stop alongside the reading panel.
function mirror(level,planes,uniforms){
  const target=new T.WebGLRenderTarget(576,352,{type:T.HalfFloatType})
  target.depthTexture=new T.DepthTexture(target.width,target.height,T.UnsignedIntType)
  const depthRow=new T.Vector4()
  uniforms.lakeDepth={value:target.depthTexture}
  uniforms.lakeRow={value:depthRow}
  const lens=new T.PerspectiveCamera(),clip=new T.Plane(),corner=new T.Vector4()
  const flip=new T.Matrix4().makeScale(1,-1,1).setPosition(0,2*level,0)
  const right=new T.Matrix4().makeScale(-1,1,1)
  const projection=uniforms.lakeProjection.value
  const visible=reflectionView(planes,level)
  let updated=-Infinity
  uniforms.lakeMirror.value=target.texture
  return (renderer,scene,camera,moving)=>{
    if(!visible(camera)){
      updated=-Infinity
      uniforms.lakeWeight.value=0
      return
    }
    // Reproject the previous view between updates while moving. Always
    // refresh immediately on arrival, including reduced-motion changes.
    const now=performance.now()
    if(moving&&now-updated<100)return
    lens.matrixWorld.multiplyMatrices(flip,camera.matrixWorld).multiply(right)
    lens.matrixWorld.decompose(lens.position,lens.quaternion,lens.scale)
    lens.updateMatrixWorld()
    lens.far=camera.far
    const matrix=lens.projectionMatrix.copy(camera.projectionMatrix),p=matrix.elements
    p[8]*=-1
    // Leave a margin for displaced rays at the edges of the viewport.
    for(const i of [0,5,8,9])p[i]*=.86
    projection.multiplyMatrices(matrix,lens.matrixWorldInverse)
    clip.setComponents(0,1,0,-level+.018).applyMatrix4(lens.matrixWorldInverse)
    const normal=clip.normal
    corner.set(Math.sign(normal.x),Math.sign(normal.y),1,1).applyMatrix4(lens.projectionMatrixInverse.copy(matrix).invert())
    const divisor=normal.x*corner.x+normal.y*corner.y+normal.z*corner.z+clip.constant*corner.w
    if(divisor<.001){updated=-Infinity;uniforms.lakeWeight.value=0;return}
    const scale=2/divisor
    p[2]=normal.x*scale;p[6]=normal.y*scale;p[10]=normal.z*scale+1;p[14]=clip.constant*scale
    lens.projectionMatrixInverse.copy(matrix).invert()
    const inv=lens.projectionMatrixInverse.elements
    depthRow.set(inv[3],inv[7],inv[11],inv[15])
    const previous=renderer.getRenderTarget(),auto=renderer.shadowMap.autoUpdate
    try{
      for(const mesh of planes)mesh.visible=false
      renderer.shadowMap.autoUpdate=false
      renderer.setRenderTarget(target)
      renderer.state.buffers.depth.setMask(true)
      renderer.render(scene,lens)
      updated=now
    }finally{
      renderer.setRenderTarget(previous)
      renderer.shadowMap.autoUpdate=auto
      for(const mesh of planes)mesh.visible=true
    }
  }
}

function surface(mesh,uniforms,openSea,mirrored,enclosed,shelter,sandy){
  const surf=openSea&&!enclosed
  const m=mesh.material
  m.metalness=0
  m.roughness=openSea ? .24 : .221
  m.color.setHex(openSea?0x366572:0x3b4d46)
  m.customProgramCacheKey=()=> 'shore-'+openSea+'-'+mirrored+'-'+surf+'-'+shelter+'-'+sandy
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniforms)
    s.vertexShader='varying vec3 lakePoint;\n'+s.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      lakePoint=(modelMatrix*vec4(transformed,1.)).xyz;
    `)
    s.fragmentShader=`
      varying vec3 lakePoint;
      uniform mat4 lakeProjection;
      ${mirrored?'uniform highp sampler2D lakeDepth; uniform vec4 lakeRow;':''}
      uniform sampler2D lakeMirror,waveField,bedHeight,shoreGrit,skyMap;
      uniform vec3 bedGrid,skyKey,skyAir,skyTint;
      ${cloudProjection}
      uniform float coastForce,lakeWeight,waterClock,skySoft,skyGain;
    `+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 plan=vec2(lakePoint.x,-lakePoint.z);
      vec2 dist=abs(plan);
      vec2 ix=min(dist/bedGrid.x,1.)*bedGrid.y+sqrt(max(dist-bedGrid.x,0.)/.53);
      vec2 uvBed=.5+sign(plan)*ix/bedGrid.z;
      vec2 bottomProfile=texture2D(bedHeight,uvBed).rg;
      float depthM=max(.0,lakePoint.y-bottomProfile.r);
      float offshore=smoothstep(.465,.5,max(abs(uvBed.x-.5),abs(uvBed.y-.5)));
      depthM=mix(depthM,5.,offshore);
      float seconds=waterClock*${openSea?'.46':'.21'};
      vec2 drift=vec2(.059,-.028)*seconds;
      // Turn the swell on a much wider scale than a wave. The low-pass
      // field prevents a repeated diamond lattice at the high viewpoints.
      vec3 wind=textureLod(waveField,mat2(.0018,-.0005,.0007,.0021)*plan-drift*.018,2.4).rgb-.5;
      vec2 warp=plan+wind.xy*9.;
      ${surf?`
        vec3 swell=textureLod(waveField,mat2(.00068,.00014,-.00043,.00076)*plan-drift*.003,1.2).rgb-.5;
        warp+=vec2(swell.x+swell.y,swell.x-swell.y)*32.;
      `:''}
      vec3 a=texture2D(waveField,warp*vec2(.063,.039)+drift).rgb-.5;
      vec3 b=texture2D(waveField,mat2(.18,.09,-.09,.18)*plan-drift.yx).rgb-.5;
      vec3 c=texture2D(waveField,mat2(.014,.008,-.009,.013)*warp-drift*.37).rgb-.5;
      vec2 slope=(a.xy+vec2(b.x+b.y,b.y-b.x)*.39+.66*c.xy+.27*wind.xy)*${openSea?'.245':'.153'};
      vec3 shortWave=texture2D(waveField,mat2(.35,-.27,.26,.46)*plan+drift*1.6+.026*c.xy).rgb-.5;
      float gust=smoothstep(-.29,.27,wind.z+.6*c.z+.22*a.z);
      slope=(slope+vec2(shortWave.x-.54*shortWave.y,.72*shortWave.x+shortWave.y)*.044)*mix(.78,1.12,gust);
      float shallows=1.-smoothstep(.02,1.42,depthM+.18*a.z);
      float fringe=1.-smoothstep(.01,.34,depthM+.16*b.z);
      vec3 grit=texture2D(shoreGrit,plan*.39+.31*slope).rgb;
      diffuseColor.rgb*=.74+.26*c.z+.16*a.z+.54*wind.z;
      diffuseColor.rgb=mix(diffuseColor.rgb,grit*vec3(.84,.93,.68),shallows*.69);
      diffuseColor.rgb*=1.-fringe*.45;
      diffuseColor.rgb*=mix(vec3(1.17,1.04,.93),vec3(.73,.91,.98),smoothstep(.08,2.2,depthM+.55*wind.z));
      float pebbles=clamp(dot(grit,vec3(1.,.61,.31)),.12,1.);
      ${shelter?`
        // Use a quieter surface in sheltered water. The stony bed stays
        // in world coordinates, displaced only by the rippling surface.
        vec3 bottom=texture2D(shoreGrit,mat2(.061,-.034,.028,.046)*plan+.12*slope).rgb;
        float silt=smoothstep(.10,.37,bottom.r+.35*bottom.g+.13*wind.z);
        float clearBed=1.-smoothstep(.12,2.76,depthM+.41*c.z);
        float bedWeight=clearBed*(.17+.32*silt);
        diffuseColor.rgb=mix(diffuseColor.rgb,min(bottom,vec3(.39))*vec3(.47,.58,.37),bedWeight);
        diffuseColor.rgb*=mix(vec3(.69,.87,.94),vec3(1.21,1.12,.89),silt);
        slope*=.78+.24*gust;
      `:''}
      ${surf?`
        // Distance along the breaking front changes with the local
        // shallows. Long swells bunch as they approach the foreshore.
        float coastM=mix(bottomProfile.g,64.,offshore);
        float lip=coastM+.63*a.z+.37*b.z+.77*c.y;
        // Surges arrive in groups. Keep the white of a breaking crest
        // separate from the thin patches left behind it. A deep rock
        // ledge gives less room for incoming waves than a shallow shelf.
        float shelf=1.-smoothstep(1.,5.,depthM);
        // The swell bends the normal map. Advect the froth separately
        // so it doesn't stretch out along those bends at a headland.
        vec3 eddy=texture2D(waveField,mat2(.0084,.0061,-.0052,.0089)*plan+.017*wind.xy-drift*.09).rgb-.5;
        float spread=clamp(.73+.44*shelf+.72*wind.z+.6*swell.y,.47,1.42);
        float washing=1.-smoothstep(.38,14.6*spread,lip);
        float shoal=1.-smoothstep(1.5,39.,lip+6.8*eddy.z+11.*wind.y);
        float wash=smoothstep(-.17,.22,eddy.z+.72*wind.z+.93*swell.x+.25*swell.y);
        float curl=lip*(1.39-.044*min(11.,coastM))+1.65*c.x+wind.x*3.1+waterClock*1.28;
        float phase=sin(curl)+.33*sin(.55*curl+4.6*c.y+.42*waterClock);
        float bubbles=.43*a.y+.52*b.y+.47*shortWave.z+.17*wind.y;
        float tongues=smoothstep(.61,1.13,phase+1.23*bubbles)*washing;
        float strand=1.-smoothstep(.0,1.42,lip+.53*phase+2.7*bubbles+.62*c.x);
        float lace=smoothstep(-.1,.22,bubbles+.18*c.x+.13*a.z);
        float froth=clamp(.74*strand+.94*tongues+.39*lace*washing,0.,1.);
        float spume=froth*(.29+.71*lace)*coastForce*(.08+.92*wash);
        // Light from entrained air persists beyond the bright crest.
        // Use the wave field already sampled for normals, in world space.
        float plume=shoal*smoothstep(-.34,.39,eddy.x+.71*eddy.y+.67*swell.z+.61*wind.x+.61*b.x);
        diffuseColor.rgb*=mix(vec3(.64,.76,.79),vec3(.93,1.24,1.04),shoal)*(.97+.17*phase*washing+.56*swell.z);
        diffuseColor.rgb+=vec3(.04,.096,.084)*coastForce*(plume+.74*wash*washing);
        slope*=1.-.48*spume;
        // As a pixel spans more of the sea, individual crests cease
        // to be resolvable. Keep the long swell, and transfer the
        // fine slopes to a broader specular highlight in its place.
        float footprint=max(length(dFdx(plan)),length(dFdy(plan)));
        float unresolved=smoothstep(.13,1.64,footprint)*(1.-washing);
        // Interleaving the crossing swell avoids uniformly spaced
        // streaks where the projected footprint spans a whole crest.
        vec2 groupSlope=.09*c.xy+.039*wind.xy+.055*eddy.xy+.043*swell.yx;
        slope=mix(slope,groupSlope,.84*unresolved);`:''}
      slope*=mix(.72,1.,smoothstep(.03,.47,depthM));
      diffuseColor.rgb*=1.-.38*(1.-pebbles)*smoothstep(.03,.17,depthM)*(1.-smoothstep(.11,.59,depthM));
      ${sandy?`
        // Wet sand continues below the water in the shallow hollows.
        // Carry that bed up to the contact and attenuate the glints
        // where only a thin film covers the grit.
        float wetSand=1.-smoothstep(.006,.32,depthM+.14*(pebbles-.36));
        vec3 sandBed=mix(grit*vec3(.69,.81,.53),vec3(.092,.079,.044),.43);
        diffuseColor.rgb=mix(diffuseColor.rgb,sandBed,wetSand*.91);
      `:''}
    `).replace('#include <normal_fragment_maps>',`
      vec3 waveNormal=normalize(vec3(slope.x,1.,slope.y));
      ${surf?'roughnessFactor=sqrt(roughnessFactor*roughnessFactor+.056*unresolved);':''}
      normal=mat3(viewMatrix)*waveNormal;
    `).replace('#include <opaque_fragment>',`
      vec3 sight=normalize(cameraPosition-lakePoint);
      vec3 ray=reflect(-sight,waveNormal);
      float fresnel=pow(1.-clamp(dot(sight,waveNormal),0.,1.),4.);
      vec2 skyUV=cloudUV(ray,skyKey);
      // Keep the panorama's longitude seam out of the reflected sky.
      vec3 sky=textureLod(skyMap,skyUV,3.5${surf?'+1.65*unresolved':''}).rgb*skyGain*skyTint;
      sky=mix(sky,skyAir,.52*skySoft);
      vec3 reflected=mix(skyAir*.68,sky,smoothstep(.01,.24,ray.y));
      ${shelter?'float skyOnly=1.;':''}
      vec4 pos=lakeProjection*vec4(lakePoint,1.);
      if(lakeWeight>0.&&pos.w>.001){
        vec2 uv=.5+.5*pos.xy/pos.w;
        vec2 at=uv;
        ${mirrored?`
          // The inverse projection recovers reciprocal eye depth, including
          // the oblique near plane. A reflection at the wall foot cannot
          // move as far as one high on the battlements.
          float z=texture2D(lakeDepth,uv).x;
          float inverseW=dot(lakeRow,vec4(uv*2.-1.,z*2.-1.,1.));
          float reach=clamp(1.-pos.w*inverseW,0.,1.);
          vec3 flatRay=vec3(-sight.x,sight.y,-sight.z);
          vec3 turnRay=(ray-flatRay)*length(lakePoint-cameraPosition);
          vec4 aim=pos+lakeProjection*vec4(turnRay*reach*.34,0.);
          at=.5+.5*aim.xy/max(aim.w,.01);
        `:''}
        float border=max(abs(at.x-.5),abs(at.y-.5));
        vec3 sampleLight=texture2D(lakeMirror,at).rgb;
        // At the edge of a bank the mirror's lower-resolution pixels can
        // catch the sky just behind the near clip. Shade the shallow bed.
        float edgeVisibility=smoothstep(.012,.29,depthM);
        float traced=lakeWeight*(1.-smoothstep(.454,.51,border));
        reflected=mix(reflected,sampleLight,traced);
        ${shelter?'skyOnly=1.-traced;':''}
        reflected=mix(min(reflected,totalDiffuse*1.34),reflected,edgeVisibility);
      }
      float amount=(.116+.76*fresnel)*(1.-.45*fringe);
      ${shelter?`
        // The zenith is often blocked at the base of a high wall.
        // Only attenuate the approximate sky. A traced reflection
        // already includes the wall or bridge that blocks the sky.
        reflected*=1.-.68*occluded*skyOnly;
        amount*=.59+.41*smoothstep(.03,.69,fresnel);
      `:''}
      outgoingLight=mix(totalDiffuse,reflected*vec3(.86,.93,.98),amount)+min(totalSpecular,vec3(3.));
      ${sandy?'outgoingLight=mix(outgoingLight,totalDiffuse,.88*wetSand);':''}
      ${surf?`// Aerated water has a broad diffuse response under the same sun and sky.
      vec3 white=vec3(.73,.83,.84)*clamp(.43+totalDiffuse.g*2.2,.52,1.35);
      outgoingLight=mix(outgoingLight,white,spume);`:openSea?`float breakWater=(1.-smoothstep(.04,.66,depthM))*smoothstep(.05,.5,.9*a.z+.75*b.z+.5*c.z);
      outgoingLight=mix(outgoingLight,vec3(.49,.56,.58),breakWater*.78);`:''}
      #include <opaque_fragment>
    `)
  }
}

// These narrow extensions close visible straight cuts across the ditches.
// Keep a single surface, the original map scale and the same reflection.
export function fitBanks(mesh,cuts){
  const g=mesh.geometry,{width,height}=g.parameters
  const x=width*.5,y=height*.5
  const ring=[[-x,-y],[x,-y],[x,y]]
  for(const [from,to,reach] of cuts)ring.push([to,y],[to,y+reach-46],[from,y+reach-46],[from,y])
  ring.push([-x,y])
  const shape=new T.ShapeGeometry(new T.Shape(ring.map(([a,b])=>new T.Vector2(a,b))))
  const {uv}=shape.attributes
  for(let i=0;i<uv.count;i++)uv.setXY(i,.5+uv.getX(i)/width,.5+uv.getY(i)/height)
  for(const [key,value] of Object.entries(shape.attributes))g.setAttribute(key,value)
  g.setIndex(shape.index)
  g.computeBoundingSphere()
}

export function water(site,scene,land,tex,modest,post,skyAccess){
  if(!site.water&&!site.pool)return ()=>{}
  const planes=scene.children.filter(o=>o.isMesh&&(o.material.userData.clock||
    (site.pool&&o.geometry.type==='ShapeGeometry'&&o.position.y===site.pool[1])))
  const cuts=riverCuts(site.id)
  if(cuts.length)fitBanks(planes.find(p=>p.material.userData.clock),cuts)
  const sky=scene.getObjectByName('Sky').material.uniforms
  const level=site.water?.[3]??site.pool[1]
  const common={...bed(land.geometry,level,site.terrain==='coast',site.id==='tenby'&&site.solids),
    coastForce:{value:site.id==='flint'||site.id==='laugharne' ? .32:1},
    waveField:{value:ripples()},shoreGrit:{value:tex['stony_dirt_path-Diffuse']},
    skyMap:sky.panorama,skyKey:sky.keyDir,skyAir:sky.air,skyTint:sky.tint,skySoft:sky.soft,skyGain:sky.gain,
    cloudDrift:sky.cloudDrift,
    waterClock:{value:0},lakeWeight:{value:0},lakeMirror:{value:null},lakeProjection:{value:new T.Matrix4()}}
  const reflect=!modest&&post&&mirror(level,planes,common)
  let rendered=false,travelling=false
  for(const mesh of planes){
    const linked=Math.abs(mesh.position.y-level)<.01
    // The flooded cuts at Flint share the tidal datum and mirror.
    // They remain sheltered. At Tenby the polygon *is* the sea.
    const sheltered=!!site.water&&mesh.geometry.type==='ShapeGeometry'
    const shelter=!!skyAccess&&linked&&(sheltered||site.terrain!=='coast')
    surface(mesh,linked?common:{...common,lakeWeight:{value:0}},site.terrain==='coast'&&linked,!!reflect&&linked,sheltered,shelter,site.id==='kenfig'&&linked)
    // Reuse the ward's existing sky visibility field. It follows the
    // cutaway and era controls and is already resident on the GPU.
    if(shelter)skyAccess.add(mesh)
    if(!reflect||!linked)continue
    mesh.onBeforeRender=(renderer,scene,camera)=>{
      if(rendered)return
      rendered=true
      const h=camera.position.y-level
      common.lakeWeight.value=T.MathUtils.smoothstep(h,.08,.35)*(1-T.MathUtils.smoothstep(h,42,95))
      if(common.lakeWeight.value)reflect(renderer,scene,camera,travelling)
    }
  }
  return (time,moving)=>{
    common.waterClock.value=time
    rendered=false;travelling=moving
  }
}
