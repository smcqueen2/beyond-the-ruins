import * as T from 'three'
import {chaworth} from './heraldry.js'
// Display-only UVs. The exported face order and lightmap coordinates stay fixed.
function orient(g,id){
 const {position:p,uv}=g.attributes,I=g.index.array
 const a=new T.Vector3(),u=a.clone(),v=u.clone(),d=u.clone()
 let counter=0
 for(let i=0;i<I.length;){
  const first=I[i]
  do{i+=3}while(i<I.length&&I[i]===first)
  const last=I[i-1]
  if(last-first!==3)continue
  a.fromBufferAttribute(p,first)
  u.fromBufferAttribute(p,first+1).sub(a)
  v.fromBufferAttribute(p,last).sub(a)
  if(id===2){
   if(Math.abs(u.y)>.001||v.y<.085||u.length()<1.4)continue
   // One photographed row per overlapping strip, including alternate joints.
   const start=uv.getY(first),row=counter++%30
   const offset=.137*Math.floor(start/2.7)
   for(let j=first;j<=last;j++)
    uv.setXY(j,uv.getX(j)*.633+offset,(row+(j>first+1?.944:.023))/30)
   continue
  }
  let long=u,short=v
  if(v.lengthSq()>u.lengthSq()){long=v;short=u}
  if(short.length()<.001||short.length()>.56)continue
  const width=short.length()
  long.normalize();short.normalize()
  const board=(first*37%10)*.1+.05
  const along=(first%13)/13
  for(let j=first;j<=last;j++){
   d.fromBufferAttribute(p,j).sub(a)
   uv.setXY(j,board+(d.dot(short)/width-.5)*.071,along+d.dot(long)/3.76)
  }
 }
}
function timber(m){
 m.normalScale.setScalar(.41)
 m.customProgramCacheKey=()=> 'beams'
 m.onBeforeCompile=s=>{
  // Follow the long edge of each brace and avoid repeating rows of nail heads.
  s.fragmentShader='vec2 oakUV(vec2 p){return vec2(p.x,.455+.31*abs(fract(p.y)*2.-1.));}\n'+s.fragmentShader
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
   vec3 grainA=texture2D(map,oakUV(vMapUv)).rgb;
   vec3 grainB=texture2D(map,oakUV(vMapUv+vec2(.20,.213))).rgb;
   diffuseColor.rgb*=mix(grainA,grainB,.37)*vec3(.92,.99,1.09);
  `).replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps.replaceAll('vNormalMapUv','oakUV(vNormalMapUv)'))
 }
}
export const washStrength={value:1}
function wall(m,tex){
 m.normalScale.setScalar(.92)
 m.customProgramCacheKey=()=> 'washedRubble'
 m.onBeforeCompile=s=>{
  s.uniforms.washStrength=washStrength
  s.uniforms.limeMap={value:tex['white_plaster_rough_01-Diffuse']}
  s.uniforms.grainMap={value:tex['rock_pitted_mossy-Diffuse']}
  s.vertexShader='varying vec3 masonryPoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nmasonryPoint=position;')
  s.fragmentShader='varying vec3 masonryPoint;uniform float washStrength;uniform sampler2D limeMap,grainMap;\n'+s.fragmentShader
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
   vec3 P=masonryPoint;
   vec2 p=vec2(.82*P.x+.59*P.z,P.y-.071*P.x+.098*P.z);
   vec2 q=vec2(.46*P.x-.88*P.z,P.y);
   float rough=texture2D(grainMap,p*.84).g;
   float stain=texture2D(grainMap,q*.079).g;
   float salt=texture2D(grainMap,p*vec2(.226,.104)+.48).r;
   float run=texture2D(grainMap,q*vec2(.41,.047)).g;
   float base=1.-smoothstep(7.4,10.46,P.y+2.6*(stain-.37)+.42*rough);
   float edge=min(abs(P.y-17.48),abs(P.y-13.37));
   float drip=(1.-smoothstep(.08,1.52,edge))*(.17+.76*run);
   // Soft-edged changes of coursing break up the repeated fieldstone scan.
   float areaMix=smoothstep(.18,.36,salt*.79+.22*rough);
   vec3 wallA=texture2D(map,vMapUv).rgb;
   vec3 wallB=texture2D(map,vMapUv*vec2(1.071,.954)+vec2(.406,.173)).rgb;
   vec3 laid=mix(wallA,wallB,areaMix);
   laid=mix(laid,vec3(dot(laid,vec3(.29,.56,.15))),.57);
   vec3 plaster=texture2D(limeMap,q*.52).rgb;
   float wash=smoothstep(.16,.54,.39*rough+.42*stain+.37*salt-.08*run);
   wash*=washStrength*.455*smoothstep(8.1,13.2,P.y+stain*2.1);
   vec3 chalk=vec3(.495,.445,.365)*(.61+.69*plaster.g);
   vec3 lime=mix(laid*vec3(1.15,1.23,1.28),chalk,clamp(wash,0.,.67));
   diffuseColor.rgb*=lime*clamp(.59+.79*stain+.6*rough,.61,1.33);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.46,.53,.398),base);
   diffuseColor.rgb*=1.-.34*drip;
  `).replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps.replace('texture2D( normalMap, vNormalMapUv )','mix(texture2D(normalMap,vNormalMapUv),texture2D(normalMap,vNormalMapUv*vec2(1.071,.954)+vec2(.406,.173)),areaMix)').replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale*(1.-.61*wash);'))
 }
}
export function surfaces(scene,tex){
 const done=new Set()
 scene.traverse(o=>{
  const m=o.material,id=m?.surfaceId
  if(id===undefined)return
  // Blend adjacent normals on worn corners while retaining broad stone faces.
  if(m.name==='Ewenny stones'){
   const {position,normal}=o.geometry.attributes,groups=new Map()
   for(let i=0;i<position.count;i++){
    const key=[position.getX(i),position.getY(i),position.getZ(i)].join('/')
    if(!groups.has(key))groups.set(key,[])
    groups.get(key).push(i)
   }
   for(let list of groups.values()){
    const avg=new T.Vector3(),n=new T.Vector3()
    for(const i of list)avg.add(n.fromBufferAttribute(normal,i))
    avg.normalize()
    for(const i of list){
     n.fromBufferAttribute(normal,i).lerp(avg,.76).normalize()
     normal.setXYZ(i,n.x,n.y,n.z)
    }
   }
  }
  if(id===10 && o.userData.option==='flags'){
   // The market canopy shares the wool, so isolate the heraldic cloth.
   const flag=o.material=m.clone()
   flag.name='Chaworth banner';flag.color.setHex(0xffffff)
   flag.map=chaworth();flag.roughness=.94
   flag.emissiveMap=flag.map;flag.emissive.setScalar(.085)
   return
  }
  if(id===10 && o.userData.option==='yard'){
   // Muted flax on the trestles and canopy. Keep the heraldic cloth independent.
   o.material=m.clone()
   o.material.color.setHex(0xf7ebd0)
   o.material.emissive.setHex(0x493623)
   o.material.map=tex['white_plaster_rough_01-Diffuse']
   o.material.roughness=.97
   o.material.surfaceId=id
   return
  }
  if([2,3,4,16].includes(id))orient(o.geometry,id)
  if(done.has(m))return
  done.add(m)
  if(id===0)wall(m,tex)
  if(id===2){m.normalScale.setScalar(.66);m.color.setHex(0x93a2ba)}
  if([3,4,16].includes(id))timber(m)
  if(id===7){m.color.setHex(0xf0f1ef);m.bumpMap=m.map;m.bumpScale=.008}
  if(id===1)m.color.setHex(0xe6e5df)
 })
}
