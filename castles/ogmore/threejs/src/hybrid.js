import {fitGate} from './gate-clearance.js'
import * as T from 'three'
import {collect,V} from './model.js'
export const pass={value:0},indoor={value:0}
// The lightmaps share a daylight exposure. When the eye is inside the
// offices, lift the deep shadows with a soft approximation of window light.
// Suppress bright reverse faces on the single-sided slates and iron straps.
const roomLight=`
  if(insideRange>0.){
    vec2 d=yardPoint.xz-vec2(13.7991,8.0662);
    vec3 p=vec3(dot(d,vec2(.895414,-.445234)),dot(d,vec2(-.445234,-.895414)),yardPoint.y);
    float mask=1.-smoothstep(.0,.24,max(max(abs(p.x)-6.71,abs(p.y)-2.4),abs(p.z-12.4)-3.));
    float win=min(abs(p.x+.14),min(abs(p.x+3.15),abs(p.x+5.39)));
    vec3 delta=vec3(win,2.67-p.y,11.13-p.z);
    vec3 end=vec3(6.87-abs(p.x),.35-p.y,11.13-p.z);
    float spill=1./(1.+dot(delta,delta))+1./(1.+dot(end,end));
    float bounce=.029+.158*spill+.008*normalWorld.y;
    vec3 local=vec3(.96,.98,1.0)*bounce*(1.+tilt*.55);
    local+=min(energy*1.8,vec3(.049))*skyResponse;
    irradiance=mix(irradiance,PI*local,insideRange*mask);
  }
`
let atlas=null,settings=null,problem='',chosen=1,lighting=0
const energyMap={value:null},bounced={value:null},skyGain={value:1},sunGain={value:1}
const suns=[]
let variant=false,updateProbe=()=>{}
export function setVariant(value){variant=value;switchPass()}
export function current(){return pass.value}
export function switchPass(value=chosen,sun=lighting){
 chosen=value;lighting=sun
 pass.value=atlas&&!variant?chosen:0
 bounced.value=suns[sun]||suns[0]
 skyGain.value=[1,1.03,1.12,1.48][sun]
 sunGain.value=sun===3?0:1
 updateProbe()
 for(const el of document.querySelectorAll('.gi')){
  el.value=pass.value;el.disabled=!atlas||variant
  el.options[0].textContent=problem?'Original · no map':variant?'Live · details':'A · Original'
 }
 return pass.value
}
export function fallback(){return problem}
// Geometry needs the chart coordinates, but the image pixels are only
// consumed by the first draw. Let the browser download them during construction.
export async function loadBake(loaded){
 try{
  if(!window.GATE_LIGHT)throw Error('Map missing or stale')
  settings=window.GATE_LIGHT
  if(typeof settings.coords==='string'){
   const response=await fetch(settings.coords)
   if(!response.ok)throw Error('Missing light charts')
   settings.coords=await response.json()
  }
  let frontUV,edge
  collect((id,zone,m,p,c,b)=>{
   fitGate(id,zone,m,p)
   let uv=settings.coords[id]
   if(zone==='facing'){frontUV=uv;edge=0}
   if(zone==='arrises'&&frontUV){
    // Pull the narrow stone bevel back to the two adjacent chart corners.
    // Keep edge irradiance continuous even below one lightmap texel.
    const next=(edge+2)%frontUV.length
    uv=[edge,edge,next,next].flatMap(k=>frontUV.slice(k,k+2))
    edge=next
   }
   for(let j=0;j<p.length;j++)b.lm.push(uv?uv[2*j]/settings.w:-1,uv?uv[2*j+1]/settings.h:-1)
  })
 }catch(e){
  collect(fitGate)
  problem=e.message
  console.warn('Lighting fallback',problem)
  return
 }
 async function map(url,scale){
  const t=await new T.TextureLoader().loadAsync(url)
  if(t.image.width!==settings.w/scale||t.image.height!==settings.h/scale)throw Error('Incomplete light map')
  t.flipY=false;t.colorSpace=T.NoColorSpace;t.generateMipmaps=false
  t.magFilter=t.minFilter=T.LinearFilter
  loaded(t)
  return t
 }
 // Ordinary visits only use the afternoon atlas. Keep every preset
 // immediately available in the offline file and for reference URLs.
 const lazy=!settings.image.startsWith('data:')&&!location.search&&
  (['','#entrance','#ruins'].includes(location.hash)||location.hash.startsWith('#tour-'))
 const solar=lazy?settings.solar.slice(0,1):settings.solar
 const ready=Promise.all([map(settings.image,1),...solar.map(url=>map(url,2))])
  .then(([energy,...solar])=>{atlas=energy;energyMap.value=energy;suns.push(...solar)})
  .catch(e=>{problem=e.message;console.warn('Lighting fallback',problem)})
 return {ready,extra:lazy?async()=>{
  const extra=await Promise.all(settings.solar.slice(1).map(url=>map(url,2)))
  suns.push(...extra)
 }:null}
}
function decorate(material,probe=null){
 const prior=material.onBeforeCompile
 const key=material.customProgramCacheKey()
 material.customProgramCacheKey=()=>key+(probe?'sixDirections':'gateLighting')
 material.onBeforeCompile=(s,r)=>{
  prior.call(material,s,r)
  s.uniforms.technique=pass
  s.uniforms.insideRange=indoor
  if(!probe){
   s.uniforms.energyMap=energyMap
   Object.assign(s.uniforms,{bounced,skyGain,sunGain})
   s.vertexShader='attribute vec2 bakeUV; varying vec2 vBake;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBake=bakeUV;')
  }else s.uniforms.coeff={value:probe}
  const head=probe?'uniform vec3 coeff[6];':'uniform float skyGain,sunGain; uniform sampler2D energyMap,bounced; varying vec2 vBake;'
  const value=probe?`
    vec3 axisN=transformNormalByInverseViewMatrix(normal,viewMatrix);
    vec3 energy=(axisN.x>0.?coeff[0]:coeff[1])*axisN.x*axisN.x+
       (axisN.z<0.?coeff[2]:coeff[3])*axisN.z*axisN.z+
       (axisN.y>0.?coeff[4]:coeff[5])*axisN.y*axisN.y;
    bool mapped=technique>0;
  `:`
    bool mapped=technique>0 && vBake.x>0.0;
    vec3 encoded=texture2D(energyMap,vBake).rgb;
    vec3 solar=texture2D(bounced,vBake).rgb;
    vec3 energy=encoded*encoded*skyGain+solar*solar*sunGain;
  `
  // DIFFUSE without COLOR returns irradiance divided by pi for a white Lambertian.
  // Replace the hemisphere term before Three.js evaluates its diffuse BRDF.
  s.fragmentShader='uniform int technique; uniform float insideRange; '+head+'\n'+s.fragmentShader
   .replace('#include <lights_fragment_end>',value+'\nif(mapped){\n  float level=dot(energy,vec3(.2126,.7152,.0722));\n  float fill=1.+(technique==3?1.68:1.01)*(1.-smoothstep(.025,.27,level));\n  vec3 yardPoint=cameraPosition-vViewPosition*mat3(viewMatrix);\n  float linen=(1.-smoothstep(.42,1.,length((yardPoint-vec3(-.64,9.22,-19.24))/vec3(4.83,2.52,3.72))));\n  vec3 normalWorld=normal*mat3(viewMatrix);\n  vec3 flatWorld=nonPerturbedNormal*mat3(viewMatrix);\n  float tilt=clamp(normalWorld.y-flatWorld.y,-.65,.65);\n  float skyResponse=1.+tilt*.59;\n  irradiance=PI*(energy*fill*skyResponse+vec3(.29,.208,.126)*linen*(1.-smoothstep(.18,.43,level)));'+roomLight+'\n}\n#include <lights_fragment_end>')
   .replace('#include <dithering_fragment>',`#include <dithering_fragment>
    if(mapped){
      if(technique==2)gl_FragColor.rgb=energy;
      gl_FragColor.a=0.5;
    }`)
 }
}
export function install(scene){
 collect(null)
 if(!settings?.coords||problem){switchPass();return}
 settings.coords=null
 const seen=new Set()
 scene.traverse(obj=>{
  if(obj.geometry?.hasAttribute('bakeUV')&&!seen.has(obj.material)){seen.add(obj.material);decorate(obj.material)}
 })
 switchPass()
}
export function probeBall(scene){
 const coeff=Array.from({length:6},()=>new T.Vector3())
 const mat=new T.MeshStandardMaterial({color:0xb2b2b2,roughness:1})
 const ball=new T.Mesh(new T.SphereGeometry(.24,48,32),mat)
 ball.visible=false;ball.receiveShadow=true
 if(settings&&!problem)decorate(mat,coeff)
 scene.add(ball)
 let fraction=null
 updateProbe=()=>{
  ball.visible=fraction!==null&&!!atlas
  if(!ball.visible)return
  const last=settings.positions.length-1
  const t=Math.max(0,Math.min(1,fraction))*last,i=Math.min(last-1,Math.floor(t))
  ball.position.copy(V(...settings.positions[i])).lerp(V(...settings.positions[i+1]),t-i)
  const sample=(j,k)=>new T.Vector3(...settings.probes[j][k]).multiplyScalar(skyGain.value)
   .addScaledVector(new T.Vector3(...settings.solarProbes[lighting%3][j][k]),sunGain.value)
  for(let k=0;k<6;k++)coeff[k].copy(sample(i,k)).lerp(sample(i+1,k),t-i)
 }
 return value=>{fraction=value;updateProbe()
 }
}
