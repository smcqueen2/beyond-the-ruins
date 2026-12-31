// Old Green is a raised junction. Keep the A4042 visible in the cutting
// through its middle, with a separate pedestrian bridge above the traffic.
// Local design dimensions illustrate the relationships in the evidence notes.
import {centre,profile,east,west,slip,ringHeight,heading as angle} from './roads.mjs'
const [x,y] = centre
const {sin,cos,PI,abs} = Math
const road='#414447', line='#e1ded1', concrete='#b9b5ab', steel='#42515b'

export function oldGreen({box,quad,beam,tree,cylinder,lite,batch}) {
  function lamp(x,y,z,a) {
    const end=[x+1.35*cos(a),y+1.35*sin(a),z+7.9]
    cylinder(x,y,z,.135,7.55,steel,7,.08)
    beam([x,y,z+7.5],end,.11,.11,steel)
    box(...end,.98,.39,.16,'#dad8c9',a)
  }
  // A strip with its top face at the specified heights.
  function strip(a,b,width,depth,colour) {
    beam([a[0],a[1],a[2]-depth/2],[b[0],b[1],b[2]-depth/2],width,depth,colour)
  }
  for(let i=1;i<profile.length;i++) {
    const [p,z]=profile[i-1],[q,h]=profile[i]
    const at=(t,offset,level=0)=>[x+offset,p+(q-p)*t,z+(h-z)*t+level]
    const span=(off,w,d,c,dz=0)=>strip(at(0,off,dz),at(1,off,dz),w,d,c)
    span(0,20,.3,road)
    span(0,1.1,.47,concrete,.41)
    for(const s of [-1,1]) {
      span(9.38*s,.17,.01,line,.023)
      span(1.05*s,.14,.01,line,.024)
      const n=Math.round((q-p)/5)
      for(let j=0;j<n;j++) strip(at(j/n,5.12*s,.024),at((j+.48)/n,5.12*s,.024),.14,.015,line)
    }
  }
  for(const s of [-1,1]) {
    box(x+10.42*s,-35,-4.8,1,277,5.14,'#848681')
    box(x+14.8*s,-35,-4.85,7.9,277,4.89,concrete)
    box(x+10.55*s,-35,.34,.45,277,.18,'#cac8bc')
  }

  // Each road arm overlaps the outer lane. Omit edge markings at mouths.
  function approach({at,length,mouth,inbound,angle,merge}) {
    const width=merge ? 9 : 14
    const pos=(d,v,h)=>{
      const point=at(d,v)
      point[2]+=h
      return point
    }
    const run=(from,to,v,w,d,c,h)=>strip(pos(from,v,h),pos(to,v,h),w,d,c)
    run(0,mouth+.05,0,width,.66,road,0)
    run(mouth,length,0,width,.66,road,0)
    // Splay the kerbs where cars turn across the outside lane.
    if(!merge) run(mouth-3,mouth+4,0,width+4,.08,road,-.005)
    const kerb=mouth+(merge ? 0 : 4)
    for(const sign of [-1,1]) {
      const edge=sign*(width/2+1)
      run(kerb,length,edge,2,.91,concrete,.15)
      run(kerb,length,edge+sign*.86,.22,.87,steel,.84)
      run(kerb,length,(width/2-.38)*sign,.13,.02,line,.031)
      for(let j=16;j<length-6;j+=25) {
        const foot=pos(j,edge,.15)
        if(merge && j>=65 || foot[0]<-106 && foot[0]>-150) continue
        lamp(...foot,angle-sign*PI/2)
      }
      if(merge) run(mouth,length-4,edge,.7,2.65,'#918e82',-.15)
    }
    if(!merge) run(mouth,length,0,.27,.02,line,.022)
    for(const v of merge ? [0] : [-3.5,3.5])
      for(let j=mouth+2;j+2.2<length;j+=5) run(j,j+2.2,v,.16,.02,line,.035)
    if(inbound) {
      for(const t of [mouth+.6,mouth+1.1]) for(let j=.35;j<(merge ? width : width/2);j+=.83)
        run(t,t+.21,merge ? j-width/2 : -j,.5,.018,line,.04)
    }
    if(merge) strip(pos(length-1,0,-.028),[merge[0],merge[1],.082],9.4,.08,road)
  }
  approach(east)
  approach(west)
  for(const direction of [-1,1]) for(const inbound of [true,false]) approach(slip(direction,inbound))

  const level=2.1
  const corner=(r,a,h=level)=>[x+cos(a)*r,y+sin(a)*r,h]
  const steps=96
  const arc=(i,r,R,h,col)=>{
    const a=i*2*PI/steps, b=(i+1)*2*PI/steps
    quad(corner(r,a,h),corner(R,a,h),corner(R,b,h),corner(r,b,h),col)
  }
  const rail=(i,r,z,thickness,height,colour)=>beam(corner(r,i*2*PI/steps,z),corner(r,(i+1)*2*PI/steps,z),thickness,height,colour)
  for(let i=0;i<steps;i++) {
    const a=(i+.5)*2*PI/steps
    arc(i,20.6,34,ringHeight,road)
    arc(i,19.1,20.65,level+.18,concrete)
    rail(i,20,level-.18,1.65,.68,'#939084')
    rail(i,19.23,level+.53,.19,.82,steel)
    rail(i,19.23,level+1,.14,.14,concrete)
    arc(i,21.05,21.22,level+.037,line)
    if(i%3!==0) for(const r of [25.15,29.45]) arc(i,r,r+.155,level+.035,line)
    const mouth=abs(sin(a-angle))<.30 || (abs(cos(a))>.38 && abs(cos(a))<.75)
    if(!mouth) {
      arc(i,33.31,33.49,level+.035,line)
      rail(i,34.72,level-.19,1.48,.74,concrete)
      rail(i,35.25,level+.53,.24,.85,steel)
      if(i%5===0) lamp(...corner(34.65,a,level+.18),a+PI)
    }
    rail(i,33.7,level-.41,.64,.78,'#898a83')
    if(i%6===0 && abs(cos(a))>.53) {
      box(...corner(25,a,0),2.4,3,1.8,'#898776',a)
      box(...corner(31.5,a,0),2.4,3,1.8,'#898776',a)
    }
  }
  batch('Old Green and A4042')
  // Footway in the hollow. Low planting leaves a sightline to the castle.
  box(x,y,.47,26.6,4.4,.53,'#aea490')
  for(const side of [-1,1]) {
    strip([x+side*13.3,y,1],[x+side*19.4,y,.16],4.4,.42,concrete)
    box(x,y+side*2.06,1,26.6,.12,.99,steel)
    box(x,y+side*2.06,1.99,26.6,.16,.1,concrete)
    for(const d of [-1,1]) {
      for(let j=0;j<5;j++) {
        const px=x+side*(12.8+j*.75),py=y+d*(3.85+(j*3)%6)
        cylinder(px,py,.03,1.85,.69,j%2 ? '#556932' : '#7b9340',8,1.2)
      }
      if(!lite) tree(x+side*14.4,y+d*6.6,.1,4.5)
    }
  }
  batch('Old Green footbridge')
}
