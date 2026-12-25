import * as T from 'three'
import {surfaceHeight} from './land.js'

// Small, local occlusion patches for close actors. Fit a grid to the
// actual terrain or deck, and fade with the sole's height above it.
export function contacts(scene,live){
 const capacity=24,segments=4,edge=segments+1
 const g=new T.BufferGeometry(),indices=[]
 const vertices=capacity*edge*edge
 const xyz=new T.BufferAttribute(new Float32Array(vertices*3),3).setUsage(T.DynamicDrawUsage)
 const mask=new T.BufferAttribute(new Float32Array(vertices*3),3).setUsage(T.DynamicDrawUsage)
 for(let k=0;k<vertices;k++)if(k%edge&&Math.floor(k/edge)%edge)
  indices.push(k-edge-1,k-1,k,k-edge-1,k,k-edge)
 g.setAttribute('position',xyz)
 g.setAttribute('contact',mask)
 g.setIndex(indices)
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  vertexShader:`attribute vec3 contact; varying vec3 shade;
   void main(){shade=contact;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 shade;
   void main(){
    float radius=dot(shade.xy,shade.xy);
    float occlusion=.34*exp(-3.8*radius)+.48*(1.-smoothstep(.03,.32,radius));
    gl_FragColor=vec4(.012,.008,.005,occlusion*shade.z*(1.-smoothstep(.65,1.,radius)));
   }`
 })
 const mesh=new T.Mesh(g,material)
 mesh.frustumCulled=false
 mesh.visible=false
 scene.add(mesh)
 const remove=live.register(mesh),p=new T.Vector3()
 let n=0
 function stamp(root,sole,pivot,floor,basket=false){
  p.copy(sole).applyMatrix4(root.matrix)
  const ground=floor??surfaceHeight(p.x,-p.z)
  const lift=p.y-ground-(basket?0:.083*root.scale.y)
  const strength=1-T.MathUtils.smoothstep(lift,0,basket?.26:.132)
  if(strength<=0)return
  const c=Math.cos(pivot),s=Math.sin(pivot)
  for(let i=0;i<edge;i++)for(let j=0;j<edge;j++){
   const u=j*2/segments-1,v=i*2/segments-1
   const x=u*(basket?.39:.168),z=basket?v*.38:.055+v*.269
   p.set(sole.x+c*x+s*z,0,sole.z+c*z-s*x).applyMatrix4(root.matrix)
   xyz.setXYZ(n,p.x,(floor??surfaceHeight(p.x,-p.z))+.007,p.z)
   mask.setXYZ(n++,u,v,strength)
  }
 }
 return {
  stamp,
  start(){n=0;mesh.visible=false},
  finish(){
   mesh.visible=n>0
   g.setDrawRange(0,n/(edge*edge)*segments*segments*6)
   xyz.needsUpdate=mask.needsUpdate=true
  },
  dispose(){remove();scene.remove(mesh);g.dispose();material.dispose()}
 }
}
