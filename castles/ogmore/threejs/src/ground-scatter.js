import * as T from 'three'

// A few centimetres of relief in the foreground. Draw on the final triangles,
// including any graded thresholds, without modifying the survey or collision
// surface. cover(east,north,height) is signed density: positive on worn paths,
// negative for stubble along their edges. Zero protects a feature entirely.
export function groundScatter(scene,geometry,{bounds,cover,seed=69132,lite=false,density=6,grain=null,contacts=[]}){
 const [west,south,east,north]=bounds,p=geometry.attributes.position,I=geometry.index?.array
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const points=[],colors=[],stems=[],faces=[],shade=[],feet=[],quads=[]
 const tau=Math.PI*2
 let chips=0,tufts=0,dx,dy,x,y,z
 function vertex(u,v,h,tone,gain,stem=0){
  points.push(x+u,z+dx*u+dy*v+h,-y-v)
  colors.push(tone[0]*gain,tone[1]*gain,tone[2]*gain)
  stems.push(stem)
 }
 // The viewer shadow map cannot resolve most of these feet. Project a
 // soft ellipse on the same triangle plane, without writing any depth.
 function contact(c,s,r,b,h=0){
  const k=shade.length/3
  for(let j=0;j<4;j++){
   const a=j===1||j===2?1:-1,t=j>1?1:-1
   const u=c*r*a-s*b*t,v=s*r*a+c*b*t
   shade.push(x+u,z+dx*u+dy*v+.0016,-y-v)
   feet.push(a,t,c*h/r,s*h/r)
  }
  quads.push(k,k+1,k+2,k,k+2,k+3)
 }
 function stone(c,s,wear){
  const r=.018+(.021+.109*wear)*rand()**1.55,b=r*(.44+.49*rand())
  const h=r*(.19+.34*rand()),big=r>.045,n=big?6:5
  const a=rand(),tone=a<.23?[.29,.252,.201]:a<.52?[.125,.119,.107]:[.17,.128,.094]
  const gain=.56+.67*rand(),k=points.length/3
  // The high point is off-centre. Opposing broken faces expose different
  // shades of the same stone and grade down to the dark embedded base.
  vertex(.21*r*c,.21*r*s,h,tone,gain)
  for(let j=0;j<n;j++){
   const angle=(j+.38*rand())*tau/n,w=.77+.38*rand()
   const ex=w*r*Math.cos(angle),ey=w*b*Math.sin(angle)
   const u=c*ex-s*ey,v=s*ex+c*ey
   const edge=k+1+(big?2:1)*j,next=k+1+(big?2:1)*((j+1)%n)
   faces.push(k,edge,next)
   if(big){
    vertex(u*.71,v*.71,h*(.33+.52*rand()),tone,gain*(.48+.61*rand()))
    faces.push(edge,edge+1,next+1,edge,next+1,next)
   }
   // Continue the foot below the plane where an edge crosses into the
   // neighbouring cell. Small fragments retain a broad crown at grade.
   vertex(u,v,-.37*r,tone,gain*.16)
  }
  if(big||!lite)contact(c,s,r*2.1,b*2.28,h)
  chips++
 }
 function straw(angle,grass){
  const dry=rand()<(grass?.51:.94),tone=dry?[.46,.35,.136]:[.213,.25,.084]
  const gain=.67+.56*rand(),count=grass?6:3
  for(let i=0;i<count;i++){
   const a=angle+i*2.4+rand()*.37,c=Math.cos(a),s=Math.sin(a)
   const h=(grass?.147:.045)*(.46+.82*rand()),run=.048+rand()*.133
   const w=.0033+.0045*rand(),k=points.length/3
   const point=(d,e,l,t)=>vertex(d*c-e*s,d*s+e*c,l,tone,gain*t,1)
   point(0,-w,-.008,.31);point(0,w,-.008,.31)
   point(run*.38,w*.72,h*.69,.87);point(run*.38,-w*.72,h*.69,.67)
   point(run,w,h*(.19+.9*rand()),1.23)
   faces.push(k,k+1,k+2,k,k+2,k+3,k+3,k+2,k+4)
  }
  if(!lite)contact(1,0,grass?.049:.032,grass?.042:.024)
  tufts++
 }
 for(let j=0;j<(I?.length??p.count);j+=3){
  const a=I?I[j]:j,b=I?I[j+1]:j+1,c=I?I[j+2]:j+2
  const u=p.getX(a),v=-p.getZ(a),w=p.getY(a)
  const ex=p.getX(b),ey=-p.getZ(b),fx=p.getX(c),fy=-p.getZ(c)
  if(Math.max(u,ex,fx)<west||Math.min(u,ex,fx)>east||
     Math.max(v,ey,fy)<south||Math.min(v,ey,fy)>north)continue
  const bx=ex-u,by=ey-v,bz=p.getY(b)-w,cx=fx-u,cy=fy-v,cz=p.getY(c)-w
  const area=bx*cy-by*cx
  if(Math.abs(area)<1e-7)continue
  dx=(bz*cy-by*cz)/area;dy=(bx*cz-bz*cx)/area
  if(dx*dx+dy*dy>.32)continue
  const count=Math.floor(rand()+Math.abs(area)*density*(lite?.16:.5))
  for(let i=0;i<count;i++){
   let m=rand(),n=rand()
   if(m+n>1){m=1-m;n=1-n}
   x=u+bx*m+cx*n;y=v+by*m+cy*n;z=w+bz*m+cz*n
   if(x<west||x>east||y<south||y>north)continue
   const weight=cover(x,y,z),amount=Math.min(1,Math.abs(weight))
   const dice=rand()
   if(!amount)continue
   // Coarse breaks cut across smaller patches. Their orientation follows
   // no single axis of either the texture or the survey triangle grid.
   const patch=.21+.68*Math.sin(3.7*x+1.4*y)*Math.cos(4.4*y-x)
    +.42*Math.sin(x+2*y)+.23*Math.cos(9*y+5*x)
   if(dice>=amount*Math.max(.037,patch))continue
   const angle=rand()*tau
   if(rand()<(weight<0?.86:.18))straw(angle,weight<0)
   else stone(Math.cos(angle),Math.sin(angle),weight<0?.48:amount)
  }
 }
 // Existing foreground stones can supply their own contact planes. Add
 // them last so they share the shadow pass without changing the scatter.
 for(const stone of contacts){
  x=stone.x;y=stone.y;z=stone.z;dx=stone.dx;dy=stone.dy
  contact(stone.c,stone.s,stone.r,stone.b,stone.h)
 }
 function add(name,vertices,indices,attr,array,size,m){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute(attr,new T.Float32BufferAttribute(array,size))
  g.setIndex(indices)
  if(attr==='color'){
   g.setAttribute('stem',new T.Uint8BufferAttribute(stems,1))
   g.computeVertexNormals()
  }
  const mesh=new T.Mesh(g,m)
  mesh.name=name;mesh.receiveShadow=attr==='color'
  scene.add(mesh)
 }
 if(points.length){
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  m.customProgramCacheKey=()=>grain?'chipped stone':'plain stone'
  // Subpixel stalks must sample colour inside the covered MSAA samples.
  m.onBeforeCompile=s=>{
   for(const stage of ['vertex','fragment']){
    const key='color_pars_'+stage
    s[stage+'Shader']=s[stage+'Shader'].replace('#include <'+key+'>',T.ShaderChunk[key].replaceAll('varying ','centroid varying '))
   }
   // Thin leaves transmit light even when the face turned to the camera
   // is in shade. Keep the stone facets sharp at the very same angle.
   s.vertexShader='attribute float stem; varying float grassBlade;\n'+s.vertexShader
    .replace('#include <begin_vertex>','#include <begin_vertex>\n grassBlade=stem;')
   s.fragmentShader='varying float grassBlade;\n'+s.fragmentShader.replace('#include <normal_fragment_begin>',`
    #include <normal_fragment_begin>
    vec3 chipFace=cross(dFdx(vViewPosition),dFdy(vViewPosition));
    normal=normalize(grassBlade>.5?normal*.33+mat3(viewMatrix)*vec3(-.072,.92,.09):
      normal+.28*normalize(chipFace));
   `)
   if(grain){
    // Use the existing rock scan at chip scale, with an oblique projection
    // so the texture runs continuously over each crown and broken face.
    s.uniforms.flecks={value:grain}
    s.fragmentShader='uniform sampler2D flecks;\n'+s.fragmentShader.replace('#include <map_fragment>',`
     vec3 q=cameraPosition-vViewPosition*mat3(viewMatrix);
     vec2 cut=q.xz+q.y*vec2(.37,-.54);
     float mineral=texture2D(flecks,cut*1.67).g;
     float pitting=texture2D(flecks,mat2(.8,.6,-.6,.8)*cut*5.31).g;
     float grainGain=clamp(1.+(mineral-.34)*2.47+(pitting-.34)*1.94,.27,1.68);
     diffuseColor.rgb*=mix(grainGain,.96,grassBlade);`)
    // Wet edges catch a broken glint only in direct light. Retain the
    // normal shadow test and keep the dry blades diffuse.
    const lit=T.ShaderChunk.lights_lambert_pars_fragment
    s.fragmentShader=s.fragmentShader.replace('#include <lights_lambert_pars_fragment>',
     lit.replace('vec3 irradiance = dotNL * directLight.color;',`
      vec3 irradiance = dotNL * directLight.color;
      vec3 halfDir=normalize(geometryViewDir+directLight.direction);
      float glint=pow(saturate(dot(geometryNormal,halfDir)),28.);
      reflectedLight.directDiffuse+=irradiance*.046*glint*(1.-grassBlade);`))
   }
  }
  add('Track chips and stubble',points,faces,'color',colors,3,m)
 }
 if(shade.length){
  // Project the exposed height onto the ellipse's own axes. Overcast
  // light leaves only the compact ambient shadow at the embedded foot.
  const key=new T.Vector3(),sun=new T.Vector4()
  const sky={get value(){
   const light=scene.children.find(o=>o.isDirectionalLight&&o.visible)
   if(!light)return sun.set(0,0,1,0)
   key.subVectors(light.position,light.target.position).normalize()
   return sun.set(key.x,-key.z,key.y,Math.min(1,light.intensity*.32))
  }}
  add('Track contact',shade,quads,'foot',feet,4,new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{sky},
   vertexShader:`
    uniform vec4 sky; attribute vec4 foot; varying vec4 mask; varying float grit;
    void main(){
     grit=step(.0001,dot(foot.zw,foot.zw));
     vec2 shift=vec2(dot(sky.xy,foot.zw),dot(sky.xy,vec2(-foot.w,foot.z)));
     mask=vec4(foot.xy,shift/max(.49,sky.z));
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
   fragmentShader:`
    uniform vec4 sky; varying vec4 mask; varying float grit;
    void main(){
     vec2 v=mask.xy,offset=v+.81*mask.zw;
     float ambient=(.42+.19*grit)*(1.-smoothstep(.03,.47,dot(v,v)));
     float shade=.47*grit*sky.w*(1.-smoothstep(.045,.26,dot(offset,offset)));
     gl_FragColor=vec4(.009,.006,.004,ambient+(1.-ambient)*shade);
    }`
  }))
 }
 return {chips,tufts,triangles:(faces.length+quads.length)/3}
}
