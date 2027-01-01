import {gunzipSync} from 'three/addons/libs/fflate.module.js'
import * as T from 'three'
import {coursing} from './coursing.mjs'
import {archCourses} from './arch-courses.mjs'
import {profile,storeys,lightsFor} from './tower.mjs'

// Reuse Ogmore's scan and its parallax correction. Weather each wall from
// its own coping and foot, then carry one blend through relief, colour and
// tangent normals so a recessed joint never cuts across a different stone.
function masonry(m,paths,lite){
  const prior=m.onBeforeCompile,key=m.customProgramCacheKey()
  // Barely any of q spans Denbigh's gatehouse fronts. Recover broad
  // colour from the grain field and rain trails from the runnels.
  // Reuse the original compensation on the lightweight path.
  const broad=lite?'.342+.23*(salt-.56)': 'clamp(.342+.69*(salt-.56)+.83*(grain.g-.342),0.,1.)'
  const trails=lite?'.342+.14*(salt-.56)+.24*(rough-.342)':
    'clamp(.342+.31*(salt-.56)+.63*(runnel-.342)+.18*(rough-.342),0.,1.)'
  m.customProgramCacheKey=()=>key+(paths?'-walks':'-courses')+(lite?'-lite':'')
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
        float grainMip=textureSize(grainMap,0).x>1024?6.:5.;
        float courseHeight=2.98*vMapUv.y;
        vec2 sweep=vec2(.058*P.x+.026*P.z-.021*courseHeight,.054*P.z-.022*P.x+.071*courseHeight);
        vec2 grain=textureLod(grainMap,sweep,grainMip).rg;
        stain=mix(${broad},stain,.12+.88*keep.y);
        float runnel=texture2D(grainMap,vec2(p.x*.29+stain*.082,q.y*.037)).g;
        run=mix(${trails},run,keep.y);
        salt=mix(.56+.77*(stain-.342),salt,keep.x);
        rough=mix(.342+.44*(run-.342),rough,keep.x);
        float edge=masonryHeight.x;
        float spreading=textureLod(grainMap,vec2(.041*P.x-.054*P.z+.42,p.y*.048),grainMip).g;
        base=1.-smoothstep(-.67,1.84,masonryHeight.y+2.37*(stain-.31)+.61*(rough-.31)-.96*(run-.34));
      `)
      // Shift entire runs gently with the course height, even where it
      // turns over a vault.
      // At the last tower facet both U coordinates still differ from the
      // first by exactly the original integer number of repeats.
      .replace('float areaMix=smoothstep(.199,.292,salt*.79+.22*rough);','')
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
        // Water darkens porous pointing first. The same parallax-shifted
        // joint controls the break in the highlight on the harder stone.
        float soak=pointing*max(damp,base)*surfaceDetail*(1.-wash);
        vec3 mineral=mix(vec3(.62,.74,.87),vec3(1.19,1.12,1.06),dry);
        diffuseColor.rgb*=mineral*mix(vec3(1.),vec3(.63,.69,.71),damp);
        float crust=smoothstep(.41,.62,.67*spreading+.25*salt+.41*stain);
        diffuseColor.rgb*=1.+vec3(.093,.106,.13)*crust*(1.-.53*seam);
        // On the face, pale mortar catches less light than projecting
        // rubble. Preserve the lime skin over both where it survives.
        diffuseColor.rgb*=mix(.88,1.09,smoothstep(.08,.31,laid.g));
        diffuseColor.rgb*=1.+vec3(.32,.16,-.09)*iron*(1.-pointing)*(1.-wash);
        diffuseColor.rgb*=1.-(.12+.19*seam)*pointing*(1.-wash)-.13*soak;
        diffuseColor.rgb*=1.+(.12*(flake-.5)-.13*seam)*(1.-wash);
        diffuseColor.rgb*=mix(vec3(.83,.99,1.18),vec3(1.),.42+.57*flake);
        float nearStone=1.-smoothstep(13.,42.,length(vViewPosition));
        float cavities=.88*(ledge.g-.86)+.18*(flake-.5);
        diffuseColor.rgb*=1.+clamp(cavities,-.25,.17)*nearStone*(1.-wash);
        #include <color_fragment>
      `)
      .replace('#include <metalnessmap_fragment>',`
        roughnessFactor=clamp(roughnessFactor-.15*damp+.12*pointing*surfaceDetail-.12*soak,.51,.98);
        #include <metalnessmap_fragment>
      `)
    if(!lite)shader.fragmentShader=shader.fragmentShader
      // Keep the pale pointing distinct from the stone, but retain
      // shade in the deepest gaps. Apply it beneath the lichen layer.
      .replace('float cavities=',`float jointDetail=surfaceDetail*(1.-wash)*(1.-smoothstep(.35,.89,abs(wallAxis.y)));
        float recess=pointing*(1.-smoothstep(.38,.70,ledge.r));
        diffuseColor.rgb*=1.+jointDetail*(.24*pointing-.069-.15*recess*seam);
        float cavities=`)
      // Steepen the scanned slopes at the margins and inside the bed.
      // Both texture offsets already agree with the parallax correction.
      .replace('mapN.xy *= normalScale',`mapN.xy*=1.+.55*jointDetail*max(recess,4.*pointing*(1.-pointing));
        mapN.xy *= normalScale`)
    if(paths)shader.fragmentShader=paving(shader.fragmentShader)
  }
}

// Some flights are individual stone solids. Recognise a tread only if
// the next or previous block shares its width, direction and pitch.
// Keep isolated shelves, side walls and timber clear of foot traffic.
function stairTops(solids){
  const slabs=[],landings=[],levels=new Map()
  for(const [poly,,top,mat='stone'] of solids||[]){
    if(mat!=='stone'||poly.length!==4)continue
    const [a,b,c,d]=poly,x=(a[0]+c[0])/2,z=-(a[1]+c[1])/2
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]),r=Math.hypot(d[0]-a[0],d[1]-a[1])
    const width=Math.max(l,r),run=Math.min(l,r),across=l>r?b:d
    if(run<.17||run>2||width<.8)continue
    const dx=(across[0]-a[0])/width,dz=(a[1]-across[1])/width
    if(Math.abs((c[0]-a[0])*dx+(a[1]-c[1])*dz-width)>.001||
       Math.abs(b[0]+d[0]-2*x)>.001||Math.abs(b[1]+d[1]+2*z)>.001)continue
    const group=run<=.5?slabs:landings
    group.push({poly,x,z,dx,dz,width,run,top})
  }
  function touches(s,t){
    const x=t.x-s.x,z=t.z-s.z
    return Math.abs(s.width-t.width)<.02&&Math.abs(s.dx*t.dx+s.dz*t.dz)>.999&&
      Math.abs(x*s.dx+z*s.dz)<.02&&Math.abs(Math.hypot(x,z)-(s.run+t.run)/2)<.02
  }
  for(const s of slabs){
    const adjacent=slabs.some(t=>{
      const rise=Math.abs(s.top-t.top)
      return rise>.125&&rise<.23&&Math.abs(s.run-t.run)<.02&&touches(s,t)
    })
    if(!adjacent)continue
    const top=Math.fround(s.top)
    if(!levels.has(top))levels.set(top,[])
    levels.get(top).push(s)
  }
  // Continue across a flush landing of the same width and orientation.
  for(const s of landings){
    const row=levels.get(Math.fround(s.top))
    if(row?.some(t=>t.run<=.5&&touches(s,t)))row.push(s)
  }
  return levels
}

// These walking surfaces have no coping above them. On these faces only,
// store the distance across the clear walk in the unused runoff channel.
// The walk (256) and stairs (272) are above any possible runoff distance.
function walks(site,g,weather){
  const {position:p,normal:n}=g.attributes,I=g.index.array,levels=new Map()
  for(const [x,y,u,v,h,d,z=0] of site.walls||[]){
    // In fabric.js the parapet runs to .27 + .28 from the front
    // and the low curb, when present, takes .09 + .115 at the back.
    const back=d>1.45?.205:0,gap=d-.55-back
    if(gap<.8||h<2.5)continue
    const top=Math.fround(z+h)
    if(!levels.has(top))levels.set(top,[])
    levels.get(top).push({x:x+u,z:-y-v,len:Math.hypot(u-x,v-y)+.12,d,
      outer:255-1.1/gap,inner:257+2*back/gap})
  }
  const bridge=site.id==='harlech',stairs=stairTops(site.solids)
  if(!levels.size&&!bridge&&!stairs.size)return false
  let found=false
  for(let j=0;j<I.length;){
    const i=I[j]
    do{j+=3}while(j<I.length&&I[j]===i)
    if(n.getY(i)<.99999)continue
    const top=p.getY(i),last=I[j-1]
    if(bridge&&top===0&&last===i+2){
      // Harlech's two stone piers and the short arch between the
      // movable decks. Carry the same centre line over all six triangles.
      let onBridge=true
      for(let k=i;k<=last;k++)if(p.getX(k)<39.39||p.getX(k)>53.71||Math.abs(p.getZ(k))>3.21)onBridge=false
      if(!onBridge)continue
      for(let k=i;k<=last;k++)weather[2*k]=256+p.getZ(k)/1.65
    }else if(last===i+2&&stairs.has(top)){
      const tread=stairs.get(top).find(s=>{
        for(let k=i;k<=last;k++)if(!s.poly.some(([x,y])=>
          Math.fround(x)===p.getX(k)&&Math.fround(-y)===p.getZ(k)))return false
        return true
      })
      if(!tread)continue
      const {x,z,dx,dz,width}=tread
      for(let k=i;k<=last;k++)weather[2*k]=272+2*((p.getX(k)-x)*dx+(p.getZ(k)-z)*dz)/width
    }else{
      const list=levels.get(top)
      if(!list||last!==i+3)continue
      const x=p.getX(i),z=p.getZ(i),len=Math.hypot(p.getX(i+1)-x,p.getZ(i+1)-z)
      const width=Math.hypot(p.getX(last)-x,p.getZ(last)-z)
      const wall=list.find(w=>Math.abs(w.x-x-p.getX(i+2))<.001&&
        Math.abs(w.z-z-p.getZ(i+2))<.001&&Math.abs(w.len-len)<.001&&Math.abs(w.d-width)<.001)
      if(!wall)continue
      for(let k=i;k<=last;k++)weather[2*k]=k<i+2?wall.outer:wall.inner
    }
    found=true
  }
  return found
}

function paving(source){
  return source
    .replace('vec3 leftBed=',`
      float path=cap*step(240.,masonryHeight.x);
      float stairs=step(264.,masonryHeight.x);
      float shoulder=abs(masonryHeight.x-256.-16.*stairs)+.34*(stain-.342)+.21*(rough-.342);
      float tread=path*(1.-smoothstep(.07,.97,shoulder));
      // Rescale the shift as well as its underlying stone to preserve
      // the bound on the UV gradient on the larger paving stones.
      vec2 walkScale=mix(vec2(1.),vec2(.74,.62),path);
      stoneUV*=walkScale;
      patched*=walkScale;
      vec3 leftBed=
    `)
    .replace('vec2 offset=ray*', 'ray*=walkScale*(1.-.1*path-.30*tread); vec2 offset=ray*')
    .replace('wash*=washStrength', 'wash*=(1.-path)*washStrength')
    .replace('#include <color_fragment>',`
      if(path>0.){
        // Larger, flatter stones underfoot. Fine grit collects in the
        // recesses. The centre wears smooth while the edges stay damp.
        vec3 worn=diffuse*mix(laid,vec3(.167,.166,.157),.38);
        worn*=1.+vec3(.24,.095,-.08)*iron*(1.-pointing);
        worn*=1.+.63*(rough-.342)+.44*(stain-.342)+.34*(salt-.56);
        worn*=.66+.31*ledge.g+.15*flake;
        worn*=1.-.21*pointing*(1.-.58*flake);
        worn*=mix(vec3(.66,.78,.76),vec3(1.06,1.17,1.27),tread);
        worn*=1.+stairs*(.075+.29*tread);
        diffuseColor.rgb=mix(diffuseColor.rgb,worn,.71);
      }
      #include <color_fragment>
    `)
    .replace('normalScale*(1.-.61*wash)', 'normalScale*(1.-.61*wash)*(1.-.16*path-.28*tread)')
    .replace('#include <metalnessmap_fragment>',`
       roughnessFactor=max(.53,roughnessFactor-.13*tread);
       #include <metalnessmap_fragment>
    `)
}

// Denbigh's gate is rotated by 30° in scene.mjs. The plaster scan
// reads darker than the rubble, reversing the scene's pale inlays.
// Hemp, pp. 91–92, records chequerwork above the three panels. Keep
// the lower treatment quieter. Only recolour the outward squares.
function chequerwork(g,scale){
  const {position:p,normal:n,uv,color}=g.attributes,I=g.index?.array
  if(!I||!scale||!color)return
  for(let j=0;j<I.length;){
    const i=I[j]
    do{j+=3}while(j<I.length&&I[j]===i)
    if(I[j-1]!==i+3||n.getX(i)*.5-n.getZ(i)*Math.sqrt(.75)<.99999)continue
    const w=Math.hypot(p.getX(i+1)-p.getX(i),p.getZ(i+1)-p.getZ(i))
    const h=p.getY(i+3)-p.getY(i)
    const upper=Math.abs(w-.538)<.001&&Math.abs(h-.534)<.001
    if(!upper&&(Math.abs(w-.53)>.001||Math.abs(h-.53)>.001))continue
    // Phase the grain along the wall. Preserve the variation between
    // adjacent pieces, using the existing .92 to 1 face tones.
    const offset=(n.getZ(i)*p.getX(i)-n.getX(i)*p.getZ(i))/scale-uv.getX(i)
    for(let k=i;k<i+4;k++){
      const v=.96+2.25*(color.getX(k)-.96)
      uv.setX(k,uv.getX(k)+offset)
      if(upper)color.setXYZ(k,1.63*v,1.76*v,2.32*v)
      else color.setXYZ(k,1.30*v,1.44*v,1.75*v)
    }
  }
}

// Bere's staircase copings, well rim, bucket and exposed rock all share
// one material. Match only the little rectangular slabs over the cheeks.
// Two signed distances (2 mm units) recover the edges of each face,
// including those split into two triangles at the top and bottom.
function stairCaps(site,g,m){
  // Half of the .435 × .346 × .10 m block, in 2 mm units, rounded
  // to the nearest integer, gives extents of 109, 87 and 25.
  const levels=new Map()
  for(const [poly,lo,hi,kind] of site.solids||[]){
    if(kind!=='rock'||poly.length!==4||Math.abs(hi-lo-.10)>.001)continue
    const [[x,y],[u,v],,[a,b]]=poly
    const w=Math.hypot(u-x,v-y),d=Math.hypot(a-x,b-y)
    if(Math.abs(w-.435)>.001||Math.abs(d-.346)>.001)continue
    for(const height of [lo,hi]){
      const key=Math.fround(height)
      if(!levels.has(key))levels.set(key,[])
      for(const [j,[px,py]] of poly.entries())levels.get(key).push({
        x:Math.fround(px),z:Math.fround(-py),dx:(u-x)/w,dz:(y-v)/w,
        along:j===1||j===2?109:-109,
        across:j<2?-87:87,height:height===lo?-25:25})
    }
  }
  if(!levels.size)return
  const {position:p,normal:n}=g.attributes
  const edges=new T.BufferAttribute(new Int8Array(2*p.count),2)
  for(let i=0;i<p.count;i++){
    const corner=levels.get(p.getY(i))?.find(c=>p.getX(i)===c.x&&p.getZ(i)===c.z)
    if(!corner)continue
    const {along,across,height,dx,dz}=corner
    if(Math.abs(n.getY(i))>.999)edges.setXY(i,along,across)
    else edges.setXY(i,Math.abs(n.getX(i)*dx+n.getZ(i)*dz)>.5?across:along,height)
  }
  g.setAttribute('capUnits',edges)
  const prior=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.defaultAttributeValues={...m.defaultAttributeValues,capUnits:[0,0]}
  m.customProgramCacheKey=()=>key+'-coping'
  m.onBeforeCompile=function(s,r){
    prior.call(this,s,r)
    s.vertexShader='attribute vec2 capUnits; varying vec4 coping;\n'+s.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\ncoping=.002*vec4(capUnits,abs(capUnits));')
    s.fragmentShader='varying vec4 coping;\n'+s.fragmentShader
      .replace('#include <emissivemap_fragment>',`
        vec2 inside=coping.zw-abs(coping.xy);
        float ridge=min(inside.x,inside.y);
        float lightness=dot(diffuseColor.rgb,vec3(.27,.61,.12));
        float cover=(1.-smoothstep(.002,.012+.043*lightness,ridge))*(1.-smoothstep(.004,.023,fwidth(ridge)));
        vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
        vec3 grad=cross(dy,nonPerturbedNormal)*dFdx(ridge)+cross(nonPerturbedNormal,dx)*dFdy(ridge);
        if(coping.z>.01){
          vec3 cut=vec3(1.09,1.06,.78)*lightness;
          diffuseColor.rgb=mix(diffuseColor.rgb,cut,.71)*(.98+.41*cover);
          vec3 plane=mix(nonPerturbedNormal,normal,.79);
          normal=normalize(plane-.68*cover*grad*inversesqrt(max(1.e-22,dot(grad,grad))));
          roughnessFactor-=.094*cover;
        }
        #include <emissivemap_fragment>
      `)
  }
}

// Turn the grain across the long drainage courses in fabric.js. Running
// straight along the scan repeats the same fissure every 1.7 or 1.36 m.
// Fold the top and underside from the front edge to keep the grain joined.
function turnBands(g,m){
  const {position:p,normal:n,uv}=g.attributes,I=g.index?.array
  if(!I||!m.scaleM)return
  const [rise,depth]=m.surfaceId===12?[.113,.21]:[.174,.18]
  // Width and height of the dressed ends in fabric.js parapet().
  const ends=m.surfaceId===12?[[.586,.78],[.607,.076]]:[[.682,.144]]
  const c=Math.cos(.377),s=Math.sin(.377)
  for(let j=0;j<I.length;){
    const i=I[j]
    do{j+=3}while(j<I.length&&I[j]===i)
    if(I[j-1]!==i+3)continue
    const face=n.getY(i),flat=Math.abs(face)>.999
    const span=uv.getX(i+1)-uv.getX(i)
    if(span<2){
      if(Math.abs(face)>.00001)continue
      const width=span*m.scaleM,height=p.getY(i+3)-p.getY(i)
      if(!ends.some(([w,h])=>Math.abs(width-w)<.00005&&Math.abs(height-h)<.00001))continue
      // All the returns on a straight walk otherwise sample the same
      // strip. Advance about .62 of the scan per two-metre bay, leaving
      // the bed heights and the shared colour and bump scale unchanged.
      const phase=.31*(p.getX(i)*n.getX(i)+p.getZ(i)*n.getZ(i))
      for(let k=i;k<i+4;k++)uv.setX(k,uv.getX(k)+phase)
      continue
    }
    if(Math.abs((uv.getY(i+3)-uv.getY(i))*m.scaleM-(flat?depth:rise))>.0001)continue
    const hinge=flat?p.getY(i)/m.scaleM-uv.getY(face>0?i:i+3):0
    for(let k=i;k<i+4;k++){
      const u=uv.getX(k),v=uv.getY(k)+hinge
      uv.setXY(k,c*u-s*v,s*u+c*v)
    }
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
        // Pick out the pale ridges from the recesses in the
        // existing stone sample. Keep each jamb's authored base tone.
        float cutRidge=closeGrain*(smoothstep(.71,1.31,grainLight+.26*(bed.g-1.))-.5);
        diffuseColor.rgb*=1.+vec3(.11,.14,.18)*cutRidge;
      `)
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+.08*(1.-grainLight)-.24*cutRidge,.59,.97);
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
function roundCorners(material,g,site,paths){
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
        // Light abrasion on the walked part of each exposed step edge.
        diffuseColor.rgb*=1.+(.25${paths?'+.46*stairs*tread':''})*bend;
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

// The rings of Flint's donjon restart at different angles above and
// below its embrasures. Adjacent courses can share a whole rim without
// sharing its endpoints. The radii come from castles/flint/scene.mjs.
function flintDrum(g,scale){
  const {position:p,normal:n,uv,edgeUnits}=g.attributes,I=g.index.array
  if(!edgeUnits)return
  // Sectors span at most 6.52° beside the arrow slits. Reject long
  // diagonals and allow a sector to straddle atan2's cut at ±π.
  const turn=2*Math.PI,limit=7*Math.PI/180
  const angle=i=>Math.atan2(36-p.getZ(i),p.getX(i)-33)
  const shells=new Map(),rims=[]
  // Negative radii mark inward faces. Keep the opposing faces of the
  // stepped soffit, the gallery steps and the plinth separate.
  for(const r of [11.22,-9.19,-7.92,5.57,-3.7]){
    shells.set(Math.round(r*r),{r,repeats:Math.round(turn*r/scale),courses:[new Map(),new Map()]})
  }
  function shell(i){
    const d=(p.getX(i)-33)**2+(36-p.getZ(i))**2
    const s=shells.get(Math.round(d))
    if(s&&Math.abs(d-s.r*s.r)<.002)return s
  }
  for(let j=0;j<I.length;){
    const i=I[j]
    do{j+=3}while(j<I.length&&I[j]===i)
    const last=I[j-1],face=n.getY(i)===0
    if(last-i<2||last-i>3)continue
    if(face){
      if(last!==i+3||!shell(i)||p.getY(i)!==p.getY(i+1)||p.getY(i+2)<.1)continue
      if(p.getX(i)!==p.getX(i+3)||p.getZ(i)!==p.getZ(i+3)||
         p.getX(i+1)!==p.getX(i+2)||p.getZ(i+1)!==p.getZ(i+2))continue
    }else if(Math.abs(n.getY(i))!==1)continue
    for(let k=i;k<=last;k++){
      const a=k===last?i:k+1,y=p.getY(k),side=k-i,s=shell(k)
      if(!s||y!==p.getY(a)||s!==shell(a))continue
      const u=angle(k),v=angle(a)
      const end=v+turn*Math.round((u-v)/turn)
      // Winding reverses at the upper edge of a wall and on the
      // underside of a cap. Require the intended face of each shell.
      const sign=face?(side===0?1:-1):n.getY(i)
      if(Math.abs(end-u)>limit||(end-u)*sign*s.r<=0)continue
      const lo=Math.min(u,end),hi=Math.max(u,end)
      const upper=+(face?side===2:n.getY(i)>0)
      if(face){
        if(!side){
          uv.setX(i,s.repeats*u/turn);uv.setX(i+3,s.repeats*u/turn)
          uv.setX(i+1,s.repeats*end/turn);uv.setX(i+2,s.repeats*end/turn)
        }
        const row=s.courses[upper]
        if(!row.has(y))row.set(y,[])
        const list=row.get(y)
        list.push([lo,hi])
        if(lo<limit-Math.PI)list.push([lo+turn,hi+turn])
        if(hi>Math.PI-limit)list.push([lo-turn,hi-turn])
      }
      if(y>=.1&&edgeUnits.array[4*k+side]===0)rims.push({i,last,side,lo,hi,row:s.courses[1-upper],y})
    }
  }
  // Keep the bevel at an open slot, even if only part of it is exposed.
  for(const s of shells.values())for(const row of s.courses)for(const list of row.values())list.sort((a,b)=>a[0]-b[0])
  for(const f of rims){
    let covered=f.lo
    for(const [lo,hi] of f.row.get(f.y)||[]){
      if(lo>covered+.00001)break
      covered=Math.max(covered,hi)
      if(covered<f.hi-.00001)continue
      for(let i=f.i;i<=f.last;i++)edgeUnits.array[4*i+f.side]=65535
      break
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

// The shadow boxes on the curtain stand nearly five centimetres forward
// of the wall. Seat only those pockets against their own backing faces.
function wallSockets(site,g,m,tex){
  const starts=new Map(),p=g.attributes.position,I=g.index?.array
  const rock=tex['old_stone_wall-Diffuse']
  if(!I||!rock||m.map)return
  for(const [x,z,u,v,h,d,y=0] of site.walls||[]){
    if(h<=4)continue
    const l=Math.hypot(u-x,v-z),n=Math.round(l/3.45),dx=(u-x)/l,dz=(v-z)/l
    const mid=y+h-1.29,low=Math.fround(mid-.064)
    if(!starts.has(low))starts.set(low,new Map())
    for(const s of [1,-1])for(let i=0;i<n;i++){
      const a=l*(i+.5)/n-s*.0745,b=s*(d*.5+.0475)
      const X=Math.fround(x+a*dx+b*dz),Z=Math.fround(-z-a*dz+b*dx)
      starts.get(low).set(X+','+Z,{nx:s*dz,nz:s*dx,mid})
    }
  }
  let mouths
  for(let j=0;j+35<I.length;){
    const i=I[j],face=j
    do{j+=3}while(j<I.length&&I[j]===i)
    const box=starts.get(p.getY(i))?.get(p.getX(i)+','+p.getZ(i))
    if(!box||i+23>=p.count)continue
    const {nx,nz,mid}=box
    const normal=g.attributes.normal
    if(normal.getX(i)*nx+normal.getZ(i)*nz<.99999)continue
    // Check all six faces of the 149 × 128 mm box, including its depth.
    // The same material also carries window recesses and fittings.
    let count=0
    for(let k=0;k<24;k++){
      const t=face+6*(k>>2)
      if(!(k%4)&&(I[t]!==i+k||I[t+5]!==i+k+3))break
      const x=p.getX(i+k)-p.getX(i),z=p.getZ(i+k)-p.getZ(i)
      if(Math.abs(Math.abs(x*nz-z*nx-.0745)-.0745)>.00003||
        Math.abs(Math.abs(x*nx+z*nz+.0275)-.0275)>.00003||
        Math.abs(Math.abs(p.getY(i+k)-mid)-.064)>.00003)break
      count++
    }
    if(count!==24)continue
    mouths??=new T.BufferAttribute(new Uint8Array(2*p.count),2)
    // Leave the mouth 1.5 mm proud to keep the wall behind it.
    for(let k=i;k<i+24;k++){
      p.setX(k,p.getX(k)-.046*nx);p.setZ(k,p.getZ(k)-.046*nz)
    }
    for(let k=0;k<4;k++)mouths.setXY(i+k,k===1||k===2?2:1,k<2?1:2)
    j=face+36
  }
  if(!mouths)return
  g.setAttribute('socketUV',mouths)
  if(g.boundingBox)g.computeBoundingBox()
  if(g.boundingSphere)g.computeBoundingSphere()
  const prior=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.defaultAttributeValues={...m.defaultAttributeValues,socketUV:[0,0]}
  m.customProgramCacheKey=()=>key+'-socket'
  m.onBeforeCompile=function(shader,renderer){
    prior.call(this,shader,renderer)
    shader.uniforms.socketRock={value:rock}
    shader.vertexShader='attribute vec2 socketUV; varying vec4 aperture; varying vec2 bedUV;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      bedUV=uv;
      // The two slopes give the eye ray in the socket's own frame.
      vec3 upWall=viewMatrix[1].xyz;
      vec3 rightWall=cross(upWall,transformedNormal);
      vec3 eyeDir=-mvPosition.xyz;
      aperture=vec4(socketUV,vec2(dot(eyeDir,rightWall),dot(eyeDir,upWall))/max(.02,dot(eyeDir,transformedNormal)));
    `)
    shader.fragmentShader='varying vec4 aperture; varying vec2 bedUV; uniform sampler2D socketRock;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 pixels=fwidth(aperture.xy);
      if(aperture.x>.5){
        vec2 size=vec2(.0745,.064),local=(aperture.xy-1.5)*2.*size;
        vec2 side=size-abs(local);
        vec2 reach=(size+sign(aperture.zw)*local)/max(abs(aperture.zw),vec2(.001));
        // First side hit by the ray. The shaded return falls into the
        // hole with depth. Keep the broken lip fixed as the eye moves.
        float span=min(reach.x,reach.y);
        float rim=min(side.x,side.y);
        vec3 grit=texture2D(socketRock,bedUV*.92).rgb;
        vec3 rock=mix(vec3(dot(grit,vec3(.26,.62,.12))),grit,.16)*vec3(.92,.98,1.04);
        float chip=clamp(6.*(grit.g-.135),0.,1.);
        float lip=(1.-smoothstep(.001,.003+.013*chip,rim))*(.24+.23*chip);
        float edge=1.-smoothstep(.003,.091,span);
        float visible=1.-smoothstep(.14,.47,max(pixels.x,pixels.y));
        vec3 hole=mix(diffuseColor.rgb*vec3(.21,.27,.37),rock,max(lip,.49*edge*edge));
        diffuseColor.rgb=mix(diffuseColor.rgb,hole,visible);
      }
    `)
  }
}

// The ruin masks recognise straight boxes, including the buried end
// faces. Keep just the moved corners for that test, without duplicating
// the full position buffer or sending another attribute to the GPU.
const curtainPlans=new WeakMap()
export function authoredCorners(position){
  return curtainPlans.get(position)||position
}

// The low curtain runs are drawn as polylines. The small overlaps of
// the straight boxes leave deep fissures around the bends.
// Mitre only the exposed tips of consecutive spans in the display mesh.
// Keep the openings, original bake vertices and all chart indices intact.
function curtainCorners({walls=[]},g,id,height){
  // Offset from the wall face, overlap, bottom, top, depth and side in
  // fabric.js. Only the right side carries a parapet. Its separate coping
  // stones stop .004 m short at each end even after turning the corner.
  const runs=id===0?[[0,.06,-2.4,height],[.19,.045,-.26,.82,.25],[.01,.0225,height,height+.62,.56,true]]:
    id===12?[[.167,.061,.8035,.9165,.21]]:
    [[.145,.0575,height-.262,height-.088,.18],[.057,-.004,height+.5725,height+.6875,.654,true]]
  const p=g.attributes.position,lookup=new Map(),pairs=[]
  for(let i=1;i<walls.length;i++){
    const [a,b,x,z,h,d,y=0]=walls[i-1],[u,v,c,e,k,r,t=0]=walls[i]
    if(h!==height||k!==h||d!==r||y||t||x!==u||z!==v)continue
    const l=Math.hypot(x-a,z-b),q=Math.hypot(c-x,e-z)
    const dx=(x-a)/l,dz=(z-b)/l,ex=(c-x)/q,ez=(e-z)/q
    const dot=dx*ex+dz*ez,turn=dx*ez-dz*ex
    if(!(dot>.5&&l>1&&q>1))continue
    for(const [off,end,lo,hi,depth,right] of runs){
      if(right&&turn<0)continue
      for(const offset of depth?[off,off-depth]:[off]){
        // Each side needs radius * tan(turn/2) beyond the shared endpoint.
        const s=(d/2+offset)*Math.sign(turn),extra=s*turn/(1+dot)-Math.max(0,end)
        if(extra<=0)continue
        const tip=(fx,fz,sign)=>{
          const a=x+s*fz+sign*end*fx,b=z-s*fx+sign*end*fz,key=Math.fround(a)
          const point={x:key,z:Math.fround(-b),lo:Math.fround(lo),hi:Math.fround(hi),base:[],top:[],
            X:a+sign*extra*fx,Z:-b-sign*extra*fz}
          if(!lookup.has(key))lookup.set(key,[])
          lookup.get(key).push(point)
          return point
        }
        pairs.push([tip(dx,dz,1),tip(ex,ez,-1)])
      }
    }
  }
  for(let i=0;i<p.count;i++){
    const at=lookup.get(p.getX(i))
    if(at)for(const v of at)if(p.getZ(i)===v.z){
      if(p.getY(i)===v.lo)v.base.push(i)
      if(p.getY(i)===v.hi)v.top.push(i)
    }
  }
  const original=new Map()
  for(const pair of pairs){
    // Frame.box shares each corner between exactly three separate faces.
    if(!pair.every(v=>v.base.length===3&&v.top.length===3))continue
    for(const tip of pair)for(const i of [...tip.base,...tip.top]){
      original.set(i,tip)
      p.setX(i,tip.X);p.setZ(i,tip.Z)
    }
  }
  if(original.size)curtainPlans.set(p,{
    getX:i=>original.get(i)?.x??p.getX(i),
    getY:i=>p.getY(i),
    getZ:i=>original.get(i)?.z??p.getZ(i)
  })
  if(g.boundingBox)g.computeBoundingBox()
  if(g.boundingSphere)g.computeBoundingSphere()
}

export function stonework(site,model,tex,lite=false){
  const done=new Set()
  // Harlech's outer curtain, the proposed court at Kenfig and Dinefwr's
  // service enclosure only. Leave the higher inner defences alone.
  const curtain=!lite&&({harlech:4.8,kenfig:4.5,dinefwr:3.2})[site.id]
  for(const {geometry:g,material:m} of model){
    if(m.surfaceId===0){
      const {weather}=coursing(site,g,m.scaleM)
      archCourses(site,g,m.scaleM,weather)
      if(site.id==='dolwyddelan')gableEnds(site,g,weather)
      const paths=!lite&&walks(site,g,weather)
      g.setAttribute('exposureM',new T.BufferAttribute(weather,2))
      if(!done.has(m)){
        masonry(m,paths,lite)
        if(!lite)roundCorners(m,g,site,paths)
        if(!lite&&site.id==='flint')flintDrum(g,m.scaleM)
      }
    }
    if(!lite&&site.id==='denbigh'&&m.surfaceId===1)chequerwork(g,m.scaleM)
    if(!lite&&!done.has(m)&&(m.surfaceId===12||m.surfaceId===13)&&m.map&&m.map===m.bumpMap){
      turnBands(g,m)
      dressings(m)
    }
    if(!lite&&site.id==='castell-y-bere'&&m.surfaceId===20&&!done.has(m))stairCaps(site,g,m)
    if(m.surfaceId===21&&!done.has(m))gravel(m,tex)
    if(!lite&&m.surfaceId===8&&!done.has(m))wallSockets(site,g,m,tex)
    if(curtain&&[0,12,13].includes(m.surfaceId)&&!done.has(m))curtainCorners(site,g,m.surfaceId,curtain)
    done.add(m)
  }
}
