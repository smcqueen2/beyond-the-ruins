import * as T from 'three'
import {practiceDuration,practiceTime} from './drill.js'
import {footfalls} from './panels.js'

// Derive every wisp from a grounded shoe in the rehearsal. Each draw
// covers at most a second of motion, including across the recovery seam.
export function yardDust(scene,live){
 const g=new T.PlaneGeometry(1,1)
 const m=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`varying vec3 cloud;
   void main(){
    vec4 p=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
    p.xy+=position.xy*instanceMatrix[0].x;
    cloud=vec3(uv*2.-1.,instanceMatrix[1].y);
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`varying vec3 cloud;
   void main(){
    vec2 q=cloud.xy;
    float edge=dot(q,q)+.085*sin(9.*q.x+sin(7.*q.y))*sin(13.*q.y);
    float soft=1.-smoothstep(.04,.91,edge);
    gl_FragColor=vec4(.35,.238,.139,soft*soft*cloud.z);
   }`
 })
 const mesh=new T.InstancedMesh(g,m,64)
 mesh.frustumCulled=mesh.visible=false
 const matrix=new T.Matrix4()
 scene.add(mesh)
 const remove=live.register(mesh)
 function pose(time,state){
  const beat=practiceTime(time)%practiceDuration
  mesh.count=0
  for(const {id,t,p} of footfalls){
   if(state[id]!=='full')continue
   const age=(beat+practiceDuration-t)%practiceDuration
   if(age>=.92)continue
   for(let i=0;i<12;i++){
    const u=age/(.48+.04*i)
    if(u>=1)continue
    const phase=2.4*i+t
    const r=.065+.22*u
    const opacity=.105*Math.sin(Math.PI*Math.sqrt(u))*(1-u)
    matrix.makeScale(.1+u*.35,opacity,1)
    matrix.setPosition(p.x+r*Math.cos(phase)+.085*u,p.y+.023+u*(.086+.01*i),p.z+r*Math.sin(phase))
    mesh.setMatrixAt(mesh.count++,matrix)
   }
  }
  mesh.visible=mesh.count>0
  if(mesh.visible)mesh.instanceMatrix.needsUpdate=true
 }
 return {pose,dispose(){remove();scene.remove(mesh);mesh.dispose();g.dispose();m.dispose()}}
}
