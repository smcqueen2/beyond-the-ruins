import {gunzipSync} from 'three/addons/libs/fflate.module.js'
import * as T from 'three'
import {coursing} from './coursing.mjs'
import {archCourses} from './arch-courses.mjs'
import {profile,storeys,lightsFor} from './tower.mjs'

// Reuse Ogmore's scan and its parallax correction. Weather each wall from
// its own coping and foot, then carry one blend through relief, colour and
// tangent normals so a recessed joint never cuts across a different stone.
function masonry(m){
  const prior=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+'-courses'
  m.onBeforeCompile=function(shader,renderer){
    prior.call(this,shader,renderer)
    shader.vertexShader='attribute vec2 exposureM; varying vec2 masonryHeight;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nmasonryHeight=exposureM;')
    shader.fragmentShader='varying vec2 masonryHeight;\n'+shader.fragmentShader
      // Both inherited weathering projections look across vertical faces.
      // Fold them into plan on landings and wall tops so that one noise
      // row doesn't stretch across the entire width of the paving.
      .replace('float rough=texture2D(grainMap,p*.84).g;',`
        vec3 wallAxis=vNormal*mat3(viewMatrix);
        float cap=step(.9999,wallAxis.y);
        p.y+=cap*(-.519*P.x+.722*P.z);
        q.y+=cap*(.88*P.x+.46*P.z);
        float rough=texture2D(grainMap,p*.84).g;
      `)
      .replace('q*vec2(.41,.047)','q*vec2(.41,mix(.047,.37,cap))')
      // When a wall is almost end-on to one of these projections,
      // let the crossing field carry its colour instead. Both scans
      // retain their original coordinates around piers and corners.
      .replace('float edge=min(abs(P.y-17.48),abs(P.y-13.37));',`
        vec2 span=abs(vec2(.59*wallAxis.x-.82*wallAxis.z,.88*wallAxis.x+.46*wallAxis.z));
        vec2 keep=smoothstep(.12,.52,span+abs(wallAxis.y));
        stain=mix(.342+.23*(salt-.56),stain,.12+.88*keep.y);
        run=mix(.342+.14*(salt-.56)+.24*(rough-.342),run,keep.y);
        salt=mix(.56+.77*(stain-.342),salt,keep.x);
        rough=mix(.342+.44*(run-.342),rough,keep.x);
        float edge=masonryHeight.x;
        float grainMip=textureSize(grainMap,0).x>1024?6.:5.;
        float spreading=textureLod(grainMap,vec2(.041*P.x-.054*P.z+.42,p.y*.048),grainMip).g;
        float runnel=texture2D(grainMap,vec2(p.x*.29+stain*.082,q.y*.037)).g;
        base=1.-smoothstep(-.67,1.84,masonryHeight.y+2.37*(stain-.31)+.61*(rough-.31)-.96*(run-.34));
      `)
      // Use a 32-texel level of the existing grain scan. Shift entire runs
      // gently with the course height, even where it turns over a vault.
      // At the last tower facet both U coordinates still differ from the
      // first by exactly the original integer number of repeats.
      .replace('float areaMix=smoothstep(.199,.292,salt*.79+.22*rough);',`
        float courseHeight=2.98*vMapUv.y;
        vec2 sweep=vec2(.058*P.x+.026*P.z-.021*courseHeight,.054*P.z-.022*P.x+.071*courseHeight);
        vec2 grain=textureLod(grainMap,sweep,grainMip).rg;`)
      .replace('vec2 stoneUV=vMapUv,patched=stoneUV*vec2(1.071,.954)+vec2(.406,.173);',`
        vec2 runShift=(grain-vec2(.56,.342))*vec2(.20,.12);
        vec2 stoneUV=vMapUv+runShift;
        vec2 patched=vMapUv+vec2(.406+.046*p.x,.173+.072*vMapUv.y)-runShift;`)
      // Let protruding stones win at the transition. The two broad grain
      // fields have the same mean. Centre finer grain on its linear mean
      // too, so it stops biasing the blend as the camera pulls away.
      .replace('vec3 relief=mix(texture2D(reliefMap,stoneUV).rgb,texture2D(reliefMap,patched).rgb,areaMix);',`
        vec3 leftBed=texture2D(reliefMap,stoneUV).rgb;
        vec3 rightBed=texture2D(reliefMap,patched).rgb;
        float overlap=.011+.012*smoothstep(.018,.08,length(fwidth(vMapUv)));
        float areaMix=smoothstep(-overlap,overlap,spreading-grain.g+.125*(rightBed.r-leftBed.r)+.17*(salt-.56)+.05*(rough-.342));
        vec3 relief=mix(leftBed,rightBed,areaMix);`)
      .replace('washStrength*.39','washStrength*.30')
      // The brightest parts of the scan include much of its lime pointing.
      // Separate those shallow recesses from the crowns of the stones before
      // tinting either. The mask follows both the scan blend and parallax.
      .replace('vec3 laid=mix(wallA,wallB,areaMix);',`
        vec3 laid=mix(wallA,wallB,areaMix);
        float pointing=smoothstep(.18,.29,laid.g+.085*(.5-ledge.r));
        // The rubble's median linear red and blue are about 1.31 and .69
        // times green. Their difference from that average picks out single
        // warm and cool stones without stamping new joints over the scan.
        float iron=clamp(24.*(laid.r-.62*laid.g-laid.b),-.75,.75);
      `)
      .replace('#include <color_fragment>',`
        // Mineral colour varies over several courses. Dissolved lime runs
        // across the faces, with a cooler wet layer beneath overhangs.
        float dry=smoothstep(-.15,.15,.61*(spreading-.342)+.32*(grain.g-.342)+.31*(stain-.342)+.19*(run-.342));
        float cut=smoothstep(.33,.59,.67*runnel+.47*run+.14*salt);
        float bleed=(1.-smoothstep(.09,3.8,edge))*(.14+.86*cut);
        float damp=max(bleed,.28*base);
        vec3 mineral=mix(vec3(.62,.74,.87),vec3(1.19,1.12,1.06),dry);
        diffuseColor.rgb*=mineral*mix(vec3(1.),vec3(.63,.69,.71),damp);
        float crust=smoothstep(.41,.62,.67*spreading+.25*salt+.41*stain);
        diffuseColor.rgb*=1.+vec3(.093,.106,.13)*crust*(1.-.53*seam);
        // On the face, pale mortar catches less light than projecting
        // rubble. Preserve the lime skin over both where it survives.
        diffuseColor.rgb*=mix(.88,1.09,smoothstep(.08,.31,laid.g));
        diffuseColor.rgb*=1.+vec3(.32,.16,-.09)*iron*(1.-pointing)*(1.-wash);
        diffuseColor.rgb*=1.-(.12+.19*seam)*pointing*(1.-wash);
        diffuseColor.rgb*=1.+(.12*(flake-.5)-.13*seam)*(1.-wash);
        diffuseColor.rgb*=mix(vec3(.83,.99,1.18),vec3(1.),.42+.57*flake);
        float nearStone=1.-smoothstep(13.,42.,length(vViewPosition));
        float cavities=.88*(ledge.g-.86)+.18*(flake-.5);
        diffuseColor.rgb*=1.+clamp(cavities,-.25,.17)*nearStone*(1.-wash);
        #include <color_fragment>
      `)
      .replace('#include <metalnessmap_fragment>',`
        roughnessFactor=max(.54,roughnessFactor-.093*damp);
        #include <metalnessmap_fragment>
      `)
  }
}

// Dressed jambs and lintels use the same rock scan for both their
// colour and their bump. Share the central texel between the two and
// spend the spare read on broader bands along the dressed face.
function dressings(m){
  const prior=m.onBeforeCompile,key=m.customProgramCacheKey()
  // The gate jambs return into the aperture on exactly the same
  // plane as the backing wall. Prefer the facing on a depth tie.
  if(m.surfaceId===12){
    m.polygonOffset=true
    m.polygonOffsetUnits=-1
  }
  m.customProgramCacheKey=()=>key+'-cut-grain'
  m.onBeforeCompile=function(s,r){
    prior.call(this,s,r)
    s.fragmentShader=s.fragmentShader
      .replace('#include <map_fragment>',`
        // Linear mean of rock_pitted_mossy. Quiet the fine orange/blue
        // mottling but keep each of the two materials' own stone colour.
        const vec3 averageRock=vec3(.56,.342,.191);
        vec3 pits=texture2D(map,vMapUv).rgb;
        vec3 fleck=pits/averageRock;
        float grainLight=dot(fleck,vec3(.33,.52,.15));
        vec3 bed=textureLod(map,vMapUv*vec2(.43,.92)+vec2(.16,.29),6.).rgb/averageRock;
        float closeGrain=1.-smoothstep(.028,.092,length(fwidth(vMapUv)));
        vec3 cutStone=vec3(1.)+.41*(fleck-1.)+.49*(grainLight-1.)+.79*closeGrain*(bed-1.);
        diffuseColor.rgb*=averageRock*clamp(cutStone,.25,1.96);
      `)
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+.08*(1.-grainLight),.66,.95);
      `)
      .replace('#include <bumpmap_pars_fragment>',T.ShaderChunk.bumpmap_pars_fragment
        .replace('dHdxy_fwd()','dHdxy_fwd(float centre)')
        .replace('texture2D( bumpMap, vBumpMapUv ).x','centre'))
      // Three normalizes both surface derivatives before perturbing.
      // Restore their lengths to keep pits shallow as the wall recedes.
      .replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps
        .replace('dHdxy_fwd()',`dHdxy_fwd(pits.r)*.44/max(vec2(.003),
          vec2(length(dFdx(vViewPosition)),length(dFdy(vViewPosition))))`))
  }
}

// This slot represents gravel in the shared wards, but pottery at Ogmore.
// Use the same aggregate and earth colours as the approaches. A plan-space
// projection keeps the pebbles aligned over adjoining floor triangles.
function gravel(m,tex){
  m.bumpMap=null
  m.roughness=.93
  m.color.setHex(0xcfdcd5)
  m.customProgramCacheKey=()=> 'passage-gravel'
  m.onBeforeCompile=s=>{
    s.uniforms.rockGrit={value:tex['rock_pitted_mossy-Diffuse']}
    s.fragmentShader='uniform sampler2D rockGrit;\n'+s.fragmentShader
      .replace('#include <map_fragment>',`
        vec3 place=cameraPosition-vViewPosition*mat3(viewMatrix);
        vec2 gritUV=place.xz+vec2(.71,-.61)*place.y;
        vec3 dust=texture2D(map,gritUV*.36).rgb;
        vec3 scatter=texture2D(map,gritUV*.132).rgb;
        vec3 chip=texture2D(rockGrit,gritUV*.81).rgb;
        vec3 worn=mix(dust,scatter,.19)*vec3(.92,1.15,1.13);
        worn=mix(worn,chip*vec3(.39,.47,.56),.27);
        diffuseColor.rgb*=worn*(.78+.58*smoothstep(.055,.37,scatter.g+.31*chip.r));
      `)
      .replace('#include <normal_fragment_maps>',
        T.ShaderChunk.normal_fragment_maps.replaceAll('vNormalMapUv','(gritUV*.36)'))
  }
}

// Rain leaves trails below the ends of projecting tower sills. Only
// record complete outer strips that meet a row of actual openings. The
// matching upper edge excludes inner shells, returns and doorway cuts.
function sillRows(site,g){
  const rows=new Map()
  for(const [shape,x,y,w,d,h,degrees=0,z=0] of site.towers){
    const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a),top=z+h
    const {levels}=storeys(w,d,z,top)
    const loop=profile(shape,w,d).map(([u,v])=>[x+c*u-s*v,-y-s*u-c*v])
    for(const [i,[x0,z0]] of loop.entries()){
      const [x1,z1]=loop[(i+1)%loop.length],l=Math.hypot(x1-x0,z1-z0)
      for(const light of lightsFor(i,l,w,top,levels)){
        const {n,r}=light
        const level=Math.fround(light.z-(site.arrowTowers?.95:light.h)/2)
        // slot() projects .23 m beyond each jamb in fabric.js.
        const half=Math.round(256*((site.arrowTowers?Math.min(.08,r):r)+.23))
        const spacing=Math.round(32*l/n)
        // Omit the effect on an unusually large future bay. Clamping
        // the spacing or count would move the stains off their sills.
        if(![n,spacing,half].every(v=>Number.isInteger(v)&&v>0&&v<=255))continue
        if(!rows.has(level))rows.set(level,[])
        rows.get(level).push({x0,z0,x1,z1,n,spacing,half})
      }
    }
  }
  if(!rows.size)return false
  const {position:p}=g.attributes,I=g.index.array
  let parts
  for(let j=0;j<I.length;){
    const i=I[j]
    do{j+=3}while(j<I.length&&I[j]===i)
    if(I[j-1]!==i+3)continue
    const top=p.getY(i+2),list=rows.get(top)
    if(!list||top!==p.getY(i+3)||p.getY(i)>=top)continue
    const match=list.find(b=>p.getX(i+3)===Math.fround(b.x0)&&p.getZ(i+3)===Math.fround(b.z0)&&
      p.getX(i+2)===Math.fround(b.x1)&&p.getZ(i+2)===Math.fround(b.z1))
    if(!match)continue
    parts??=new T.BufferAttribute(new Uint8Array(4*p.count),4)
    // Interpolate one unit along each bay. Shorten the trail above the
    // next opening if necessary, so it fades before reaching the seam.
    const drop=Math.min(255,Math.round(64*Math.max(1.8,top-p.getY(i))))
    for(let k=0;k<4;k++)parts.setXYZW(i+k,k===1||k===2?match.n:0,k<2?drop:0,match.spacing,match.half)
  }
  if(parts)g.setAttribute('sillUnits',parts)
  return !!parts
}

// Each component measures the distance to one edge of a stone face.
// Decode once. The mesh and its charts remain exactly as baked.
function roundCorners(material,g,site){
  const packed=site.arrises
  if(!packed||packed.count!==g.attributes.position.count)return
  const coded=atob(packed.data),bytes=new Uint8Array(coded.length)
  for(let i=0;i<coded.length;i++)bytes[i]=coded.charCodeAt(i)
  const raw=gunzipSync(bytes)
  if(raw.byteLength!==packed.count*8)throw Error('Invalid masonry edge map')
  g.setAttribute('edgeUnits',new T.BufferAttribute(new Uint16Array(raw.buffer,raw.byteOffset,4*packed.count),4))
  const prior=material.onBeforeCompile,key=material.customProgramCacheKey()
  const sills=sillRows(site,g)
  material.defaultAttributeValues={...material.defaultAttributeValues,edgeUnits:[65535,65535,65535,65535],sillUnits:[0,0,0,0]}
  material.customProgramCacheKey=()=>key+'-edge-light-'+sills
  material.onBeforeCompile=function(shader,renderer){
    prior.call(this,shader,renderer)
    shader.vertexShader='attribute vec4 edgeUnits; varying vec4 cornerMetres;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\ncornerMetres=edgeUnits/512.;')
    shader.fragmentShader='varying vec4 cornerMetres;\n'+shader.fragmentShader
      .replace('#include <emissivemap_fragment>',`
        // Use the true distance to an exposed edge as a shallow bevel.
        // Face-space gradients keep the highlights on that edge at any
        // camera angle. Do not sharpen a subpixel edge in the distance.
        vec2 nearestPair=min(cornerMetres.xy,cornerMetres.zw);
        float ridge=min(nearestPair.x,nearestPair.y);
        float width=.037+.036*flake;
        float cover=1.-smoothstep(.004,width,ridge);
        float visible=1.-smoothstep(.018,.068,fwidth(ridge));
        vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
        vec3 grad=cross(dy,nonPerturbedNormal)*dFdx(ridge)+cross(nonPerturbedNormal,dx)*dFdy(ridge);
        float bend=cover*visible*.79;
        normal=normalize(normal-bend*grad*inversesqrt(max(1.e-22,dot(grad,grad))));
        diffuseColor.rgb*=1.+.25*bend;
        #include <emissivemap_fragment>
      `)
    if(sills){
      shader.vertexShader='attribute vec4 sillUnits; varying vec4 sill;\n'+shader.vertexShader
        .replace('#include <begin_vertex>','#include <begin_vertex>\nsill=sillUnits*vec4(1.,1./64.,1./32.,1./256.);')
      shader.fragmentShader='varying vec4 sill;\n'+shader.fragmentShader.replace('float damp=max(bleed,.28*base);',`
        float damp=max(bleed,.28*base);
        if(sill.w>0.){
          float across=abs(fract(sill.x)-.5)*sill.z;
          float down=max(0.,sill.y-.115);
          float inside=1.-smoothstep(.37*sill.z,.49*sill.z,across);
          float shadow=(1.-smoothstep(.01,.21,down))*(1.-smoothstep(-.04,.05,across-sill.w));
          float track=abs(across-.83*sill.w+.16*(runnel-.34)+.046*(rough-.34));
          float trail=(1.-smoothstep(.02,.16+.06*down,track))*(1.-smoothstep(.08,1.65,down));
          damp=max(damp,inside*trail*(.37+.63*cut));
          diffuseColor.rgb*=1.-.38*inside*shadow;
        }
      `)
    }
  }
}

// Dolwyddelan's straight end walls continue into coursed gables. The
// eaves drain along the side walls only. Don't end the weathering at
// the horizontal join where a triangular stone gable starts.
function gableEnds(site,g,weather){
  const {position:p,normal:n}=g.attributes,I=g.index.array
  for(const [x,y,w,,z,,degrees=0] of site.roofs){
    const angle=degrees*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle)
    for(let j=0;j<I.length;){
      const i=I[j]
      do{j+=3}while(j<I.length&&I[j]===i)
      if(I[j-1]!==i+3||p.getY(i+2)!==Math.fround(z)||weather[2*(i+2)]!==0)continue
      // chamber() sets each end .47 m beyond the roof frame.
      const u=(p.getX(i)-x)*c-(p.getZ(i)+y)*s
      if(Math.abs(Math.abs(u)-w/2-.47)>.001||Math.abs(n.getX(i)*c-n.getZ(i)*s)<.99999)continue
      for(let k=i;k<i+4;k++)weather[2*k]=10
    }
  }
}

export function stonework(site,model,tex,lite=false){
  const done=new Set()
  for(const {geometry:g,material:m} of model){
    if(m.surfaceId===0){
      const {weather}=coursing(site,g,m.scaleM)
      archCourses(site,g,m.scaleM,weather)
      if(site.id==='dolwyddelan')gableEnds(site,g,weather)
      g.setAttribute('exposureM',new T.BufferAttribute(weather,2))
      if(!done.has(m)){
        masonry(m)
        if(!lite)roundCorners(m,g,site)
      }
    }
    if(!lite&&!done.has(m)&&(m.surfaceId===12||m.surfaceId===13)&&m.map&&m.map===m.bumpMap)dressings(m)
    if(m.surfaceId===21&&!done.has(m))gravel(m,tex)
    done.add(m)
  }
}
