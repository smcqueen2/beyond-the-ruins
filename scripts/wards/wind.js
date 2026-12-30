import * as T from 'three'
import {breeze} from '@og/breeze.js'

// A blade has two linked segments, with the tip bending farther than the
// first joint. Preserve each cut length as the wind changes its tangent.
// Grass and branch batches have no maps. Their UVs carry rest directions.
const meadow=`
  attribute float blade;
  centroid varying vec3 filament;
  vec3 bend(vec3 d,vec2 air){
    vec3 q=d+vec3(air*d.z,0.);
    return q*sqrt(dot(d,d)/max(1.e-9,dot(q,q)))-d;
  }
  vec3 movement(vec3 p){
    if(blade==0.)return vec3(0.);
    float h=abs(blade),lean=length(uv),knee=.014+.27*lean;
    vec2 axis=uv/lean;
    vec2 root=vec2(p.x,-p.z)-axis*(blade<0.?knee:lean);
    float phase=1.42*clock+.041*root.x-.23*root.y;
    vec3 eye=cameraPosition-p;
    float nearWind=1.-smoothstep(169.,1444.,dot(eye,eye));
    float roll=.67+.25*sin(phase)+.11*sin(2.14*phase+.32*root.x);
    float seed=dot(uv,vec2(34.,53.))+h*21.;
    float flutter=clock*(4.21+1.52*uv.y)+.77*root.x-1.68*root.y+seed;
    vec2 gust=heading*(roll+.195*nearWind*sin(flutter));
    gust+=vec2(-heading.y,heading.x)*(.13*sin(phase*1.31)+.14*nearWind*sin(.71*flutter+seed));
    gust*=strength*(.94+.39*uv.x);
    vec3 first=vec3(axis*(knee-.009),.62*h);
    vec3 second=vec3(axis*(lean-knee),.38*h);
    vec3 delta=bend(first,.164*gust);
    if(blade>0.)delta+=bend(second,.443*gust);
    return vec3(delta.x,delta.z,-delta.y);
  }
`
const forest=`
  vec3 limb(vec2 state){
    float a=1.42*clock+state.x;
    float sway=.62+.29*sin(a)+.091*sin(1.87*a+.39*state.x);
    vec2 d=sway*heading+.13*vec2(-heading.y,heading.x)*sin(.72*a+state.x);
    return strength*state.y*vec3(d.x,-.058*dot(d,d),-d.y);
  }
`
const sprays=`
  attribute vec4 stem;
  vec3 movement(vec3 p){
    float clockA=stem.z*3.14159265;
    vec3 shift=limb(stem.xy*vec2(3.14159265,.08));
    float flutter=sin(2.89*clock+clockA)+.53*sin(5.04*clock+.76*clockA+stem.x);
    vec2 gust=heading*(.173+.48*flutter)+.39*vec2(-heading.y,heading.x)*cos(clockA+3.2*clock);
    return shift+strength*stem.w*.067*vec3(gust.x,-.19*flutter,-gust.y);
  }
`
// A spray seen edge-on can leave a solid stripe through a shrub.
// The UV area divided by the sum of squared slopes falls towards
// zero at grazing angles. Its product with the area approximates
// the inverse square of the longer projected axis. Leave distant
// silhouettes alone and let lighter leaves persist a little longer.
const leafCoverage=`
  vec2 cardX=dFdx(vMapUv),cardY=dFdy(vMapUv);
  float cardArea=abs(cardX.x*cardY.y-cardX.y*cardY.x);
  float cardLength=max(1.e-9,dot(cardX,cardX)+dot(cardY,cardY));
  float sliver=cardArea/cardLength;
  float exposedLeaf=max(smoothstep(.012,.206,sliver),smoothstep(.00011,.00059,sliver*cardArea));
  float leafOpacity=mix(.21+.19*sampledDiffuseColor.g,1.,exposedLeaf);
  #ifdef ALPHA_TO_COVERAGE
    // The tilt already uses derivatives. Measure the edge before
    // applying it so a multisampled pass needs only first derivatives.
    float leafWidth=max(.00001,leafOpacity*fwidth(diffuseColor.a));
  #endif
  diffuseColor.a*=leafOpacity;
  ${T.ShaderChunk.alphatest_fragment.replace('fwidth( diffuseColor.a )','leafWidth')}
`
export function leafEdges(shader){
  shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',leafCoverage)
}
function bind(mesh,kind,source){
  mesh.geometry.boundingSphere.radius+=kind==='blade' ? .63 : .24
  function patch(m){
    const key=m.customProgramCacheKey(),before=m.onBeforeCompile
    m.customProgramCacheKey=()=>key+'-wind-'+kind
    m.onBeforeCompile=function(s,r){
      before.call(this,s,r)
      Object.assign(s.uniforms,breeze)
      s.vertexShader='uniform float clock,strength;uniform vec2 heading;\n'+source+s.vertexShader
      if(kind==='blade'){
        s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>',`
          #include <beginnormal_vertex>
          int corner=gl_VertexID%5;
          float side=(corner==0||corner==3)?-1.:1.;
          filament=vec3(corner==4?0.:side*(corner<2?1.:.61),
            corner==4?1.:(corner<2?0.:.62),dot(uv,vec2(17.,41.)));
          vec3 bent=movement(position);
          if(blade!=0.){
            float h=blade>0.?blade:-.62*blade;
            objectNormal.y=(h*objectNormal.y-dot(objectNormal.xz,bent.xz))/max(.0001,h+bent.y);
          }
        `).replace('#include <begin_vertex>','vec3 transformed=position+bent;')
        // A folded rib and paler edges appear only once the blade is wide
        // enough. Fade detail over subpixel widths without moving the roots.
        s.fragmentShader='centroid varying vec3 filament;\n'+s.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          float along=filament.y;
          float width=along<.62?1.-.39*along/.62:.61*(1.-along)/.38;
          float across=filament.x/max(.068,width);
          float visible=1.-smoothstep(.09,.48,fwidth(across));
          float fold=across+.07*sin(4.*along+filament.z);
          float ridge=1.-smoothstep(.02,.2,abs(fold));
          float gleam=smoothstep(.67,.99,abs(across));
          float vein=.085*sin(15.*fold+filament.z)+.12*fold;
          diffuseColor.rgb*=1.+visible*(.38*ridge+.24*gleam+vein-.13);
        `)
      }else{
        const offset=kind==='leaf'?'movement(position)':'limb(uv)'
        s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position+'+offset+';')
        if(kind==='leaf'&&m.map)leafEdges(s)
      }
    }
  }
  patch(mesh.material)
  if(mesh.castShadow){
    const {map,alphaTest,side}=mesh.material
    mesh.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map,alphaTest,side})
    patch(mesh.customDepthMaterial)
  }
}
// Five indexed vertices per blade in the order left, right, outer and
// inner shoulder, then tip. The weight records 0, -height and +height.
// This unshadowed grass uses the same breeze uniform as the woodland.
export function meadowWind(grass,flex){
  grass.geometry.setAttribute('blade',new T.Float32BufferAttribute(flex,1))
  bind(grass,'blade',meadow)
}
// Reuse one float's storage for four signed bytes per leaf vertex.
// Gust phase and sway match the branch. Opposite corners of each card
// flutter in opposite directions, keeping the centre on the moving twig.
// A negative fourth value denotes scrub, rooted at both lower corners.
export function woodWind(branches,leaves,wind){
  if(branches)bind(branches,'branch',forest)
  const states=new Int8Array(4*wind.length)
  for(let i=0;i<wind.length;i+=4){
    const x=wind[i],y=wind[i+1],z=wind[i+2],w=wind[i+3]
    for(let j=0;j<4;j++){
      const k=(i+j)*4
      states[k]=x;states[k+1]=y;states[k+2]=z
      states[k+3]=w<0?(j<2?0:-w):(j===0?-w:j===1?-.64*w:j===2?w:.64*w)
    }
  }
  leaves.geometry.setAttribute('stem',new T.BufferAttribute(states,4,true))
  bind(leaves,'leaf',forest+sprays)
}
