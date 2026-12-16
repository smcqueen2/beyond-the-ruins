import * as T from 'three'
import {axis,plan,V} from './model.js'

// A gust travels north across the site. The mast frame fixes the mean bearing.
const keep=axis(plan.keep)[0]
const flue=keep.sub(2.65,3.72)
export const flow=keep.a+1.06
export const breeze={clock:{value:0},strength:{value:1},heading:{value:new T.Vector2(Math.cos(flow),Math.sin(flow))}}
export function gust(t,x,y){
 const phase=1.42*t+.041*x-.23*y
 return .82+.23*Math.sin(phase)+.12*Math.sin(2.14*phase+.32*x)
}
const flex=`
 uniform float clock,strength;
 uniform vec2 heading;
 attribute float leverage;
 vec3 moving(vec3 p){
   vec2 xy=vec2(p.x,-p.z);
   float phase=1.42*clock+.041*xy.x-.23*xy.y;
   float surge=.82+.23*sin(phase)+.12*sin(2.14*phase+.32*xy.x);
   float t=clock*4.26+.73*xy.x-1.92*xy.y+p.y;
   vec2 d=heading*(surge+.23*sin(t))+.29*vec2(-heading.y,heading.x)*sin(.67*t+phase);
   return p+strength*leverage*vec3(d.x,-.093*dot(d,d),-d.y);
 }`
export function animatePlants(obj,values){
 const g=obj.geometry
 g.setAttribute('leverage',new T.Float32BufferAttribute(values,1))
 g.boundingSphere.radius+=.34
 function bind(m){
  const prior=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+'-wind'
  m.onBeforeCompile=(s,r)=>{
   prior.call(m,s,r)
   Object.assign(s.uniforms,breeze)
   s.vertexShader=flex+'\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=moving(position);')
  }
 }
 bind(obj.material)
 if(obj.castShadow){
  const {alphaTest,map,side}=obj.material
  bind(obj.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map,alphaTest,side}))
 }
}
export function chimney(scene){
 // A column of overlapping particles. Each carries the gust history of
 // its release time, rises by buoyancy and dissipates as it entrains air.
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{sunlit:{value:1}},
  vertexShader:`varying vec2 st;varying float opacity;
   attribute float alpha;
   void main(){st=uv;opacity=alpha;
    vec4 p=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
    p.xy+=position.xy*instanceMatrix[0].x;
    gl_Position=projectionMatrix*p;}`,
  fragmentShader:`varying vec2 st;varying float opacity;uniform float sunlit;
   float hash(vec2 q){return fract(sin(dot(q,vec2(12.09,71.45)))*6143.23);}
   float noise(vec2 p){
    vec2 q=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(q),hash(q+vec2(1,0)),f.x),mix(hash(q+vec2(0,1)),hash(q+1.),f.x),f.y);
   }
   void main(){
    float cloud=.56*noise(st*4.)+.29*noise(st*9.)+.15*noise(st*21.);
    float radius=length(st-.5)+.32*(cloud-.5);
    float a=(1.-smoothstep(.04,.49,radius))*opacity*(.52+cloud);
    gl_FragColor=vec4(mix(vec3(.185,.18,.179),vec3(.43,.408,.38),sunlit*cloud),a);
   }`
 })
 const count=84,geo=new T.PlaneGeometry(1,1)
 const opacity=new T.InstancedBufferAttribute(new Float32Array(count),1)
 geo.setAttribute('alpha',opacity)
 const obj=new T.InstancedMesh(geo,material,count)
 obj.name='Hearth smoke';obj.frustumCulled=false;obj.userData.option='smoke'
 scene.add(obj)
 const matrix=new T.Matrix4()
 return (t,intensity)=>{
  material.uniforms.sunlit.value=intensity
  for(let j=0;j<count;j++){
   const age=(j/count+t/8)%1,life=8*age,born=t-life
   const s=gust(born,flue.x,flue.y)
   const d=(life-.64*(1-Math.exp(-life/.64)))*(1.43+.48*s)*breeze.strength.value
   const swirl=(.12+.85*age)*Math.sin(born*2.46+.63*life)+.32*age*Math.cos(j*1.37)
   const h=26.41+.87*life+.15*life*s+age*.64*Math.cos(2.71*born)
   const w=.47+age*4.6
   matrix.makeScale(w,w,w).setPosition(V(flue.x+d*Math.cos(flow)+swirl,flue.y+d*Math.sin(flow),h))
   obj.setMatrixAt(j,matrix)
   opacity.setX(j,.139*Math.min(1,age*28)*Math.pow(1-age,1.8)*(.86+.23*Math.sin(born*2.3)))
  }
  opacity.needsUpdate=obj.instanceMatrix.needsUpdate=true
 }
}
