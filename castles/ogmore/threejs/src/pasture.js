import {Uint8BufferAttribute} from 'three'
import {flockMotion} from './flock.js'

// A lighter cut of the same Welsh pasture animals. Reuse the stand-ins'
// one material, palette and shadow draw at all three grazing positions.
export function pasture({bone,profile,oval,pos,colours}){
 const bodies=[],legs=[],heads=[],necks=[],piles=[]
 const wool=0xc7bba1,sock=0x5b4737,dark=0x2d211a
 const {sin,cos}=Math
 // Turn a section along the spine. Give the top locks more light,
 // the undercoat a warm shadow and the haunches an uneven outline.
 function spine(tint,rows,n,pile=0){
  const start=pos.length
  profile(tint,rows,n,pile)
  if(pile)piles.push([start/3,pos.length/3,255])
  for(let i=start;i<pos.length;i+=3){
   const x=pos[i],z=pos[i+1],y=-pos[i+2]
   pos[i+1]=y;pos[i+2]=z
   const f=sin(56*x-33*z)*cos(49*y+29*z)+.54*cos(71*x+46*y+13*z)
   if(pile){pos[i]*=1+.025*f;pos[i+1]*=1+.019*f}
   const shade=pile?.81+.88*y+.21*f:.88+1.4*y
   for(let j=i;j<i+3;j++)colours[j]=Math.min(255,Math.round(shade*colours[j]))
  }
 }
 for(const fleece of [wool,0xb7ac96,0xc1b39a]){
  bodies.push(bone())
  spine(fleece,[[-536,0,0],[-515,122,116],[-447,216,211,-5],[-392,253,249,-14],[-314,271,269,-20],[-236,267,266,-14],[-175,256,263,-8],[-104,251,259],[-32,247,257],[38,245,261],[108,246,263,-11],[171,247,267,-21],[228,244,268,-30],[294,237,264,-32],[361,218,251,-29],[426,186,203,-21],[481,131,153,-16],[536,0,0]],19,4)
  profile(0xb19d7f,[[-194,0,0,-539],[-143,39,47,-541],[-75,61,61,-529],[19,63,49,-501],[76,0,0,-481]],7)
  for(let j=0;j<4;j++){
   legs.push(bone())
   const heel=j<2?-4:-23
   profile(0x392920,[[0,0,0],[3,26,24,3,.46],[14,34,44,17,.66],[34,36,44,16],[63,29,34,2]],6)
   profile(sock,[[44,24,26,4,.74],[77,30,33],[169,22,24,heel],[206,37,36,heel],[273,44,46,0,.54],[321,41,40]],6)
   const haunch=pos.length/3
   profile(0xbfac8b,[[220,30,34,heel,.38],[252,58,63,0,.63],[368,84,103,0,.92],[462,90,102],[537,65,75]],7,4)
   piles.push([haunch,pos.length/3,132])
  }
  necks.push(bone())
  spine(fleece,[[-261,0,0],[-139,142,144],[-31,173,167],[77,166,155],[193,117,122],[267,0,0]],11,8)
  heads.push(bone())
  spine(0x5b463a,[[-142,0,0],[-87,105,109],[-9,116,125],[67,100,106,15],[112,83,84,25],[167,66,68,51],[211,57,48,76],[230,0,0,79]],10)
  const crown=pos.length/3
  // Ease the top of the fleece below the moving palm.
  profile(fleece,[[-8,87,92,-36,.68],[47,132,127,-37],[91,139,133,-34],[118,114,91,-47],[138,90,51,-63,1,-19],[150,49,25,-52,1,-44],[151,0,0,-52,1,-40]],12,4)
  piles.push([crown,pos.length/3,195])
  oval(0x3e2d25,0,-106,147,51,27,68)
  oval(dark,0,-80,209,53,31,25)
  for(const s of [-1,1]){
   oval(0x120e0b,29*s,-78,230,12,7,5,5)
   oval(0x291d16,94*s,20,72,14,17,29,6)
   oval(0x9c8e70,107*s,25,79,3,4,6,4)
   const ear=pos.length
   profile(sock,[[72,23,12,-25],[137,42,29,-49],[195,34,23,-67],[258,0,0,-90]],6)
   for(let i=ear;i<pos.length;i+=3){
    const x=pos[i+1]
    pos[i+1]=.107-.19*x-s*pos[i]
    pos[i]=s*x
    if(pos[i+2]>-.045&&x>.11)colours[i]=47
   }
  }
 }
 const pose=flockMotion(bodies,legs,heads,necks,(part,i,matrix)=>part[i].matrixWorld.copy(matrix))
 // Bind the curl to the fleece, then feather out anything smaller than
 // a pixel. Keep the bare shanks, muzzles and household clothing clear.
 function coat(mesh){
  const mask=new Uint8Array(pos.length/3)
  for(const [a,b,v] of piles)mask.fill(v,a,b)
  mesh.geometry.setAttribute('pile',new Uint8BufferAttribute(mask,1,true))
  mesh.material.onBeforeCompile=shader=>{
   shader.vertexShader='attribute float pile; varying vec4 lockAt;\n'+shader.vertexShader
    .replace('#include <begin_vertex>','#include <begin_vertex>\nlockAt=vec4(position,pile);')
   shader.fragmentShader='varying vec4 lockAt;\n'+shader.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
     vec3 spot=lockAt.xyz;
     float span=max(length(dFdx(spot)),length(dFdy(spot)));
     if(lockAt.w>0.&&span<.011){
      vec3 z=spot*vec3(157.,127.,185.);
      vec3 curls=sin(z+sin(1.72*z.yzx+.83*z.zxy));
      float wave=dot(curls,cos(z.zxy*1.11+1.4*curls.yzx));
      float tuft=dot(cos(z*3.1+curls*2.3),sin(z.yzx*2.4+z));
      diffuseColor.rgb*=1.+lockAt.w*(.135*wave*(1.-smoothstep(.0025,.011,span))+
        .082*tuft*(1.-smoothstep(.0008,.0045,span)));
     }`)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor+=lockAt.w*.25;')
  }
 }
 return {pose,coat}
}
