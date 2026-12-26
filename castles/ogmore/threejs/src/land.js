import * as T from 'three'
import {river} from './river.js'
import {habitat} from './habitat.js'
import axis from './axis.json'
import {stream,scene,V,plan,tex,rand as R,pi,clamp,Frame,surface,axis as footprint} from './model.js'
const h=new Uint16Array(Uint8Array.from(atob(ASSETS.land),q=>q.charCodeAt(0)).buffer),n=axis.length
function index(x){
 let i=0,j=n-1
 while(j-i>1){let k=(i+j)>>1;if(axis[k]<=x)i=k;else j=k}
 return [i,clamp((x-axis[i])/(axis[j]-axis[i]))]
}
// Follow the deck's orientation, including the half board at the outer end.
const [bridge,span,width]=footprint(plan.bridge)
const lip=bridge.sub(-span/2+.0035,0)
const level=9.245+Math.min(0,-span/2+span/154+3)*.113-.002
function smooth(x){x=clamp(x);return x*x*(3-2*x)}
// Reconstruct a low gravel landing at the end of the existing stone axis.
// Keep the opposite bank, stone positions and river plane fixed.
const [sx,sy]=plan.stones[0], [ex,ey]=plan.stones.at(-1)
const run=Math.hypot(sx-ex,sy-ey),east=(sx-ex)/run,north=(sy-ey)/run
function landing(x,y,z){
 if(x< -41||x> -33||y<6||y>14)return z
 const t=(x-sx)*east+(y-sy)*north,s=(y-sy)*east-(x-sx)*north
 const along=t-.075*Math.sin(s*4)-.13*s*s
 const wide=.69+.23*Math.min(3,Math.max(0,t))+.065*Math.sin(t*5+s)
 const weight=smooth((along+.32)/.91)*smooth((wide+1.24-Math.abs(s))/1.24)*smooth((5.2-t)/2.1)
 const crown=4.565+.014*t-.053*s*s+.012*Math.sin(4.3*t+5*s)*Math.cos(3*s)
 return z+weight*Math.max(0,crown-z)
}
export const palisade=[[-26.5,.375],...plan.outer.slice(1,-1),[1,-29]]
export const wings=[
 {start:palisade[0],end:plan.keep[3],throat:3.15,crest:7.78,rise:1.69},
 {start:palisade.at(-1),end:plan.ward[8],throat:5.36,crest:10.25,rise:1.28}
]
// A shallow shingle bar at the outer bend and one upstream. The
// protected landings, bridge and all architectural bake samples stay fixed.
export function margin(x,y,z){
 if((y<1&&x> -52)||z>5.13||x< -111||y< -54||y>92||(x>=-36&&y<=37))return z
 const off=Math.abs((y-sy)*east-(x-sx)*north)
 if(off<2.45)return z
 const bar=(a,b,c,w,l)=>Math.exp(-((x-a-(y-b)*c)**2/w**2+((y-b)/l)**2))
 const tide=smooth(Math.max(y-1,-52-x)/3)*smooth((5.13-z)/.64)*smooth((off-2.45)/2)*smooth(Math.max(-36-x,y-37)/3)
 const shoal=.43*bar(-61.9,26,.54,2.97,7.62)+.31*bar(-20,52,2.55,6,3.5)+.252*bar(-47,2,1,3,6)
 return z+tide*(shoal+.051*Math.sin(2*x+.67*y)*Math.cos(.83*y-.38*x)+.033*Math.sin(3.2*y-.28*x))
}
function grade(x,y,z){
 z=margin(x,y,z)
 z=landing(x,y,z)
 const dx=x-lip.x,dy=y-lip.y
 const t=dx*lip.c+dy*lip.s,s=Math.abs(dy*lip.c-dx*lip.s)
 if(t< -5.6||t>1.95||s>width/2+1.95)return z
 const bank=smooth((t+5.6)/5.39)*smooth((1.95-t)/1.75)
 const verge=smooth((width/2+1.95-s)/1.75)
 // Feather the shoulders into the ditch and leave the span open under the deck.
 return z+bank*verge*Math.max(0,level-.0015-z-.052*Math.max(0,-t-.2))
}
export function height(x,y){
 const [i,a]=index(x),[j,b]=index(-y),k=i+n*j
 return grade(x,y,((1-b)*((1-a)*h[k]+a*h[k+1])+b*((1-a)*h[k+n]+a*h[k+n+1]))*.01)
}
// Follow the actual two triangles of each metre cell for rooted vegetation.
export function surfaceHeight(x,y){
 if(x< -32.5&&x>=-41.5&&y>=5.5&&y<=14.5)return height(x,y)
 const [i,a]=index(x),[j,b]=index(-y)
 const point=(u,v)=>grade(axis[u],-axis[v],h[u+v*n]*.01)
 if(a+b<1)return (1-a-b)*point(i,j)+a*point(i+1,j)+b*point(i,j+1)
 return (a+b-1)*point(i+1,j+1)+(1-a)*point(i,j+1)+(1-b)*point(i+1,j)
}
const roads=[[-54,-68,-30,-43,2],[-30,-43,-15,-18,2],[-15,-18,5,0,1.7],[5,0,4,22,1.3],[4,7,-2,6,1.2],[3,10,13,7,1.3],[-30,-43,-25,-20,1],[-37.53,12.88,-36.1,8.65,.68],[-36.1,8.65,-36.82,4.22,.68],
 [-36.82,4.22,-40.48,-2.68,.68],[-40.48,-2.68,-44.83,-7.31,.68],
 [-44.83,-7.31,-49.1,-14.83,.65],[-49.1,-14.83,-51,-20,.62],
 [-51,-20,-50.22,-26,.71],[-50.22,-26,-47.43,-33.84,.65],
 [-47.43,-33.84,-42.4,-41.14,.69],[-42.4,-41.14,-37,-46.32,.67],
 [-37,-46.32,-33,-46.87,.81],[-48.63,46.07,-52.64,50.14,.7],
 [-52.64,50.14,-57,53.6,.72],[-57,53.6,-61.9,59.17,.74],[-61.9,59.17,-69.44,64.74,.8],[-69.44,64.74,-88,83,.82]]
function track(x,y){
 let d=0
 x+=.253*Math.sin(.42*y+.073*x)+.078*Math.cos(1.44*y)
 y+=.16*Math.sin(.87*x+.3*y)
 for(let [a,b,c,e,r] of roads){
  let u=c-a,v=e-b,t=clamp(((x-a)*u+(y-b)*v)/(u*u+v*v))
  d=Math.max(d,clamp(r+.69-Math.hypot(x-a-t*u,y-b-t*v)))
 }
 return Math.max(d,clamp(1.34-Math.hypot(x-5,y-8)/13))
}
export function groundMesh(){
 const g=new T.BufferGeometry(),pos=[],uv=[],idx=[],c=[]
 function vertex(x,y,z){
  const k=pos.length/3
  pos.push(x,z,-y);uv.push(x/3.7,y/3.7)
  const near=Math.abs(x)<96&&Math.abs(y)<96
  c.push(Math.max(near?track(x,y):0,clamp((4.635-z)*4.32)),clamp((z-4.3)*2),near?clamp(1.52-Math.hypot(x-5,y-9)/21):0)
  return k
 }
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=axis[i],y=-axis[j]
  vertex(x,y,grade(x,y,h[i+j*n]*.01))
 }
 // Refine the two landings. Share boundary vertices with a one-cell transition ring.
 const fine=(x,y)=>(x>=-23.5&&x< -9.5&&y<=-11.5&&y> -25.5)||(x>=-41.5&&x< -32.5&&y<=14.5&&y>5.5)
 const nodes=new Map(),steps=8
 function at(i,j){
  if(Number.isInteger(i)&&Number.isInteger(j))return i+j*n
  const key=i+j*n*steps
  if(!nodes.has(key)){
   const x=axis[Math.floor(i)]+(i%1),y=-axis[Math.floor(j)]-(j%1)
   nodes.set(key,vertex(x,y,height(x,y)))
  }
  return nodes.get(key)
 }
 for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){
  const x=axis[i],y=-axis[j],k=i+j*n
  if(fine(x,y)){
   for(let a=0;a<steps;a++)for(let b=0;b<steps;b++){
    const u=i+a/steps,v=j+b/steps,d=1/steps
    idx.push(at(u,v),at(u,v+d),at(u+d,v),at(u+d,v),at(u,v+d),at(u+d,v+d))
   }
  }else if(fine(x-1,y)||fine(x,y-1)||fine(x+1,y)||fine(x,y+1)){
   const centre=at(i+.5,j+.5)
   for(const [u,v,du,dv,split] of [[i,j,0,1,fine(x-1,y)],[i,j+1,1,0,fine(x,y-1)],[i+1,j+1,0,-1,fine(x+1,y)],[i+1,j,-1,0,fine(x,y+1)]]){
    const count=split?steps:1
    for(let a=0;a<count;a++)idx.push(centre,at(u+du*a/count,v+dv*a/count),at(u+du*(a+1)/count,v+dv*(a+1)/count))
   }
  }else idx.push(k,k+n,k+1,k+1,k+n,k+n+1)
 }
 for(let [a,b,k] of [['position',pos,3],['uv',uv,2],['color',c,3]])g.setAttribute(a,new T.Float32BufferAttribute(b,k))
 g.setIndex(idx);g.computeVertexNormals()
 return g
}
function ground(){
 const g=groundMesh()
 // Soft foot shadows complement the view-dependent fine contact shading.
 const ao=document.createElement('canvas');ao.width=ao.height=1024
 const ctx=ao.getContext('2d')
 ctx.fillStyle='white';ctx.fillRect(0,0,1024,1024)
 ctx.translate(512,512);ctx.scale(7,-7)
 for(let [width,blur,alpha] of [[2.8,11,.26],[1.92,4,.52]]){
  ctx.lineWidth=width;ctx.strokeStyle='rgba(0,0,0,'+alpha+')';ctx.filter='blur('+blur+'px)'
  for(let loop of [plan.keep,plan.ward,plan.hall,plan.cellar,palisade,...wings.map(w=>[w.start,w.end])]){
   ctx.beginPath()
   for(let [x,y] of loop)ctx.lineTo(x,y)
   if(loop===palisade||loop.length===2)ctx.lineWidth=width*.52
   else if(loop!==plan.ward)ctx.closePath()
   ctx.stroke()
  }
 }
 const contact=tex.contact=new T.CanvasTexture(ao)
 const m=new T.MeshStandardMaterial({map:tex['leafy_grass-Diffuse'],normalMap:tex['leafy_grass-nor_gl'],vertexColors:true,roughness:1})
 m.onBeforeCompile=s=>{
  s.uniforms.contact={value:contact}
  s.uniforms.banks={value:tex.banks}
  s.uniforms.road={value:tex['stony_dirt_path-Diffuse']}
  s.uniforms.pathN={value:tex['stony_dirt_path-nor_gl']}
  s.fragmentShader='uniform sampler2D road,pathN,contact,banks;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   vec2 p=vMapUv*3.7;
   vec2 tileUV=(p+vec2(116.,68.))/192.;
   vec4 landData=texture2D(banks,clamp(tileUV,.001,.999));
   float local=1.-smoothstep(.42,.5,max(abs(tileUV.x-.5),abs(tileUV.y-.5)));
   float relief=mix(1.,landData.r*landData.a,local);
   vec3 gravel=texture2D(road,vMapUv*1.33).rgb;
   float field=texture2D(map,p*.011).g;
   float tuft=texture2D(map,p*.076).r;
   float broken=mix(texture2D(road,p*.091).r,.16,smoothstep(24.,68.,length(vViewPosition)));
   gravel=mix(gravel,vec3(.135,.094,.067)*(.74+.84*tuft+.41*field),smoothstep(17.,59.,length(vViewPosition))*.82);
   float blend=smoothstep(.24,.944,vColor.r+max(vColor.b,0.)*.21+gravel.r*1.14+broken*.81+tuft*.61-.406);
   vec3 grass=diffuseColor.rgb*vec3(.315,.584,.324)*(.66+field*1.55);
   grass*=mix(vec3(.57,.71,.48),vec3(1.29,1.19,.86),smoothstep(.10,.49,tuft+.17*field));
   // Slow changes in pasture colour above the wetter fringe. Twist the
   // coarse texture relative to the blades so no straight repeats line up.
   vec2 pasture=mat2(.8,-.6,.6,.8)*p*vec2(.004,.0027);
   float dry=smoothstep(.08,.37,texture2D(map,pasture).r+.35*field);
   grass*=mix(vec3(.58,.79,.85),vec3(1.33,1.11,.93),dry);
   grass*=1.+min(vColor.b,0.);
   float damp=smoothstep(.08,.81,vColor.g+tuft*.3-.06);
   float fringe=1.-smoothstep(.18,.98,vColor.g+.29*(tuft-.21));
   grass*=mix(vec3(1.),vec3(.57,.76,.83),fringe);
   vec3 soil=mix(vec3(.107,.079,.052),gravel*1.4,.68+.21*damp)*(.76+1.37*broken);
   float trail=abs(dot(p-vec2(-30.,-43.),normalize(vec2(.8575,-.5145)))+.13*sin(.48*p.y));
   float rut=(1.-smoothstep(.058,.21,abs(trail-.792)))*smoothstep(-46.,-41.,p.y)*(1.-smoothstep(-21.,-17.,p.y));
   soil*=1.-rut*(.19+.24*tuft);
   // Paired compressed tracks centred on the cart axle, and wear between
   // the trestles and the awning. Break up their edges with local gravel.
   vec2 axle=p-vec2(9.3,9.31);
   float along=dot(axle,vec2(.6294,-.7771));
   float trackAcross=dot(axle,vec2(.7771,.6294))+.035*sin(along*2.1)+.034*min(0.,along)*min(0.,along);
   float wheel=(1.-smoothstep(.022,.11+.07*tuft,abs(abs(trackAcross)-.87)))*
       smoothstep(-6.1,-2.7,along)*(1.-smoothstep(1.,3.9,along));
   float walked=(1.-smoothstep(.35,1.31,abs(p.y-16.2-.28*sin(p.x*.72))))*
       smoothstep(-5.,-1.,p.x)*(1.-smoothstep(7.,11.,p.x));
   soil*=1.-(.5+.36*tuft)*wheel-.18*walked*broken;
   // Compacted, darker earth collects in the wheel runs. Break the road
   // edges and let turf return in the less travelled strip between them.
   float lane=smoothstep(-46.,-41.,p.y)*(1.-smoothstep(-21.,-17.,p.y));
   float centre=lane*(1.-smoothstep(.07,.55,trail));
   blend*=1.-centre*smoothstep(.07,.33,tuft+.42*broken)*.77;
   blend=smoothstep(.035,.985,blend+(tuft-.18)*.32);
   soil*=mix(vec3(.78,.83,.86),vec3(1.11,1.075,1.02),dry);
   float compacted=max(max(wheel,rut),fringe);
   blend=max(blend,max(wheel,walked*(.57+broken)));
   vec3 earth=mix(grass,soil,blend)*mix(vec3(.31,.34,.33),vec3(1.),damp);
   diffuseColor.rgb=earth*relief*texture2D(contact,vMapUv*(3.7*7./1024.)+.5).r;
    `).replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     roughnessFactor-=blend*compacted*(.21+.29*fringe);
    `).replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps.replace('texture2D( normalMap, vNormalMapUv )','mix(texture2D(normalMap,vNormalMapUv),texture2D(pathN,vMapUv*1.33),blend)'))
 }
 const land=new T.Mesh(g,m);land.receiveShadow=true;scene.add(land)
 return g.attributes.color
}
// Outside the yard its mask is zero. Use the negative half for a coarse
// canopy occlusion field on the original land grid, even beyond the shadow map.
function canopy(shade,x,y,r){
 const [i]=index(x-r),[j]=index(-y-r)
 for(let v=j;v<n&&axis[v]<r-y;v++)for(let u=i;u<n&&axis[u]<r+x;u++){
  const k=v*n+u,d=((axis[u]-x)**2+(axis[v]+y)**2)/(r*r)
  if(d<1&&shade.getZ(k)<=0)shade.setZ(k,Math.max(-.69,shade.getZ(k)-.54*(1-d)**2))
 }
}
// Branches and individually lit leaf clusters baked into a small cutout atlas at startup.
function foliage(shade){
 let canvas=document.createElement('canvas');canvas.width=1536;canvas.height=512
 const ctx=canvas.getContext('2d')
 for(let i=0;i<3;i++){
  const ox=i*512+256
  function limb(x,y,len,ang,depth){
   let a=x+Math.sin(ang)*len,b=y-Math.cos(ang)*len
   if(Math.abs(a-ox)>212||b<46)return
   ctx.strokeStyle=depth>2?'#473c2a':'#383720';ctx.lineWidth=.67+depth*depth*.30;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke()
   if(depth>0){
    for(let s of [-1,1,0])limb(a,b,len*R(.60,.82),ang*.81+R(.32,.97)*s+R(-.21,.21),depth-1)
   }else{
    const shade=R(.68,1.26)*(1.21-b/700)
    for(let j=0;j<73;j++){
     let r=Math.sqrt(R()),q=R(0,6.28),dx=39*r*Math.cos(q),dy=31*r*Math.sin(q)
     let v=shade*R(.63,1.3)*(.94-dy*.018)
     ctx.fillStyle='rgb('+Math.round(v*(i===0?83:100))+','+Math.round(v*111)+','+Math.round(v*52)+')'
     ctx.fillRect(a+dx,b+dy,R(1.4,4),R(1,5))
    }
   }
  }
  for(let j=0;j<3;j++)limb(ox,513,114,R(-.21,.21),6)
  // At the coarser mips the slim branch lines disappear. A flared bole
  // keeps each fork connected to the hillside through the alpha cutoff.
  ctx.fillStyle='#453e2b'
  ctx.beginPath();ctx.moveTo(ox-27,512);ctx.lineTo(ox-12,463)
  ctx.lineTo(ox-6,393);ctx.lineTo(ox+6,393);ctx.lineTo(ox+11,473)
  ctx.lineTo(ox+27,512);ctx.fill()
 }
 const m=surface(null,1);m.map=new T.CanvasTexture(canvas);m.map.colorSpace=T.SRGBColorSpace;m.alphaTest=.28; m.roughness=1; m.map.anisotropy=2
 // Light the two silhouettes like a single crown. Otherwise one plane
 // goes dark at grazing angles, leaving a conspicuous seam down the tree.
 m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`
  #include <normal_fragment_begin>
  normal=normalize(mat3(viewMatrix)*vec3(0.,1.,0.)+.16*normal);
  diffuseColor.rgb*=mix(.47,1.15,smoothstep(.19,.91,vMapUv.y));
 `)}
 function tree(x,y,h,br=1){
  if(height(x,y)<4.7)return
  const id=Math.floor(R(0,3)),t=R(0,pi),w=h*R(.37,.59)
  const level=surfaceHeight(x,y)
  if(level<4.56)return
  canopy(shade,x,y,h*.91)
  const z=level-.29
  for(let i=0;i<2;i++){
   let f=new Frame(x,y,t+i*pi/2)
   const lean=.08*h*Math.sin(x+y+i),l=(id+i)/3,r=(id+1-i)/3
   f.face(m,[[-w,0,z],[w,0,z],[w,lean,z+h],[-w,lean,z+h]],br,[[l,0],[r,0],[r,1],[l,1]])
  }
 }
 for(let j=0;j<165;j++){
  let a=R(0,pi*2),r=R(145,655),x=r*Math.cos(a),y=r*Math.sin(a)
  for(let i=0;i<16;i++)tree(x+R(-34,34),y+R(-13,13),R(5,13),R(.5,1.16))
 }
}
// Break the silhouette of the gravel shoulders with partly buried shingle.
// Draw only after vegetation, so these samples cannot affect the tree layout.
function shingle(){
 const stone=surface('rock_pitted_mossy',.48,0x98918a)
 for(let i=0;i<320;i++){
  const t=R(.23,3.8),s=(i%2?1:-1)*R(.5,1.88+.12*t)
  const x=sx+t*east-s*north,y=sy+t*north+s*east,z=surfaceHeight(x,y)
  if(z<4.345)continue
  const f=new Frame(x,y,R(0,pi)),r=.018+.11*R()**3,b=R(.47,.93)*r,c=R(.28,.79)*r
  const shade=R(.39,.93)*(.54+.46*smooth((z-4.39)/.13))
  const edge=[],cap=[]
  for(let j=0;j<7;j++){
   const a=2*pi*j/7,u=Math.cos(a)*r*R(.8,1.13),v=Math.sin(a)*b
   edge.push([u,v,z-.32*r])
   cap.push([u*.72,v*.74,z+c*R(.34,.79)])
  }
  for(let j=0;j<7;j++){
   const k=(j+1)%7
   f.face(stone,[edge[j],edge[k],cap[k],cap[j]],shade*.78)
   f.face(stone,[cap[j],cap[k],[.09*r,0,z+c]],shade)
  }
 }
}
export function landscape(sun){
 const shade=ground()
 const water=river(sun)
 stream('vegetation');foliage(shade);shingle()
 habitat(surfaceHeight,track)
 return water
}
