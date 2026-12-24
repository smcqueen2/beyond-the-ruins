import {MeshDepthMaterial,RGBADepthPacking} from 'three'

// Cadw listing 21793 describes the higher south-west keep wall and eastern
// curtain, the gateway, cellar and low domestic ranges. This is a silhouette
// study, not a survey. Cut the actual masonry in world coordinates, including
// its real openings, so orbit and reflection remain aligned through the reveal.
const profile=`
 vec2 site=vec2(rebuildPoint.x,-rebuildPoint.z);
 vec2 delta=site-vec2(-6.2,4.);
 vec2 tower=vec2(dot(delta,vec2(.799,.602)),dot(delta,vec2(-.602,.799)));
 vec2 course=floor(site*2.7);
 float chip=fract(sin(dot(mod(course,91.),vec2(31.4,17.7)))*131.2);
 float rim=10.2+1.9*smoothstep(9.,25.,site.x)-1.8*smoothstep(16.,24.,site.y);
 if(abs(tower.x)<5.6 && abs(tower.y)<7.8){
   rim=11.8+8.8*(1.-smoothstep(-4.,-.5,tower.x))-.025*tower.y*tower.y;
 }
 if(distance(site,vec2(-14.25,5.))<2.05)rim=17.45;
 if(distance(site,vec2(-2.6,-7.))<3.25)rim=13.;
 if(distance(site,vec2(17.,10.))<6.)rim=9.35;
 rim+=floor((chip-.5)*4.)*.19+.21*sin(site.x*3.+site.y);
`
function clip(material,stone,phase){
 const before=material.onBeforeCompile,key=material.customProgramCacheKey()
 material.customProgramCacheKey=()=>key+'-ogmore-'+stone
 material.onBeforeCompile=function(shader,renderer){
  before.call(this,shader,renderer)
  shader.uniforms.rebuilding=phase
  shader.vertexShader='varying vec3 rebuildPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',
    '#include <project_vertex>\nrebuildPoint=(modelMatrix*vec4(transformed,1.)).xyz;')
  shader.fragmentShader='uniform float rebuilding; varying vec3 rebuildPoint;\n'+shader.fragmentShader.replace('void main() {',`void main() {
   if(rebuilding<1.){
    ${stone?profile:'float rim=3.;'}
    float limit=mix(rim,32.,rebuilding);
    if(rebuildPoint.y>limit)discard;
   }`)
 }
}
export function restoration(scene,refresh){
 const phase={value:1},materials=new Set(),temporary=[]
 const depth=[false,true].map(stone=>{
  const m=new MeshDepthMaterial({depthPacking:RGBADepthPacking})
  clip(m,stone,phase)
  return m
 })
 for(const o of scene.children){
  if(!o.isMesh)continue
  const m=o.material,id=m.surfaceId
  if(o.name==='Drawbridge supports stone')continue
  if(['flags','smoke','household','yard'].includes(o.userData.option)||o.name.startsWith('Drawbridge')){
   temporary.push(o)
   continue
  }
  if(!(id<=22||m.name==='Ogmore trial facing'))continue
  const stone=[0,1,11,12,13,14,19,20,22].includes(id)||m.name==='Ogmore trial facing'
  if(!materials.has(m)){clip(m,stone,phase);materials.add(m)}
  o.customDepthMaterial=depth[+stone]
 }
 const timeline=document.getElementById('timeline'),year=document.getElementById('year')
 const present=new Date().getFullYear(),target=1280
 let job=0,stored=null

 /** Drive the masonry, clock and year from the same eased progress. */
 function paint(value,era){
  phase.value=value
  document.body.dataset.era=era
  timeline.style.setProperty('--turn',(-value*4)+'turn')
  year.textContent=era==='ruin'?'Present day':era==='castle'?'c. '+target:
   String(Math.round(present+(target-present)*value))
  refresh()
 }
 function show(){
  cancelAnimationFrame(job)
  job=0
  if(!stored)stored=temporary.map(o=>o.visible)
  for(const o of temporary)o.visible=false
  paint(0,'ruin')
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
 return {show,reset,rebuild}
}
