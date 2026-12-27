import * as T from 'three'

// Each tuft has four blades of five vertices. Read the buried ends after
// the mesh is made so a different population on compact devices always
// casts its own shade. Keep the original track and wear channels in
// red and green. Blue carries cover at the soil, alpha the taller growth.
export function rootField(grass,flowers,map){
  const {position:p,blade}=grass.geometry.attributes
  // Include every root and reserve a clear perimeter for bilinear taps.
  let dx=2,dy=2
  for(let i=0;i<p.count;i+=20){
    dx=Math.max(dx,Math.abs(p.getX(i)))
    dy=Math.max(dy,Math.abs(p.getZ(i)))
  }
  if(flowers){
    const q=flowers.geometry.attributes.position
    for(let i=0;i<q.count;i++){
      dx=Math.max(dx,Math.abs(q.getX(i)))
      dy=Math.max(dy,Math.abs(q.getZ(i)))
    }
  }
  dx+=2;dy+=2
  const {width:w,height:h,data}=map.image
  const sx=.5*w/dx,sy=.5*h/dy
  const samples=new Uint8Array(w*h*4)
  for(let i=0;i<w*h;i++){
    samples[4*i]=data[2*i]
    samples[4*i+1]=data[2*i+1]
  }
  function plant(x,y,r,opacity,upper){
    const u=w*.5+sx*x-.5,v=h*.5+sy*y-.5
    // Integrate small plants onto a coarser grid at the largest sites.
    const a=Math.sqrt((r*sx)**2+1.28),b=Math.sqrt((r*sy)**2+1.28)
    const gain=opacity*(r*sx)*(r*sy)/(a*b)
    for(let j=Math.max(1,Math.ceil(v-b));j<=Math.min(h-2,v+b);j++){
      const cut=1-((j-v)/b)**2
      for(let i=Math.max(1,Math.ceil(u-a));i<=Math.min(w-2,u+a);i++){
        const f=cut-((i-u)/a)**2
        if(f<=0)continue
        const k=4*(i+w*j),t=gain*f*f
        samples[k+2]+=Math.round((255-samples[k+2])*t)
        samples[k+3]+=Math.round((255-samples[k+3])*t*upper)
      }
    }
  }
  for(let i=0;i<p.count;i+=20){
    const rise=(blade.getX(i+4)+blade.getX(i+9)+blade.getX(i+14)+blade.getX(i+19))*.25
    const depth=Math.min(1,rise*3.1)
    plant((p.getX(i)+p.getX(i+1))*.5,(p.getZ(i)+p.getZ(i+1))*.5,.133+.126*depth,.54+.42*depth,depth)
  }
  // All six basal leaves of a rosette have a common root. Count it once.
  if(flowers){
    const {position:q,uv}=flowers.geometry.attributes
    let a,b
    for(let i=0;i<q.count;i++){
      if(uv.getY(i)<.0049||uv.getY(i)>.0051)continue
      const x=q.getX(i),y=q.getZ(i)
      if(a===x&&b===y)continue
      plant(x,y,.263,.96,.91)
      a=x;b=y
    }
  }
  map.image.data=samples
  map.format=T.RGBAFormat
  map.needsUpdate=true
  return new T.Vector2(.5/dx,.5/dy)
}

export function lowShade(scene,land,sun,map){
  const grass=scene.getObjectByName('Seed grass')
  if(!grass)return
  const scale=rootField(grass,scene.getObjectByName('Wayside plants'),map)
  const m=land.material,before=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+'-root-light'
  m.onBeforeCompile=function(s,r){
    before.call(this,s,r)
    s.uniforms.grassScale={value:scale}
    s.uniforms.grassSun={value:sun.position}
    s.fragmentShader='uniform vec2 grassScale;uniform vec3 grassSun;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 pastureUV=.5+landPos.xz*grassScale;
        float rootCover=texture2D(lanes,pastureUV).b;
        float lowerCover=(1.-smoothstep(.16,.48,slope))*(1.-.5*trodden);
        float rootShade=rootCover*lowerCover;
        diffuseColor.rgb*=1.-vec3(.42,.359,.268)*rootShade;
        // Project two soft layers up the light ray. Keep the footprint
        // short when the sun is low so clumps cannot cross the paths.
        vec2 slant=grassScale*grassSun.xz/max(.49*length(grassSun),grassSun.y);
        float nearGrass=texture2D(lanes,pastureUV+.073*slant).b;
        float highGrass=texture2D(lanes,pastureUV+.162*slant).a;
      `).replace('#include <aomap_fragment>',`
        #include <aomap_fragment>
        float lowShadow=lowerCover*(.286*nearGrass+.185*highGrass);
        reflectedLight.directDiffuse*=1.-lowShadow;
        reflectedLight.directSpecular*=1.-lowShadow;
      `)
  }
}
