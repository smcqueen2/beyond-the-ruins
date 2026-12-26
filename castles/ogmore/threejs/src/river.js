import * as T from 'three'
import {breeze} from './breeze.js'
import {driftMap} from './drift.js'
import {Water} from 'three/addons/objects/Water.js'
import {scene,tex,Frame,surface,pi,plan} from './model.js'
export const datum=4.39
function random(seed){
 return (a=0,b=1)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a+(b-a)*seed/4294967296}
}
// Irregular outlines with broad, slightly crowned treads. The bedding extends
// below the lowest part of the bed. End blocks key into the two landings.
export function profiles(){
 const R=random(782011)
 return plan.stones.map(([x,y],i)=>{
  const end=i===0||i===40,angle=.323+R(-.119,.119),half=end?.36:R(.295,.36)
  const width=R(.391,.59),top=R(4.588,4.702),roll=R(-.036,.036)
  const frame=new Frame(x,y,angle),phase=R(0,6.28),shape=R(.43,.86)
  const points=[],n=20
  const notch=Math.floor(R(0,n)),curve=q=>Math.sign(q)*Math.abs(q)**shape
  for(let j=0;j<n;j++){
   const a=(j+R(-.19,.19))*2*pi/n
   const k=(notch===j?.878:1)*R(.957,1.047)*(1+.042*Math.cos(3*a+phase))
   const u=width*k*curve(Math.cos(a)),v=half*k*curve(Math.sin(a))
   const h=top+roll*u+.011*Math.sin(phase+a*2)+R(-.009,.009)
   const inset=R(.79,.91)
   points.push([[1.16*u,1.1*v,3.49],[u*1.04,v*1.037,4.377+R(-.02,.02)],
    [u,v,h-R(.053,.093)],[u*.961,v*.964,h-R(.018,.033)],
    [u*inset,v*inset,h],[u*.47,v*.47,top+.009+roll*u*.44+R(-.006,.006)]])
  }
  return {x,y,frame,n,points,half,width,top,shade:R(.68,1.17)}
 })
}
function stones(){
 const m=surface('rock_pitted_mossy',1.23,0xa7b9c7,0,.86)
 m.name='Ewenny stones'
 m.customProgramCacheKey=()=> 'wet-crossing'
 m.bumpMap=tex['rock_pitted_mossy-Diffuse'];m.bumpScale=.009
 m.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 bankP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbankP=position;')
  s.fragmentShader='varying vec3 bankP;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec2 st=vec2(bankP.x*.86+bankP.z*.53,bankP.y+bankP.z*.14);
   vec3 fissure=texture2D(map,bankP.xz*.52+st*.73).rgb;
   vec3 chips=mix(texture2D(map,vMapUv).rgb,fissure,.28);
   float speckle=texture2D(map,st*3.2).g;
   // Wetting climbs the pores in the scan. Splash marks dry out first
   // on the high, smooth parts of each tread.
   float pits=texture2D(map,bankP.xz*2.32+st*.91).r;
   float grain=texture2D(map,vec2(st.x*2.7+st.y*.7,st.y*1.4)).g;
   float damp=bankP.y+.147*(pits-.31)+.092*(grain-.28)+.063*(speckle-.28);
   float waterline=1.-smoothstep(4.395,4.535,damp);
   float algae=(1.-smoothstep(4.416,4.54,damp))*smoothstep(.12,.35,grain);
   float wetEdge=1.-smoothstep(4.396,4.53,damp-.077*fissure.r);
   float wear=smoothstep(4.52,4.65,bankP.y)*smoothstep(.16,.4,chips.g);
   vec3 limestone=mix(chips,vec3(dot(chips,vec3(.26,.58,.16))),.58);
   diffuseColor.rgb*=limestone*clamp(.41+speckle*.73+pits*.9+.15*wear,.53,1.55);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.41,.46,.45),max(waterline,.79*wetEdge));
   diffuseColor.rgb*=mix(vec3(1.),vec3(.58,.81,.39),algae);
  `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(.91-.21*wear,.22,max(waterline,.69*wetEdge));')
 }
 for(const {frame:f,n,points,top,shade} of profiles()){
  for(let j=0;j<n;j++){
   const a=points[j],b=points[(j+1)%n]
   const uv=([u,v,h])=>[u+f.x,v+f.y]
   const side=(pt,i)=>[f.x+(j+(i===1||i===2?1:0))*.156,pt[2]+f.y]
   for(let k=0;k<5;k++){
    const p=[a[k],b[k],b[k+1],a[k+1]]
    f.face(m,p,shade*[.58,.79,.89,.98,1][k],k<2?p.map(side):p.map(uv))
   }
   const p=[a[5],b[5],[0,0,top+.014]]
   f.face(m,p,shade,p.map(uv))
  }
 }
}
// A periodic slope spectrum, with long crests and several short capillary bands.
function waveField(){
 const R=random(30413),n=256,pixels=new Uint8Array(n*n*4)
 const waves=Array.from({length:62},(_,i)=>{
  const a=R(-1.48,1.48),k=R(3,9)*2**(i%4),u=Math.round(k*Math.cos(a)),v=Math.round(k*Math.sin(a))
  return [u,v,R(0,2*pi),R(.49,1.16)/Math.hypot(u,v)]
 })
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  let x=0,y=0
  for(const [u,v,a,w] of waves){
   const q=Math.sin(2*pi*(i*u+j*v)/n+a)*w
   x+=q*u;y+=q*v
  }
  pixels.set([Math.min(255,Math.max(0,128+10*x)),Math.min(255,Math.max(0,128+12*y)),R(2,254),255],4*(j*n+i))
 }
 // Signed curvature from the same periodic slopes, in the unused alpha
 // channel. Five texels span the small choppy waves. Packing this here
 // keeps the focussing term in phase without a second water render.
 const at=(x,y)=>4*((x&255)+n*(y&255))
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const spread=pixels[at(i+2,j)]-pixels[at(i-2,j)]+pixels[at(i,j+2)+1]-pixels[at(i,j-2)+1]
  // Refraction under the surface bends rays against the normal slope.
  pixels[at(i,j)+3]=Math.max(0,Math.min(255,128+.75*spread))
 }
 const map=new T.DataTexture(pixels,n,n)
 map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true
 return map
}
export function river(sun){
 const water=new Water(new T.PlaneGeometry(1500,1500),{textureWidth:1280,textureHeight:720,waterNormals:waveField(),sunDirection:sun,waterColor:0x355148,sunColor:0xffedd2,fog:true})
 const m=water.material
 Object.assign(m.uniforms,breeze)
 m.uniforms.hydro={value:tex.banks}
 m.uniforms.gravel={value:tex['stony_dirt_path-Diffuse']}
 m.uniforms.driftMap={value:typeof document==='undefined'?null:driftMap()}
 m.uniforms.flowSpeed={value:1}
 m.uniforms.blocks={value:profiles().map(p=>new T.Vector4(p.x,p.y,p.width,p.half))}
 const start=m.fragmentShader.indexOf('vec4 noise = getNoise( worldPosition')
 const end=m.fragmentShader.indexOf('gl_FragColor = vec4( outgoingLight',start)
 if(start<0||end<0)throw Error('Water shader changed')
 m.fragmentShader=`uniform sampler2D hydro,gravel,driftMap;
 uniform vec4 blocks[41];
 uniform float flowSpeed,clock,strength;
 uniform vec2 heading;
 `+m.fragmentShader.slice(0,start)+`
 vec2 p=vec2(worldPosition.x,-worldPosition.z);
 vec3 eyeRay=normalize(eye-worldPosition.xyz);
 float rangeM=length(eye-worldPosition.xyz);
 float sec=time*flowSpeed;
 vec2 uv=(p+vec2(116.,68.))/192.;
 vec4 field=texture2D(hydro,clamp(uv,.001,.999));
 float coverage=1.-smoothstep(.44,.5,max(abs(uv.x-.5),abs(uv.y-.5)));
 float tidalRise=max(0.,worldPosition.y-4.39);
 float depth=mix(.74,field.g*1.28,coverage)+tidalRise;
 float energy=smoothstep(.015,.38,depth);
 vec2 axis=normalize(blocks[40].xy-blocks[0].xy);
 // Easting, northing. Travel from the back of the keep to the confluence.
 // Smooth the change in tangent across the bend at the stepping stones.
 vec2 D=vec2(-.848,-.530),A=vec2(-.530,.848);
 vec2 rel=p-.5*(blocks[0].xy+blocks[40].xy);
 float run=dot(rel,D);
 vec3 x=vec3(run+34.,run-1.,run-39.);
 vec3 widths=vec3(285.,76.,189.);
 vec3 q=sqrt(x*x+widths);
 vec3 turn=vec3(-.13,-.44,.40);
 float offset=.18*run+dot(turn,.5*(x+q))+5.3;
 float gradient=.18+dot(turn,.5*(1.+x/q));
 float lane=dot(rel,A)-offset;
 vec2 downstream=normalize(D+gradient*A);
 vec2 crossFlow=vec2(-downstream.y,downstream.x);
 vec2 wake=vec2(0.);
 float quiet=0.,foam=0.,eddy=0.,jet=0.,wakeTrain=0.;
 float nearDetail=1.-smoothstep(13.,56.,rangeM);
 vec2 channel=p-blocks[0].xy;
 float station=dot(channel,axis)/.875;
 float span=dot(channel,vec2(-axis.y,axis.x));
 if(tidalRise<.35 && abs(span)<5.5 && station> -3. && station<43.){
  int idx=int(floor(station+.5));
  for(int j=-2;j<=2;j++){
   int k=idx+j;
   if(k<0||k>40)continue;
   vec4 stone=blocks[k];
   vec2 r=p-stone.xy;
   float dx=dot(r,downstream),dy=dot(r,crossFlow);
   float d=max(0.,dx-stone.z*.73);
   float phase=sec*4.7+float(k)*4.83;
   float alongGap=abs(fract(station)-.5);
   jet=max(jet,(1.-smoothstep(.035,.265,alongGap))*exp(-.95*abs(span)));
   float flank=dy+.046*sin(phase-7.2*d)*min(1.,d*2.);
   float ridge=abs(flank)-stone.w*.91-d*.218;
   float sleeve=smoothstep(-.28,.39,dx)*exp(-1.12*d);
   float turbulence=sleeve*exp(-abs(ridge)*8.);
   float lee=sleeve*exp(-abs(flank)*3.3);
   float front=length(vec2(dx,dy*1.34))-stone.z;
   float rim=exp(-abs(front)*17.)*(1.-smoothstep(-.09,.28,dx));
   float crest=sin(37.*ridge+11.8*d-phase*2.+1.25*sin(phase-d*6.));
   wakeTrain+=exp(-13.*abs(abs(flank)-stone.w*.96-.093*d))*
     smoothstep(.01,.48,dx)*exp(-.71*d)*(.65+.35*sin(d*10.-phase*1.93));
   wake+=crossFlow*sign(flank)*(.16*turbulence*crest+.052*rim)+downstream*(.061*turbulence*sin(23.*d-phase)+.135*rim);
   quiet+=lee;eddy+=turbulence+rim;
   foam+=turbulence*(.51+.49*crest)+rim*.82+lee*.15;
  }
 }
 vec2 current=downstream*(.36+.54*energy+.23*jet)*(1.-.69*clamp(quiet,0.,1.));
 // Uninterrupted trajectories. A patch remains identifiable over multiple
 // metres even as the short capillary samples below blend through a cycle.
 float thread=lane+.094*sin(run*1.56+.42*lane)+.039*sin(3.71*run+lane*2.2);
 float lead=run+.53*sin(.62*lane)+.24*sin(lane*1.67)-.94*sec;
 vec3 flotsam=texture2D(driftMap,vec2(lead,thread)/16.).rgb;
 vec3 ribbons=texture2D(driftMap,vec2(run-.67*sec+.37*sin(thread),thread*1.31+5.4)/11.7).rgb;
 // Blend two moving samples before each phase resets. Local shear stays bounded.
 float cycle=fract(sec*.25),cycleB=fract(cycle+.5);
 vec2 drift=p-4.*current*(cycle-.5),other=p-4.*current*(cycleB-.5);
 float phaseMix=smoothstep(.0,1.,abs(2.*cycle-1.));
 vec4 swell=mix(texture2D(normalSampler,drift*.153),texture2D(normalSampler,other*.153+.397),phaseMix);
 vec2 ripple=swell.rg-.5;
 vec2 chop=texture2D(normalSampler,(p-sec*downstream*.72)*.338+ripple*.038).rg-.5;
 vec3 fine=mix(texture2D(normalSampler,(drift+chop*.067)*.627).rgb,texture2D(normalSampler,(other+chop*.067)*.627+.193).rgb,phaseMix);
 vec2 slope=(ripple*.247+chop*.149+(fine.xy-.5)*.073)*(.44+.56*energy)*(.41+.59*nearDetail);
 slope=slope*(1.-.51*min(1.,quiet))+wake*(.53+.47*nearDetail)+chop*eddy*.24;
 float train=sin(lead*11.+2.8*sin(thread*2.71)+2.*flotsam.b);
 slope+=downstream*(train*(.012+.042*flotsam.b)+.022*(ribbons.b-.3))*
   (.26+.74*nearDetail)*energy*(1.-.68*clamp(quiet,0.,1.));
 float gustPhase=1.42*clock+.041*p.x-.23*p.y;
 float squall=.82+.23*sin(gustPhase)+.12*sin(2.14*gustPhase+.32*p.x);
 slope+=strength*heading*(.007+.013*squall)*sin(32.*dot(p,heading)-clock*7.4+chop.y*3.)*
    (1.-smoothstep(4.,25.,rangeM))*energy;
 vec3 N=normalize(vec3(slope.x,1.,-slope.y));
 float ndv=clamp(dot(eyeRay,N),0.,1.);
 // Air to water. Use the refracted path length for both the shingle
 // sample and the amount of suspended sediment seen through the surface.
 vec3 through=refract(-eyeRay,N,1./1.333);
 float fresnel=.0204+.9796*pow(1.-ndv,5.);
 float shade=getShadowMask();
 float travel=depth/max(.48,-through.y);
 vec2 bed=p+vec2(through.x,-through.z)*travel;
 vec3 shingle=mix(texture2D(gravel,bed*.645).rgb,vec3(.146,.132,.104),smoothstep(7.,36.,rangeM));
 float silt=mix(texture2D(gravel,bed*.081).g,.155,smoothstep(9.,45.,rangeM));
 depth+=smoothstep(.18,.44,depth)*(.14+.09*sin(p.x*.175+p.y*.27)+.11*field.b);
 vec3 substrate=shingle*vec3(1.14,1.09,.83)*(.87+1.72*silt);
 // Bright folds are short-lived where the surface bends sunlight
 // together. Limit these to clear sunlit shallows, well below the foam.
 float focus=smoothstep(.48,.96,swell.a);
 float shallows=smoothstep(.025,.16,depth)*(1.-smoothstep(.35,.82,depth));
 substrate*=1.+(focus-.22)*.91*shade*sunColor.g*nearDetail*shallows;
 vec3 trans=exp(-vec3(3.6,2.57,3.14)*depth/max(.48,-through.y));
 float farWater=smoothstep(23.,68.,rangeM);
 vec3 body=mix(vec3(.028,.058,.045)*(.68+.61*field.b),substrate,trans);
 body=mix(body,vec3(.019,.043,.036)*(.77+.19*sin(p.x*.086-.1*p.y)+.43*field.b),farWater*.75);
 body*=mix(.3,1.,shade)*mix(1.,field.r*field.a,coverage);
 vec2 distortion=vec2(N.x,N.z)*(.023+.56/max(rangeM,2.6))*smoothstep(.002,.16,depth);
 vec3 mirror=texture2D(mirrorSampler,clamp(mirrorCoord.xy/mirrorCoord.w+distortion,.001,.999)).rgb;
 float glint=pow(max(0.,dot(reflect(-sunDirection,N),eyeRay)),570.);
 vec3 outgoingLight=mix(body,mirror*.956+.005,clamp(fresnel,0.,.982));
 outgoingLight+=sunColor*shade*glint*3.9;
 float bubbles=smoothstep(.24,.87,foam+chop.x*.35)*(.129+.871*smoothstep(.35,.695,fine.b))*nearDetail;
 float open=energy*(1.-smoothstep(22.,86.,rangeM));
 float trail=(.73*flotsam.r+.36*flotsam.g+.31*ribbons.r+.24*ribbons.g)*
   (.73+.27*ribbons.b)*(1.-.85*clamp(quiet,0.,1.));
 // Narrow trails shred into bubbles against the shear of the current.
 float fragments=mix(1.,.27+1.38*smoothstep(.3,.77,fine.b+.36*chop.y),nearDetail);
 float froth=bubbles*.48+open*(trail*.74+(.132+.43*flotsam.b+.37*flotsam.r)*wakeTrain+
     .23*jet*(.31+ribbons.b))*fragments;
 outgoingLight=mix(outgoingLight,vec3(.79,.82,.74)*(.45+.55*shade),clamp(froth,0.,.83));
 `+m.fragmentShader.slice(end)
 water.rotation.x=-pi/2;water.position.y=datum;water.receiveShadow=true
 scene.add(water)
 stones()
 return water
}

