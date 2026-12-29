import * as T from 'three'

// Inner terrain uses the same regular grid and diagonal at both detail levels.
function heights(p){
  const n=Math.sqrt(p.count),mid=(n-1)/2,step=p.getX(mid+1),data=p.array
  return (x,y)=>{
    const u=mid+x/step,v=mid+y/step,i=Math.floor(u),j=Math.floor(v)
    if(Math.abs(i-mid)>=mid-40||Math.abs(j-mid)>=mid-40)return -Infinity
    const a=u-i,b=v-j,k=3*(i+n*j)+1
    return (1-Math.max(a,b))*data[k]+Math.abs(a-b)*data[k+3*(a>b?1:n)]+Math.min(a,b)*data[k+3*(n+1)]
  }
}
export function standing({map,extent}){
  const {data,width:n}=map.image,s=n/(2*extent)
  const axis=x=>Math.max(0,Math.min(n-1.00001,x*s+(n-1)*.5))
  return (x,y)=>{
    const u=axis(x),v=axis(y),i=Math.floor(u),j=Math.floor(v),k=i+j*n
    const lo=data[k]+(u-i)*(data[k+1]-data[k])
    const hi=data[k+n]+(u-i)*(data[k+n+1]-data[k+n])
    return (lo+(v-j)*(hi-lo))/6-10
  }
}

// Work only on vertical quads reaching the earth. Ignore timber, props,
// gates in motion and any high tiers unsupported in the current era.
export function stoneContact(land,model,survival,modest,id){
  const stone=model.find(m=>!m.userData.option&&m.material.surfaceId===0)
  const rock=stone?.geometry
  const gain={value:0}
  if(!rock)return gain
  const {position:p,shaft,edgeCode}=rock.attributes
  const {min,max}=rock.boundingBox
  const x0=min.x-1,y0=-max.z-1,dx=max.x-min.x+2,dy=max.z-min.z+2
  const cap=modest?672:960,pitch=Math.max(modest ? .21 : .145,Math.max(dx,dy)/cap)
  const w=Math.min(cap,Math.ceil(dx/pitch)),h=Math.min(cap,Math.ceil(dy/pitch))
  const data=new Uint8Array(w*h)
  const grade=heights(land.geometry.attributes.position),crest=standing(survival)
  // At Harlech the two bridge piers and their arch cross an eight-metre
  // dry cut. Measure the damp band from the slope beneath each vertex.
  // Include the string course and keep clear of the two timber spans.
  if(id==='harlech'){
    const exposure=rock.attributes.exposureM
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=-p.getZ(i)
      if(x>39.3&&x<53.8&&Math.abs(y)<3.3)exposure.setY(i,p.getY(i)-grade(x,y))
    }
  }
  // The Clwyd river curtain has two gates at -5.6 m. Swansea's solar
  // has an extra cellar floor at -4.35 m. Use the higher of the bank
  // and the doorway, easing back up the two stepped walls at Rhuddlan.
  if(id==='rhuddlan'||id==='swansea'){
    const clwyd=id==='rhuddlan',exposure=rock.attributes.exposureM
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=-p.getZ(i)
      const bank=clwyd
        ? x> -68&&y> -73&&y<14&&(x< -49||y< -58&&x< -34)
        : x>16&&x<28&&y> -20&&y<7
      if(!bank)continue
      const sill=clwyd?Math.max(-5.6,.5*(x+34),1.4*(y-14)):-4.35
      const floor=Math.min(0,Math.max(sill,grade(x,y)))
      // Tower facets and arch linings already know their floor.
      exposure.setY(i,Math.max(exposure.getY(i),p.getY(i)-floor))
    }
  }
  // A vertical half-plane blocks half the diffuse sky at its base. The
  // fraction falls with elevation angle and fades to zero within 74 cm.
  // Cache quarter-texel kernels. Taking the largest share at a corner
  // prevents overlaps and neighbouring ashlar faces from going black.
  const kernels=[]
  function stamp(x,y,height){
    const u=Math.round(4*((x-x0)/pitch-.5)),v=Math.round(4*((y-y0)/pitch-.5))
    const code=Math.min(15,Math.max(1,Math.round(36*height)))
    const uv=(u&3)+4*(v&3),key=uv+16*code
    let kernel=kernels[key]
    if(!kernel){
      const h=code/36,H=h+.31*pitch,radius=Math.min(.74,2.7*H+.55*pitch)
      const uu=(u&3)/4,vv=(v&3)/4,bound=radius/pitch,T=1/(radius*radius)
      const strength=255*Math.min(1,Math.sqrt(h/(.59*pitch)))
      const pixels=[]
      for(let j=Math.ceil(vv-bound);j<=vv+bound;j++)for(let i=Math.ceil(uu-bound);i<=uu+bound;i++){
        const d2=((uu-i)*(uu-i)+(vv-j)*(vv-j))*pitch*pitch
        if(d2<radius*radius)pixels.push(i+j*w,strength*(1-Math.sqrt(d2/(d2+H*H)))*(1-d2*T))
      }
      kernels[key]=kernel=Int32Array.from(pixels)
    }
    const first=(u>>2)+(v>>2)*w
    for(let k=0;k<kernel.length;k+=2){
      const i=first+kernel[k]
      if(kernel[k+1]>data[i])data[i]=kernel[k+1]
    }
  }
  // Faces are batched as consecutive triangle fans. Match only upright
  // boxes and solid() sides, from the two lower to the two upper ends.
  // Code 1 is a low curtain, 2 an upper corbel, 3 a lost deck or trim.
  // Higher codes carry individual curtain heights at 1/6 m precision.
  const index=rock.index.array,q=p.array,flags=edgeCode?.array,offset=shaft?.array
  for(let i=0;i<index.length;){
    const start=i,a=index[i],d=a+3
    do{i+=3}while(i<index.length&&index[i]===a)
    if(i-start!==6||index[i-1]!==d||flags?.[a]===2||flags?.[a]===3)continue
    const A=a*3,low=q[A+1],top=q[A+7]
    if(top-low<.08||low!==q[A+4]||top!==q[A+10])continue
    const x=q[A],y=-q[A+2],xx=q[A+3],yy=-q[A+5]
    if(x!==q[A+9]||y!==-q[A+11]||xx!==q[A+6]||yy!==-q[A+8])continue
    const n=Math.ceil(Math.hypot(xx-x,yy-y)/(.81*pitch))
    if(!n)continue
    for(let j=0;j<=n;j++){
      const t=j/n,u=x+t*(xx-x),v=y+t*(yy-y),z=grade(u,v)
      if(low>z+.018||top<=z+.004)continue
      let cut=crest(u,v)
      // Keep the same exception for tower feet as plinths.js.
      if(offset?.[A+2]){
        const su=((1-t)*offset[A]+t*offset[A+3])/4096
        const sv=((1-t)*offset[A+1]+t*offset[A+4])/4096
        const support=crest(u+su,v+sv)
        if(support>=offset[A+2]/256)cut=Math.max(cut,support)
      }
      if(flags?.[a]===1)cut=Math.min(cut,survival.limit)
      if(flags?.[a]>=4)cut=Math.min(cut,(flags[a]-4)/6)
      const above=Math.min(cut,top)-z
      if(above>.004)stamp(u,v,above)
    }
  }
  const map=new T.DataTexture(data,w,h,T.RedFormat)
  map.minFilter=map.magFilter=T.LinearFilter
  map.needsUpdate=true
  const area=new T.Vector4(x0,y0,1/(pitch*w),1/(pitch*h))

  // A small height image lets the stone side follow the real terrain,
  // including the diagonal across each cell. A bank sharing the pasture
  // material above these triangles must not inherit a buried wall's mark.
  const soil=land.geometry.attributes.position,n=Math.sqrt(soil.count),mid=(n-1)/2
  const rows=new Uint16Array(n*n)
  for(let i=0;i<rows.length;i++)rows[i]=T.DataUtils.toHalfFloat(soil.getY(i))
  const groundMap=new T.DataTexture(rows,n,n,T.RedFormat,T.HalfFloatType)
  groundMap.needsUpdate=true
  const shared={
    soilHeight:{value:groundMap},contactLight:gain,
    soilGrid:{value:new T.Vector2(mid,1/soil.getX(mid+1))}
  }
  const triangle=`
    uniform highp sampler2D soilHeight;
    uniform vec2 soilGrid;
    uniform float contactLight;
    float earthLevel(vec3 point){
      vec2 d=vec2(point.x,-point.z)*soilGrid.y;
      if(max(abs(d.x),abs(d.y))>=soilGrid.x-40.)return -1e4;
      vec2 p=d+soilGrid.x,f=fract(p);
      ivec2 a=ivec2(floor(p));
      ivec2 b=a+(f.x>f.y?ivec2(1,0):ivec2(0,1));
      return texelFetch(soilHeight,a,0).r*(1.-max(f.x,f.y))+
        texelFetch(soilHeight,b,0).r*abs(f.x-f.y)+
        texelFetch(soilHeight,a+ivec2(1),0).r*min(f.x,f.y);
    }
  `
  const m=land.material,prior=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+'-stone-contact'
  m.onBeforeCompile=function(s,r){
    prior.call(this,s,r)
    // Grass over a lost threshold follows the era, even with shade off.
    if(s.uniforms.trackPhase&&survival.phase)s.uniforms.trackPhase=survival.phase
    Object.assign(s.uniforms,shared,{stoneContact:{value:map},footprint:{value:area}})
    // Restrict the cooler damp margin to the closest grains of soil.
    s.fragmentShader=triangle+`
      uniform sampler2D stoneContact;
      uniform vec4 footprint;
    `+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float loss=0.;
      if(contactLight>0.){
        vec2 st=(vec2(landPos.x,-landPos.z)-footprint.xy)*footprint.zw;
        loss=texture2D(stoneContact,st).r*contactLight;
        if(loss>0.&&abs(landPos.y-earthLevel(landPos))>.009)loss=0.;
        float silt=smoothstep(.0,.79,loss*(.89+.45*chips+.28*grain.g));
        #ifdef WARD_WALL_GRIT
        // Dripped water and fragments of stone displace the turf at a
        // standing wall. Let the same small grains interrupt the edge
        // of the stain and the exposed mineral bed under it.
        if(loss>0.){
          float gritBed=loss*(1.-trodden)*(1.-bank)*(1.-smoothstep(.18,.59,trace.y));
          wallGrit=.69*smoothstep(.112,.815,gritBed*(.16+1.03*blade+.74*tuft+.62*chips));
          float pale=smoothstep(.065,.27,gravel.g+.095*chips);
          vec3 flakes=gravel*mix(vec3(.44,.52,.42),vec3(1.48,1.55,1.27),pale);
          diffuseColor.rgb=mix(diffuseColor.rgb,flakes,wallGrit);
        }
        #endif
        diffuseColor.rgb*=1.-silt*vec3(.30,.264,.20);
      }
    `).replace('#include <aomap_fragment>',`
      #include <aomap_fragment>
      reflectedLight.indirectDiffuse*=1.-.56*loss;
      reflectedLight.indirectSpecular*=1.-.28*loss;
    `)
  }
  const face=stone.material,compile=face.onBeforeCompile,cache=face.customProgramCacheKey()
  face.customProgramCacheKey=()=>cache+'-earth-contact'
  face.onBeforeCompile=function(s,r){
    compile.call(this,s,r)
    Object.assign(s.uniforms,shared)
    s.fragmentShader=triangle+s.fragmentShader.replace('#include <aomap_fragment>',`
      #include <aomap_fragment>
      if(contactLight>0.&&abs((vNormal*mat3(viewMatrix)).y)<.61){
        float t=clamp(1.-(ruinPoint.y-earthLevel(ruinPoint))/.59,0.,1.);
        float cover=t*t*contactLight;
        reflectedLight.indirectDiffuse*=1.-.52*cover;
        reflectedLight.indirectSpecular*=1.-.27*cover;
      }
    `)
  }
  return gain
}
