import * as T from 'three'
import {tex} from './model.js'

// Shared by the household and the two standalone gate attendants.
// Only a rehearsal needs the sword cuts or a dependency on drill motion.
export {tex}
export const steelLight={value:0}

// The shared cast arrives already fitted. Legacy actors may share a
// source head with the entire garrison. Keep their fits private too.
export function skin(face,helmet,look){
 if(look?.fitPortrait&&!face.geometry.hasAttribute('cornea')){
  face.geometry=face.geometry.clone()
  look.refine(face)
  look.fitPortrait(face)
 }
 const geometry=face.geometry
 if(!geometry.hasAttribute('cornea')){
  const gaze=geometry.morphAttributes.position[face.morphTargetDictionary.Left]
  const eye=new T.BufferAttribute(new Float32Array(gaze.count),1)
  for(let i=0;i<gaze.count;i++)
   eye.setX(i,Math.hypot(gaze.getX(i),gaze.getY(i),gaze.getZ(i))>.0008?1:0)
  geometry.setAttribute('cornea',eye)
 }
 const m=face.material,prepare=m.onBeforeCompile,key=m.customProgramCacheKey()
 m.customProgramCacheKey=()=>key+(look?'-skin-3':'-skin')
 m.onBeforeCompile=(shader,renderer)=>{
  prepare.call(m,shader,renderer)
  shader.uniforms.brim={value:helmet?1:0}
  shader.uniforms.eyeHeight={value:geometry.userData.eyeHeight??.176}
  if(look)return look.skin(shader,tex,steelLight)
  shader.vertexShader='attribute float cornea; varying vec2 complexion;\n'+shader.vertexShader
   .replace('#include <begin_vertex>','#include <begin_vertex>\ncomplexion=vec2(cornea,position.y);')
  shader.fragmentShader='uniform float brim; varying vec2 complexion;\n'+shader.fragmentShader
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    float eye=smoothstep(.35,.85,complexion.x);
    roughnessFactor=mix(max(.43,roughnessFactor),.18,eye);
    float shade=brim*smoothstep(.157,.238,complexion.y);
    diffuseColor.rgb*=mix(vec3(1.045,1.,.983),vec3(.66,.68,.74),shade);
   `)
   .replace('#include <opaque_fragment>',`
    vec3 view=normalize(vViewPosition);
    float rim=pow(1.-clamp(dot(normal,view),0.,1.),3.);
    vec3 halfSky=normalize(view+normalize(vec3(-.46,.68,.65)));
    float sky=pow(max(dot(normal,halfSky),0.),155.);
    outgoingLight+=eye*(.83*sky+.064*rim)*vec3(.91,.96,1.);
    outgoingLight+=(1.-eye)*diffuseColor.rgb*(.065+rim*.18)*vec3(1.,.55,.38);
    #include <opaque_fragment>`)
 }
}

export function portrait(face,id,look){
 const options={
  porter:[.49,.15,0x513326],guard:[.88,.15,0x482f24],lookout:[.93,.62,0x7b6957],
  archer:[.20,0,0x735138],bowman:[.68,.08,0x783f25],sentry:[.95,.8,0x423025]
 }
 const [density,grey,hair]=options[id]
 const morph=face.morphTargetDictionary[id]
 // The source GLB has unit weights on all mutually exclusive identities.
 face.morphTargetInfluences.fill(0)
 if(morph!==undefined)face.morphTargetInfluences[morph]=1
 const m=face.material=face.material.clone()
 m.customProgramCacheKey=()=>'garrison-portrait'
 m.onBeforeCompile=shader=>{
  shader.uniforms.hairTint={value:new T.Color(hair)}
  shader.uniforms.beard={value:new T.Vector2(density,grey)}
  shader.vertexShader='varying vec3 restFace;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\nrestFace=position;')
  shader.fragmentShader=`
   varying vec3 restFace;
   uniform vec3 hairTint;
   uniform vec2 beard;
   float whisker(vec2 uv){
    vec3 p=fract(uv.xyx*vec3(.1031,.103,.0973));
    p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
   }
  `+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   vec3 q=restFace*1000.;
   float x=abs(q.x),y=q.y;
${look?.beard??`   float line=83.+.92*x+4.*sin(x*.08);
   float chin=1.-smoothstep(line-6.,line+4.,y);
   float mouth=smoothstep(21.,31.,length(vec2(x,(y-102.)*2.3)));
   float lip=1.-smoothstep(3.,7.,abs(y-115.+.39*x));
   lip*=smoothstep(0.,5.,x)*(1.-smoothstep(22.,31.,x));
   float mask=max(chin*mouth,lip)*smoothstep(41.,87.,q.z);
   vec2 uv=vec2(x+.25*y+.8*sin(y*.4),y*.27)*1.75;
   float strand=whisker(floor(uv));
   float coverage=1.-smoothstep(.8,3.,length(fwidth(uv)));
   strand=mix(.5,strand,coverage);
   vec3 tint=mix(hairTint,vec3(.41,.34,.29),beard.y*strand*strand);
   diffuseColor.rgb=mix(diffuseColor.rgb,tint*(.55+.78*strand),
    mask*beard.x*(.52+.46*strand));`}
  `)
 }
}

// Both levels of detail use the same spacing and rear seam. Pieces
// centred on their joint have a complete number of rings per turn.
export const mailPattern=`
     vec2 st=uvCloth*vec2(76.,123.);
     if(mailRows>0.){
      float bearing=atan(tailoring.x,tailoring.z);
      st.x=bearing*mailRows/6.2831853;
      st.y+=.28*sin(7.*bearing)+.11*cos(13.*bearing);
     }
     st.y+=.32*sin(30.*uvCloth.x+2.*sin(18.*uvCloth.y))+.14*dye;
     vec2 dx=dFdx(st),dy=dFdy(st);
     if(mailRows>0.){
      dx.x-=mailRows*round(dx.x/mailRows);
      dy.x-=mailRows*round(dy.x/mailRows);
     }
     float span=max(length(dx),length(dy));
     float row=floor(st.y);`

// Tangents of the blunted tip in the moving heater's frame, sampled
// 1/120 s either side of each opening cut. Keep this shader independent
// of the animation solver. The face is viewed from the opposite end of
// the yard, so reverse the east coordinate of each contact.
const tangents=['.2973,-.9548','.1327,.9912','.3478,-.9376',
 '.9776,.2107','.2229,-.9748','.9712,-.2381']
function shieldMarks(cuts){
 return cuts.map(([,x,y],i)=>{
  const direction=tangents[i%tangents.length]
  return `damage+=nick(q-vec2(${-x},${y}),vec2(${direction}),dye+fuzz,px);`
 }).join(' ')
}

// Keep one draw per garment. The exporter tags the panels before dye shading.
// Use rest coordinates so the weave moves with the sleeves and loses contrast
// below pixel size. No UV unwrap, maps or new requests are needed.
export function dress(mesh,look,cuts=[]){
 const m=mesh.material
 m.side=T.DoubleSide
 m.roughness=.94
 m.metalness=0
 if(!mesh.geometry.hasAttribute('_surface'))return
 const dynamic=mesh.geometry.hasAttribute('cutPattern')
 m.customProgramCacheKey=()=>look?(dynamic?'practice-panels-2':'household-cloth-6'):(dynamic?'practice-panels':'household-cloth-5')
 m.onBeforeCompile=shader=>{
  shader.uniforms.steelProbe={value:tex['ward-steel']}
  shader.uniforms.steelLight=steelLight
  shader.uniforms.woodFace={value:mesh.name==='Heater'?1:0}
  shader.uniforms.outfit={value:mesh.name==='Watchman'?1:mesh.name==='Garment'?2:0}
  if(!look?.jointMail)shader.uniforms.mailRows={value:mesh.name==='Mantle'?96:mesh.name==='Cowl'?66:mesh.name==='UpperSleeve'?38:mesh.name==='ArmGuard'?34:0}
  shader.uniforms.insignia={value:mesh.userData.arms?1:0}
  shader.uniforms.woolDye={value:mesh.userData.dye||new T.Vector3(1,1,1)}
  shader.vertexShader='attribute float _surface; varying vec4 tailoring;\n'+shader.vertexShader
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    tailoring=vec4(${dynamic?'cutPattern':'position'},_surface);`)
  if(dynamic)shader.vertexShader='attribute vec3 cutPattern;\n'+shader.vertexShader
  if(look?.jointMail)shader.vertexShader=look.jointMail(shader.vertexShader)
  shader.fragmentShader=(look?.header??`
   uniform sampler2D steelProbe;
   uniform float steelLight;`)+`
   uniform vec3 woolDye;
   uniform float insignia,outfit,woodFace;
   ${look?.jointMail?'varying':'uniform'} float mailRows;
   varying vec4 tailoring;
   float fleck(vec2 p){
    vec3 h=fract(p.xyx*vec3(.1031,.1073,.1099));
    h+=dot(h,h.yzx+33.33);
    return fract((h.x+h.y)*h.z);
   }
   float fibre(vec2 st){
    vec2 p=floor(st),u=fract(st);
    u=u*u*(3.-2.*u);
    return mix(mix(fleck(p),fleck(p+vec2(1,0)),u.x),
               mix(fleck(p+vec2(0,1)),fleck(p+1.),u.x),u.y)-.5;
   }
   // Each nick has a narrow shadow and a torn, lighter lip.
   float nick(vec2 p,vec2 dir,float fray,float px){
    float along=dot(p,dir);
    float across=dot(p,vec2(dir.y,-dir.x))+.004*fray;
    float end=1.-smoothstep(.018,.063,abs(along));
    return end*(1.-smoothstep(.001,.004+px,abs(across)))*(across<-.0008?-.6:1.);
   }
   // Overlapping rows of alternating tilted links. Fade to average steel
   // as the rings shrink rather than letting subpixel highlights sparkle.
${look?.links??`   float links(vec2 st,float row,float aa){
    vec2 q=vec2(fract(st.x+row*.5)-.5,st.y-row);
    float tilt=mod(row,2.)-.5;
    q.x+=q.y*tilt*.27;
    float d=length(q*vec2(1.,.61));
    float bevel=d-.37;
    float ring=1.-smoothstep(max(.003,.074-aa),.095+aa,abs(bevel));
    float wire=1.-smoothstep(.0,.056+aa,abs(bevel+.028));
    return ring*(.54+.36*wire+.53*q.y+.68*q.x*(2.*tilt));
   }`}
   `+shader.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
    float kind=tailoring.w;
    if(kind<.5 && vColor.r>vColor.g*2.)diffuseColor.rgb*=woolDye;
    if(insignia>.5 && kind<.5 && vColor.r>vColor.g*2.){
     // Double bend with a small pierced gold lozenge. Work in the
     // cloth's rest space so the stitching stays on the folds.
     vec2 p=tailoring.xy;
     float diagonal=p.y-.167-.62*p.x;
     float thread=abs(abs(diagonal)-.039)-.017;
     float badge=abs(abs(p.x+.103)+abs(p.y-.216)-.036)-.012;
     float edge=min(thread,badge);
     float blur=max(.001,fwidth(edge));
     float trim=1.-smoothstep(-blur,blur,edge);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.68,.46,.147)*(.76+vColor.r),trim);
    }
    float weaveRate=kind<0.5?158.0:235.0;
    vec2 thread=vec2(tailoring.x+.74*tailoring.z,tailoring.y)*weaveRate;
    vec2 fade=1.0-smoothstep(vec2(.14),vec2(.52),fwidth(thread));
    vec2 grain=sin(6.2831853*thread)*fade;
    float yarn=dot(grain,vec2(.048,.061));
    vec2 uvCloth=thread/weaveRate;
    vec2 frequency=fwidth(uvCloth);
    float grainFade=1.-smoothstep(.002,.008,max(frequency.x,frequency.y));
    float dye=fibre(uvCloth*21.)+.52*fibre(uvCloth*57.);
    float fuzz=fibre(uvCloth*332.)*grainFade;
    // Dirt gathers along the boot edge and lower wool facing. Fade the
    // fine splashes in the distance. Use garment coordinates only.
    float wear=0.;
    if(outfit>.5 && tailoring.y<.85){
     float cuff=outfit<1.5?.54:.32;
     float level=tailoring.y+.065*dye+.018*fuzz;
     float soil=kind<1.5?1.-smoothstep(cuff-.03,cuff+.125,level):
       (kind<2.5?1.-smoothstep(.02,.187,level):0.);
     float spots=smoothstep(.24,.53,dye+.47*fuzz)*grainFade;
     wear=soil*(.25+.56*spots);
    }
${look?.cloth??`    float glint=0.;
    if(kind<1.5){
     diffuseColor.rgb*=1.+yarn+.23*dye+.32*fuzz;
`}     // The belt compresses the wool. The drape opens out below it.
     if(outfit==1. && kind<.5){
      float bind=tailoring.y-.957;
      float seam=abs(bind+.009*dye);
      float tuck=sin(98.*tailoring.x+32.*abs(bind)+2.7*dye);
      diffuseColor.rgb*=1.-.32*exp(-25.*seam)+.19*tuck*exp(-8.*seam);
     }
     // Woven lozenges on the lower facing. Suppress details below a pixel.
     if(kind<.5 && vColor.r>vColor.g*2. && tailoring.y>.56 && tailoring.y<.597){
      float u=atan(tailoring.x,tailoring.z)*9.55;
      float band=abs(fract(u)-.5)+abs(tailoring.y-.578)*26.;
      float aa=clamp(fwidth(band),.06,.32);
      float thread=1.-smoothstep(.052,.052+aa,abs(band-.36));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.58,.35,.11),thread*.75);
     }
    }else if(kind<2.5){
${look?.hide??`     diffuseColor.rgb*=1.+.31*dye+.21*fuzz;`}
    }else if(kind>4.5 && kind<5.5){
${mailPattern}
${look?.mail??`     float aa=min(.18,.24*span);
     float weight=1.-smoothstep(.31,.81,span);
     glint=(max(links(st,row,aa),links(st,row+1.,aa))-.48)*weight;
     diffuseColor.rgb*=max(.22,.99+glint*1.43+.26*dye);`}
    }else if(kind>6.5){
     diffuseColor.rgb*=1.+.18*dye+.26*fuzz;
    }else if(kind>5.5){
     // Scratches along the steel, with subpixel contrast suppression.
     vec2 cut=vec2(uvCloth.x+.17*uvCloth.y,uvCloth.y);
     float line=fibre(cut*vec2(17.,487.));
     float scrape=smoothstep(.245,.46,line)*grainFade;
${look?.steel??`     diffuseColor.rgb*=.78+.34*dye+.18*fuzz+.37*scrape;`}
     wear=.32*scrape;
    }
    if(woodFace>.5 && tailoring.z>.080 && kind<2.5){
     vec2 q=tailoring.xy;
     float px=max(frequency.x,frequency.y);
     float damage=0.;
     ${shieldMarks(cuts)}
     float split=fibre(vec2(q.x*184.,q.y*9.)+dye);
     float chip=smoothstep(.22,.56,split+.4*fuzz)*grainFade;
     diffuseColor.rgb*=1.+.27*split+.16*dye-.3*chip;
     float scar=damage*(1.-smoothstep(.003,.014,px));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.381,.202,.081),max(scar,0.));
     diffuseColor.rgb*=1.+min(scar,0.);
     wear=chip+abs(scar);
    }
    if(outfit>.5 && kind<2.5){
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.182,.098,.043)*(.86+dye),wear);
    }`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
${look?.roughness??`    roughnessFactor=kind<.5?.88:kind<1.5?.76:kind<2.5?.54:kind<3.5?.33:kind<4.5?.76:kind<5.5?.49-.36*glint:kind<6.5?.36:.78;`}
    roughnessFactor=clamp(roughnessFactor+.12*dye+.16*wear,.23,1.);`)
   .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
    metalnessFactor=kind>4.5 && kind<6.5?.58:kind>2.5 && kind<3.5?.78:0.;`)
  if(look)return look.finish(shader)
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <opaque_fragment>',`
    if(kind>5.5 && kind<6.5){
     vec3 skyRay=transformDirectionByInverseViewMatrix(reflect(-normalize(vViewPosition),normal),viewMatrix);
     // Two local panoramas per light, captured inside the ward and
     // above the wall. Filter horizontally across the longitude seam
     // but leave enough vertical margin to exclude the adjacent strip.
     vec3 world=cameraPosition-mat3(transpose(viewMatrix))*vViewPosition;
     float station=step(13.,world.y);
     float longitude=atan(skyRay.z,skyRay.x)/6.2831853+.5;
     float latitude=clamp(.5-asin(clamp(skyRay.y,-1.,1.))/3.1415926,.053,.947);
     vec2 place=vec2(longitude,1.-(4.*station+steelLight+latitude)/8.);
     float blur=clamp(roughnessFactor*7.-1.74,.1,2.2);
     vec3 reflection=textureLod(steelProbe,place,blur).rgb*2.;
     float grazing=1.-max(dot(normal,normalize(vViewPosition)),0.);
     float rim=pow(clamp(grazing,0.,1.),3.);
     outgoingLight+=reflection*(.39+.48*rim+.082*dye)*vec3(.91,.955,1.);
    }
    #if NUM_DIR_LIGHTS > 0
    if(kind<1.5 || (kind>4.5 && kind<6.5)){
     vec3 V=normalize(vViewPosition);
     vec3 L=directionalLights[0].direction;
     float rim=pow(1.-clamp(dot(V,normal),0.,1.),3.);
     float sheen=kind<1.5?.046:.078;
     float sunward=smoothstep(-.15,.92,dot(normal,L));
     outgoingLight+=directionalLights[0].color*sheen*sunward*rim;
    }
    #endif
    if(kind>4.5 && kind<5.5){
     outgoingLight+=vec3(.081,.091,.102)*max(0.,glint)*(.8+.3*dye);
    }
    #include <opaque_fragment>`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    if(kind>4.5 && kind<6.5){
     // Hammer marks and lines follow the steel as the wearer turns.
     vec3 variation=vec3(.15*glint+.082*dye,.26*glint+.043*fuzz,.045*dye);
     normal=normalize(normal+mat3(viewMatrix)*variation);
    }`)
 }
}
