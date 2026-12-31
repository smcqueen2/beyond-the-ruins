// Old Green is a raised junction. Keep the A4042 visible in the cutting
// through its middle, with a separate pedestrian bridge above the traffic.
// Local design dimensions illustrate the relationships in the evidence notes.
export const centre = [-54,-42]
const [x,y] = centre
const {sin,cos,PI,abs} = Math
const road='#414447', line='#e1ded1', concrete='#b9b5ab', steel='#42515b'
const paint=['#cf4837','#dadddb','#374a63','#5c7c93','#272f36','#bbbfc5','#faf7e6','#436e75']
const angle=-Math.atan(40/164)

export function oldGreen({box,quad,beam,car,tree,cylinder,lite,batch}) {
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
  const profile=[[-345,.09],[-173,.09],[-111,-3.35],[26,-3.35],[103,.09],[355,.09]]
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
    for(let j=0;j<21;j++) {
      const u=x+s*(j%2 ? 3 : 7.3), v=-105+j*6.2
      if (j%3!==0 && j%4!==1) car(u,v,-3.31,-s*PI/2,paint[(j+(s+1)*2)%8])
    }
  }

  // Each road arm overlaps the outer lane. Omit edge markings at mouths.
  function approach(a,b,width,count,slopes=false) {
    const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy),turn=Math.atan2(dy,dx)
    const pos=(t,lift=0,offset=0)=>[a[0]+t*dx-offset*dy/len,a[1]+t*dy+offset*dx/len,a[2]+t*(b[2]-a[2])+lift]
    const run=(from,to,off,w,d,c,h)=>strip(pos(from,h,off),pos(to,h,off),w,d,c)
    run(0,1,0,width,.66,road,0)
    for(const sign of [-1,1]) {
      const edge=sign*(width/2+1)
      run(.095,1,edge,2,.91,concrete,.15)
      run(.095,1,edge+sign*.86,.22,.87,steel,.84)
      run(.09,1,(width/2-.38)*sign,.13,.02,line,.031)
      for(let j=16;j<len-6;j+=25) if(!slopes || j<65) lamp(...pos(j/len,.15,edge),turn-sign*PI/2)
      if(slopes) run(.08,.96,edge,.7,2.65,'#918e82',-.15)
    }
    for(let lane=1;lane<count;lane++) {
      const offset=width*(lane/count-.5)
      if(count===4 && lane===2) run(.1,1,offset,.27,.02,line,.035)
      else for(let j=3;j+2<len;j+=5) run(j/len,(j+2.2)/len,offset,.16,.02,line,.035)
    }
    // Give-way markings across the inbound half of each approach.
    if(count===4 || (a[0]-x)*dy>0) {
      const start=count===4 ? 8.7 : 9.5
      const widthIn=count===4 ? width/2 : width
      for(const t of [start,start+.5]) for(let j=.35;j<widthIn;j+=.83) {
        const lateral=count===4 ? -j : j-width/2
        run(t/len,(t+.21)/len,lateral,.5,.018,line,.04)
      }
    }
    return pos
  }
  const level=2.1
  const corner=(r,a,h=level)=>[x+cos(a)*r,y+sin(a)*r,h]
  const bridge=approach(corner(26,angle),[-7,-53,level],14,4)
  const west=approach(corner(26,angle+PI),[-287,15,.22],14,4)
  car(...bridge(.62,.02,1.8),angle,paint[0])
  car(...bridge(.53,.02,-5.2),angle+PI,paint[3])
  for(let j=0;j<7;j++) car(...west(.1+j*.055,.02,[-5.1,1.74,5.1][j%3]),angle+(j%3===0 ? 0 : PI),paint[j])
  for (const direction of [-1,1]) for(const side of [-1,1]) {
    const ramp=approach([x+side*18.9,y+direction*20,level],
      [x+side*15.6,y+direction*124,.09],9,2,true)
    for(let j=0;j<4;j++) car(...ramp(.22+j*.165,.03,j%2 ? 2.12 : -2.11),-side*PI/2,paint[(j*3+side+direction+8)%8])
    // End the slip lanes on the main carriageway beyond the retaining walls.
    const v=y+direction*124
    strip([x+side*15.6,v,.082],[x+side*6,v+direction*57,.093],9.4,.08,road)
  }

  const steps=96
  const arc=(i,r,R,h,col)=>{
    const a=i*2*PI/steps, b=(i+1)*2*PI/steps
    quad(corner(r,a,h),corner(R,a,h),corner(R,b,h),corner(r,b,h),col)
  }
  const rail=(i,r,z,thickness,height,colour)=>beam(corner(r,i*2*PI/steps,z),corner(r,(i+1)*2*PI/steps,z),thickness,height,colour)
  for(let i=0;i<steps;i++) {
    const a=(i+.5)*2*PI/steps
    arc(i,20.6,34,level+.045,road)
    arc(i,19.1,20.65,level+.18,concrete)
    rail(i,20,level-.18,1.65,.68,'#939084')
    rail(i,19.23,level+.53,.19,.82,steel)
    rail(i,19.23,level+1,.14,.14,concrete)
    arc(i,21.05,21.22,level+.072,line)
    if(i%3!==0) for(const r of [25.15,29.45]) arc(i,r,r+.155,level+.07,line)
    const mouth=abs(sin(a-angle))<.34 || (abs(cos(a))>.37 && abs(cos(a))<.79)
    if(!mouth) {
      arc(i,33.31,33.49,level+.07,line)
      arc(i,34,35.45,level+.18,concrete)
      rail(i,35.25,level+.53,.24,.85,steel)
      if(i%5===0) lamp(...corner(34.65,a,level+.18),a+PI)
    }
    rail(i,33.7,level-.36,.64,.78,'#898a83')
    if(i%6===0 && abs(cos(a))>.53) {
      box(...corner(25,a,0),2.4,3,1.8,'#898776',a)
      box(...corner(31.5,a,0),2.4,3,1.8,'#898776',a)
    }
  }
  batch('Old Green and A4042')
  for(const [i,r,k] of [[.11,27,4],[.51,31,0],[.88,23,1],[1.4,27,5],[1.84,31,6],[2.07,31,2],[2.68,23,1],
      [3.53,27,6],[3.93,23,3],[4.25,31,5],[4.63,27,2],[4.92,23,7],[5.68,27,1],[5.95,31,0]]) {
    car(...corner(r,i,level+.08),i-PI/2,paint[k])
    box(...corner(r,i,level+.065),4.42,2,.014,'#303233',i-PI/2)
  }
  // An unbranded city bus, clockwise with the traffic.
  const bus=2.47, theta=bus-PI/2
  const at=(z,w=30.4)=>corner(w,bus,level+z)
  box(...at(.064),11.2,2.7,.016,'#2d3032',theta)
  box(...at(.27),10.9,2.48,1.14,'#aa4528',theta)
  box(...at(1.41),10.85,2.46,1.29,'#273945',theta)
  box(...at(2.7),10.95,2.5,.28,'#f3dfc4',theta)
  box(...at(2.98),3.2,1.57,.17,'#999790',theta)
  for (const r of [29.19,31.61]) for(let j=-4;j<5;j+=1.5) {
    const [p,q,h]=at(1.39,r)
    box(p+j*cos(theta),q+j*sin(theta),h,.084,.1,1.36,steel,theta)
  }
  for(const r of [29.26,31.54]) for(const axle of [-3.55,3.55]) {
    const [px,py,z]=at(.08,r)
    box(px+axle*cos(theta),py+axle*sin(theta),z,.9,.35,.58,'#24262a',theta)
  }
  // One clockwise circuit, independent of the stationary queues. Contact
  // patches travel with the vehicles so the static shadow map stays valid.
  const traffic=batch('Circulating traffic',false)
  traffic.geometry.translate(-x,0,y)
  traffic.position.set(x,0,-y)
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
  return traffic
}
