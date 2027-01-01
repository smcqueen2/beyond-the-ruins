import * as T from 'three'
import {refine,fitPortrait} from './portrait-geometry.mjs'

// Shared by the four viewer builds. The lightweight cast has no face maps.
// Time, horizontal target and vertical target within a pair of blink
// intervals. Hold a point of interest, make a brief corrective glance,
// then move on. The duplicate last point closes the loop without a jump.
const glances=[
 [0,.52,-.025],[.145,.37,-.009],[.26,-.75,.095],[.323,-.63,.052],
 [.49,-.21,.12],[.616,.84,-.064],[.762,.46,.035],[.864,-.67,.059],[.951,.52,-.025]
]

function focus(phase,period,width,clock,alert,ease){
  let i=glances.length-1
  while(i&&glances[i][0]*period*2>phase)i--
  const [at,x,y]=glances[i],[,oldX,oldY]=glances[i?i-1:i]
  const shift=ease((phase-at*period*2)/(.054+.04*Math.abs(x-oldX)))
  const look=width*(oldX+(x-oldX)*shift)+.017*Math.sin(clock*3.53)
  const scan=oldY+(y-oldY)*shift
  return {look,down:scan*(1-alert)}
}

// Two local panoramas per light, captured in the ward and above the wall.
// Explicit mip levels avoid the longitude seam. Keep at least one filtered
// texel's clearance from the next strip even at the poles.
const reflectionGLSL=`
 uniform sampler2D steelProbe;
 uniform float steelLight;
 vec3 wardReflection(vec3 N,vec3 viewPos,float blur){
  vec3 skyRay=normalize(reflect(-normalize(viewPos),N)*mat3(viewMatrix));
  vec3 world=cameraPosition-mat3(transpose(viewMatrix))*viewPos;
  float station=step(13.,world.y);
  float longitude=atan(skyRay.z,skyRay.x)/6.2831853+.5;
  float latitude=clamp(.5-asin(clamp(skyRay.y,-1.,1.))/3.1415926,.06,.94);
  vec2 place=vec2(longitude,1.-(4.*station+steelLight+latitude)/8.);
  return textureLod(steelProbe,place,blur).rgb*2.;
 }`

export const residentLook={
 focus,refine,fitPortrait,
 skin(shader,tex,steelLight){
  shader.uniforms.steelProbe={value:tex['ward-steel']}
  shader.uniforms.steelLight=steelLight
  // The eye moves beneath a fixed lid shadow. Keep freckles and skin
  // colour attached to the face as the cheeks and mouth move.
  shader.vertexShader='attribute float cornea; varying vec4 complexion;\n'+shader.vertexShader
   .replace('#include <morphtarget_vertex>',`#include <morphtarget_vertex>
    complexion=vec4(mix(position,transformed,cornea),cornea);`)
  shader.fragmentShader='uniform float brim,eyeHeight; varying vec4 complexion;\n'+reflectionGLSL+'\n'+shader.fragmentShader
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    float eye=smoothstep(.35,.85,complexion.w);
    vec3 local=vec3(abs(complexion.x),complexion.yz);
    float flesh=(1.-eye)*smoothstep(.026,.16,diffuseColor.r);
    float thin=smoothstep(.071,.097,local.x)+smoothstep(.132,.156,local.z);
    float nose=smoothstep(.122,.151,local.z)*smoothstep(.105,.131,local.y);
    float cheek=1.-smoothstep(.008,.039,length(local.xy-vec2(.046,eyeHeight-.034)));
    float eyeY=local.y-eyeHeight;
    float corner=smoothstep(.007,.016,abs(local.x-.032));
    float lid=smoothstep(-.003,.010,eyeY+.004*corner);
    // Warm the corners of the sclera under the lashes and soften
    // the edge of the wet highlight where it meets the lower lid.
    float tearLine=1.-smoothstep(.001,.004,abs(eyeY+.006-.002*corner));
    diffuseColor.rgb*=1.-eye*(vec3(.28,.30,.31)*lid+vec3(.045,.13,.15)*corner);
    float shade=brim*smoothstep(.141,.226,local.y);
    float neck=1.-smoothstep(.026,.085,local.y);
    roughnessFactor=mix(clamp(roughnessFactor-.1*nose-.04*cheek,.42,.85),.19+.06*lid,eye);
    diffuseColor.rgb*=mix(vec3(1.035,1.,.985),vec3(.51,.55,.61),shade);
    diffuseColor.rgb*=1.-.46*neck;
    diffuseColor.rgb*=1.+vec3(.095,-.052,-.06)*flesh*(cheek+.7*nose);
   `)
   // As in Three's SubsurfaceScatteringShader, use each light *after*
   // shadowing. A broad red terminator on the cheeks, stronger forward
   // scattering only through thin parts. Keep the textured specular lobe.
   .replace('#include <lights_fragment_begin>',T.ShaderChunk.lights_fragment_begin.replaceAll(
    'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );',
    `$&
     {
      float angle=dot(nonPerturbedNormal,directLight.direction);
      float wrap=max(0.,1.-abs(angle)*2.65);
      float transmit=saturate(dot(geometryViewDir,-directLight.direction-.22*normal));
      float scatter=.13*wrap*wrap+.23*thin*pow4(transmit);
      reflectedLight.directDiffuse+=directLight.color*BRDF_Lambert(material.diffuseColor)
       *vec3(1.,.32,.16)*scatter*flesh;
     }`))
   .replace('#include <opaque_fragment>',`
    vec3 view=normalize(vViewPosition);
    float rim=pow(1.-clamp(dot(normal,view),0.,1.),3.);
    vec3 reflected=wardReflection(normal,vViewPosition,mix(2.2,.15,eye));
    // Skin has a broad oil film. The much smoother cornea reflects the
    // sky above the ward and darkens where the upper lid covers it.
    float film=mix((.023+.025*nose+.061*rim)*flesh,(.072+.16*rim+.036*tearLine)*(1.-.78*lid),eye);
    outgoingLight+=reflected*film*(1.-.67*shade)*(1.-neck);
    #include <opaque_fragment>`)
 },
 beard:`   float line=86.+.73*x+7.*smoothstep(43.,67.,x);
   float chin=1.-smoothstep(line-16.,line+7.,y);
   float mouth=smoothstep(21.,34.,length(vec2(x,(y-102.)*1.65)));
   float lip=1.-smoothstep(1.,8.,abs(y-119.+.37*x));
   lip*=smoothstep(0.,5.,x)*(1.-smoothstep(19.,30.,x));
   float mask=max(chin*mouth,lip)*smoothstep(44.,95.,q.z)*smoothstep(31.,60.,y);
   vec2 uv=vec2(q.x+sign(q.x)*(.18*y+.4*sin(y*.5)),y*.31)*1.45;
   float strand=whisker(floor(uv));
   float coverage=1.-smoothstep(.8,3.,length(fwidth(uv)));
   strand=mix(.5,strand,coverage);
   vec2 tuft=vec2(q.x+.18*y,y*.64)*.37;
   vec2 cell=floor(tuft),u=smoothstep(vec2(0.),vec2(1.),fract(tuft));
   float clump=mix(mix(whisker(cell),whisker(cell+vec2(1,0)),u.x),
                   mix(whisker(cell+vec2(0,1)),whisker(cell+1.),u.x),u.y);
   mask*=mix(1.,.74+.52*clump,1.-smoothstep(.45,1.25,length(fwidth(tuft))));
   vec3 tint=mix(hairTint,vec3(.41,.34,.29),beard.y*strand*strand);
   diffuseColor.rgb=mix(diffuseColor.rgb,tint*(.55+.78*strand),
    min(.94,mask*beard.x*(.52+.46*strand)));`,
 links:`   vec2 links(vec2 st,float row,float aa){
    vec2 q=vec2(fract(st.x+row*.5)-.5,st.y-row);
    float tilt=mod(row,2.)-.5;
    q.x+=q.y*tilt*.35;
    float bevel=length(q*vec2(1.,.56))-.418;
    float ring=1.-smoothstep(max(.0,.071-aa),.087+aa,abs(bevel));
    float wire=1.-smoothstep(.0,.087,abs(bevel));
    // The opposite tips cross underneath the neighbouring row.
    float under=smoothstep(.17,.47,-q.x*sign(tilt)+q.y*.18);
    return vec2(ring*(.96-.42*under),wire*(1.-.48*under));
   }`,
 cloth:`    float glint=0.,relief=0.,detail=1.;
    if(kind<1.5){
     // Smaller diagonal puckers over the large modelled folds. Real
     // metres in the cutting pattern keep their size during a bend.
     float bias=uvCloth.y+.31*uvCloth.x+.014*dye;
     // Bias-cut linen takes shorter creases. Suppress thread bundles
     // independently of the broader folds as the fabric turns away.
     float span=max(frequency.x,frequency.y);
     float rate=kind<.5?35.:63.;
     float slub=fibre(vec2(uvCloth.x*39.,bias*113.));
     float crease=fibre(vec2(uvCloth.x*9.,bias*rate));
     float nap=kind<.5?1.:.52;
     // The normal gradient differentiates relief. Apply footprint
     // filters separately to avoid taking a derivative of fwidth.
     relief=nap*(.0013*crease+.00052*slub+.00075*dye);
     slub*=1.-smoothstep(.003,.009,span);
     crease*=1.-smoothstep(.32,.96,span*rate);
     diffuseColor.rgb*=max(.28,1.+yarn+.25*dye+.23*fuzz+nap*(.21*crease+.20*slub));
`,
 hide:`     float scuff=fibre(vec2(uvCloth.x*42.,uvCloth.y*137.+1.7*dye));
     relief=.00092*dye+.00043*scuff;
     diffuseColor.rgb*=1.+.36*dye+.24*fuzz+.21*scuff*grainFade;`,
 mail:`     float aa=min(.15,.32*span);
     float weight=1.-smoothstep(.27,.76,span);
     vec2 link=max(links(st,row,aa),links(st,row+1.,aa));
     glint=(link.x-.49)*weight;
     relief=.00135*link.y;
     detail=weight;
     diffuseColor.rgb*=max(.18,.94+glint*1.39+.28*dye);`,
 steel:`     relief=.00081*dye;
     diffuseColor.rgb*=.78+.34*dye+.18*fuzz+.37*scrape;`,
 roughness:`    roughnessFactor=kind<.5?.88:kind<1.5?.76:kind<2.5?.54:kind<3.5?.33:kind<4.5?.66:kind<5.5?.58-.24*glint:kind<6.5?.38:.63;`,
 header:reflectionGLSL+`
   #define USE_SHEEN`,
 finish(shader){
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
    // Three's Charlie sheen keeps the nap on the cloth only. Leave
    // the other materials in the same draw with zero sheen energy.
    material.sheenColor=kind<1.5?(kind<.5?.37:.18)*sqrt(max(vec3(.012),diffuseColor.rgb)):vec3(0.);
    material.sheenRoughness=kind<.5?.78:.56;`)
   .replace('#include <opaque_fragment>',`
    if(kind<1.5){
     // The scene uses hemisphere fill without an environment cubemap.
     outgoingLight+=irradiance*material.sheenColor*IBLSheenBRDF(normal,geometryViewDir,material.sheenRoughness)*.68;
    }else if((kind>4.5 && kind<6.5)||(kind>2.5 && kind<3.5)){
     float blur=clamp(roughnessFactor*7.-1.24,.45,2.2);
     vec3 reflection=wardReflection(normal,vViewPosition,blur);
     float rim=pow(1.-saturate(dot(normal,geometryViewDir)),3.);
     if(kind<3.5){
      outgoingLight+=reflection*mix(vec3(.8,.46,.14),vec3(1.),rim)*(.47+.28*dye);
     }else if(kind<5.5){
      // Recesses between the rings look into the dark padded backing.
      outgoingLight+=reflection*(.105+.16*rim)*max(.05,1.+1.96*glint);
     }else{
      outgoingLight+=reflection*(.32+.45*rim+.082*dye)*vec3(.91,.955,1.);
     }
    }
    #include <opaque_fragment>`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    // Mikkelsen surface gradient in view space. Use the screen derivatives
    // of the posed surface so the relief rotates with a moving sleeve.
    vec3 dpdx=dFdx(-vViewPosition),dpdy=dFdy(-vViewPosition);
    vec3 Rx=cross(dpdy,normal),Ry=cross(normal,dpdx);
    float area=dot(dpdx,Rx);
    vec3 slope=Rx*dFdx(relief)+Ry*dFdy(relief);
    float scale=1.-smoothstep(.003,.011,max(frequency.x,frequency.y));
    normal=normalize(normal-scale*detail*sign(area)*slope/max(.000000001,abs(area)));`)
 }
}
