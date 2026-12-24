import {cutBank} from './shore.js'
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
function brush(){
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
   const shade=Math.floor(R(110,248))
   ctx.fillStyle='rgb('+shade+','+shade+','+Math.floor(shade*.89)+')'
   ctx.beginPath();ctx.ellipse(u,v,R(4,10),R(2,5),R(0,pi),0,tau);ctx.fill()
  }
 }
 const map=new T.CanvasTexture(c);map.anisotropy=4
 return map
}
function forest(h,track,stats){
 const bark=new Batch(),leaves=new Batch(),shoots=new Batch()
 const flecks=[],crowns=[]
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
 // Tapering branch tube with a joint sunk into its parent.
 function limb(a,b,r,q,light){
  const d=b.clone().sub(a).normalize()
  const u=new T.Vector3().crossVectors(d,Math.abs(d.y)>.93?V(1,0,0):V(0,0,1)).normalize()
  const v=new T.Vector3().crossVectors(d,u)
  const count=r>.12?7:4,offset=R(0,1),k=bark.vertices.length/3
  for(let j=0;j<=count;j++){
   const t=j*tau/count,dir=u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v,Math.sin(t))
   const c=tint([.36,.32,.26],light*R(.71,1.17))
   for(const [p,w,y] of [[a,r,0],[b,q,a.distanceTo(b)]]){
    const pt=p.clone().addScaledVector(dir,w*(1.+.11*Math.cos(3*t+a.x)+.06*Math.sin(2*t+b.z)))
    bark.pt(pt.x,-pt.z,pt.y,c,offset+.16*j/count,y*.35)
   }
   if(j>0){const m=k+2*j;bark.quad(m-2,m,m+1,m-1)}
  }
 }
 function spray(point,r,col,close){
  // Radial sprays with an arched centre and tilted edges. Vary the azimuth
  // and elevation around the branch, independent of the viewing camera.
  const size=close?8:5
  for(let j=0;j<size;j++){
   const a=j*2.399+R(-.3,.3),l=R(.12,.68)*r,x=point.x+Math.cos(a)*l,y=-point.z+Math.sin(a)*l,z=point.y+R(-.28,.6)*r
   const u=Math.cos(a),v=Math.sin(a),bend=R(.17,1.15),w=R(.73,1.27)*r
   const phase=Math.sin(x*3+z*4.56+y*.57)
   const crown=tint(col,.79+.17*phase)
   const base=leaves.pt(x,y,z+.21*w,crown,.5,.5)
   for(let k=0;k<6;k++){
    const b=tau*k/6,dx=Math.cos(b),dy=Math.sin(b)
    const reach=w*(.9+.205*Math.sin(2*b+x+phase)+.11*Math.sin(b*3.+y))
    leaves.pt(x+reach*(dx*u-dy*v*Math.cos(bend)),y+reach*(dx*v+dy*u*Math.cos(bend)),z+dy*reach*Math.sin(bend)+.11*w*Math.cos(3*b+phase),tint(col,1.03+.28*dy+.085*phase),.5+.58*dx,.5+.58*dy)
    leaves.indices.push(base,base+1+k,base+1+((k+1)%6))
   }
  }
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
  const base=V(x,y,z-.29),lean=R(-.157,.16),angle=R(0,tau)
  const crotch=V(x+lean*size,y+size*.05,z+size*(shrub?.037:.21+.068*Math.cos(x)))
  const foliage=R(),color=foliage<.28?[.18,.29,.089]:foliage<.6?[.26,.33,.1]:[.22,.28,.092]
  const moss=R(.68,1.13)
  rootShade(x,y,size*(shrub?.55:.38))
  limb(base,crotch,size*.036,size*.0205,1)
  // Root flares and secondary forks have their own random stream. Changing
  // branch detail must never move the next tree on the surveyed terrain.
  if(!shrub&&near){
   const saved=seed
   for(let j=0;j<6;j++){
    const a=j*1.047+angle+R(-.23,.23),reach=size*R(.038,.083)
    const dx=Math.cos(a)*reach,dy=Math.sin(a)*reach
    const anchor=V(x+dx,y+dy,h(x+dx,y+dy)-.077)
    const start=base.clone().lerp(crotch,Math.min(.43,(.29+.045*size)/(crotch.y-base.y)))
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
    const from=base.clone().lerp(crotch,R(.57,.91))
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
   limb(crotch,joint,size*.026,size*.012,.96)
   for(let k=0;k<(shrub?2:near?5:3);k++){
    const b=a+R(-1.54,1.54),rad=R(.067,.2)*size
    const tip=joint.clone().add(V(rad*Math.cos(b),rad*Math.sin(b),size*R(.019,.235)))
    if(shrub)tip.y=z+.59*(tip.y-z)
    else tip.y+=.124*size*Math.sin(b+x)
    limb(joint,tip,size*.012,size*.0038,.73)
    if(near&&!shrub){
     const saved=seed
     for(const sign of [-1,1]){
      const a=b+sign*R(.55,1.28)
      const bud=tip.clone().add(V(.119*size*Math.cos(a),.119*size*Math.sin(a),size*R(-.075,.142)))
      limb(joint.clone().lerp(tip,.7),bud,.006*size,.0018*size,.68)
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
 const leafMat=lambert({map:brush(),alphaTest:.43,alphaToCoverage:true})
 leafMat.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`
  #include <normal_fragment_begin>
  normal=normalize(normal*.67+mat3(viewMatrix)*vec3((vMapUv.x-.5)*1.12,.91,(vMapUv.y-.5)*1.21));
  // Thin leaves transmit a little warm light at the tips in backlight.
  vec3 eye=normalize(vViewPosition);
  float rim=pow(1.-abs(dot(eye,normal)),2.);
  float leafTips=smoothstep(.14,.53,length(vMapUv-.5));
  diffuseColor.rgb*=mix(vec3(.68,.79,.68),vec3(1.15,1.19,.89),leafTips);
  #if NUM_DIR_LIGHTS > 0
   float back=pow(max(dot(-eye,directionalLights[0].direction),0.),3.);
   totalEmissiveRadiance+=diffuseColor.rgb*directionalLights[0].color*(.016+.14*back)*(.29+.7*rim+.72*leafTips);
  #endif
 `)}
 animatePlants(leaves.draw('Branch sprays',leafMat),crowns)
 animatePlants(shoots.draw('Outer leaves',lambert({}),false),flecks)
 bark.draw('Branching trees',lambert({map:tex['medieval_wood-Diffuse']}))
}
function grass(h,track,stats){
 const blades=new Batch(),seeds=new Batch(),bladeFlex=[],seedFlex=[]
 const fill=(x,y,tall=false)=>{
  const z=h(x,y),line=Math.abs(.948*(x+37.53)+.317*(y-12.88))
  if(z<4.368||track(x,y)>.24||Math.hypot(x-4,y-8)<23&&z>8.83||line<1.33&&y>3&&y<54)return
  const rush=tall&&z<4.81&&z>4.37&&Math.hypot(x+51.4,y-42.2)>1.86
  const length=(rush?R(.36,.85):R(.088,.294))*(1+.17*Math.sin(y*.9+x))
  const k=R(.63,1.14),gold=R()+.28*Math.sin(.31*x-.4*y)
  const shade=rush?[.23,.30,.073]:gold>.84?[.41,.321,.122]:gold>.42?[.225,.269,.063]:[.117,.188,.047]
  const base=tint(shade,.19*k),tip=tint(shade,1.13*k),mid=tint(shade,.71*k)
  const count=rush?14:7
  stats[rush?'rushes':'grass']++
  for(let i=0;i<count;i++){
   const a=R(0,tau),u=Math.cos(a),v=Math.sin(a),f=R(.045,.175)
   const px=x+f*u,py=y+f*v,h0=h(px,py)-.04
   const L=length*R(.62,1.24),w=R(.005,.019)*(rush?1: .81),bend=R(.17,.66)*L
   const n=blades.pt(px-w*v,py+w*u,h0,base)
   blades.pt(px+w*v,py-w*u,h0,base)
   blades.pt(px+.24*bend*u+w*.7*v,py+.24*bend*v-w*.7*u,h0+.04+.63*L,mid)
   blades.pt(px+.24*bend*u-w*.7*v,py+.24*bend*v+w*.7*u,h0+.04+.63*L,mid)
   blades.pt(px+bend*u-.12*L,py+bend*v,h0+.04+L,tip)
   bladeFlex.push(0,0,L*.074,L*.074,L*.216)
   blades.quad(n,n+1,n+2,n+3);blades.indices.push(n+3,n+2,n+4)
  }
  if(tall&&R()<.24){
   const L=length*1.33,r=.011,dx=R(-.09,.06)
   const n=seeds.pt(x-r,y,z-.062,mid)
   seeds.pt(x+r,y,z-.062,mid)
   seeds.pt(x+dx+r*.37,y,z+L,tip)
   seeds.pt(x+dx-r*.37,y,z+L,tip)
   seedFlex.push(0,0,...Array(20).fill(L*.216))
   seeds.quad(n,n+1,n+2,n+3)
   const tone=R()>.32?[.33,.279,.111]:[.189,.10,.045]
   for(let j=0;j<6;j++){
    const w=R(.018,.041),a=x+dx+j*dx*.026,b=z+L-.042+j*.021
    const q=seeds.pt(a,y,b,tone)
    seeds.pt(a-w,y+.025,b+.051,tone)
    seeds.pt(a+w,y-.015,b+.036,tip)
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
 for(const [batch,name] of [[blades,'Meadow and rushes'],[seeds,'Grass seed heads']]){
  const m=lambert({})
  m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`
   #include <normal_fragment_begin>
   normal=normalize(normal*.48+mat3(viewMatrix)*vec3(0.,1.,.08));
  `)}
  animatePlants(batch.draw(name,m,false),batch===blades?bladeFlex:seedFlex)
 }
}
function gravel(h,track,stats){
 const batch=new Batch()
 function pebble(x,y,z,r){
  const q=R(.44,.89),a=R(0,tau),u=Math.cos(a),v=Math.sin(a),l=r*R(.31,.69)
  const c=tint(R()<.43?[.79,.89,.96]:[.64,.59,.54],R(.47,1.26)*(z<4.47?.4:.87))
  const base=batch.pt(x,y,z+l,c,x,y)
  for(let k=0;k<7;k++){
   const b=(k+R(-.18,.18))*tau/7,dx=Math.cos(b)*r,dy=Math.sin(b)*r*q
   for(let i=0;i<2;i++){
    const f=i?1:.73
    batch.pt(x+(u*dx-v*dy)*f,y+(v*dx+u*dy)*f,i?z-r*.57:z+l*R(.33,.79),tint(c,i?.42:.86),x+dx*f*2,y+dy*f*2)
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
 batch.draw('Waterworn shingle',lambert({map:tex['rock_pitted_mossy-Diffuse']}))
}
export function habitat(h,track){
 const stats=scene.userData.habitat={shrubs:0,trees:0,grass:0,rushes:0,shingle:0}
 seed=572134;forest(h,track,stats)
 seed=210476;grass(h,track,stats)
 seed=95512;gravel(h,track,stats)
 cutBank(h,Batch)
}
