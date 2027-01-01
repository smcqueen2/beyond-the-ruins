import {MeshDepthMaterial,RGBADepthPacking} from 'three'

// Cadw listing 21793 describes the higher south-west keep wall and eastern
// curtain, the gateway, cellar and low domestic ranges. This is a silhouette
// study, not a survey. Cut the actual masonry in world coordinates, including
// its real openings, so orbit and reflection remain aligned through the reveal.
const profile=`
 vec2 site=vec2(rebuildPoint.x,-rebuildPoint.z);
 vec2 delta=site-vec2(-6.2,4.);
 vec2 tower=vec2(dot(delta,vec2(.799,.602)),dot(delta,vec2(-.602,.799)));
 vec2 course=floor(site*1.8);
 float chip=fract(sin(dot(mod(course,91.),vec2(31.4,17.7)))*131.2);
 float rim=10.2+1.9*smoothstep(9.,25.,site.x)-1.8*smoothstep(16.,24.,site.y);
 if(abs(tower.x)<5.6 && abs(tower.y)<7.8){
   // Two surviving lights on the high wall. Lose the regular merlons and
   // let the broken returns fall away towards the ward.
   // Two breaches divide three surviving stumps in Geograph 104114.
   // Follow their order only. The photograph does not fix their heights.
   float crest=20.32-.16*tower.y+.29*sin(1.7*tower.y);
   crest-=3.09*(1.-smoothstep(.52,.98,abs(tower.y+3.5)));
   crest-=1.98*(1.-smoothstep(.47,.95,abs(tower.y)));
   crest-=3.04*smoothstep(4.83,6.25,abs(tower.y));
   rim=mix(10.75,crest,1.-smoothstep(-3.,1.1,tower.x));
 }
 if(distance(site,vec2(-14.25,5.))<2.05)rim=14.25;
 vec2 gate=site-vec2(-2.7,-6.95);
 float along=dot(gate,vec2(.799,.602));
 float across=dot(gate,vec2(-.602,.799));
 // Keep the full soffit through the depth of the arch.
 if(across< -3. && across> -12. && abs(along)<2.)
   rim=max(rim,12.6-.36*abs(across+8.));
 if(distance(site,vec2(17.,10.))<6.)rim=9.35;
 rim+=floor((chip-.5)*4.)*.115+.105*sin(site.x*3.+site.y);
 // Keep the cut below the isolated upper dressings at 13.65 m.
 if(abs(along)<2.18 && abs(across)<2.81)
   rim=13.54-.09*floor(abs(across)*1.46)+.045*sin(3.*across);
`
// The medieval window recesses extend into the room. Their lime returns
// are part of a dark box behind each opening. Without the floor and roof,
// the returns hang in mid air. Cut only the projecting parts in the keep.
const reveals=`
 if(rebuildPoint.y>13.46 && abs(tower.x)<3.59 && abs(tower.y)<5.96)
   rim=3.;
`
function clip(material,stone,phase){
 const before=material.onBeforeCompile,key=material.customProgramCacheKey()
 material.customProgramCacheKey=()=>key+'-ogmore-'+stone
 material.onBeforeCompile=function(shader,renderer){
  before.call(this,shader,renderer)
  shader.uniforms.rebuilding=phase
  // The baked sky is for complete rooms. Let live skylight reach the
  // newly exposed inner faces of the keep and cellar as the roofs recede.
  if(shader.uniforms.technique)shader.fragmentShader=shader.fragmentShader
   .replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
     vec3 openSky=irradiance;`)
   .replace('#include <lights_fragment_end>',`
     if(rebuilding<.68)irradiance=mix(openSky,irradiance,smoothstep(.04,.68,rebuilding));
     #include <lights_fragment_end>`)
  shader.vertexShader='varying vec3 rebuildPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',
    `#include <project_vertex>
     vec4 point=vec4(transformed,1.);
     #ifdef USE_INSTANCING
      point=instanceMatrix*point;
     #endif
     rebuildPoint=(modelMatrix*point).xyz;`)
  shader.fragmentShader='uniform float rebuilding; varying vec3 rebuildPoint;\n'+shader.fragmentShader.replace('void main() {',`void main() {
   if(rebuilding<1.){
    ${stone==='reveal'?profile+reveals:stone===true?profile:'float rim=3.;'}
    float limit=mix(rim,32.,rebuilding);
    // Exchange the decks from the gate outwards, including the depth pass.
    vec2 deck=vec2(rebuildPoint.x+9.50,-rebuildPoint.z+12.60);
    float run=dot(deck,vec2(.7547,.6561));
    bool crossing=abs(dot(deck,vec2(-.6561,.7547)))<1.55 && run> -8.1 && run<6.;
    bool replaced=run>8.-45.*rebuilding;
    ${stone==='modern'?'if(replaced)discard;':stone===false?
      'if(crossing && rebuildPoint.y<10.55){if(!replaced)discard;}else if(rebuildPoint.y>limit)discard;':
      'if(rebuildPoint.y>limit)discard;'}
   }`)
 }
}
export function restoration(scene,modern,phase,refresh){
 const materials=new Set(),temporary=[]
 const depth=[false,true,'modern','reveal'].map(stone=>{
  const m=new MeshDepthMaterial({depthPacking:RGBADepthPacking})
  clip(m,stone,phase)
  return m
 })
 for(const o of scene.children){
  if(!o.isMesh)continue
  const m=o.material,id=m.surfaceId
  if(o===modern){clip(m,'modern',phase);o.customDepthMaterial=depth[2];continue}
  if(o.name==='Drawbridge supports stone')continue
  if(['flags','smoke','household','yard'].includes(o.userData.option)){
   temporary.push(o)
   continue
  }
  if(!(id<=22||m.name==='Ogmore trial facing'||o.name.startsWith('Drawbridge')||o.name==='Keep window heads'))continue
  const stone=id===19?'reveal':[0,1,11,12,13,14,20,22].includes(id)||m.name==='Ogmore trial facing'
  if(!materials.has(m)){clip(m,stone,phase);materials.add(m)}
  o.customDepthMaterial=depth[stone==='reveal'?3:+stone]
 }
 const timeline=document.getElementById('timeline'),year=document.getElementById('year')
 const present=new Date().getFullYear(),target=1280
 let job=0,stored=null

 /** Drive the masonry, clock and year from the same eased progress. */
 function paint(value,era){
  phase.value=value
  modern.visible=value<.37
  document.body.dataset.era=era
  timeline.style.setProperty('--turn',(-value*4)+'turn')
  year.textContent=era==='ruin'?'Present day':era==='castle'?'c. '+target:
   String(Math.round(present+(target-present)*value))
  refresh()
 }
 // Keep the visitor's layer choices when the household and banners are
 // temporarily hidden, even if a setting changes during the reveal.
 function hideTemporary(){
  stored=temporary.map(o=>o.visible)
  for(const o of temporary)o.visible=false
 }
 function compare(value,settled){
  if(settled&&value===1){reset();return}
  if(!stored)hideTemporary()
  paint(value,settled?'ruin':'building')
 }
 function show(){
  cancelAnimationFrame(job)
  job=0
  compare(0,true)
 }
 function reset(){
  if(!stored)return
  cancelAnimationFrame(job)
  job=0
  temporary.forEach((o,i)=>{o.visible=stored[i]})
  stored=null
  paint(1,'castle')
 }
 /** The medieval guide starts only once the last frame is ready. */
 function rebuild(done){
  if(job)return
  if(!stored||matchMedia('(prefers-reduced-motion: reduce)').matches){
   reset()
   done()
   return
  }
  const start=performance.now()
  function move(now){
   const t=Math.max(0,(now-start)/4200)
   if(t>=1){
    reset()
    done()
    return
   }
   paint(t*t*(3-2*t),'building')
   job=requestAnimationFrame(move)
  }
  move(start)
 }
 document.body.dataset.era='castle'
 year.textContent='c. '+target
 return {show,reset,rebuild,compare,layersChanged(){if(stored)hideTemporary()}}
}
