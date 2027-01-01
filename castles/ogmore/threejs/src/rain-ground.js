// Ground in world metres. Retain the site's existing path edges, contact
// shadows and surface normal, and leave distant survey colours untouched.
// One sampler even on the wards with daylight, cliff and tree-root maps.
export function rainGround(material,atlas,{soil,rut='0.',cover='1.',sky='1.',moisture='0.',lite=false,screen=false,roadAir=null,turfMargin}){
 const trackPools=!!roadAir
 const prior=material.onBeforeCompile,key=material.customProgramCacheKey()
 material.customProgramCacheKey=()=>key+'-rain-'+[soil,rut,cover,sky,moisture,lite,screen].join('/')+(trackPools?'-road':'')+(turfMargin?.key??'')
 material.onBeforeCompile=function(s,r){
  prior.call(this,s,r)
  s.uniforms.soilAtlas={value:atlas}
  if(trackPools){
   s.uniforms.roadAir={value:roadAir}
   s.fragmentShader='uniform vec3 roadAir;\n'+s.fragmentShader
  }
  const hook='#include <lights_physical_fragment>'
  if(!s.fragmentShader.includes(hook))throw Error('Missing ground lighting stage')
  s.fragmentShader=s.fragmentShader.replace('void main() {',helpers+'\nvoid main() {')
   .replace(hook,`
    vec3 earthBase=nonPerturbedNormal*mat3(viewMatrix);
    vec3 earthEye=vViewPosition*mat3(viewMatrix);
    vec2 earthPos=(cameraPosition-earthEye).xz;
    vec2 earthDx=dFdx(earthPos),earthDy=dFdy(earthPos);
    float earthReach=(1.-smoothstep(12.,42.,length(earthEye)))*smoothstep(.81,.976,earthBase.y)*clamp(${cover},0.,1.);
    float earthWear=clamp(${soil},0.,1.);${turfMargin?'vec2 sodStep=vec2(dFdx(earthWear),dFdy(earthWear));':''}
    float earthRut=clamp(${rut},0.,1.);
    float earthSky=clamp(${sky},0.,1.);
    float earthFilm=0.,earthPool=0.;
    if(earthReach>.001){
     // Two fields, incommensurate with the footprint of the scan. Drift
     // the beds gently, without stretching the detail at the repeat.
     vec2 e=earthPos;
     vec2 sway=vec2(sin(.73*e.y+.24*e.x),sin(.87*e.x-.41*e.y));
     vec2 flow=vec2(.67*e.x-.74*e.y,.74*e.x+.67*e.y);
     float basin=soilBed(flow*.093+.12,4.5).b-.5;
     float wash=soilBed(e*.157+.57,3.).b-.5;
     float radius=length(earthEye);
     vec3 eye=earthEye/max(.001,radius);
     vec2 bedUV=(e+.21*sway+.085*vec2(basin,wash))*vec2(.317,-.317);
     vec2 uv=bedUV;
     vec2 du=earthDx*vec2(.317,-.317),dv=earthDy*vec2(.317,-.317);
     float tread=smoothstep(.07,.94,earthWear+.57*wash+.29*basin);
     float nearBed=1.-smoothstep(3.,11.,radius);
     vec2 traceRay=eye.xz*vec2(.317,-.317)*(.047*nearBed*tread/max(.41,dot(eye,earthBase)));
     // Intersect the relief in the foreground. Preserve analytic mip
     // derivatives across the intersection and the atlas wrap.
     if(dot(traceRay,traceRay)>.0000005){
      ${lite?`
      uv+=.57*traceRay*(soilBed(uv,1.6).b-.5);`:`
      vec2 start=uv+.46*traceRay;
      // Filter sub-pixel height fluctuations out of the intersection
      // search, then recover the contact between the final two steps.
      float above=.96-soilBed(start,1.55).b;
      for(int j=1;j<=8;j++){
       float t=float(j)*.115;
       float gap=.96-t-soilBed(start-traceRay*t,1.55).b;
       if(gap<=0.||j==8){
        float lo=t-.115,hi=t;
        for(int k=0;k<2;k++){
         float mid=(lo+hi)*.5;
         float diff=.96-mid-soilBed(start-traceRay*mid,1.55).b;
         if(diff>0.){lo=mid;above=diff;}
         else{hi=mid;gap=diff;}
        }
        uv=start-traceRay*mix(lo,hi,clamp(above/max(.0001,above-gap),0.,1.));
        break;
       }
       above=gap;
      }`}
     }
     vec3 reliefA=soilTex(uv,du,dv,0.);
     vec3 pigment=soilTex(uv,du,dv,.5);
     // A finer oblique layer breaks up repeated ridges and the short turf.
     mat2 turn=mat2(.6,.8,-.8,.6);
     vec2 uvB=turn*bedUV*1.71+.23;
     vec3 reliefB=soilTex(uvB,turn*du*1.71,turn*dv*1.71,0.);
     vec3 tintB=soilTex(uvB,turn*du*1.71,turn*dv*1.71,.5);
     float seam=smoothstep(-.13,.16,.67*basin+.47*wash+.37*(reliefB.b-reliefA.b)-.066);
     float rise=mix(reliefA.b,reliefB.b,seam);
     vec2 tilt=mix(reliefA.xy-.5,(reliefB.xy-.5)*turn,seam);
     vec3 body=mix(pigment,tintB,seam);${turfMargin?.shader??''}
     float levelBed=1.-smoothstep(.0025,.023,1.-earthBase.y);
     float level=.327+1.11*basin+.43*wash+.157*earthRut+.09*(${moisture});
     float hollow=level-rise;
     float dampGround=smoothstep(-.37,.09,hollow)*(.55+.45*levelBed);
     ${trackPools?`
     // Farther down a road, one pixel spans stones at several heights.
     // Use the existing footprint rather than differentiating inside
     // the height search. The outside edge stays at the same level.
     float span2=max(dot(earthDx,earthDx),dot(earthDy,earthDy));
     float fringe=smoothstep(.00011,.009,span2);
     float lip=.043+.076*fringe+.042*max(0.,rise-.32);
     float pool=smoothstep(-.037,lip,hollow);
     float silt=smoothstep(-.155,-.024,hollow)*(1.-pool);
     earthPool=pool*levelBed*smoothstep(.49,.96,tread)*earthReach;`:
     'earthPool=smoothstep(-.037,.024,hollow)*levelBed*smoothstep(.49,.96,tread)*earthReach;'}
     earthFilm=tread*earthReach*dampGround;
     // Retain contact, canopy and rut shading in the underlying ground.
     vec3 bedColour=body*body*vec3(.53,.56,.59);
     float shelter=clamp(.64+diffuseColor.g*2.41,.64,1.14);
     bedColour*=shelter*(.59+.41*earthSky)*(.68+.62*rise)*(1.-.19*earthRut);
     vec3 mud=mix(diffuseColor.rgb*vec3(.79,.94,1.03),bedColour,.84);
     mud*=mix(vec3(1.),vec3(.29,.32,.34),dampGround);${trackPools?`
     mud*=1.-.24*silt*levelBed;`:''}
     float thatch=clamp(.71+1.84*(tintB.g-.34)+1.09*(rise-.5),.32,1.52);
     vec3 moss=diffuseColor.rgb*vec3(.89,.76,.94)*mix(.95,thatch,.82);
     moss=mix(moss,vec3(dot(moss,vec3(.24,.61,.15))),.21);
     diffuseColor.rgb=mix(diffuseColor.rgb,mix(moss,mud,tread)${turfMargin?'*sodLight':''},earthReach);
     vec3 bend=mat3(viewMatrix)*vec3(tilt.x,0.,-tilt.y);
     vec3 grain=normalize(nonPerturbedNormal+bend*(3.17-.66*earthRut));
     normal=normalize(mix(normal,grain,earthReach*(.35+.56*tread)));
     // Protruding chips remain rough even when the hollows fill.
     vec3 poolN=normalize(viewMatrix[1].xyz+.071*bend);
     normal=normalize(mix(normal,poolN,earthPool));
     roughnessFactor=mix(roughnessFactor,.84-.15*rise,tread*earthReach);
     roughnessFactor=mix(roughnessFactor,.34,earthFilm);
     roughnessFactor=mix(roughnessFactor,.16,earthPool);
    }
    ${hook}`)
   .replace('#include <opaque_fragment>',reflection(trackPools,lite)+'\n#include <opaque_fragment>\n'+
     (screen?'gl_FragColor.a+=earthPool;':''))
 }
}

// Normal XY and height below, cavity-weighted colour above. Use the 1/32
// border on both bands and keep the widest footprints inside that border.
const helpers=`
 uniform sampler2D soilAtlas;
 const vec2 bedScale=vec2(.9375,.46875);
 vec2 soilUV(vec2 st,float band){
  return fract(st)*bedScale+vec2(.03125,.015625+band);
 }
 vec3 soilTex(vec2 st,vec2 dx,vec2 dy,float band){
  return textureGrad(soilAtlas,soilUV(st,band),clamp(dx,-.029,.029)*bedScale,clamp(dy,-.029,.029)*bedScale).rgb;
 }
 vec3 soilBed(vec2 st,float lod){
  float spacing=float(textureSize(soilAtlas,0).x)/1024.;
  return textureLod(soilAtlas,soilUV(st,0.),lod+log2(spacing)).rgb;
 }`

// Approximate the reflected hemisphere in linear light. Shallow water
// picks up the brightest sky when viewed across it and facing the sun.
const reflection=(trackPools,lite)=>`
 if(earthFilm+earthPool>.001){
  vec3 viewer=normalize(vViewPosition);
  vec3 bounce=reflect(-viewer,normal);
  float slopeView=clamp(dot(viewer,normal),0.,1.);
  float fresnel=.026+.88*pow(1.-slopeView,5.);
  float sunFacing=0.;
  vec3 skyLight=vec3(.65,.73,.84);
  #if NUM_DIR_LIGHTS > 0
   vec3 keyLight=directionalLights[0].color;
   sunFacing=max(0.,dot(bounce,directionalLights[0].direction));${trackPools?`
   // The lower strip of the sky dome takes its colour from the air.
   // Keep that warm horizon in open water between the wheel marks.
   float warmth=step(.01,keyLight.g)*pow(sunFacing,4.);
   vec3 skyline=roadAir*mix(vec3(.91,.96,1.05),vec3(1.38,1.2,1.04),warmth);
   float low=1.-smoothstep(.065,.43,dot(bounce,viewMatrix[1].xyz));
   skyLight=mix(skyLight,skyline,low*earthPool);`:''}
   skyLight+=keyLight*(.08*pow(sunFacing,4.)+.17*pow(sunFacing,18.));
  #endif
  float openSky=.24+.76*earthSky;
  float visibleSky=smoothstep(-.07,.29,dot(bounce,viewMatrix[1].xyz));
  float windowLight=openSky*(.23+.77*visibleSky);
  float sheen=earthFilm*.23+earthPool*.77;${trackPools&&lite?`
  // The lightweight viewer has no shadow map. Wet ridges facing the
  // sun can wash out a whole lane, even at a sheltered gate. Roll off
  // only the strongest direct glints and retain the pool reflection.
  vec3 glint=reflectedLight.directSpecular;
  float peak=max(glint.r,max(glint.g,glint.b));
  float ridges=smoothstep(0.,.78,earthFilm)*(1.-.82*earthPool);
  outgoingLight-=glint*ridges*(peak/(.25+peak));`:''}
  outgoingLight=mix(outgoingLight,skyLight*windowLight,sheen*fresnel);
 }`
