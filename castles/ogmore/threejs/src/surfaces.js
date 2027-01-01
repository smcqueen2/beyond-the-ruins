import * as T from 'three'
import {facingMaterial} from './facing.js'
import {chaworth} from './heraldry.js'
// Display-only UVs. The exported face order and lightmap coordinates stay fixed.
function orient(g,id,filterLaps){
 const {position:p,uv}=g.attributes,I=g.index.array
 const a=new T.Vector3(),u=a.clone(),v=u.clone(),d=u.clone()
 // The small slate step is only needed while its long edge is resolved.
 const steps=filterLaps&&id===2?new T.Int8BufferAttribute(p.count*4,4,true):null
 if(steps)g.setAttribute('slateLift',steps)
 let counter=0
 for(let i=0;i<I.length;){
  const first=I[i]
  do{i+=3}while(i<I.length&&I[i]===first)
  const last=I[i-1]
  if(last-first!==3)continue
  a.fromBufferAttribute(p,first)
  u.fromBufferAttribute(p,first+1).sub(a)
  v.fromBufferAttribute(p,last).sub(a)
  if(id===2){
   if(Math.abs(u.y)>.001||v.y<.085||u.length()<1.4)continue
   // roof() emits the upper surface and its 42 mm lip consecutively.
   // Their shared eave runs from A0 to A1. Ridge caps and other quads stay put.
   const c=last+1
   if(steps&&I[i]===c&&I[i+5]===c+3&&d.fromBufferAttribute(p,c+3).distanceToSquared(a)<1e-10){
    d.fromBufferAttribute(p,c).sub(a)
    if(Math.abs(d.length()-.042)<.0001){
     d.normalize().negate()
     for(let k=first;k<c+4;k++){
      // Signed displacement along the roof normal, in units of 28 mm.
      const lift=k<first+2||k>=c+2?1:k>=c?-.5:0
      steps.setXYZW(k,d.x,d.y,d.z,lift)
     }
    }
   }
   // One photographed row per overlapping strip, including alternate joints.
   const start=uv.getY(first),row=counter++%30
   const offset=.137*Math.floor(start/2.7)
   for(let j=first;j<=last;j++)
    uv.setXY(j,uv.getX(j)*.633+offset,(row+(j>first+1?.944:.023))/30)
   continue
  }
  let long=u,short=v
  if(v.lengthSq()>u.lengthSq()){long=v;short=u}
  if(short.length()<.001||short.length()>.56)continue
  const width=short.length()
  long.normalize();short.normalize()
  const board=(first*37%10)*.1+.05
  const along=(first%13)/13
  for(let j=first;j<=last;j++){
   d.fromBufferAttribute(p,j).sub(a)
   uv.setXY(j,board+(d.dot(short)/width-.5)*.071,along+d.dot(long)/3.76)
  }
 }
}
function timber(m){
 m.normalScale.setScalar(.41)
 m.customProgramCacheKey=()=> 'beams'
 m.onBeforeCompile=s=>{
  // Follow the long edge of each brace and avoid repeating rows of nail heads.
  s.fragmentShader='vec2 oakUV(vec2 p){return vec2(p.x,.455+.31*abs(fract(p.y)*2.-1.));}\n'+s.fragmentShader
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
   vec3 grainA=texture2D(map,oakUV(vMapUv)).rgb;
   vec3 grainB=texture2D(map,oakUV(vMapUv+vec2(.20,.213))).rgb;
   vec3 oak=mix(grainA,grainB,.28);
   float fibre=texture2D(map,oakUV(vMapUv*vec2(2.65,.43)+.317)).g;
   float silver=smoothstep(.18,.56,fibre+grainB.g*.48);
   oak=mix(oak,vec3(dot(oak,vec3(.32,.6,.08)))*vec3(1.16,1.13,1.05),.21+.47*silver);
   diffuseColor.rgb*=oak*(.93+.59*fibre)*vec3(1.05,1.06,1.07);
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   // Worn fibres catch a narrower highlight along the lighter streaks.
   roughnessFactor=clamp(roughnessFactor+.045-.14*silver-.07*(grainA.g-grainB.g),.5,.98);
  `).replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps
   .replaceAll('vNormalMapUv','oakUV(vNormalMapUv)')
   // The photographed length is mirrored. Reverse only its slope.
   .replace('mapN.xy *= normalScale;', 'mapN.y*=sign(fract(vNormalMapUv.y)-.5); mapN.xy *= normalScale;'))
 }
}
export const washStrength={value:1}
function wall(m,tex){
 m.normalScale.setScalar(1.09)
 m.customProgramCacheKey=()=> 'washedRubble'
 m.onBeforeCompile=s=>{
  s.uniforms.reliefMap={value:tex['relief-nor_gl']}
  s.uniforms.washStrength=washStrength
  s.uniforms.limeMap={value:tex['white_plaster_rough_01-Diffuse']}
  s.uniforms.grainMap={value:tex['rock_pitted_mossy-Diffuse']}
  s.vertexShader='varying vec3 masonryPoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nmasonryPoint=position;')
  s.fragmentShader='varying vec3 masonryPoint;uniform float washStrength;uniform sampler2D limeMap,grainMap,reliefMap;\n'+s.fragmentShader
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
   vec3 P=masonryPoint;
   vec2 p=vec2(.82*P.x+.59*P.z,P.y-.071*P.x+.098*P.z);
   vec2 q=vec2(.46*P.x-.88*P.z,P.y);
   float rough=texture2D(grainMap,p*.84).g;
   float stain=texture2D(grainMap,q*.079).g;
   float salt=texture2D(grainMap,p*vec2(.226,.104)+.48).r;
   float run=texture2D(grainMap,q*vec2(.41,.047)).g;
   float base=1.-smoothstep(7.4,10.46,P.y+2.6*(stain-.37)+.42*rough);
   float edge=min(abs(P.y-17.48),abs(P.y-13.37));
   float drip=(1.-smoothstep(.08,1.52,edge))*(.17+.76*run);
   // Soft-edged changes of coursing break up the repeated fieldstone scan.
   float areaMix=smoothstep(.199,.292,salt*.79+.22*rough);
   vec2 stoneUV=vMapUv,patched=stoneUV*vec2(1.071,.954)+vec2(.406,.173);
   vec3 relief=mix(texture2D(reliefMap,stoneUV).rgb,texture2D(reliefMap,patched).rgb,areaMix);
   // A 30 mm height range across a 2.98 m scan. Bound the tangent offset
   // at glancing angles and blend it away as the stone reaches its mip tail.
   vec3 N=normalize(vNormal)*(gl_FrontFacing?1.:-1.);
   vec3 sight=normalize(vViewPosition)*getTangentFrame(-vViewPosition,N,vMapUv);
   vec2 ray=(1.-smoothstep(7.,28.,length(vViewPosition)))*.0102*sight.xy/max(.43,abs(sight.z));
   vec2 offset=ray*(relief.r-.46);
   vec3 ledge=mix(texture2D(reliefMap,stoneUV+offset).rgb,texture2D(reliefMap,patched+offset).rgb,areaMix);
   offset=ray*(.45*relief.r+.55*ledge.r-.46);
   stoneUV+=offset; patched+=offset;
   vec3 wallA=texture2D(map,stoneUV).rgb;
   vec3 wallB=texture2D(map,patched).rgb;
   vec3 laid=mix(wallA,wallB,areaMix);
   laid=mix(laid,vec3(dot(laid,vec3(.29,.56,.15))),.46);
   float seam=1.-smoothstep(.27,.89,ledge.g);
   float flake=smoothstep(.36,.69,ledge.r);
   vec3 tint=mix(vec3(.80,.91,1.04),vec3(1.06,.986,.89),smoothstep(.16,.51,stain+.26*salt));
   laid*=tint*(.87+.24*flake+.26*(ledge.b-.5));
   vec3 plaster=texture2D(limeMap,q*.52).rgb;
   float wash=smoothstep(.16,.54,.39*rough+.42*stain+.37*salt-.08*run);
   wash*=washStrength*.39*smoothstep(8.1,13.2,P.y+stain*2.1);
   // Lime persists in recesses, exposing the proud face of each block.
   // Use the registered height field so the edges follow parallax too.
   float surfaceDetail=1.-smoothstep(.008,.036,length(fwidth(vMapUv)));
   wash*=1.+surfaceDetail*(.51*seam-.22*flake+.28*(plaster.g-.48));
   vec3 chalk=vec3(.495,.445,.365)*(.61+.69*plaster.g);
   vec3 lime=mix(laid*vec3(1.15,1.23,1.28),chalk,clamp(wash,0.,.67));
   diffuseColor.rgb*=lime*clamp(.59+.79*stain+.6*rough,.61,1.33);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.46,.53,.398),base);
   float streak=smoothstep(.17,.48,run+.18*salt)*(1.-smoothstep(.02,2.05,edge));
   diffuseColor.rgb*=1.-.33*drip-.17*streak;
   diffuseColor.rgb*=mix(.55,1.085,ledge.g)*(1.-.135*seam);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.61,.76,.44),base*smoothstep(.23,.53,rough+.27*stain));
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   float stoneWet=max(base,.84*streak);
   roughnessFactor=clamp(.84+.14*seam-.085*flake-.21*stoneWet+.12*rough,.44,.99);
   roughnessFactor=mix(roughnessFactor,.96,wash);
  `).replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps
   .replaceAll('texture2D( normalMap, vNormalMapUv )','mix(texture2D(normalMap,stoneUV),texture2D(normalMap,patched),areaMix)')
   .replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale*(1.-.61*wash);')+`
   // Give the underside of a projecting bed less sky, even on walls
   // facing away from the sun. Fade when the lip is subpixel.
   float lipSky=dot(normal-nonPerturbedNormal,viewMatrix[1].xyz);
   diffuseColor.rgb*=1.+surfaceDetail*(1.-wash)*clamp(.39*lipSky,-.21,.12);
  `)
 }
}
// Ogmore has a continuous photographed roof. The shared tours have
// their own per-slate courses, ridge and joint shader in wards/roofs.js.
export function surfaces(scene,tex,filterLaps=false){
 const done=new Set()
 groundDetail(scene,tex)
 scene.traverse(o=>{
  const m=o.material,id=m?.surfaceId
  if(id===undefined)return
  if(m.name==='Ogmore trial facing'){facingMaterial(o,tex,washStrength);return}
  // Blend adjacent normals on worn corners while retaining broad stone faces.
  if(m.name==='Ewenny stones'){
   // The river material owns both the wet edge and the dry tread.
   const {position,normal}=o.geometry.attributes,groups=new Map()
   for(let i=0;i<position.count;i++){
    const key=[position.getX(i),position.getY(i),position.getZ(i)].join('/')
    if(!groups.has(key))groups.set(key,[])
    groups.get(key).push(i)
   }
   for(let list of groups.values()){
    const avg=new T.Vector3(),n=new T.Vector3()
    for(const i of list)avg.add(n.fromBufferAttribute(normal,i))
    avg.normalize()
    for(const i of list){
     n.fromBufferAttribute(normal,i).lerp(avg,.76).normalize()
     normal.setXYZ(i,n.x,n.y,n.z)
    }
   }
  }
  if(id===10 && o.userData.option==='flags'){
   // The market canopy shares the wool, so isolate the heraldic cloth.
   const flag=o.material=m.clone()
   flag.name='Chaworth banner';flag.color.setHex(0xffffff)
   flag.map=chaworth();flag.roughness=.94
   flag.emissiveMap=flag.map;flag.emissive.setScalar(.085)
   return
  }
  if([9,10].includes(id) && o.userData.option==='yard'){
   // Muted flax on the trestles and canopy. Keep the heraldic cloth independent.
   o.material=m.clone()
   o.material.color.setHex(id===10?0xf7ebd0:0xb83224)
   o.material.emissive.setHex(id===10?0x493623:0x290905)
   o.material.customProgramCacheKey=()=> 'canopy'
   o.material.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     vec3 at=cameraPosition-vViewPosition*mat3(viewMatrix);
     vec2 cloth=vec2(at.x+at.z*.21,at.y*.6-at.z);
     vec2 weave=cloth*vec2(556.,690.);
     float warp=sin(weave.x)*sin(weave.y);
     float fold=sin(23.*cloth.x+.6*sin(5.*cloth.y)+.67*sin(16.*cloth.x));
     float thread=1.-smoothstep(1.,3.15,length(fwidth(weave)));
     diffuseColor.rgb*=1.+thread*.22*warp+.07*fold;
     diffuseColor.rgb*=.84+.49*texture2D(map,cloth*vec2(1.36,.39)).r;
    `)
   }
   o.material.map=tex['white_plaster_rough_01-Diffuse']
   o.material.roughness=.97
   o.material.surfaceId=id
   return
  }
  if([2,3,4,16].includes(id))orient(o.geometry,id,filterLaps)
  if(done.has(m))return
  done.add(m)
  if(id===0)wall(m,tex)
  if(id===2){
   m.normalScale.setScalar(.87);m.color.setHex(0xabbcd0)
   m.customProgramCacheKey=()=>filterLaps?'slate-laps':'slates'
   m.onBeforeCompile=s=>{
    // A course runs ~260 mm up the slope. Its thin lip needs more
    // room than the photographed joints. Blend from the scan to full
    // relief across roughly 3–27 px per course at 720p, so the undersides
    // don't form solid black rules between the slates at eye level.
    if(filterLaps)s.vertexShader='attribute vec4 slateLift; varying float courseFade;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     vec3 toEye=cameraPosition-position;
     float span=.13*projectionMatrix[1][1]*abs(dot(toEye,slateLift.xyz))/max(dot(toEye,toEye),.01);
     courseFade=(1.-smoothstep(.004,.038,span))*min(1.,dot(slateLift.xyz,slateLift.xyz));
     transformed-=slateLift.xyz*(.028*slateLift.w-.011)*courseFade*.91;
    `)
    s.uniforms.patina={value:tex['rock_pitted_mossy-Diffuse']}
    s.fragmentShader=(filterLaps?'varying float courseFade; ':'')+'uniform sampler2D patina;\n'+s.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     vec3 point=cameraPosition-vViewPosition*mat3(viewMatrix);
     float grain=texture2D(patina,point.xz*.89).g;
     float patinaLevel=texture2D(patina,point.xz*.146).r;
     ${filterLaps?`
     float phase=vMapUv.y*30.;
     float edge=fract(phase);
     float blur=courseFade*smoothstep(.14,.46,fwidth(phase));
     float wet=1.-smoothstep(.23,.58,.67*patinaLevel+.44*grain+.055*mix(edge,.5,blur));`:`
     float edge=fract(vMapUv.y*30.);
     float wet=1.-smoothstep(.23,.58,.67*patinaLevel+.44*grain+.055*edge);`}
     float lichen=smoothstep(.80,.98,.61*patinaLevel+.73*grain)*smoothstep(.38,.69,grain);
     diffuseColor.rgb*=mix(vec3(.91,.98,1.075),vec3(.54,.63,.74),wet);
     ${filterLaps?`
     float lap=.52+.48*smoothstep(.02,.23,min(edge,1.-edge));
     diffuseColor.rgb*=mix(.74+.26*smoothstep(.0,.115,edge),.92*mix(lap,.885,blur),courseFade);`:'diffuseColor.rgb*=.74+.26*smoothstep(.0,.115,edge);'}
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.152,.087),lichen*.23);
    `).replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     roughnessFactor=.78-.43*wet+.17*lichen;`)
   }
  }
  if([3,4,16].includes(id))timber(m)
  if(id===7){m.color.setHex(0xf0f1ef);m.bumpMap=m.map;m.bumpScale=.008}
  if(id===1)m.color.setHex(0xe6e5df)
  if(id===21&&m.map){
   m.roughness=.57
   m.bumpMap=m.map;m.bumpScale=.002
   m.customProgramCacheKey=()=> 'earthenware'
   m.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     float kiln=(cameraPosition-vViewPosition*mat3(viewMatrix)).y;
     diffuseColor.rgb*=vec3(1.23,1.09,.95)*(1.+.083*sin(kiln*349.));
    `)
   }
  }
 })
}

// Preserve the surveyed terrain, UVs and bank light field. Blend a second
// orientation into the path and expose gravel on steep cuts in the turf.
function groundDetail(scene,images){
 const m=scene.children.find(o=>o.material?.map===images['leafy_grass-Diffuse'])?.material
 if(!m)return
 const prior=m.onBeforeCompile
 m.customProgramCacheKey=()=> 'ground-detail'
 m.onBeforeCompile=(s,r)=>{
  prior.call(m,s,r)
  s.fragmentShader=s.fragmentShader.replace('vec3 earth=mix(grass,soil,blend)',`
   float slope=1.-abs((normalize(vNormal)*mat3(viewMatrix)).y);
   float scuff=smoothstep(.092,.32,slope+.09*(tuft-.33));
   vec2 scatter=mat2(.61,-.79,.79,.61)*p;
   vec3 grit=texture2D(road,scatter*.56).rgb;
   float localCover=texture2D(map,scatter*vec2(.33,.24)).r;
   float closeUp=1.-smoothstep(15.,59.,length(vViewPosition));
   soil=mix(soil,grit*vec3(.91,.82,.73),closeUp*(.19+.34*tuft));
   soil*=.82+.42*smoothstep(.11,.37,localCover+.37*broken);
   grass*=mix(vec3(.68,.74,.82),vec3(1.17,1.08,.86),smoothstep(.06,.39,localCover+.22*tuft));
   blend=max(blend,scuff*smoothstep(.15,.54,.69*broken+localCover+.12*tuft)*.86);
   // Salt spray and bare soil collect in pockets below the turf. The
   // bank channels are numeric data. Keep the actual wet line unchanged.
   float shelter=1.-relief;
   float patchiness=smoothstep(.16,.45,localCover+.31*broken+.23*shelter);
   grass*=mix(vec3(.87,.92,.91),vec3(1.12,1.045,.86),patchiness);
   float worn=closeUp*patchiness*smoothstep(.09,.37,slope+.13*shelter);
   vec2 landing=p-vec2(-15.46,-17.78);
   float alongBridge=dot(landing,vec2(.755,.656));
   float side=abs(dot(landing,vec2(-.656,.755)));
   float toe=smoothstep(-3.9,-1.1,alongBridge)*(1.-smoothstep(.04,.65,alongBridge));
   float path=1.-smoothstep(.86,1.43+.38*broken,side);
   blend=max(blend,max(.66*worn,toe*path));
   soil*=1.-.18*toe*path*(.52+localCover)-.09*(1.-damp);
   vec3 earth=mix(grass,soil,blend)`)
 }
}
