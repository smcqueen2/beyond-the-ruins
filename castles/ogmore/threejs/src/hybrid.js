import * as T from 'three'
import {collect,V} from './model.js'
export const pass={value:0}
let atlas=null,settings=null,problem='',chosen=1,lighting=0
let variant=false
export function setVariant(value){variant=value;switchPass()}
export function current(){return pass.value}
export function switchPass(value=chosen,sun=lighting){
 chosen=value;lighting=sun
 pass.value=atlas&&!variant&&sun===0?chosen:0
 for(const el of document.querySelectorAll('.gi')){
  el.value=pass.value;el.disabled=!atlas||variant||sun!==0
  el.options[0].textContent=problem?'Original · no map':variant?'Live · details':sun?'Original · preset':'A · Original'
 }
 return pass.value
}
export function fallback(){return problem}
export async function loadBake(){
 try{
  if(!window.GATE_LIGHT)throw Error('Map missing or stale')
  settings=window.GATE_LIGHT
  const t=await new T.TextureLoader().loadAsync(settings.image)
  if(t.image.width!==settings.w||t.image.height!==settings.h)throw Error('Incomplete map')
  t.flipY=false;t.colorSpace=T.NoColorSpace;t.generateMipmaps=false
  t.magFilter=t.minFilter=T.LinearFilter
  atlas=t
  collect((id,zone,m,p,c,b)=>{
   const uv=settings.coords[id]
   for(let j=0;j<p.length;j++)b.lm.push(uv?uv[2*j]/settings.w:-1,uv?uv[2*j+1]/settings.h:-1)
  })
 }catch(e){problem=e.message;console.warn('Lighting fallback',problem)}
}
function decorate(material,probe=null){
 const prior=material.onBeforeCompile
 const key=material.customProgramCacheKey()
 material.customProgramCacheKey=()=>key+(probe?'sixDirections':'gateLighting')
 material.onBeforeCompile=(s,r)=>{
  prior.call(material,s,r)
  s.uniforms.technique=pass
  if(!probe){
   s.uniforms.energyMap={value:atlas}
   s.vertexShader='attribute vec2 bakeUV; varying vec2 vBake;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBake=bakeUV;')
  }else s.uniforms.coeff={value:probe}
  const head=probe?'uniform vec3 coeff[6];':'uniform sampler2D energyMap; varying vec2 vBake;'
  const value=probe?`
    vec3 axisN=inverseTransformDirection(normal,viewMatrix);
    vec3 energy=(axisN.x>0.?coeff[0]:coeff[1])*axisN.x*axisN.x+
       (axisN.z<0.?coeff[2]:coeff[3])*axisN.z*axisN.z+
       (axisN.y>0.?coeff[4]:coeff[5])*axisN.y*axisN.y;
    bool mapped=technique>0;
  `:`
    bool mapped=technique>0 && vBake.x>0.0;
    vec3 encoded=texture2D(energyMap,vBake).rgb;
    vec3 energy=encoded*encoded;
  `
  // DIFFUSE without COLOR returns irradiance divided by pi for a white Lambertian.
  // Replace the hemisphere term before Three.js evaluates its diffuse BRDF.
  s.fragmentShader='uniform int technique; '+head+'\n'+s.fragmentShader
   .replace('#include <lights_fragment_end>',value+'\nif(mapped){\n  float level=dot(energy,vec3(.2126,.7152,.0722));\n  float fill=technique==3?1.+.9*(1.-smoothstep(.07,.38,level)):1.;\n  irradiance=PI*energy*fill;\n}\n#include <lights_fragment_end>')
   .replace('#include <dithering_fragment>',`#include <dithering_fragment>
    if(mapped){
      if(technique==2)gl_FragColor.rgb=energy;
      gl_FragColor.a=0.5;
    }`)
 }
}
export function install(scene){
 collect(null)
 if(!atlas){switchPass();return}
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
 if(atlas)decorate(mat,coeff)
 scene.add(ball)
 return (fraction=null)=>{
  ball.visible=fraction!==null&&!!atlas
  if(!ball.visible)return
  const last=settings.positions.length-1
  const t=Math.max(0,Math.min(1,fraction))*last,i=Math.min(last-1,Math.floor(t))
  ball.position.copy(V(...settings.positions[i])).lerp(V(...settings.positions[i+1]),t-i)
  for(let k=0;k<6;k++)coeff[k].fromArray(settings.probes[i][k]).lerp(new T.Vector3(...settings.probes[i+1][k]),t-i)
 }
}
