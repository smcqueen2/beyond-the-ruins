import * as T from 'three'

// A tileable shallow bed of worn stones. The first two channels hold
// tangent slopes, blue the individual stone mask, alpha the height.
// One tile covers three metres. Mips keep the joints quiet in plan views.
function rubble(){
  const n=160,k=10,pitch=n/k,step=k+2
  const points=new Float32Array(step*step*3)
  let seed=731
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
  for(let y=0;y<k;y++)for(let x=0;x<k;x++){
    const a=.085+.83*random(),b=.085+.83*random(),h=.44+.56*random()
    for(const u of x===0?[0,k]:x===k-1?[x,-1]:[x])
      for(const v of y===0?[0,k]:y===k-1?[y,-1]:[y]){
        const i=3*(u+1+step*(v+1))
        points[i]=u+a;points[i+1]=v+b;points[i+2]=h
      }
  }
  const data=new Uint8Array(n*n*4)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=(x+.5)/pitch,v=(y+.5)/pitch
    let first=10,second=10,height=0
    for(let j=0;j<3;j++){
      let i=3*(Math.floor(u)+step*(Math.floor(v)+j))
      for(let t=0;t<3;t++,i+=3){
        const a=u-points[i],b=v-points[i+1],d=a*a+b*b
        if(d<first){second=first;first=d;height=points[i+2]}
        else if(d<second)second=d
      }
    }
    const p=4*(x+y*n),gap=Math.sqrt(second)-Math.sqrt(first)
    const edge=Math.max(0,Math.min(1,(gap-.034)*8.5))
    data[p+2]=Math.round(255*edge)
    data[p+3]=Math.round(255*height*(1-.24*first)*Math.min(1,gap*3.6))
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const p=4*(x+y*n)
    const a=(data[p+3+(x===0?n-1:-1)*4]-data[p+3+(x===n-1?1-n:1)*4])*.008
    const b=(data[p+3+(y===0?n-1:-1)*4*n]-data[p+3+(y===n-1?1-n:1)*4*n])*.008
    const r=127/Math.sqrt(1+a*a+b*b)
    data[p]=Math.round(127.5+r*a);data[p+1]=Math.round(127.5+r*b)
  }
  const map=new T.DataTexture(data,n,n)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.anisotropy=2
  map.needsUpdate=true
  return map
}

// Each hall has a four-metre-deep supporting box. Only its original top
// quad is eligible. Match the exact corners, not a point inside the plan.
function footprint([x,y,w,d,,degrees=0]){
  const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
  return [[-w,-d],[w,-d],[w,d],[-w,d]].map(([u,v])=>[
    Math.fround(x+u*.5*c-v*.5*s),-Math.fround(y+u*.5*s+v*.5*c)
  ])
}

function beds(site,stone){
  const loops=site.halls.filter(h=>h[7]==='timber'&&!h[6]).map(footprint)
  if(!loops.length)return []
  const g=stone.geometry,index=g.index.array,{position:p,uv,exposureM:e}=g.attributes
  const scale=stone.material.scaleM,found=[]
  for(let n=0;n<index.length;){
    const start=n,i=index[n]
    do{n+=3}while(n<index.length&&index[n]===i)
    if(n-start!==6||index[n-1]!==i+3||p.getY(i)!==0)continue
    const loop=loops.find(corners=>corners.every(([x,z],j)=>
      p.getX(i+j)===x&&p.getZ(i+j)===z&&p.getY(i+j)===0&&e.getX(i+j)===10&&e.getY(i+j)===0))
    if(!loop)continue
    const u=uv.getX(i),v=uv.getY(i),x=uv.getX(i+2),y=uv.getY(i+2)
    // In the display attribute, a negative eave distance references this
    // quad's local UV centre and half widths. Restore its normal weather
    // value in the shader. Positions and the light charts never change.
    found.push(new T.Vector4(u+x,v+y,x-u,y-v).multiplyScalar(.5*scale))
    for(let j=i;j<=i+3;j++)e.setX(j,-found.length)
  }
  return found
}

// Supply derivatives from the original metre coordinates. The cuts are
// conditional and neither the texture LOD nor the stone edges should
// depend on a neighbouring fragment belonging to the same footprint.
const finish=`
  vec2 bedDx=2.98*dFdx(vMapUv),bedDy=2.98*dFdy(vMapUv);
  float oldBed=0.;
  vec3 bedNormal=vec3(0.,0.,1.);
  if(onBed&&restored<.48){
    oldBed=1.-smoothstep(.02,.48,restored);
    vec4 box=bedBounds[int(-masonryHeight.x-.5)];
    vec2 xy=2.98*vMapUv;
    vec2 margin=box.zw-abs(xy-box.xy);
    float border=min(margin.x,margin.y);
    vec3 grit=textureGrad(grainMap,xy*.81,bedDx*.81,bedDy*.81).rgb;
    vec3 clay=textureGrad(grainMap,xy*.137,bedDx*.137,bedDy*.137).rgb;
    vec3 dust=textureGrad(bedSoil,xy*.34+.022*clay.rg,bedDx*.34,bedDy*.34).rgb;
    vec3 washout=textureGrad(grainMap,xy*.294+vec2(.32,-.27),bedDx*.294,bedDy*.294).rgb;
    mat2 turn=mat2(.077,.16,-.16,.077);
    dust=mix(dust,textureGrad(bedSoil,turn*xy,turn*bedDx,turn*bedDy).rgb,.32);
    vec3 soil=vec3(1.16,1.39,1.17)*dust+.25*grit*vec3(.65,.75,.84);
    float moss=smoothstep(.29,.51,.73*clay.g+.27*grit.g);
    vec3 cover=grit*vec3(.42,.61,.26)+.19*dust;
    soil=mix(soil,cover,.12+.67*moss);
    vec2 shifted=xy/3.+.039*clay.rg+.008*grit.rg;
    vec4 chips=textureGrad(bedStones,shifted,bedDx/3.,bedDy/3.);
    chips=textureGrad(bedStones,shifted+ray*(chips.a-.37),bedDx/3.,bedDy/3.);
    float gaps=smoothstep(.313,.456,.74*washout.g+.26*clay.g);
    float chipped=.68*(clay.g-.34)+.31*(grit.g-.34)+.22*gaps;
    float rim=smoothstep(.015,.069,border+.16*(grit.g-.34))*(1.-smoothstep(.248,.455,border+chipped-.095*chips.a))*(1.-.74*gaps);
    float verge=1.-smoothstep(.035,.19+.35*gaps,border+.24*(grit.g-.34));
    soil=mix(soil,cover*vec3(.84,.96,.94),verge*(.43+.55*gaps));
    float exposed=chips.b*rim;
    vec3 fragments=(grit*vec3(.42,.57,.76)+.24*dust)*(.61+1.11*chips.a);
    fragments*=mix(vec3(1.),vec3(.66,.78,.57),moss*.76);
    vec3 surface=mix(soil,fragments,exposed)*(1.-.31*rim*(1.-chips.b));
    diffuseColor.rgb=mix(diffuseColor.rgb,surface,oldBed);
    bedNormal.xy=(chips.rg*2.-1.)*.87*rim+vec2(grit.g-.34,grit.r-.56)*.19;
    bedNormal.z=sqrt(max(.24,1.-dot(bedNormal.xy,bedNormal.xy)));
  }
`

export function timberBeds(site,fixed,tex){
  const stone=fixed.find(m=>m.material.surfaceId===0)
  if(!stone)return 0
  const boxes=beds(site,stone)
  if(!boxes.length)return 0
  const material=stone.material,prior=material.onBeforeCompile,key=material.customProgramCacheKey()
  const map=rubble()
  material.customProgramCacheKey=()=>key+'-timber-beds-'+boxes.length
  material.onBeforeCompile=function(shader,renderer){
    prior.call(this,shader,renderer)
    Object.assign(shader.uniforms,{
      bedBounds:{value:boxes},bedSoil:{value:tex['stony_dirt_path-Diffuse']},bedStones:{value:map}
    })
    shader.fragmentShader=`
      uniform sampler2D bedSoil,bedStones;
      uniform vec4 bedBounds[${boxes.length}];
    `+shader.fragmentShader
      // At a grazing angle an MSAA pixel centre can land outside the
      // covered wall and extrapolate a negative eave distance. Only
      // a level top stays exactly at its base across the entire face.
      .replace('float edge=masonryHeight.x;',`
        bool onBed=masonryHeight.x<-.5&&masonryHeight.y==0.;
        float edge=onBed?10.:masonryHeight.x;
      `)
      .replace('#include <color_fragment>',finish+'\n#include <color_fragment>')
      // The exposed slice of this support is soil now. Retain the
      // modelled stone edge and its bevel under the rebuilt range.
      .replace('float bend=cover*visible*.79;',`
        float bend=cover*visible*.79;
        if(oldBed>0.)bend*=1.-.94*oldBed;
      `)
      .replace('#include <metalnessmap_fragment>',`
        if(oldBed>0.)roughnessFactor=mix(roughnessFactor,.94,oldBed);
        #include <metalnessmap_fragment>
      `)
      .replace('normal = normalize( tbn * mapN );',`
        if(oldBed>0.)mapN=mix(mapN,bedNormal,oldBed);
        normal = normalize( tbn * mapN );
      `)
  }
  return boxes.length
}
