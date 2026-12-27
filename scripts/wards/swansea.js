import * as T from 'three'

// One modern batch. Material coordinates stay fixed to the boxes as the
// square sinks away. All surface sources are already in the offline pack.
const header=`
  varying vec3 squarePoint,squareLocal;
  varying vec4 squareFace;
`
const surface=`
  uniform sampler2D aggregate,renderedWall,grainNormal;
  uniform sampler2D citySky;
  uniform vec3 skyKey,skyTint;
  uniform float skyGain,skySoft;
  float blockNoise(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float groove(float d,float width,float px){
    return 1.-smoothstep(width-.5*px,width+.5*px,d);
  }
  vec3 cloud(vec3 ray){
    // Mirror the bearing and altitude of the daylight panorama. The same
    // cloud fronts move across the glass when the visitor changes light.
    float turn=atan(ray.z,ray.x)-atan(skyKey.z,skyKey.x);
    float tilt=1.59*length(skyKey.xz)/max(.15,skyKey.y);
    float altitude=atan(max(.001,ray.y)*tilt,length(ray.xz));
    vec2 at=vec2(.596+turn/6.2831853,.5+altitude/3.1415926);
    vec3 sky=textureLod(citySky,at,2.25).rgb*skyGain*skyTint;
    return mix(sky,vec3(dot(sky,vec3(.21,.72,.07))),skySoft*.73);
  }
`
const finish=`
  float part=round(squareFace.w);
  vec3 p=squarePoint,q=squareLocal;
  vec2 face=squareFace.xy;
  float seed=round(squareFace.z*2048.)/2048.;
  float gloss=.83,metal=0.,pane=0.;
  vec3 surfaceBump=vec3(0.);
  if(part==1.){
    // Four by four flags per original panel. The inlaid bands follow the
    // existing lines of bollards. Keep the larger expansion gaps visible.
    vec2 grid=(p.xz+vec2(41.955,26.27))*vec2(4./1.91,4./2.62);
    vec2 band=abs(fract(grid)-.5);
    vec2 rim=(.5-band)*vec2(1.91/4.,2.62/4.);
    float edge=min(rim.x,rim.y);
    vec2 spread=fwidth(p.xz);
    float distanceFade=1.-smoothstep(.03,.27,length(spread));
    float shade=blockNoise(floor(grid));
    float spall=texture2D(aggregate,p.xz*.87).g;
    float grit=texture2D(aggregate,p.zx*.39+.29).r;
    float bloom=texture2D(renderedWall,p.xz*.138).r;
    vec2 width=vec2(.003)+min(vec2(.075),spread);
    float spallWidth=.003+.009*spall;
    vec2 gap=(1.-smoothstep(spallWidth-.5*width,spallWidth+.5*width,rim))*min(vec2(1.),.022/width);
    float seam=max(gap.x,gap.y);
    float track=abs(abs(p.z+4.)-8.);
    float post=length(vec2(track,p.x+38.-2.5*clamp(floor((p.x+38.)/2.5+.5),0.,7.)));
    float kerb=1.-smoothstep(.304,.338,abs(abs(p.z+4.)-7.86));
    vec3 salt=mix(vec3(.81,.88,.97),vec3(1.13,1.08,1.03),shade);
    diffuseColor.rgb*=salt*(.18+.33*spall+.15*grit+.13*bloom);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.39,.47,.54),kerb);
    diffuseColor.rgb*=mix(.38,1.,smoothstep(.065,.27,post));
    diffuseColor.rgb*=1.+distanceFade*(.12*groove(edge,.011,.009)-.89*seam);
    diffuseColor.rgb*=1.-distanceFade*.24*(1.-smoothstep(.0,.038,edge+.009*grit));
    vec3 gritN=texture2D(grainNormal,p.xz*.74).xyz*2.-1.;
    vec2 lip=sign(fract(grid)-.5)*(1.-smoothstep(vec2(0.),vec2(.014),rim));
    surfaceBump=vec3(gritN.x*.19+lip.x*.46,0.,gritN.y*.19+lip.y*.46)*distanceFade;
    gloss=clamp(.81+.08*shade-.19*bloom+.18*seam,.56,.99);
  }else if(part==2.){
    // Powder-coated posts with brushed collars and a weathered foot.
    float ring=abs(q.y-.328);
    float band=groove(ring,.031,.004);
    float joint=groove(abs(ring-.038),.003,.003);
    float oxidised=texture2D(aggregate,face*2.32+seed).g;
    diffuseColor.rgb*=.55+.66*oxidised;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.49,.55,.58),band);
    diffuseColor.rgb*=1.-.63*joint;
    diffuseColor.rgb*=.52+.48*smoothstep(.14,.31,p.y+.068*oxidised);
    vec3 lip=sign(q)*(1.-smoothstep(vec3(0.),vec3(.012),vec3(.0585,.46,.0585)-abs(q)));
    surfaceBump=lip*.75;
    metal=.38+.22*band;
    gloss=.54-.23*band;
  }else if(part==6.||part==7.){
    bool tower=part==7.;
    // Keep the existing openings. Use the pane itself for the reveal,
    // central glazing bar, transom and occasional partially lowered blind.
    float x=tower?fract(q.x):q.x/1.52+.5;
    float y=tower?fract(p.y/2.38):q.y/1.93+.5;
    vec2 cell=tower?floor(vec2(q.x,p.y/2.38)):vec2(seed,12.);
    float room=blockNoise(cell);
    float frame=min(min(x,1.-x),min(y,1.-y));
    float bar=tower?abs(y-.78):min(abs(x-.5),abs(y-.68));
    float px=clamp(length(fwidth(face))*.49,.004,.14);
    pane=(1.-groove(frame,tower?.028:.055,px))*(1.-groove(bar,.017,px));
    float blind=smoothstep(.63,.7,room)*smoothstep(.4+.29*seed,.44+.29*seed,y);
    vec3 interior=mix(vec3(.009,.016,.024),vec3(.052,.081,.098),room);
    float slats=cos(y*137.)*(1.-smoothstep(.01,.029,px));
    interior=mix(interior,vec3(.16,.159,.14)*(1.+.18*slats),blind);
    float edgeShade=.48+.52*smoothstep(.025,.139,frame);
    diffuseColor.rgb=mix(vec3(.055,.067,.072),interior,pane)*edgeShade;
    diffuseColor.rgb+=vec3(.12,.136,.14)*groove(abs(frame-.05),.009,px);
    float dust=texture2D(aggregate,face*vec2(.74,.16)).g;
    pane*=edgeShade*(1.-.57*blind)*(.71+.23*room+.21*dust);
    surfaceBump.y=.026*(room-.5);
    gloss=.42-.23*pane;
    metal=.33;
  }else{
    // Separate render, brickwork, roof plant, mullions and stone ledges.
    float speck=texture2D(aggregate,face*.49).g;
    float chalk=texture2D(renderedWall,face*.27).r;
    if(part==3.){
      vec2 courses=face/vec2(.244,.086);
      courses.x+=.5*mod(floor(courses.y),2.);
      vec2 brickEdge=.5-abs(fract(courses)-.5);
      float join=min(brickEdge.x*.244,brickEdge.y*.086);
      float clarity=1.-smoothstep(.016,.126,length(fwidth(face)));
      float mortar=groove(join,.005,.003+min(.036,length(fwidth(face))))*clarity;
      float row=blockNoise(floor(courses));
      float panel=1.-smoothstep(.021,.069,min(abs(fract(face.x/2.18)-.5)*2.18,abs(fract((p.y-.58)/3.3)-.5)*3.3));
      float under=1.-smoothstep(0.,.59,mod(.59-p.y,3.3));
      float damp=1.-smoothstep(.23,1.87,p.y+.51*chalk);
      float runoff=texture2D(aggregate,face*vec2(.48,.037)).g;
      diffuseColor.rgb*=.49+.21*chalk+.33*speck;
      if(diffuseColor.r>diffuseColor.b*1.25){
        diffuseColor.rgb*=1.+clarity*(row-.5)*.37;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.28,.265,.242),mortar*.78);
      }else diffuseColor.rgb*=1.-.16*panel;
      float reveal=1.-smoothstep(-.01,.13,max(abs(fract(face.x/2.18+.5)-.5)*2.18-.76,
                                                  abs(fract((p.y-1.6)/3.3+.5)-.5)*3.3-.965));
      float shade=p.y<.59||abs(face.x)>5.25||q.z<5.49?0.:reveal;
      diffuseColor.rgb*=(1.-.25*under-.39*damp-.14*runoff)*(1.-.32*shade);
    }else{
      diffuseColor.rgb*=.56+.51*speck+.18*chalk;
      if(part==5.)diffuseColor.rgb*=.76+.16*cos(p.y*38.);
      if(part==8.){gloss=.4;metal=.32;}
      if(part==9.)diffuseColor.rgb*=.61+.46*smoothstep(-.07,.07,q.y);
    }
  }
`

function paving(mesh,tex,kinds,sky){
  mesh.geometry.setAttribute('cityPart',new T.InstancedBufferAttribute(Uint8Array.from(kinds),1))
  const m=mesh.material
  m.customProgramCacheKey=()=> 'castle-square'
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{
      aggregate:{value:tex['rock_pitted_mossy-Diffuse']},renderedWall:{value:tex['white_plaster_rough_01-Diffuse']},
      grainNormal:{value:tex['stony_dirt_path-nor_gl']},citySky:sky.panorama,skyKey:sky.keyDir,
      skyGain:sky.gain,skyTint:sky.tint,skySoft:sky.soft
    })
    s.vertexShader=header+'attribute float cityPart;\n'+s.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        squarePoint=(instanceMatrix*vec4(position,1.)).xyz;
        squareLocal=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        vec2 plane=abs(normal.y)>.5?squareLocal.xz:abs(normal.x)>.5?squareLocal.zy:squareLocal.xy;
        squareFace=vec4(plane,fract(float(gl_InstanceID)*.61803),cityPart);
      `)
    s.fragmentShader=header+surface+s.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\n'+finish)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        roughnessFactor=gloss;
        metalnessFactor=metal;
        normal=normalize(normal+mat3(viewMatrix)*surfaceBump);
      `)
      .replace('#include <opaque_fragment>',`
        if(pane>.0||part==2.){
          vec3 reflected=reflect(-normalize(vViewPosition),normal)*mat3(viewMatrix);
          vec3 sky=cloud(reflected);
          float ground=1.-smoothstep(-.12,.27,reflected.y);
          vec3 light=mix(sky,vec3(.053,.062,.07),ground);
          if(part==2.)outgoingLight+=light*(.027+.11*metal);
          else outgoingLight+=light*vec3(.31,.43,.52)*pane;
        }
        #include <opaque_fragment>
      `)
  }
}

export function square(scene,mesh,tex,kinds){
  const sky=scene.getObjectByName('Sky')
  if(sky)paving(mesh,tex,kinds,sky.material.uniforms)
  // Keep the original planting, wind, contacts and order. Lower only the
  // grass beneath the 16 x 17 paving panels, plus a narrow wind allowance.
  const grass=scene.getObjectByName('Seed grass')
  if(!grass)return
  const m=grass.material,prior=m.onBeforeCompile,key=m.customProgramCacheKey()
  const cover={value:1}
  m.customProgramCacheKey=()=>key+'-square'
  m.onBeforeCompile=function(s,r){
    prior.call(this,s,r)
    s.uniforms.pavingCover=cover
    s.vertexShader='uniform float pavingCover;\n'+s.vertexShader
      .replace('#include <project_vertex>',`
        if(all(lessThan(abs(position.xz-vec2(-26.675,-4.)),vec2(15.28,22.27)+.36)))
          transformed.y-=pavingCover;
        #include <project_vertex>
      `)
  }
  return y=>{cover.value=T.MathUtils.smoothstep(y,-.273,-.15)}
}
