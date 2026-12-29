import * as T from 'three'
import {gables} from './gables.js'

// The slate slot also stands in for dark windows, steps and solid infill.
// Recognise architecture.roof's paired strips and pentagonal ridge pieces
// by their shared edges. Leave the other faces and all bake UVs untouched.
function courses(site,g){
  const {position:p,uv}=g.attributes,I=g.index.array
  const data=new T.BufferAttribute(new Uint8Array(4*p.count),4)
  const a=new T.Vector3(),b=a.clone(),c=a.clone(),d=a.clone()
  const dist=(i,j)=>a.fromBufferAttribute(p,i).distanceTo(b.fromBufferAttribute(p,j))
  const quad=(i,w,y,h)=>{
    uv.setXY(i,0,y);uv.setXY(i+1,w,y);uv.setXY(i+2,w,y+h);uv.setXY(i+3,0,y+h)
  }
  const record=(i,n,kind,width,rows,seed)=>{
    for(let j=i;j<i+n;j++)data.setXYZW(j,kind,width,rows,seed)
  }
  const faces=[]
  for(let i=0;i<I.length;){
    const first=I[i]
    do{i+=3}while(i<I.length&&I[i]===first)
    faces.push({i:first,n:I[i-1]-first+1})
  }
  const paired=k=>{
    if(faces[k]?.n!==4||faces[k+1]?.n!==4)return false
    const i=faces[k].i
    return p.getY(i+3)>p.getY(i)&&dist(i,i+7)<.0001&&dist(i+1,i+6)<.0001
  }
  let salt=0
  for(let k=0;k<faces.length;){
    const {i,n}=faces[k]
    if(paired(k)){
      let rows=1
      while(paired(k+2*rows)&&p.getY(i+8*rows)>p.getY(i+8*rows-8))rows++
      const slots=Math.round(dist(i,i+1)/.378)
      // At a hall ridge the standard stack is offset along the long axis.
      // Do not infer a stack on chapels or on the individual extra roofs.
      const ridge=i+8*rows-6
      c.fromBufferAttribute(p,ridge);d.fromBufferAttribute(p,ridge+1)
      const stack=site.halls.find(([x,y,w,,,,,kind])=>kind!=='chapel'&&w>5&&
        Math.hypot(c.x+d.x-2*x,c.z+d.z+2*y)<.005)
      let side=0
      if(stack){
        const angle=(stack[5]||0)*Math.PI/180
        side=(c.x-d.x)*Math.cos(angle)-(c.z-d.z)*Math.sin(angle)>0?1:2
      }
      const seed=(++salt%64)*4+side
      for(let row=0;row<rows;row++){
        const j=i+8*row
        quad(j,slots,row,.999)
        quad(j+4,slots,row,.134)
        record(j,4,1,slots,rows,seed)
        record(j+4,4,2,slots,rows,seed)
      }
      k+=2*rows
      continue
    }
    if(n===5&&faces[k+1]?.n===5&&Math.abs(p.getY(i+3)-p.getY(i)-.203)<.0001){
      // Each ridge prism has two ends and five long facets. Map one
      // continuous piece over the shoulders instead of repeating rows.
      const seed=(++salt%64)*4
      a.fromBufferAttribute(p,i)
      b.fromBufferAttribute(p,i+9).sub(a);b.divideScalar(b.lengthSq())
      c.fromBufferAttribute(p,i+1).sub(a);c.divideScalar(c.lengthSq())
      for(let j=i;j<i+30;j++){
        d.fromBufferAttribute(p,j).sub(a)
        uv.setXY(j,d.dot(j<i+10?c:b),d.y/.203)
      }
      record(i,30,3,1,1,seed)
      k+=7
      continue
    }
    // The hipped caps and small well shelters have no physical overlaps.
    // Use several rows in a single face, at the same scale as the halls.
    if(n===3&&Math.abs(p.getY(i)-p.getY(i+1))<.001&&p.getY(i+2)-p.getY(i)>.5){
      for(let j=i;j<i+3;j++)uv.setXY(j,uv.getX(j)*3.25/.378,uv.getY(j)*3.25/.26)
      record(i,3,4,0,0,0)
    }else if(n===4&&Math.abs(dist(i,i+1)-2.88)<.001&&Math.abs(p.getY(i+3)-p.getY(i)-.65)<.001){
      quad(i,8,0,4.999)
      record(i,4,4,8,5,0)
    }
    k++
  }
  g.setAttribute('roofPart',data)
}

// The fascia boards and flue mouths share materials with interior woodwork
// and window recesses. Select complete boxes by the dimensions used in
// architecture.roof and fabric.construct, before adding any surface wear.
function boxes(g,depth,height,decorate){
  const {position:p,normal}=g.attributes,I=g.index.array
  const a=new T.Vector3(),b=a.clone()
  for(let k=0;k<I.length;){
    const i=I[k]
    do{k+=3}while(k<I.length&&I[k]===i)
    if(i<20||I[k-1]!==i+3||normal.getY(i)<.99)continue
    const rise=p.getY(i)-p.getY(i-20)
    if(height!=null&&Math.abs(rise-height)>.0001)continue
    a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+3)
    if(Math.abs(a.distanceTo(b)-depth)>.0001)continue
    decorate(i,a.distanceTo(b.fromBufferAttribute(p,i+1)),rise)
  }
}

function eaves({geometry:g}){
  const {color,position}=g.attributes
  boxes(g,.126,.169,(i,width)=>{
    if(width<1.5)return
    for(let j=i-20;j<i+4;j++){
      // Cool shade under the slates, rain on the exposed lower lip.
      const t=position.getY(j)===position.getY(i)?.42:.79
      color.setXYZ(j,color.getX(j)*t*.81,color.getY(j)*t*.92,color.getZ(j)*t)
    }
  })
}

function recesses({material:m,geometry:g},tex,modest){
  const corners=new T.BufferAttribute(new Uint8Array(2*g.attributes.position.count),2)
  let mouths=0,windows=0
  boxes(g,.54,.035,(i,width)=>{
    if(Math.abs(width-.61)>.0001)return
    mouths++
    // Zero belongs to all untouched faces, including doorways.
    for(let j=i-20;j<i-4;j++)corners.setXY(j,3,0)
    corners.setXY(i,1,0);corners.setXY(i+1,2,0)
    corners.setXY(i+2,2,1);corners.setXY(i+3,1,1)
  })
  // In architecture.opening the rear of the window is a thin box
  // behind the sill and lime returns. Only mark its inward face.
  // Open apertures, narrow loops and dark doorway panels stay intact.
  if(!modest)boxes(g,.09,null,(i,width,rise)=>{
    if(rise<1||rise>3.05||Math.min(Math.abs(width-3.7*.321),Math.abs(width-3.7*.406))>.0001)return
    windows++
    const j=i-20
    corners.setXY(j,4,0);corners.setXY(j+1,5,0)
    corners.setXY(j+2,5,1);corners.setXY(j+3,4,1)
  })
  if(!mouths&&!windows)return
  g.setAttribute('flueCorner',corners)
  const prior=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+'-flue'
  m.onBeforeCompile=function(s,r){
    prior.call(this,s,r)
    s.uniforms.flueStone={value:tex['rock_pitted_mossy-Diffuse']}
    s.vertexShader='attribute vec2 flueCorner; varying vec2 throat;\n'+s.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nthroat=flueCorner;')
    s.fragmentShader='varying vec2 throat; uniform sampler2D flueStone;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`
        vec2 q=abs(throat-vec2(1.5,.5));
        float opening=max(q.x,q.y);
        float lip=0.;
        if(throat.x>.5){
          vec3 at=cameraPosition-vViewPosition*mat3(viewMatrix);
          vec3 grit=texture2D(flueStone,at.xz*1.4+at.y*.9).rgb;
          if(throat.x<3.5){
            lip=smoothstep(.392,.468,opening+.033*(grit.g-.33));
            diffuseColor.rgb=mix(diffuseColor.rgb,grit*vec3(.21,.28,.36),lip);
          }else{
            // A muted return under the joists. Daylight and the baked
            // sky still light this face in the same way as the walls.
            vec2 bay=(throat-vec2(4.5,.33))*vec2(1.39,1.75);
            float reach=1./(1.+dot(bay,bay));
            diffuseColor.rgb=vec3(.39,.338,.254)*reach*reach*(.83+.5*grit.g);
          }
        }
        #include <color_fragment>
      `).replace('#include <opaque_fragment>',`
        // Keep the dark inset from reflecting the sky like a polished slab.
        if(throat.x>.5&&throat.x<3.5){
          float interior=.004+.059*smoothstep(.20,.39,opening);
          outgoingLight=mix(min(outgoingLight,vec3(.18))*interior,outgoingLight,lip);
        }
        #include <opaque_fragment>
      `)
  }
}

const header=`
  varying vec4 slatePart;
  vec3 slateHash(vec2 cell){
    vec3 q=fract(cell.xyx*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.xxy+q.yzz)*q.zyx);
  }
`

// The 1024px scan has ordinary courses spaced 35.32 pixels apart. Above
// those is a diagonal trim and a pale ridge, unsuitable for a mid-slope row.
// Choose one intact slate per cell, varying its tint and the sunlit edge.
const stone=`
  float type=slatePart.x;
  float roofSeed=floor(slatePart.w*.25);
  float row=floor(vMapUv.y);
  vec2 laid=vMapUv+vec2(mod(row,2.)*.5,0.);
  // Slip the vertical joints slightly across each course, retaining the
  // half-slate bond. Keep both cut verges fixed to the building.
  vec2 phase=fract(laid.x*vec2(.47,.107)+row*vec2(.53,.34)+roofSeed*.73);
  float endGap=min(vMapUv.x,slatePart.y-vMapUv.x);
  laid.x+=dot(abs(phase-.5)-.25,vec2(.15,.37))*smoothstep(0.,.97,endGap);
  vec2 joint=fract(laid);
  vec3 variation=slateHash(floor(laid)+vec2(roofSeed*137.,17.));
  if(type==3.) {
    joint=clamp(vMapUv,0.,1.);
    variation=slateHash(vec2(roofSeed,61.));
  }
  float photoRow=floor(variation.r*22.);
  float photoColumn=floor(variation.g*7.);
  vec2 start=vec2(563.+.26*photoRow+27.75*mod(photoRow,2.)+55.5*photoColumn,1.+35.32*photoRow);
  vec2 sampleUV=(start+vec2(4.,4.)+joint*vec2(47.,27.))/1024.;
  vec2 tileUV=type>0.?sampleUV:vMapUv;
  // Derivatives of the unrepeated slope keep seams sharp in motion.
  vec2 scaleUV=type>0.?vec2(47.,27.)/1024.:vec2(1.);
  vec2 du=dFdx(vMapUv)*scaleUV,dv=dFdy(vMapUv)*scaleUV;
  diffuseColor*=textureGrad(map,tileUV,du,dv);
`

const weather=modest=>`
  vec2 tilt=vec2(0.);
  float lapFade=0.;
  if(type>0.){
    vec2 footprint=fwidth(vMapUv);
    float nearDetail=1.-smoothstep(.05,.36,max(footprint.x,footprint.y));
    float relief=.71*grain+.29*patinaLevel;
    float width=min(joint.x,1.-joint.x);
    // Average the joint across one screen pixel. Widening a dark cut
    // without reducing its peak made distant slates look perforated.
    float radius=max(.004,.5*footprint.x);
    float crack=max(0.,min(.012,width+radius)-max(-.012,width-radius))/(2.*radius);
    float nick=.009+.127*smoothstep(.34,.66,relief+.09*variation.g);
    float exposed=1.-smoothstep(.0,nick,joint.y);
    float under=smoothstep(.84,1.,joint.y);
    float edgeWear=1.-smoothstep(.0,1.71,min(endGap,vMapUv.y));
    float soot=0.,ridgeShade=0.;
    if(type<3.){
      // The half-width of a ridge stone is .175 m. Its overhang
      // shelters most of the top course, depending on the pitch.
      float toPeak=slatePart.z-vMapUv.y;
      ridgeShade=1.-smoothstep(.41,1.21,toPeak+.12*(grain-.34));
      float side=mod(slatePart.w,4.);
      if(side>0.){
        float along=vMapUv.x-slatePart.y*.5;
        float stack=(side==1.?1.:-1.)*.32*(slatePart.y-1.7);
        vec2 gap=vec2(abs(along-stack)-1.15,toPeak-2.);
        soot=1.-smoothstep(.0,2.2,length(max(gap,0.))+.73*grain);
        // Runoff concentrates at the two corners of the actual stack.
        float trail=1.-smoothstep(.07,.65,abs(gap.x+.71*(grain-.34)));
        soot=max(soot,.56*trail*(1.-smoothstep(.34,4.83,gap.y)));
      }
    }else if(type==3.){
      ridgeShade=1.-smoothstep(.015,.33,joint.y);
      edgeWear*=.23+.77*ridgeShade;
    }
    float sheltered=max(edgeWear,soot*.68);
    float moss=sheltered*smoothstep(.367,.581,relief+.08*variation.x);
    vec3 tint=mix(vec3(.71,.80,.93),vec3(1.19,1.13,1.09),variation.z);
    float intensity=1.-nearDetail*(.69*crack+.33*under);
    intensity+=nearDetail*exposed*(.14+.59*grain);
    if(type==2.){
      // The exposed 42 mm lip occupies .134 of a texture row. Once
      // smaller than a few pixels it should read as part of the slope,
      // without a row of dark, stair-stepped stripes against the sun.
      lapFade=smoothstep(.034,.14,footprint.y);
      intensity*=mix(.82+.36*grain,1.42,lapFade);
    }
    if(type==4.)intensity*=1.-.61*nearDetail*smoothstep(.87,1.,joint.y);
    intensity*=1.-.38*ridgeShade*(1.-smoothstep(.22,.74,footprint.y));
    diffuseColor.rgb*=tint*intensity*(1.-.51*soot-.14*sheltered);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.126,.055),.48*moss);
    tilt=(variation.xy-.5)*.058;
    tilt+=nearDetail*vec2(sign(joint.x-.5)*crack*.61,-.46*exposed);
    // The top face falls 28 mm below its neighbour over one 262 mm
    // course. When the lip is lost, shade the mean pitch of both.
    if(type==1.)tilt.y-=.107*smoothstep(.08,.29,footprint.y);
    ${modest?'':`
      float speck=texture2D(patina,point.xz*2.87+point.y*.41).g;
      diffuseColor.rgb*=.92+.22*speck;
      diffuseColor.rgb+=vec3(.17,.154,.088)*smoothstep(.45,.67,speck)*moss;
      float chip=1.-smoothstep(.0,.073,width+joint.y*.52);
      diffuseColor.rgb*=1.-.62*nearDetail*chip*smoothstep(.46,.88,variation.b+speck*.38);
    `}
  }
`

export function roofs(site,model,tex,modest){
  const mesh=model.find(o=>o.material.surfaceId===2&&o.material.map===tex['roof_slates_03-Diffuse'])
  if(!mesh||(!site.halls.length&&!site.roofs?.length&&!site.towers.some(t=>t[8]==='cap')&&
    !site.details?.some(d=>d[0]==='well')))return
  courses(site,mesh.geometry)
  const fascia=model.find(o=>o.material.surfaceId===16)
  const shadow=model.find(o=>o.material.surfaceId===8)
  if(fascia)eaves(fascia)
  gables(site,model,fascia)
  if(shadow&&site.halls.length)recesses(shadow,tex,modest)
  const m=mesh.material,prior=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+'-pitched-'+modest
  m.onBeforeCompile=function(s,r){
    prior.call(this,s,r)
    s.vertexShader='attribute vec4 roofPart; varying vec4 slatePart;\n'+s.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nslatePart=roofPart;')
    s.fragmentShader=header+s.fragmentShader
      .replace('#include <map_fragment>',stone)
      .replace('float edge=fract(vMapUv.y*30.);','float edge=type>0.?.8:fract(vMapUv.y*30.);')
      .replace('#include <color_fragment>',weather(modest)+'\n#include <color_fragment>')
      .replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps
        .replaceAll('texture2D( normalMap, vNormalMapUv )','textureGrad(normalMap,tileUV,du,dv)')
        .replace('mapN.xy *= normalScale;','mapN.xy=mapN.xy*normalScale+tilt;')+`
          // On the lip, increasing V runs out from beneath the slate
          // to its top. This direction is normal to the roof pitch.
          #ifdef USE_NORMALMAP_TANGENTSPACE
            if(lapFade>0.)normal=normalize(mix(normal,tbn[1],.92*lapFade));
          #endif
        `)
      .replace('#include <metalnessmap_fragment>',`
        if(type>0.)roughnessFactor=clamp(roughnessFactor+.08*variation.y,.53,.91);
        #include <metalnessmap_fragment>
      `)
  }
}
