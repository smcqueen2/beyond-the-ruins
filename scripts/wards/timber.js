import * as T from 'three'
import {steelLight} from '@og/watchman.js'

// All measurements here refer to the parts already cut in props, fabric,
// approach and threshold. Keep the lightmap, triangles and pivots untouched.
// uv is a signed distance from the middle of a face, along its two edges.
function measure({geometry:g,userData,material:m}){
  const {position:p,uv,normal}=g.attributes,index=g.index.array
  // Type and colour seed fit in two bytes. On oak, reserve two more
  // for the half gap to the next plank, measured in the leaf's frame.
  const size=m.surfaceId===3?4:2
  const stock=new T.BufferAttribute(new Uint8Array(size*p.count),size)
  let previous
  function join(a,b){
    const x=p.getX(b)-p.getX(a),z=p.getZ(b)-p.getZ(a)
    const encode=d=>Math.max(-127,Math.min(127,Math.round(d*(127/.008))))
    const u=encode(x),v=encode(z)
    stock.setZ(a,128+u);stock.setW(a,128+v)
    stock.setZ(b,128-u);stock.setW(b,128-v)
  }
  function adjacent(a,b){
    return Math.abs(p.getY(a)-p.getY(b))<.0001&&
      Math.abs(Math.hypot(p.getX(a)-p.getX(b),p.getZ(a)-p.getZ(b))-.008)<.00005
  }
  const a=new T.Vector3(),b=a.clone(),c=a.clone()
  const grille=userData.option?.startsWith('grille')
  for(let i=0;i<index.length;){
    const first=index[i]
    do{i+=3}while(i<index.length&&index[i]===first)
    const last=index[i-1]
    if(last-first!==3)continue
    a.fromBufferAttribute(p,first)
    b.fromBufferAttribute(p,first+1).sub(a)
    c.fromBufferAttribute(p,last).sub(a)
    const transpose=b.lengthSq()>c.lengthSq()
    const width=(transpose?c:b).length(),length=(transpose?b:c).length()
    if(width<.001||width>.56)continue
    const w=Math.round(width*1000),l=Math.round(length*1000)
    let kind=1
    if(m.surfaceId===3){
      if(l===1620&&(w===154||w===160))kind=2 // post
      if(l===160&&w===154)kind=3 // cut end
      // A deck tread is the upper face of a 173 mm thick box. Check the
      // underside just before this face to exclude tables and lintels.
      if(l>=1350&&w<=232&&normal.getY(first)>.99&&first>=4&&
         Math.abs(p.getY(first)-p.getY(first-1)-.173)<.0001)kind=4
    }else if(m.surfaceId===4){
      if(w===103&&l>400)kind=5 // rail
      if(grille&&w===96)kind=6 // grille upright
    }
    // Consecutive deck quads used to select the same strip of the photo
    // every fifth board. Hash the original position, never the moving leaf.
    const seed=Math.imul(Math.round(431*a.x+839*a.y+573*a.z)+first,0x9e3779b1)
    const salt=Math.imul(seed^(seed>>>16),0x7fec352d)>>>24
    const x=width/2,y=length/2
    uv.setXY(first,-x,-y)
    uv.setXY(first+1,transpose?-x:x,transpose?y:-y)
    uv.setXY(first+2,x,y)
    uv.setXY(last,transpose?x:-x,transpose?-y:y)
    for(let j=first;j<=last;j++)stock.setXY(j,kind,salt)
    if(kind===4){
      // Consecutive treads in props.js are parallel. Both endpoints
      // must meet the next board across the same 8 mm opening. Never
      // cross an open end, a step, or a separate drawbridge mesh.
      const next=transpose?last:first+1,opposite=transpose?first+1:last
      for(let j=first;j<=last;j++){stock.setZ(j,128);stock.setW(j,128)}
      if(previous){
        const [a,b,c,d]=previous
        if(adjacent(c,first)&&adjacent(d,opposite)){join(c,first);join(d,opposite)}
        else if(adjacent(a,next)&&adjacent(b,first+2)){join(a,next);join(b,first+2)}
      }
      previous=[first,opposite,next,first+2]
    }
  }
  g.setAttribute('stock',stock)
}

// xy are face coordinates in metres, zw the two half extents. They stay
// attached even while a drawbridge pivots or a grille retracts into a wall.
const varying='varying vec4 board; varying vec2 detail;\n'
const measured=`
  board=vec4(uv,abs(uv));
  detail=stock.xy*vec2(1.,1./256.);
`
const dimensions=`
  vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
  vec3 local=position*size;
  vec3 side=abs(normal);
  if(side.x>.5)board=vec4(local.zy,size.zy*.5);
  else if(side.y>.5)board=vec4(local.xz,size.xz*.5);
  else board=vec4(local.xy,size.xy*.5);
  if(board.z>board.w)board=board.yxwz;
  float seed=float(gl_InstanceID)+13.*sign(determinant(mat3(modelMatrix)));
  detail=vec2(1.,fract(sin(seed*32.74)*1743.73));
`
const woodUV=`
  float seedA=detail.y;
  float across=board.x/max(.001,board.z);
  float widthA=.029+.006*fract(seedA*67.);
  vMapUv=vec2(floor(10.*seedA)*.1+.045+.01*fract(seedA*7.)+across*widthA,
              fract(seedA*43.)+board.y*(.55+.21*fract(seedA*19.)));
  vNormalMapUv=vMapUv;
`
// Sample only the unfastened length of the photographed oak board.
const strip='vec2(p.x,.615+.193*abs(fract(p.y)*2.-1.))'
const instanceWood=`
  vec3 grainA=texture2D(map,oakUV(vMapUv)).rgb;
  vec3 grainB=texture2D(map,oakUV(vMapUv*vec2(1.,.68)+vec2(.2,.213))).rgb;
  vec3 colour=mix(grainA,grainB,.39);
  float ash=dot(colour,vec3(.32,.60,.08));
  diffuseColor.rgb*=mix(colour,vec3(ash),.32);
`
// An exposed tread dries and wears through the middle. Use the original
// grain to break up the boundary of the darker, less travelled ends.
// Local face coordinates stay attached when the drawbridge swings up.
const tread=`
  float footprint=max(.0001,fwidth(board.x));
  float resolved=1.-smoothstep(.32,1.1,footprint/max(.001,board.z));
  if(kind==4.||kind==7.){
    float fibre=clamp((grainA.g-grainB.g)*5.,-1.,1.);
    float edge=abs(board.x)/board.z;
    float spread=abs(board.y)/board.w;
    float traffic=1.-smoothstep(.27,.81,spread+.082*fibre+.07*(salt-.5));
    float worn=traffic*min(1.,.61+.32*grain+.17*fibre);
    float rimWet=mix(.245,smoothstep(.51,1.,edge+.11*fibre),resolved)*(.84-.39*worn);
    if(kind==4.){
      // Integrate a dark 8 mm joint over a screen pixel. Point sampling
      // the actual gap produced isolated black dashes on long decks.
      float r=.5*footprint;
      float seam=max(0.,min(.004,rim.x+r)-max(-.004,rim.x-r))/footprint;
      plankJoint=mix(.004/board.z,seam,smoothstep(.5,1.65,board.z/footprint));
    }
    float damp=max(rimWet,foot);
    // The grain catches a cooler sheen on the path, with a slightly
    // raised lip on the sheltered side of each board. Stop resolving
    // the cupping once a tread is less than a few pixels wide.
    vec3 dry=mix(vec3(.86,.91,.96),vec3(1.15,1.21,1.34),worn);
    diffuseColor.rgb*=dry*(1.+.18*fibre+.17*(salt-.5));
    diffuseColor.rgb*=1.-vec3(.36,.31,.22)*rimWet;
    roughnessFactor-=.11*damp;
    float cup=.16*sign(board.x)*edge*edge*resolved;
    normal=normalize(normal-tbn[0]*cup);
    polish=worn;
  }
`
const wear=(modest,mode)=>`
  vec2 rim=board.zw-abs(board.xy);
  float inset=min(rim.x,rim.y);
  float fade=1.-smoothstep(.003,.021,length(fwidth(board.xy)));
  float kind=detail.x;
  float salt=detail.y;
  float grain=smoothstep(.08,.34,grainA.g+.24*grainB.r);
  float polish=0.;
  float foot=0.;
  float mark=1.;
  ${mode==='model'?`
  if(kind==2.) {
    // Two pegs through each post, at the centres of the actual rails.
    float dy=min(abs(board.y-.23),abs(board.y-.703));
    if(board.z<.079){
      float peg=length(vec2(board.x,dy));
      mark=1.-.62*fade*(1.-smoothstep(.014,.022,peg));
      mark+=.36*fade*(1.-smoothstep(.010,.015,peg));
    }else{
      mark=.41+.59*smoothstep(.042,.076,max(dy,abs(board.x)));
    }
    foot=1.-smoothstep(-.32,-.07,board.y+.047*grain);
  }
  if(kind==3.){
    float rings=length(board.xy+vec2(.023,-.03)*salt);
    mark=.89+.13*fade*sin(rings*936.+grain*2.3);
  }
  if(kind==4.) {
    // The deck is polished where feet cross it. Damp collects alongside
    // the rails and around the two square nails already on every tread.
    foot=1.-smoothstep(.08,.36,rim.y+.061*grain);
    float nail=length(vec2(board.x,rim.y-.27));
    mark= .53+.47*smoothstep(.018,.061,nail);
  }
  if(kind==5.) {
    float stepM=2.*board.w/ceil(2.*board.w/1.72);
    float post=abs(mod(board.y+board.w+.5*stepM,stepM)-.5*stepM);
    mark=.38+.62*smoothstep(.065,.156,post);
    polish=.54*grain;
  }
  if(kind==6.){
    float joint=abs(mod(board.y+board.w-.275+.1585,.317)-.1585);
    mark=.61+.39*smoothstep(.016,.060,joint);
  }`:mode==='modern'?`
  if(kind==7.){
    float screw=length(vec2(abs(board.x)-.047,rim.y-.148));
    mark=1.-.82*(1.-smoothstep(.006,.013,screw))*fade;
    foot=1.-smoothstep(.08,.34,rim.y+.066*grain);
  }
  if(kind==9.&&abs(board.w-.61)<.002){
    float joint=abs(mod(board.y+.381,.3)-.15);
    float head=length(vec2(board.x,joint));
    if(board.y<.45&&board.y>-.36){
      mark=1.-.63*(1.-smoothstep(.012,.025,head))*fade;
      mark+=.84*(1.-smoothstep(.006,.011,head))*fade;
    }
    foot=1.-smoothstep(-.39,-.20,board.y);
  }`:`
  if(kind==8.){
    float h=board.y+board.w;
    foot=1.-smoothstep(.04,.46,h+.1*grain);
    vec3 dy=abs(h-straps);
    float gap=min(min(dy.x,dy.y),dy.z);
    mark=(.73+.27*smoothstep(.006,.069,rim.x))*(.31+.69*smoothstep(.03,.106,gap));
  }`}
  ${mode==='door'?'':tread}
  ${modest?'':`
    // A finer offset patch gives the close faces some rough fibres. The
    // split starts at the cut end and tapers out along the grain.
    vec2 fine=oakUV(vec2(board.x*1.35+salt,board.y*1.74+salt));
    float fleck=texture2D(map,fine).g;
    float shake=abs(board.x+board.z*(fract(salt*11.)-.5)+.005*fleck+.002*sin(board.y*40.+salt));
    float split=1.-smoothstep(.0,.0023,shake+.014*rim.y);
    mark*=1.+fade*(clamp(fleck-.18,-.12,.22)-.53*split);
  `}
  // Roll the lighting over the arris without adding a second silhouette
  // to the shadow pass. Fade the sub-centimetre details before aliasing.
  vec2 bevel=sign(board.xy)*(1.-smoothstep(vec2(0.),vec2(.004+.008*grain),rim))*fade;
  normal=normalize(normal+tbn*vec3(.69*bevel,0.));
  mark*=.57+.43*smoothstep(.0005,.007,inset);
  mark+=.33*grain*length(bevel);
  vec3 aged=mix(vec3(.83,.92,1.06),vec3(1.04,1.,.91),fract(salt*31.));
  float bleached=grain*.14+polish*.11;
  float lightness=dot(diffuseColor.rgb,vec3(.30,.60,.10));
  diffuseColor.rgb=mix(diffuseColor.rgb*aged,vec3(lightness*1.22),bleached);
  diffuseColor.rgb*=mark*(.99-.29*grain+.12*salt+.09*polish);
  diffuseColor.rgb*=mix(vec3(1.),vec3(.39,.49,.42),foot);
  roughnessFactor=clamp(roughnessFactor-.14*polish-.09*grain,.44,1.);
`

// Dolwyddelan's present-day parapet shares the bridge draw. Use the same
// 2.98 m wall scan and horizontal courses as the chamber below. Project
// before the group moves so the material descends with the upper work.
const copingUV=first=>`
  if(gl_InstanceID>=${first}){
    detail.x=0.;
    vec3 pt=(instanceMatrix*vec4(position,1.)).xyz;
    vec3 n=normalize(mat3(instanceMatrix)*normal);
    vec2 course=side.y>.5?pt.xz:vec2(dot(pt.xz,vec2(n.z,-n.x)),pt.y);
    vMapUv=course/2.98;
    // Vary only the separated merlons. Keep the sill continuous and
    // the two overlapping corner tops on the same sample.
    if(abs(size.y-1.)<.001&&side.y<.5)vMapUv.x+=detail.y;
    vNormalMapUv=vMapUv;
    board=vec4(.5*size.y-local.y,.5*size.y+local.y,size.y,side.y);
  }
`
const coping=`
  vec3 stone=texture2D(keepMap,vMapUv).rgb;
  vec3 relief=texture2D(keepRelief,vMapUv).rgb;
  vec3 facet=texture2D(keepNormal,vMapUv).xyz*2.-1.;
  normal=normalize(tbn*facet);
  float grey=dot(stone,vec3(.29,.56,.15));
  float joint=smoothstep(.27,.89,relief.g);
  vec3 laid=mix(stone,vec3(grey),.52)*vec3(.98,1.09,1.23);
  // Weather the upper edges, including the thin course below the gaps.
  float top=1.-smoothstep(.07,.125,board.x+.08*(relief.r-.46));
  if(board.z<.2)top=1.;
  float foot=1.-smoothstep(.01,.13,board.y);
  float stain=texture2D(keepRelief,vMapUv*vec2(.21,.4)+.18).r;
  float dry=smoothstep(.36,.64,stain);
  vec3 tint=mix(vec3(.67,.72,.73),vec3(.89,.91,.85),dry);
  diffuseColor.rgb=laid*vColor.g*mix(.52,1.19,joint);
  diffuseColor.rgb*=mix(vec3(1.),tint,top)*(.91+.2*dry-.32*foot);
  roughnessFactor=.97-.13*joint;
`

// The modern bridge and the two door leaves use unit instanced boxes.
// On Dolwyddelan the same batch also contains masonry, after the bridge.
function finish(m,tex,modest,mode,count,straps){
  const prior=m.onBeforeCompile,key=m.customProgramCacheKey()
  const modern=mode==='modern',instance=mode!=='model'
  const stone=modern?m.map:null
  if(instance){
    m.map=tex['medieval_wood-Diffuse']
    m.normalMap=tex['medieval_wood-nor_gl']
  }
  m.normalScale.setScalar(modest?.36:.48)
  m.customProgramCacheKey=()=>key+'-timber-'+mode+(stone?'-mixed':'')
  m.onBeforeCompile=function(s,r){
    prior.call(this,s,r)
    if(stone){
      s.uniforms.keepMap={value:stone}
      s.uniforms.keepNormal={value:tex['old_stone_wall-nor_gl']}
      s.uniforms.keepRelief={value:tex['relief-nor_gl']}
    }
    if(straps)s.uniforms.straps={value:straps}
    s.vertexShader=varying+(instance?'':'attribute vec4 stock;\n')+s.vertexShader
      .replace('#include <uv_vertex>',`
        #include <uv_vertex>
        ${instance?dimensions:measured}
        ${modern?`
          if(abs(size.y-.098)<.001&&normal.y>.5)detail.x=7.;
          if(size.y<.04||size.y>1.2)detail.x=9.;
          ${stone?copingUV(count):''}
        `:instance?'if(size.y>1.)detail.x=8.;':''}
        if(detail.x>0.){ ${woodUV} }
      `)
    if(!instance&&m.surfaceId===3){
      // Join only the top samples. Undersides, side faces, source
      // positions, shadow casters and the hinge remain unchanged.
      // Allow 0.05 mm per edge for rounding the two offset bytes.
      s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        if(stock.x==4.)transformed.xz+=(stock.zw-128.)*(.00405/127.);
      `)
    }
    if(instance){
      s.fragmentShader='vec2 oakUV(vec2 p){return '+strip+';}\n'+s.fragmentShader
        .replace('#include <map_fragment>',instanceWood)
        .replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps
          .replaceAll('vNormalMapUv','oakUV(vNormalMapUv)')
          .replace('mapN.xy *= normalScale;', 'mapN.y*=sign(fract(vNormalMapUv.y)-.5); mapN.xy *= normalScale;'))
    }else{
      // Keep the shared oak, sky, reveal and bounce hooks. Avoid sampling
      // the next photographed seam in the fine fibre layer.
      s.fragmentShader=s.fragmentShader
        .replace('vec2(p.x,.455+.31*abs(fract(p.y)*2.-1.))',strip)
        .replace('vMapUv*vec2(2.65,.43)+.317','vMapUv*vec2(1.,1.57)+vec2(.40,.31)')
    }
    s.fragmentShader=varying+(stone?'uniform sampler2D keepMap,keepNormal,keepRelief;\n':'')+(straps?'uniform vec3 straps;\n':'')+s.fragmentShader
      .replace('#include <clearcoat_normal_fragment_begin>',`
        float plankJoint=0.;
        ${stone?`
          if(detail.x==0.){
            ${coping}
          }else`:''}
        if(detail.x>0.){
          ${modern?`
            float lumin=dot(diffuseColor.rgb,vec3(.28,.64,.08));
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(lumin),.46)*vec3(3.42,3.77,4.10);
            if(detail.x==9.) {
              diffuseColor.rgb=mix(diffuseColor.rgb,vColor.rgb,.68);
              normal=normalize(mix(nonPerturbedNormal,normal,.19));
              roughnessFactor=.57;
              metalnessFactor=.27;
            }
          `:''}
          ${wear(modest,mode)}
        }
        #include <clearcoat_normal_fragment_begin>
      `)
    if(!instance&&m.surfaceId===3){
      // A recessed joint interrupts the sky highlight as well as the
      // wood beneath it. This matters most looking towards the sun.
      s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
        outgoingLight*=1.-.89*plankJoint;
        #include <opaque_fragment>
      `)
    }
  }
}

// Read the edges in the existing fittings. No extra bolt meshes or passes.
function iron(m,tex,door=false){
  const prior=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.map=tex['rock_pitted_mossy-Diffuse']
  m.normalMap=tex['stony_dirt_path-nor_gl']
  m.normalScale.setScalar(.35)
  m.customProgramCacheKey=()=>key+'-forged-'+door
  m.onBeforeCompile=function(s,r){
    prior.call(this,s,r)
    s.uniforms.steelProbe={value:tex['ward-steel']}
    s.uniforms.steelLight=steelLight
    s.vertexShader=varying+(door?'':'attribute vec2 stock;\n')+s.vertexShader
      .replace('#include <uv_vertex>',`
        #include <uv_vertex>
        ${door?`
          #ifdef USE_INSTANCING
            ${dimensions}
          #else
            board=vec4(uv*vec2(.58,.094),2.,2.);
            detail=vec2(1.,0.);
          #endif
        `:measured}
        vMapUv=board.xy*1.89+detail.y;
        vNormalMapUv=vMapUv;
      `)
    s.fragmentShader=varying+'uniform sampler2D steelProbe; uniform float steelLight;\n'+s.fragmentShader
      .replace('#include <map_fragment>',`
        vec3 pits=texture2D(map,vMapUv).rgb;
        float oxide=smoothstep(.48,.92,pits.r+.21*pits.g);
        vec2 inset=board.zw-abs(board.xy);
        float fade=1.-smoothstep(.003,.022,length(fwidth(board.xy)));
        vec2 lip=sign(board.xy)*(1.-smoothstep(vec2(0.),vec2(.005+.006*pits.r),inset))*fade*detail.x;
        // The square rivet heads pick up a facet toward each edge.
        if(detail.x>0.&&board.w<.028&&board.z>.0)lip+=board.xy/board.zw*.55;
        float edge=length(lip);
        diffuseColor.rgb*=mix(vec3(.37,.49,.63),vec3(.89,.68,.55),oxide)+.45*edge;
        diffuseColor.rgb+=.032*vec3(1.,.47,.18)*oxide*oxide;
      `).replace('#include <clearcoat_normal_fragment_begin>',`
        normal=normalize(normal+tbn*vec3(lip*.91,0.));
        roughnessFactor=clamp(.48+.28*oxide-.21*edge,.26,.85);
        // Oxide is a rough dielectric. Keep the exposed edge metallic.
        float burnish=clamp(edge,0.,1.);
        metalnessFactor=mix(.46+.34*burnish,.085,oxide*(1.-.72*burnish));
        #include <clearcoat_normal_fragment_begin>
      `).replace('#include <opaque_fragment>',`
        // Use the same prefiltered daylight as the guard's mail. These
        // fittings are below the parapet, so sample only the lower ward.
        vec3 reflected=reflect(-normalize(vViewPosition),normal)*mat3(viewMatrix);
        float u=atan(reflected.z,reflected.x)/6.2831853+.5;
        float v=clamp(.5-asin(clamp(reflected.y,-1.,1.))/3.1415926,.053,.947);
        vec3 light=textureLod(steelProbe,vec2(u,1.-(steelLight+v)/8.),1.45+1.24*oxide-.51*burnish).rgb;
        outgoingLight+=light*(.045+.20*edge)*(1.-.72*oxide);
        #include <opaque_fragment>
      `)
  }
}

export function timber(site,scene,model,tex,modest){
  const done=new Set()
  for(const mesh of model){
    const m=mesh.material
    if(![3,4,5,17].includes(m.surfaceId))continue
    measure(mesh)
    if(done.has(m))continue
    if(m.surfaceId<=4)finish(m,tex,modest,'model')
    else iron(m,tex)
    done.add(m)
  }
  const gate=scene.getObjectByName('Gate doors')
  if(gate?.children[0]?.children[0]?.isInstancedMesh){
    const [wood,metal]=gate.children[0].children
    const brace=i=>wood.instanceMatrix.array[16*(wood.count-3+i)+13]-.025-.062
    finish(wood.material,tex,modest,'door',0,new T.Vector3(brace(0),brace(1),brace(2)))
    iron(metal.material,tex,true)
  }
  let count=0
  for(const [x,y,,u,v] of site.entrance.bridge){
    const length=Math.hypot(u-x,v-y)
    count+=Math.ceil(length/.204)+2*(6+Math.ceil(length/1.57))
  }
  if(!count)return
  for(const group of scene.children){
    const first=group.children[0]
    if(first?.isInstancedMesh&&first.geometry.type==='BoxGeometry'&&first.instanceColor&&
       first.material.roughness===.86&&first.count>=count){
      finish(first.material,tex,modest,'modern',count)
      break
    }
  }
}
