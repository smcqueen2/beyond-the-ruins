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
 const button=document.getElementById('era')
 let job=0,ruin=false,stored=null
 function set(show,animate){
  cancelAnimationFrame(job)
  ruin=show
  const from=phase.value,to=show?0:1,start=performance.now()
  const duration=animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches?Math.abs(to-from)*4200:0
  if(show&&!stored)stored=temporary.map(o=>o.visible)
  button.textContent=show?'Rebuild castle':'Ruins today'
  document.body.dataset.era=show?'ruin':'building'
  function move(now){
   const u=duration?Math.max(0,Math.min(1,(now-start)/duration)):1
   phase.value=from+(to-from)*u*u*(3-2*u)
   if(stored)temporary.forEach((o,i)=>{o.visible=stored[i]&&phase.value>=.99})
   if(u===1&&!show){stored=null;document.body.dataset.era='castle'}
   refresh()
   job=u<1?requestAnimationFrame(move):0
  }
  move(start)
 }
 button.onclick=() => set(!ruin,!ruin)
 document.body.dataset.era='castle'
 return {reset(){if(ruin||job)set(false,false)},show(){set(true,false)}}
}
