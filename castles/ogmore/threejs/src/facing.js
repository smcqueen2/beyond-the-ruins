import {surfaceHeight} from './land.js'
import * as T from 'three'
import mix from './stone.json'

// Each block has eight front vertices and eight four-vertex bevels.
// Separate pigment, tool marks and edge response from the geometry seed.
export function facingMaterial(object,tex,washStrength){
 const m=object.material,g=object.geometry
 const {position,color}=g.attributes
 const attr=new Float32Array(position.count*4)
 if(position.count%40)throw Error('Unexpected facing topology')
 for(let start=0;start<position.count;start+=40){
  const seed=Math.sin((start/40+19)*37.177)*3321.61
  const type=seed-Math.floor(seed)
  const level=color.getX(start)
  const x=position.getX(start),z=position.getZ(start),h=position.getY(start)
  const dx=position.getX(start+1)-x,dz=position.getZ(start+1)-z
  // Project the shared weather map along the closest of two wall axes.
  // Negative ground encodes the second projection without another varying.
  const grade=(h<12?surfaceHeight(x,-z):5)
  const ground=Math.abs(.60181*dx+.79864*dz)<Math.abs(.79864*dx-.60181*dz)?-grade:grade
  for(let j=0;j<40;j++){
   const i=start+j
   attr[4*i]=type
   attr[4*i+1]=level
   attr[4*i+2]=j<8?1:[.92,.24,.24,.92][j%4]
   attr[4*i+3]=ground
  }
 }
 g.setAttribute('mineral',new T.BufferAttribute(attr,4))
 m.bumpMap=m.map;m.bumpScale=mix.bumpMetres
 m.customProgramCacheKey=()=> 'ogmore-split-faced'
 m.onBeforeCompile=s=>{
  s.uniforms.powder={value:tex['white_plaster_rough_01-Diffuse']}
  s.uniforms.striation={value:tex['old_stone_wall-Diffuse']}
  s.uniforms.washStrength=washStrength
  s.uniforms.baseStone={value:new T.Vector3(...mix.dry)}
  s.uniforms.shell={value:new T.Vector3(...mix.shell)}
  s.uniforms.mottling={value:mix.mottling}
  s.vertexShader='attribute vec4 mineral; varying vec3 stoneP; varying vec4 minerals;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n stoneP=position;minerals=mineral;')
  s.fragmentShader='varying vec3 stoneP; varying vec4 minerals; uniform sampler2D powder,striation; uniform float washStrength,mottling; uniform vec3 baseStone,shell;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec2 loc=vec2(dot(stoneP.xz,minerals.w>0.?vec2(.60181,.79864):vec2(.79864,-.60181)),stoneP.y);
   float origin=minerals.x;
   float bevel=minerals.z;
   vec3 mineralMap=texture2D(map,vMapUv).rgb;
   float cleft=dot(mineralMap,vec3(.24,.67,.09));
   float flint=texture2D(map,loc*.33+.18).b;
   float pore=texture2D(powder,vMapUv*2.76).r;
   float strata=texture2D(map,loc*vec2(.064,.215)).g;
   float rivulet=texture2D(map,loc*vec2(1.51,.103)+.27).g;
   float beds=smoothstep(.11,.54,strata*.61+flint*.31+.18*rivulet);
   float localSun=smoothstep(.11,.49,cleft+.08*pore);
   vec3 pigment=mix(baseStone,shell,smoothstep(.04,.99,origin));
   pigment*=mix(vec3(.78,.82,.87),vec3(1.09,1.02,.93),beds);
   float vein=texture2D(striation,loc*vec2(.32,.53)+mineralMap.rb*.16).r;
   float hardness=clamp(.81+mottling*(cleft-.27)+.57*(pore-.26)+.08*(minerals.y-.93)+.73*(vein-.25),.39,1.6);
   float slurry=smoothstep(.35,.63,.55*pore+.52*cleft+.36*flint+.12*origin+.12*vein);
   float runOff=(1.-smoothstep(0.,1.75,mod(17.7-loc.y+5.16,5.16)))*rivulet;
   vec3 chalk=mix(pigment*hardness,vec3(.53,.466,.36)*(.62+.72*pore),washStrength*slurry*.84);
   chalk=mix(chalk,vec3(.34,.30,.24)*(.66+pore),.54*(1.-bevel));
   float groundDist=stoneP.y-abs(minerals.w);
   float damp=1.-smoothstep(.035,1.18,groundDist+.60*(vein-.23)+.33*(flint-.26));
   float moss=smoothstep(.18,.56,.74*strata+.66*flint+.3*pore);
   chalk*=mix(vec3(1.),mix(vec3(.54,.57,.55),vec3(.44,.57,.31),moss),damp);
   diffuseColor.rgb*=chalk*mix(.72,1.,bevel)*(1.-.51*runOff)/mix(1.,minerals.y,.71);
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor=clamp(.94-.18*localSun+.095*(1.-bevel)-.16*runOff-.17*damp,.53,1.);
  `)
 }
}
// All triangles of a stone stay in the same spatial cell. The cells share
// vertex buffers, texture and illumination. Only their index lists differ.
export function clusterFacing(scene){
 const stats=scene.userData.masonry={stones:0,cells:0,triangles:0}
 for(const o of [...scene.children]){
  if(o.material?.name!=='Ogmore trial facing')continue
  const g=o.geometry,p=g.attributes.position,I=g.index.array
  if(I.length!==p.count/40*66)throw Error('Invalid masonry indices')
  const parts=new Map(),v=new T.Vector3()
  for(let j=0;j<p.count;j+=40){
   v.fromBufferAttribute(p,j)
   const key=Math.floor((v.x+6)/14)+Math.floor((v.z+4)/14)*64+Math.floor((v.y-3)/12)*4096
   if(!parts.has(key))parts.set(key,{box:new T.Box3(),starts:[]})
   const part=parts.get(key)
   part.starts.push(j/40*66)
   for(let k=0;k<8;k++)part.box.expandByPoint(v.fromBufferAttribute(p,j+k))
  }
  stats.stones+=p.count/40;stats.triangles+=I.length/3
  scene.remove(o)
  for(const {box,starts} of parts.values()){
   const sub=new T.BufferGeometry(),ix=new Uint32Array(starts.length*66)
   for(const [key,buffer] of Object.entries(g.attributes))sub.setAttribute(key,buffer)
   starts.forEach((offset,j)=>ix.set(I.subarray(offset,offset+66),j*66))
   sub.setIndex(new T.BufferAttribute(ix,1))
   sub.boundingBox=box.expandByScalar(.095)
   sub.boundingSphere=box.getBoundingSphere(new T.Sphere())
   const piece=new T.Mesh(sub,o.material)
   piece.name='Facing '+(++stats.cells)
   piece.userData.option=o.userData.option
   piece.castShadow=piece.receiveShadow=true
   scene.add(piece)
  }
 }
}
