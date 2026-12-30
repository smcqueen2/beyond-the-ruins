import {residentLook} from '../../castles/ogmore/threejs/src/resident-look.mjs'
import {mailPattern} from '../../castles/ogmore/threejs/src/resident-materials.js'

// A single costume replaces the separate mantle, cowl and sleeve draws.
// The first bone identifies the centre of each cut even at the elbow.
// The two legs share a joint, so leave those on the flat pattern.
export function jointMail(vertex){
  return 'varying float mailRows;\n'+vertex.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    mailRows=0.;
    #ifdef USE_SKINNING
      if(_surface==5.){
        float joint=skinIndex.x;
        mailRows=joint==1.?96.:joint==2.?52.:joint==3.||joint==6.?34.:0.;
      }
    #endif
  `)
}

// One 128-square swatch for every distance costume. Coarse dye and
// fine fibres share a mip chain. The last channel stores a woven motif
// for the same marked panels that carry embroidery on the close rig.
const cloth=new WeakMap()
function swatch(T){
  if(cloth.has(T))return cloth.get(T)
  const n=128,tau=Math.PI*2,{sin,cos,abs,floor,min,max}=Math
  const pixels=new Uint8ClampedArray(n*n*4)
  let seed=2281
  function fleck(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296-.5
  }
  const warp=Array.from({length:n},fleck),weft=Array.from({length:n},fleck)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=4*(y*n+x)
    const a=tau*(x+.5)/n,b=tau*(y+.5)/n
    const fibre=18*warp[x]+12*weft[y]+46*fleck()
    const streak=cos(a*24+1.3*sin(b*2+a*4))
    const nap=sin(a*11-b*3)+cos(a*15+b*19)+cos(b*9-a*16)
    const yarn=sin(a*4+b*7+sin(2*b))+sin(5*a-2*b+cos(6*a))
    pixels[i]=126+fibre+12*nap+18*yarn+18*streak
    pixels[i+1]=126+fibre+30*streak+35*warp[x]+21*sin(12*a+b+cos(a-b))
    pixels[i+2]=127+fibre+110*fleck()
    const u=4*(x+.5)/n,v=4*(y+.5)/n
    const dx=abs(u-floor(u)-.5),dy=abs(v-floor(v)-.5)
    const knot=abs(Math.hypot(max(dx,dy)-.15,min(dx,dy)*1.49)-.085)
    const d=min(abs(dx+dy-.418),knot)
    pixels[i+3]=255*max(0,1-d/.058)
  }
  const map=new T.DataTexture(new Uint8Array(pixels.buffer),n,n)
  map.name='Wool, hair and woven thread'
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.generateMipmaps=true
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.needsUpdate=true
  cloth.set(T,map)
  return map
}

const sample=`
  #include <roughnessmap_fragment>
  float wire=0.;
  {
    float cut=smallCut.w;
    vec3 p=smallCut.xyz;
    vec2 uv=vec2(p.x+.46*p.z,p.y-.24*p.z);
    if(cut>6.5)uv=vec2(p.x+.87*p.z+.14*p.y,.41*p.y);
    vec4 thread=texture2D(smallFabric,uv*vec2(4.2,3.8));
    vec3 grain=thread.rgb-.5;
    if(cut<1.5){
      float fold=.88+.96*grain.x+.43*grain.z;
      diffuseColor.rgb*=max(.4,fold);
      if(cut>.04&&cut<.24){
        // Leave the fine gold thread to fade out with distance.
        float ornament=smoothstep(.225,.76,thread.a)*.66;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.484,.28,.071)*fold,ornament);
        roughnessFactor-=.18*ornament;
      }
      roughnessFactor=clamp(roughnessFactor-.08*grain.z,.52,1.);
    }else if(cut<2.5){
      diffuseColor.rgb*=.94+.51*grain.x+.47*grain.z;
      roughnessFactor=.65-.12*grain.y;
    }else if(cut>3.5&&cut<4.5){
      // Soft variations in warm skin, including the hands. Keep the
      // fine grain subordinate to the shaped eye sockets and lips.
      diffuseColor.rgb*=vec3(.98,.962,.953)+grain.x*vec3(.26,.21,.15)+.17*grain.z;
      roughnessFactor=.63+.13*grain.x;
      if(cut>4.12&&p.z>.045){
        // Use the fitted bridge, lip and eye heights rather than painting
        // every face with the same horizontal bands. The freckles and
        // stubble share the filtered grain used for wool and leather.
        vec2 q=1000.*vec2(abs(p.x),p.y);
        vec2 rim=(q-vec2(8.2,smallFit.x-7.6))*vec2(.185,.36);
        float nostril=1.-smoothstep(.08,1.63,dot(rim,rim));
        vec2 bag=(q-vec2(30.,smallFit.z-6.))*vec2(.062,.16);
        float lid=1.-smoothstep(.03,1.5,dot(bag,bag));
        float cheek=smoothstep(12.,39.,q.x)*(1.-smoothstep(14.,34.,abs(q.y-124.)));
        float collar=1.-smoothstep(34.,69.,q.y);
        float chin=1.-smoothstep(0.,12.,q.y-smallFit.y+13.-q.x*.54);
        float whisker=smallFit.w*chin*(.36+.9*grain.z+.6*grain.y);
        float spot=cheek*smoothstep(.16,.32,grain.z);
        diffuseColor.rgb*=max(.14,1.-.65*nostril-.24*lid-.29*collar-.39*spot-whisker);
        diffuseColor.rgb*=vec3(1.,.99,.96)-cheek*vec3(.017,.113,.08);
      }
    }else if(cut<3.5){
      diffuseColor.rgb*=.92+.52*grain.x+.38*grain.z;
      roughnessFactor=.41-.14*grain.y;
    }else if(cut<5.5){
      // Ogmore's alternating links, on the same cutting pattern as
      // the detailed costume. Fade both the wire and the backing to
      // their common average before either is smaller than a pixel.
      vec3 tailoring=p;
      vec2 uvCloth=vec2(p.x+.74*p.z,p.y);
      float dye=grain.x;
      ${mailPattern}
      float weight=1.-smoothstep(.27,.76,span);
      float aa=min(.15,.32*span);
      vec2 ring=max(links(st,row,aa),links(st,row+1.,aa));
      wire=(ring.x-.49)*weight;
      diffuseColor.rgb*=max(.13,.83+wire*1.69+.43*grain.x);
      roughnessFactor=.58-.32*wire+.08*grain.z;
    }else if(cut<6.5){
      float scuff=smoothstep(.13,.38,grain.z-.46*grain.y);
      diffuseColor.rgb*=.68+.61*grain.x+.31*grain.y+.37*scuff;
      roughnessFactor=.34-.15*grain.x+.16*scuff;
    }else{
      diffuseColor.rgb*=.82+1.37*grain.y+.36*grain.z;
      roughnessFactor=.64-.21*grain.y;
    }
  }
`

// A moving sky line on curved metal, using the actual sky and ground
// colours of this viewer and time of day. No environment texture on lite.
const polish=`
  #if NUM_HEMI_LIGHTS > 0
    if(smallCut.w>4.5 && smallCut.w<6.5){
      vec3 eye=normalize(vViewPosition);
      vec3 ray=reflect(-eye,normal);
      float height=dot(ray,hemisphereLights[0].direction);
      float horizon=smoothstep(-.16,.18,height);
      vec3 reflected=mix(hemisphereLights[0].groundColor*.35,
        hemisphereLights[0].skyColor,horizon);
      float rim=1.-saturate(dot(normal,eye));
      float strength=smallCut.w<5.5 ?
        (.022+.036*rim*rim)*max(.04,1.+2.08*wire) :
        (.092+.14*rim*rim)*(1.-roughnessFactor);
      outgoingLight+=strength*reflected;
    }
  #endif
  #include <opaque_fragment>`

export function compactCloth(T,m,fit){
  const map=swatch(T)
  m.customProgramCacheKey=()=>'living-compact-2'
  m.onBeforeCompile=shader=>{
    shader.uniforms.smallFabric={value:map}
    shader.uniforms.smallFit={value:new T.Vector4(...(fit||[0,0,0,0]))}
    shader.vertexShader='attribute float _surface; varying vec4 smallCut;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nsmallCut=vec4(position,_surface);\n'+
        '#ifdef USE_SKINNING\nif(skinIndex.x==2. && _surface==4.)smallCut.w=4.25;\n#endif')
    shader.fragmentShader='uniform sampler2D smallFabric; uniform vec4 smallFit; varying vec4 smallCut;\n'+
      'varying float mailRows;\n'+residentLook.links+'\n'+shader.fragmentShader
      .replace('#include <roughnessmap_fragment>',sample)
      .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
        if(smallCut.w>4.5 && smallCut.w<6.5)metalnessFactor=.52;
      `)
      .replace('#include <opaque_fragment>',polish)
    shader.vertexShader=jointMail(shader.vertexShader)
  }
}
