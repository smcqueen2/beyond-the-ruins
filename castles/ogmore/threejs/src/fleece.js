import * as T from 'three'

// A tile of overlapping wool staples. Bake the fibre ridges, level changes
// and dirt in the folds once, only when a close view asks for the flock.
function locks(){
 const n=256,h=new Float32Array(n*n),data=new Uint8Array(n*n*4)
 let seed=46571
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const at=(x,y)=>(x&255)+n*(y&255)
 for(let i=0;i<650;i++){
  const x=Math.floor(random()*n),y=Math.floor(random()*n)
  const size=5+random()*9,lean=(random()-.5)*.82,k=.5+random()*.7
  for(let b=-21;b<=21;b++)for(let a=-15;a<=15;a++){
   const v=b/(size*1.45),u=(a+b*lean)/size+.11*Math.sin(v*5+i)
   const r=u*u+v*v
   if(r>=1)continue
   const index=at(x+a,y+b)
   const twist=u*18+v*3+1.8*Math.sin(v*3+i)
   const crest=(1-r)*(.82+.22*v+.087*Math.sin(twist)+.052*Math.cos(2.7*twist))
   h[index]=Math.max(h[index]*.87,k*crest)
  }
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=at(x,y)
  const a=2.1*(h[at(x-1,y)]-h[at(x+1,y)])+.2*(random()-.5)
  const b=2.1*(h[at(x,y-1)]-h[at(x,y+1)])+.2*(random()-.5)
  const q=127/Math.hypot(a,b,1)
  data[4*i]=128+a*q;data[4*i+1]=128+b*q;data[4*i+2]=128+q
  data[4*i+3]=Math.min(255,110+154*h[i]+32*random())
 }
 const map=new T.DataTexture(data,n,n)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
 map.generateMipmaps=true;map.needsUpdate=true
 return map
}

export function sheepCoat(){
 const material=new T.MeshStandardMaterial({normalMap:locks(),roughness:.95,vertexColors:true})
 material.onBeforeCompile=shader=>{
  shader.vertexShader='attribute float pile; varying float coat;\n'+shader.vertexShader
   .replace('#include <begin_vertex>','#include <begin_vertex>\ncoat=pile;')
  // Negative mask for the wet eyes and nose. The same instanced draw
  // carries bare skin, short hair and the much longer locks of the fleece.
  shader.fragmentShader='varying float coat;\n'+shader.fragmentShader
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=mix(roughnessFactor,.18,max(-coat,0.));`)
   .replace('#include <normal_fragment_maps>',`
    vec4 curl=texture2D(normalMap,vNormalMapUv);
    vec2 grain=texture2D(normalMap,vNormalMapUv*vec2(3.,3.17)).xy-.5;
    float fluff=max(0.,coat);
    vec3 nap=vec3((curl.xy-.5)*1.32+grain*.54,curl.z*2.-1.);
    normal=normalize(mix(normal,tbn*nap,fluff));
    diffuseColor.rgb*=mix(1.,.46+.76*curl.a+.15*grain.x,fluff);`)
   .replace('#include <opaque_fragment>',`
    float rim=1.-max(0.,dot(normal,normalize(vViewPosition)));
    outgoingLight+=diffuseColor.rgb*(.15*fluff*rim*rim);
    #include <opaque_fragment>`)
 }
 return material
}
