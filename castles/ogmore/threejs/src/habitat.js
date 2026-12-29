import {cutBank} from './shore.js'
import {verges} from './verges.js'
import {animatePlants} from './breeze.js'
import * as T from 'three'
import {V,pi,scene,tex,clamp,Frame,surface,plan} from './model.js'
let seed=0
function R(a=0,b=1){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a+(b-a)*seed/4294967296}
const tau=pi*2
// All coordinates here use easting, northing, height. Batch draw calls by material.
class Batch{
 constructor(){this.vertices=[];this.colors=[];this.indices=[];this.uv=[]}
 pt(x,y,z,c,u=0,v=0){
  const k=this.vertices.length/3
  this.vertices.push(x,z,-y);this.colors.push(...c);this.uv.push(u,v)
  return k
 }
 quad(a,b,c,d){this.indices.push(a,b,c,a,c,d)}
 draw(name,m,cast=true){
  if(!this.vertices.length)return
  const g=new T.BufferGeometry()
  for(const [key,data,size] of [['position',this.vertices,3],['color',this.colors,3],['uv',this.uv,2]])g.setAttribute(key,new T.Float32BufferAttribute(data,size))
  g.setIndex(this.indices);g.computeVertexNormals();g.computeBoundingSphere()
  const obj=new T.Mesh(g,m);obj.castShadow=cast;obj.receiveShadow=true;obj.name=name;scene.add(obj)
  return obj
 }
}
const tint=(c,v)=>[c[0]*v,c[1]*v,c[2]*v]
const lambert=props=>new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,...props})
// Thin leaf transmission belongs in the direct-light loop, after the
// shadow test. A leaf in the shade of the keep cannot glow in backlight.
function thinLeaves(shader){
 // A blade can cover a single MSAA subsample. Evaluate colour inside
 // the covered portion so a steep gradient cannot extrapolate to white.
 for(const stage of ['vertex','fragment']){
  const key='color_pars_'+stage
  shader[stage+'Shader']=shader[stage+'Shader'].replace('#include <'+key+'>',
   T.ShaderChunk[key].replaceAll('varying ','centroid varying '))
 }
 const lambert=T.ShaderChunk.lights_lambert_pars_fragment
 shader.fragmentShader=shader.fragmentShader.replace('#include <lights_lambert_pars_fragment>',
  lambert.replace('vec3 irradiance = dotNL * directLight.color;',`
   float through=saturate(dot(-geometryViewDir,directLight.direction));
   float grazing=1.-abs(dot(geometryViewDir,geometryNormal));
   float scatter=(.11+.49*through*through*through)*(.36+.64*grazing);
   vec3 irradiance=(.88*dotNL+vec3(1.,.93,.62)*scatter)*directLight.color;
  `))
}
// scripts/wards injects an export of brush() for the lightweight tours.
function brush({fineLeaves=false}={}){
 const c=document.createElement('canvas');c.width=c.height=384
 const ctx=c.getContext('2d')
 // Overlapping leaves on small bowed sprays, translucent holes at the tips.
 for(let j=0;j<23;j++){
  const a=R(0,tau),r=R(24,149),x=192+Math.sin(a)*r,y=192+Math.cos(a)*r
  ctx.strokeStyle='#615637';ctx.lineWidth=2
  ctx.beginPath();ctx.moveTo(192,190);ctx.lineTo(x,y);ctx.stroke()
  for(let k=0;k<92;k++){
   const b=R(0,tau),d=55*Math.sqrt(R()),u=x+Math.cos(b)*d,v=y+Math.sin(b)*d
   if(Math.hypot(u-192,v-192)>177)continue
   const shade=Math.floor(fineLeaves?R(99,228)+.37*d:R(110,248))
   ctx.fillStyle='rgb('+shade+','+shade+','+Math.floor(shade*(fineLeaves?.9:.89))+')'
   ctx.beginPath()
   if(fineLeaves)ctx.ellipse(u,v,R(3,8),R(1.5,4),b+R(-.85,.85),0,tau)
   else ctx.ellipse(u,v,R(4,10),R(2,5),R(0,pi),0,tau)
   ctx.fill()
  }
 }
 const map=new T.CanvasTexture(c);map.anisotropy=4
 return map
}
// Ogmore's nearest shrubs stand beside the path. Short, paired leaves
// expose the stems between them. The paler side catches the light along
// the midrib. Keep the same cutout radius and texture allocation.
function leafSpray(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=384
 const ctx=canvas.getContext('2d')
 function stem(x,y,u,v,w){
  ctx.strokeStyle='#716043';ctx.lineWidth=w
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+u,y+v);ctx.stroke()
 }
 // End with two short shoots crossing the fork. Clip the stems to a
 // circle inside the card so each terminal leaf still fits on it.
 for(let i=0;i<24;i++){
  const a=i*2.4+R(-.37,.37),r=i<22?R(71,155):R(6,21),u=r*Math.cos(a),v=r*Math.sin(a)
  stem(192,192,u,v,2.3)
  for(let j=0;j<10;j++){
   const t=.28+.078*j,x=192+t*u,y=192+t*v
   const b=a+(j%2?1:-1)*R(.33,1.29),along=t*r*Math.cos(a-b)
   const l=Math.min(R(36,66),Math.sqrt(161*161-t*t*r*r+along*along)-along)
   const dx=l*Math.cos(b),dy=l*Math.sin(b)
   stem(x,y,dx,dy,1.35)
   const twig=R(.81,1.19)
   for(let k=0;k<7;k++){
    const h=.12+.14*k,X=x+h*dx,Y=y+h*dy
    const s=k%2?1:-1,q=b+s*R(.61,1.31),size=R(8,17)
    const U=size*Math.cos(q),V=size*Math.sin(q),width=R(.29,.51)
    const tone=R(123,209)+22*t+19*h
    for(const sign of [-1,1]){
     const w=sign*width,g=Math.floor(tone*twig*(1+sign*s*.155))
     ctx.fillStyle='rgb('+g+','+g+','+Math.floor(g*.87)+')'
     ctx.beginPath();ctx.moveTo(X,Y)
     ctx.quadraticCurveTo(X+.52*U-w*V,Y+.52*V+w*U,X+U,Y+V)
     ctx.fill()
    }
   }
  }
 }
 const map=new T.CanvasTexture(canvas);map.anisotropy=4
 return map
}
// As in scripts/wards/wind.js, use the projected aspect of each spray
// to soften edge-on strips. Only do this while the long dimension is
// resolved. Distant crowns keep their coverage. Tune for the smaller
// alpha threshold and the hexagonal sprays in this forest.
function leafEdges(material){
 const prior=material.onBeforeCompile,key=material.customProgramCacheKey()
 material.customProgramCacheKey=()=>key+'-leaf-edges'
 material.onBeforeCompile=(s,r)=>{
  prior.call(material,s,r)
  // Measure coverage on the unfiltered alpha. Differentiating it after
  // the fade would nest derivatives on multisampled targets.
  s.fragmentShader=s.fragmentShader.replace('#include <alphatest_fragment>',`
   vec2 cardX=dFdx(vMapUv),cardY=dFdy(vMapUv);
   float uvArea=abs(cardX.x*cardY.y-cardX.y*cardY.x);
   float slender=uvArea/max(1.e-9,dot(cardX,cardX)+dot(cardY,cardY));
   float face=max(smoothstep(.09,.26,slender),smoothstep(.00021,.00112,uvArea*slender));
   float coverage=mix(.13+.10*sampledDiffuseColor.g,1.,face);
   #ifdef ALPHA_TO_COVERAGE
    float feather=max(.00001,coverage*fwidth(diffuseColor.a));
   #endif
   diffuseColor.a*=coverage;
   ${T.ShaderChunk.alphatest_fragment.replace('fwidth( diffuseColor.a )','feather')}
  `)
 }
}
function forest(h,track,stats){
 const bark=new Batch(),leaves=new Batch(),shoots=new Batch()
 const flecks=[],crowns=[],lobes=[]
 const shade=tex.contact.image.getContext('2d')
 shade.save();shade.filter='none'
 function rootShade(x,y,r){
  if(Math.abs(x)+r>72||Math.abs(y)+r>72)return
  const gradient=shade.createRadialGradient(x,y,0,x,y,r)
  gradient.addColorStop(0,'rgba(0,0,0,.77)')
  gradient.addColorStop(.21,'rgba(0,0,0,.38)')
  gradient.addColorStop(.59,'rgba(0,0,0,.155)')
  gradient.addColorStop(1,'rgba(0,0,0,0)')
  shade.fillStyle=gradient;shade.fillRect(x-r,y-r,2*r,2*r)
 }
 // Follow a winding centreline on the thick limbs. Keep the seeded
 // endpoints and draw batches even where a fork meets the trunk partway.
 function limb(a,b,r,q,light,seedRadius=r){
  const d=b.clone().sub(a),length=d.length()
  d.normalize()
  const u=new T.Vector3().crossVectors(d,Math.abs(d.y)>.93?V(1,0,0):V(0,0,1)).normalize()
  const v=new T.Vector3().crossVectors(d,u)
  // Keep the original number of random bark samples on narrows and forks.
  const count=seedRadius>.12?7:4,offset=R(0,1)
  const steps=r>.126&&length>1?4:1
  const spine=[]
  for(let j=0;j<=steps;j++){
   const t=j/steps,swing=Math.sin(pi*t)*r
   spine.push(a.clone().lerp(b,t).addScaledVector(u,swing*.64*Math.sin(a.x+5*t))
    .addScaledVector(v,swing*.72*Math.cos(b.z+3*t)))
  }
  for(let j=0;j<=count;j++){
   const t=j*tau/count,dir=u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v,Math.sin(t))
   const c=tint([.39,.42,.39],light*R(.71,1.17))
   for(let i=0;i<=steps;i++){
    const f=i/steps,w=r+(q-r)*f
    const pt=spine[i].clone().addScaledVector(dir,w*(1.+.13*Math.cos(3*t+a.x+f)+.08*Math.sin(2*t+b.z)))
    const k=bark.pt(pt.x,-pt.z,pt.y,c,offset+.29*j/count,f*length*.19)
    if(i&&j)bark.quad(k-steps-2,k-1,k,k-steps-1)
   }
  }
  return spine
 }
 function onSpine(spine,t){
  const p=(spine.length-1)*t,k=Math.floor(p)
  return spine[k].clone().lerp(spine[k+1],p-k)
 }
 function spray(point,r,col,close){
  // Radial sprays with an arched centre and tilted edges. Vary the azimuth
  // and elevation around the branch, independent of the viewing camera.
  const size=close?8:5
  for(let j=0;j<size;j++){
   const a=j*2.399+R(-.3,.3),l=R(.12,.68)*r,x=point.x+Math.cos(a)*l,y=-point.z+Math.sin(a)*l,z=point.y+R(-.28,.6)*r
   const u=Math.cos(a),v=Math.sin(a),bend=R(.21,1.52),w=R(.64,1.19)*r
   const phase=Math.sin(x*3+z*4.56+y*.57)
   const crown=tint(col,.79+.17*phase)
   const base=leaves.pt(x,y,z+.21*w,crown,.5,.5)
   for(let k=0;k<6;k++){
    const b=tau*k/6,dx=Math.cos(b),dy=Math.sin(b)
    const reach=w*(.95+.22*Math.sin(2*b+x+phase)+.17*Math.sin(b*3.+y))
    leaves.pt(x+reach*(dx*u-dy*v*Math.cos(bend)),y+reach*(dx*v+dy*u*Math.cos(bend)),z+dy*reach*Math.sin(bend)+.21*w*Math.cos(3*b+phase),tint(col,1.03+.28*dy+.085*phase),.5+.56*Math.cos(b+phase),.5+.56*Math.sin(b+phase))
    leaves.indices.push(base,base+1+k,base+1+((k+1)%6))
   }
  }
  lobes.push(leaves.vertices.length,point.x,point.y,point.z,r)
  if(close)for(let j=0;j<15;j++){
   const a=R(0,tau),u=Math.cos(a),v=Math.sin(a),q=R(.49,1.12)*r
   const x=point.x+u*q,y=-point.z+v*q,z=point.y+R(-.59,.8)*r,w=R(.019,.048),c=tint(col,R(.64,1.2))
   const k=shoots.pt(x,y,z,c)
   shoots.pt(x+2*w*u-w*v,y+2*w*v+w*u,z+w,c)
   shoots.pt(x+4*w*u,y+4*w*v,z-w*.3,c)
   shoots.pt(x+2*w*u+w*v,y+2*w*v-w*u,z+w,c)
   shoots.quad(k,k+1,k+2,k+3)
  }
 }
 function tree(x,y,size,shrub=false){
  const z=h(x,y)
  if(z<4.5||track(x,y)>.24||size>4&&Math.hypot(x+44,y-28)<19)return
  stats[shrub?'shrubs':'trees']++
  const near=Math.hypot(x+42,y-28)<53
  const base=V(x,y,z-.29),lean=R(-.096,.099),angle=R(0,tau)
  const crotch=V(x+lean*size,y+size*.05,z+size*(shrub?.037:.21+.068*Math.cos(x)))
  const foliage=R(),color=foliage<.28?[.18,.29,.089]:foliage<.6?[.26,.33,.1]:[.22,.28,.092]
  const moss=R(.68,1.13)
  rootShade(x,y,size*(shrub?.55:.38))
  const trunk=limb(base,crotch,size*.036,size*.0205,1)
  // Root flares and secondary forks have their own random stream. Changing
  // branch detail must never move the next tree on the surveyed terrain.
  if(!shrub&&near){
   const saved=seed
   for(let j=0;j<6;j++){
    const a=j*1.047+angle+R(-.23,.23),reach=size*R(.038,.083)
    const dx=Math.cos(a)*reach,dy=Math.sin(a)*reach
    const anchor=V(x+dx,y+dy,h(x+dx,y+dy)-.077)
    const start=onSpine(trunk,Math.min(.43,(.29+.045*size)/(crotch.y-base.y)))
    const elbow=V(x+dx*.57,y+dy*.57,h(x+dx*.57,y+dy*.57)+.03)
    limb(start,elbow,.018*size,.014*size,.89)
    limb(elbow,anchor,.014*size,.003*size,.73)
   }
   seed=saved
  }
  if(!near&&!shrub){
   const saved=seed
   for(let j=0;j<3;j++){
    const a=angle+j*2.18
    const from=onSpine(trunk,R(.57,.91))
    const tip=from.clone().add(V(.176*size*Math.cos(a),.176*size*Math.sin(a),size*R(.057,.21)))
    limb(from,tip,.011*size,.002*size,.74)
    spray(tip,size*R(.092,.142),tint(color,.46),false)
   }
   seed=saved
  }
  const spread=shrub?5:near?7:5
  for(let j=0;j<spread;j++){
   const a=angle+j*2.4,l=R(.055,.235)*size
   const joint=crotch.clone().add(V(Math.cos(a)*l,Math.sin(a)*l,R(.14,.38)*size))
   const fork=trunk.length>2?trunk[4-j%3]:crotch
   const branch=limb(fork,joint,size*.018,size*.009,.96,size*.026)
   for(let k=0;k<(shrub?2:near?5:3);k++){
    const b=a+R(-1.54,1.54),rad=R(.067,.2)*size
    const tip=joint.clone().add(V(rad*Math.cos(b),rad*Math.sin(b),size*R(.019,.235)))
    if(shrub)tip.y=z+.59*(tip.y-z)
    else tip.y+=.124*size*Math.sin(b+x)
    const elbow=branch.length>2?branch[4-k%2]:joint
    const twig=limb(elbow,tip,size*.01,size*.0038,.73,size*.012)
    if(near&&!shrub){
     const saved=seed
     for(const sign of [-1,1]){
      const a=b+sign*R(.55,1.28)
      const bud=tip.clone().add(V(.119*size*Math.cos(a),.119*size*Math.sin(a),size*R(-.075,.142)))
      limb(onSpine(twig,.7),bud,.006*size,.0018*size,.68)
      spray(bud,.076*size,tint(color,.51+.58*(bud.y-z)/size),false)
     }
     seed=saved
    }
    const light=moss*R(.65,1.18)*(.29+.97*(tip.y-z)/size)
    spray(tip,size*R(.121,.22)*(shrub?1.38:near?1:1.13),tint(color,light),near&&!shrub)
   }
  }
  for(const [batch,weights] of [[leaves,crowns],[shoots,flecks]])
   for(let i=weights.length;i<batch.vertices.length/3;i++)weights.push(Math.min(.158,Math.max(0,(batch.vertices[i*3+1]-z)*.018)))
 }
 // A few trees frame the water without obscuring the line to the keep.
 for(const [x,y,n,d,s] of [[-69,41,4,6,8],[-63,60,5,9,9],[-24,65,3,6,8],[-90,13,5,8,9],[-33,3,2,3,5.5],[-21,13,2,3,4.8],[-8,33,2,2,5],[29,30,5,9,10],[51,10,6,12,11],[39,-39,6,12,10],[2,-68,6,11,13],[-70,-58,5,8,9],[-98,-39,6,8,11],[-60,95,7,13,11],[10,92,8,13,13],[83,44,7,11,13],[-108,50,7,13,11]]){
  for(let j=0;j<n;j++)tree(x+R(-d,d),y+R(-d,d),s*R(.73,1.21))
 }
 for(const [x,y] of [[-40,2],[-29,11],[-20,14],[-12,32],[-55,51],[-41,51],[-64,34],[-65,18],[-72,17],[-28,-5],[14,39],[32,20],[31,-21],[-43,-31],[8,-34],[-72,50],[-52,-6],[54,-14],[-85,23],[4,69]]){
  for(let j=0;j<11;j++)tree(x+R(-4,4),y+R(-4,4),R(.55,1.94),true)
 }
 shade.restore();tex.contact.needsUpdate=true
 const leafMat=lambert({map:leafSpray(),alphaTest:.33,alphaToCoverage:true})
 const sprays=leaves.draw('Branch sprays',leafMat)
 // Five or eight intersecting sprays share one branch tip. Light them
 // as a rounded cluster, opening upwards to the sky under the canopy.
 // Use the normal buffer already allocated for this batch.
 const p=sprays.geometry.attributes.position.array,n=sprays.geometry.attributes.normal.array
 for(let i=0,j=0;i<lobes.length;i+=5){
  const end=lobes[i],a=lobes[i+1],b=lobes[i+2],c=lobes[i+3],r=lobes[i+4]
  for(;j<end;j+=3){
   const x=p[j]-a,y=Math.max(.16*r,p[j+1]-b+.71*r),z=p[j+2]-c
   const k=1/Math.sqrt(x*x+y*y+z*z)
   n[j]=x*k;n[j+1]=y*k;n[j+2]=z*k
  }
 }
 leafMat.onBeforeCompile=s=>{
  thinLeaves(s)
  // Both sides of a spray belong to the same cluster.
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`
  ${T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;','')}
  float leafTips=smoothstep(.14,.53,length(vMapUv-.5));
  diffuseColor.rgb*=mix(vec3(.74,.86,.83),vec3(1.36,1.32,1.13),leafTips);
 `)}
 animatePlants(sprays,crowns)
 leafEdges(leafMat);leafEdges(sprays.customDepthMaterial)
 animatePlants(shoots.draw('Outer leaves',lambert({}),false),flecks)
 bark.draw('Branching trees',lambert({map:tex['medieval_wood-Diffuse']}))
}
function grass(h,track,stats,tufts){
 const blades=new Batch(),seeds=new Batch(),bladeFlex=[],seedFlex=[]
 // Stamp tuft contact into the existing terrain light field once. Keep
 // ink low so that a bed of overlapping rushes never turns solid black.
 const shade=tex.contact.image.getContext('2d'),stamp=document.createElement('canvas')
 stamp.width=stamp.height=16
 const brush=stamp.getContext('2d'),falloff=brush.createRadialGradient(8,8,0,8,8,8)
 falloff.addColorStop(0,'rgba(0,0,0,.30)');falloff.addColorStop(1,'rgba(0,0,0,0)')
 brush.fillStyle=falloff;brush.fillRect(0,0,16,16)
 shade.save();shade.filter='none'
 const golden=pi*(3-Math.sqrt(5))
 // Thin a few clumps in open southern pasture. Replant them at the
 // edge of the cart road on an independent stream so existing trees,
 // rushes and pasture beyond that field stay in the same places.
 let plant=7879,tread=0,side=0
 const pick=()=>((plant=(Math.imul(plant,1664525)+1013904223)>>>0)/4294967296)
 const fill=(x,y,tall=false,verge=0)=>{
  const z=h(x,y),line=Math.abs(.948*(x+37.53)+.317*(y-12.88))
  if(!verge&&(z<4.368||track(x,y)>.24||Math.hypot(x-4,y-8)<23&&z>8.83||line<1.33&&y>3&&y<54))return
  if(!tall&&!verge&&z>4.8&&y< -29&&(x< -22||x>26)&&Math.abs(x-y*.91-9)>7&&pick()<.58){
   if(!tread||pick()<.21){
    tread=23+pick()*60
    side=tread>52&&pick()<.16?0:(pick()<.5?-1:1)*(1.95+2.15*pick()**2)
   }
   const b=-tread+1.28*(pick()-.5)
   const gate=T.MathUtils.smoothstep(-b,37,47)
   const turn=.44+2.6*T.MathUtils.smoothstep(-b,55,97)
   const curve=gate*(turn*Math.sin(.122*b-.36)-.21)+.103*Math.sin(.48*b)
   const drift=side+(pick()-.5)*(side?.72:.34)
   const a=-30+((b+43.5)*(.5145+.178*gate)+drift-curve)/(.8575-.1361*gate)
   if(!side||track(a,b)<.43){x=a;y=b;verge=side?.58+pick()*.88:.29+pick()*.27}
  }
  const rush=tall&&z<4.81&&z>4.37&&Math.hypot(x+51.4,y-42.2)>1.86
  const length=(verge?verge*R(.15,.34):rush?R(.36,.85):R(.088,.294))*(1+.17*Math.sin(y*.9+x))
  const k=R(.63,1.14),gold=R()+.28*Math.sin(.31*x-.4*y)
  const green=rush?(gold>.85?[.30,.294,.103]:[.151,.237,.069]):
   gold>.84?[.363,.305,.103]:gold>.42?[.225,.269,.063]:[.142,.215,.071]
  const base=tint(green,.41*k),tip=tint(green,1.24*k),mid=tint(green,.87*k)
  const size=verge?.62:rush?.59:.39
  if(Math.max(Math.abs(x),Math.abs(y))<72)shade.drawImage(stamp,x-size*.5,y-size*.5,size,size)
  const angle=x*47+y*19
  const count=rush?14:7
  stats[rush?'rushes':'grass']++
  for(let i=0;i<count;i++){
   // Golden-angle spacing and short basal shoots share the same triangle
   // budget as full ribbons. Retain nine indices per unit for distance.js.
   const a=angle+i*golden+R(-.27,.27),u=Math.cos(a),v=Math.sin(a),f=R(.021,.121)
   const px=x+f*u,py=y+f*v,h0=h(px,py)-.032
   const L=length*R(.60,1.27),w=R(.003,.012)*(verge?1.64:rush?1:.77),bend=R(.21,.84)*L
   if(i%3===1){
    // A wider fan can overhang the downslope edge of its cell.
    const root=verge?Math.min(h0,h(px-3*w*v,py+3*w*u)-.01,h(px+3*w*v,py-3*w*u)-.01):h0
    const k=blades.pt(px-3*w*v,py+3*w*u,root,base)
    bladeFlex.push(0)
    for(let j=-1;j<=1;j++){
     const dx=(j*2+1)*w,arc=bend*(.51+.19*j),out=j*L*.43
     const b=blades.pt(px+dx*v,py-dx*u,root,base)
     blades.pt(px+arc*u+out*v,py+arc*v-out*u,h0+L*(j===0?.87:.59),mid)
     blades.indices.push(j===-1?k:b-2,b,b+1)
     bladeFlex.push(0,L*.11)
    }
    continue
   }
   const ex=px+.32*bend*u,ey=py+.32*bend*v,ez=h0+.032+.59*L
   const n=blades.pt(px-w*v,py+w*u,h0,base)
   blades.pt(px+w*v,py-w*u,h0,base)
   blades.pt(ex+w*.69*v,ey-w*.69*u,ez,mid)
   blades.pt(ex-w*.69*v,ey+w*.69*u,ez,tint(mid,.79))
   blades.pt(px+bend*u-.09*L,py+bend*v,h0+.032+L-.33*bend*bend/L,tip)
   bladeFlex.push(0,0,L*.074,L*.074,L*.216)
   blades.quad(n,n+1,n+2,n+3);blades.indices.push(n+3,n+2,n+4)
  }
  if(tall&&R()<.24){
   const L=length*1.31,r=.004,dx=R(-.12,.086)
   const n=seeds.pt(x-r,y,z-.062,mid)
   seeds.pt(x+r,y,z-.062,mid)
   seeds.pt(x+dx+r*.37,y,z+L,tip)
   seeds.pt(x+dx-r*.37,y,z+L,tip)
   seedFlex.push(0,0,...Array(20).fill(L*.216))
   seeds.quad(n,n+1,n+2,n+3)
   const tone=R()>.32?[.41,.306,.131]:[.24,.143,.067]
   for(let j=0;j<6;j++){
    const w=R(.018,.044)*(1-j*.127),a=angle+golden*j,b=z+L-.081+.016*j
    const u=w*Math.cos(a),v=w*Math.sin(a)
    const q=seeds.pt(x+dx,y,b,tone)
    seeds.pt(x+dx+u-.27*v,y+v+.27*u,b+.067,tint(tone,1.57))
    seeds.pt(x+dx+.68*u+.24*v,y+.68*v-.24*u,b+.03,tone)
    seeds.indices.push(q,q+1,q+2)
   }
  }
 }
 // Densest patches at wet margins. All levels are present in the same mesh.
 for(let i=0;i<1530;i++){
  const x=R(-89,48),y=R(-54,74)
  if(h(x,y)<4.34)continue
  const spread=R(.41,1.75)
  for(let j=0;j<11;j++)fill(x+R(-spread,spread),y+R(-spread,spread))
 }
 for(let i=0;i<1640;i++){
  const x=R(-80,13),y=R(-3,61),z=h(x,y)
  if(z<4.29||z>4.99)continue
  const high=R()>.45
  for(let j=0;j<12;j++)fill(x+R(-.94,.94),y+R(-.69,.69),high)
 }
 for(const [x,y] of [[-40,8],[-36,11],[-34.4,15],[-29,20],[-24,26],[-54,43],[-51,45],[-45,47],[-60,34],[-64,26],[-65,21],[-58,39]]){
  for(let j=0;j<175;j++)fill(x+R(-1.84,1.84),y+R(-1.9,1.9),j%3!==0)
 }
 // Ungrazed clumps along the outer slope. Keep the bridge path clear.
 for(let j=0;j<460;j++){
  const x=R(-29,11),y=R(-25,13)
  if(h(x,y)>8.85||h(x,y)<4.61||x> -10&&y> -13)continue
  for(let k=0;k<8;k++)fill(x+R(-.72,.72),y+R(-.62,.62))
 }
 // Broken patches just outside the tread and the two ends of the bridge.
 // Draw last so the existing pasture and river seeds are unchanged.
 for(const s of [-1,1])for(let i=0;i<21;i++){
  const run=R(-5.3,.4),across=s*R(2.03,3.46)
  for(let j=0;j<9;j++){
   const u=run+R(-.33,.33),v=across+R(-.29,.29)
   const x=-15.46+.755*u-.656*v,y=-17.78+.656*u+.755*v
   if(h(x,y)>5.24)fill(x,y)
  }
 }
 for(const [x,y,size] of tufts)fill(x,y,false,size)
 shade.restore();tex.contact.needsUpdate=true
 for(const [batch,name] of [[blades,'Meadow and rushes'],[seeds,'Grass seed heads']]){
  const m=lambert({})
  m.onBeforeCompile=s=>{
   thinLeaves(s)
   s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`
   #include <normal_fragment_begin>
   normal=normalize(normal*.55+mat3(viewMatrix)*vec3(0.,1.,.08));
  `)}
  animatePlants(batch.draw(name,m,false),batch===blades?bladeFlex:seedFlex)
 }
}
function gravel(h,track,stats,stones){
 const batch=new Batch()
 function pebble(x,y,z,r,slope=false){
  const q=R(.44,.89),a=R(0,tau),u=Math.cos(a),v=Math.sin(a),l=r*R(.31,.69)
  const c=tint(R()<.43?[.79,.89,.96]:[.64,.59,.54],R(.47,1.26)*(slope?.69:z<4.47?.4:.87))
  if(slope){c[0]*=.79;c[2]*=1.28}
  const base=batch.pt(x,y,z+l,c,x,y)
  for(let k=0;k<7;k++){
   const b=(k+R(-.18,.18))*tau/7,dx=Math.cos(b)*r,dy=Math.sin(b)*r*q
   for(let i=0;i<2;i++){
    const f=i?1:.73
    const px=x+(u*dx-v*dy)*f,py=y+(v*dx+u*dy)*f
    const ground=slope?h(px,py):z
    batch.pt(px,py,i?ground-r*.57:ground+l*R(.33,.79),tint(c,i?.42:.86),x+dx*f*2,y+dy*f*2)
   }
  }
  for(let k=0;k<7;k++){
   const i=base+1+2*k,j=base+1+2*((k+1)%7)
   batch.indices.push(base,i,j);batch.quad(i,i+1,j+1,j)
  }
  stats.shingle++
 }
 for(let i=0;i<6700;i++){
  const x=R(-75,6),y=R(-2,56),z=h(x,y)
  if(z<4.255||z>4.63||track(x,y)>.34)continue
  const scale=R(.037,.213)
  for(let j=0;j<5;j++){
   const a=x+R(-.62,.62),b=y+R(-.5,.5),H=h(a,b)
   if(H>4.29&&H<4.67&&Math.abs(.948*(a+37.53)+.317*(b-12.88))>1.17)pebble(a,b,H,.014+scale*R()**2)
  }
 }
 const shade=tex.contact.image.getContext('2d')
 shade.save();shade.filter='none'
 for(const [x,y,z,r] of stones){
  pebble(x,y,z,r,true)
  const s=.14+1.74*r
  const occlusion=shade.createRadialGradient(x,y,0,x,y,s)
  occlusion.addColorStop(0,'rgba(0,0,0,.86)')
  occlusion.addColorStop(.42,'rgba(0,0,0,.41)')
  occlusion.addColorStop(1,'rgba(0,0,0,0)')
  shade.fillStyle=occlusion;shade.fillRect(x-s,y-s,s*2,s*2)
 }
 shade.restore();tex.contact.needsUpdate=true
 batch.draw('Waterworn shingle',lambert({map:tex['rock_pitted_mossy-Diffuse']}))
}
export function habitat(h,track){
 const stats=scene.userData.habitat={shrubs:0,trees:0,grass:0,rushes:0,shingle:0}
 seed=572134;forest(h,track,stats)
 const {tufts,stones}=verges(h,track)
 scene.userData.verges={tufts:tufts.length,stones:stones.length}
 seed=210476;grass(h,track,stats,tufts)
 seed=95512;gravel(h,track,stats,stones)
 cutBank(h,Batch)
}
