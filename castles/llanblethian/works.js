import {Frame,option,flush,scene} from '@og/model.js'

// Temporary equipment. Use the existing oak and iron finishes and the same
// reveal, shadows and section plane as the portcullises. Keep it out of the
// static light maps, the ruin skyline and the other castles' scene data.
export function buildingWorks(site){
  const material=id=>scene.children.find(o=>o.material?.surfaceId===id).material
  const oak=material(3),dark=material(4),iron=material(5)
  // Loose stone should disappear with the tools even at ground level.
  const block=material(1).clone()
  block.scaleM=1.23
  block.color.setHex(0xbfb8a3)
  option('building-works')

  // Each lift bears on crosspieces between two rows of standards. A
  // ladder reaches the end of the deck from the clear side of the frame.
  function scaffold(f,bays,pitch,lifts,level=0){
    const length=bays*pitch,top=lifts.at(-1)
    for(let i=0;i<=bays;i++){
      const x=i*pitch
      for(const y of [-.59,.59]){
        const head=top+(y<0?1.06:.28)+.08*Math.cos(i*3+y)
        f.box(dark,x,y,level+.005,.42,.38,.16)
        f.box(oak,x,y,(head+level)/2,.144,.144,head-level,.84+i%3*.08)
        for(const h of lifts){
          f.box(dark,x,y,h-.19,.18,.179,.14)
          f.box(oak,x,y,h-.163,.191,.19,.03,1.14)
        }
      }
      for(const h of lifts)f.box(dark,x,0,h-.136,.17,1.63,.153)
      if(i===bays)break
      let low=level
      for(const h of lifts){
        const odd=i%2
        f.beam([x,-.674,odd?h-.13:low+.12],[x+pitch,-.674,odd?low+.12:h-.13],.094,dark,.121)
        for(let j=-2;j<=2;j++)f.box(oak,x+pitch/2,j*.21,h-.025,pitch-.012,.204,.067,.79+.064*((i+j+4)%4))
        low=h
      }
    }
    for(const h of [...lifts.map(z=>z-.28),top+.86])
      f.box(dark,length/2,-.53,h,length+.43,.116,.11)
    const reach=.36*(top-level)
    for(const y of [-.27,.27])f.beam([-reach,y,level-.05],[.09,y,top+.45],.085,oak)
    for(let z=level+.26;z<top+.06;z+=.295)
      f.box(dark,-reach+(reach+.09)*(z-level+.05)/(top-level+.5),0,z,.103,.66,.065)
  }
  // The inner face of the old masonry, the rising southern curtain and
  // the west wall just below the solid turret.
  scaffold(new Frame(9.87,3.29,.298),4,2.15,[2.68,4.68],.86)
  const angle=Math.atan2(21.4,43.8)
  scaffold(new Frame(16.28,-24.24,angle+Math.PI),4,2.28,[1.84,3.39])
  scaffold(new Frame(-30.82,7.8,1.818),4,2.44,[1.73,3.12])
  const crane=new Frame(17.9,-19.6,angle-Math.PI/2)
  hoist(crane,oak,dark,iron)
  crane.box(block,3.68,0,1.195,.76,.47,.35)

  // Short stacks of squared blocks bedded on sleepers and separate
  // piles of rough-sawn boards beside the working routes.
  function stones(f,n,level=0){
    for(const y of [-.33,.33])f.box(dark,n*.36,y,level+.01,n*.72+.06,.21,.16)
    for(let i=0;i<n;i++)for(let j=0;j<2;j++){
      const count=1+(i*3+j*2+1)%4
      for(let k=0;k<count;k++){
        const stone=f.sub(i*.72+.36,(j-.5)*.497,.031*Math.sin(i+4*j+k))
        stone.box(block,0,0,level+.24+k*.301,.699,.476,.3,.72+.095*((i+j+2*k)%5))
      }
    }
  }
  stones(new Frame(11,-20.45,angle),4)
  stones(new Frame(22.55,-17.35,-.81),3)
  stones(new Frame(23.57,5.93,.2),2)
  stones(new Frame(6.97,1.31,.16),2,.86)
  stones(new Frame(-29.3,13.3,1.82),3)
  for(const f of [new Frame(5,-24.6,angle),new Frame(11.45,-17.92,.02),new Frame(19.73,11.3,1.69)]){
    for(const x of [-1.2,1.2])f.box(dark,x,0,.016,.22,1.42,.21)
    for(let i=0;i<5;i++)for(let j=-2;j<=2-i%2;j++)
      f.box(oak,.14*Math.sin(i-j),j*.247,.174+i*.104,3.7+.3*Math.cos(j+2*i),.233,.102,.82+.064*((i+j+4)%4))
  }
  // Steps over the west lip of the mound for the repair gang.
  const stair=new Frame(2.71,-8.86,Math.atan(.25))
  for(const y of [-.57,.57])stair.beam([-1.84,y,.018],[.17,y,.8],.14,dark,.2)
  for(let i=0;i<6;i++)stair.box(oak,-1.65+i*.33,0,.12+i*.15,.319,1.46,.085)
  // Shelter the mason already dressing a block beside the gate. Keep
  // the centre and the approach to his bench open to the visitor.
  const shed=new Frame(24.93,3.14)
  for(const s of [-1,1]){
    const head=2.935-s*.27
    for(const t of [-1,1]){
      shed.box(oak,s*1.57,t*1.64,(head-.08)/2,.174,.18,head+.08)
      shed.beam([s*1.57,t*1.64,2.08-s*.27],[s*.9,t*1.64,2.87-s*.16],.12,dark)
    }
    shed.beam([-1.81,s*1.64,3.2],[1.81,s*1.64,2.58],.15,dark,.19)
    shed.box(dark,s*1.57,0,2.93-s*.269,.19,3.68,.154)
  }
  for(let i=-8;i<=8;i++)shed.beam([-1.94,i*.225,3.375],[1.94,i*.225,2.71],.222,oak,.092,.79+.092*((i+8)%3))
  option()
  flush()

  // These are optional Life views. Keep the historical itinerary and
  // its recorded narration in their original order.
  site.views.push(
    ['building-yard','Raising the south wall',[4.84,-17.14,5.36],[17.99,-20.35,3.3],
      'A worker walking inside the wheel could wind a rope around the axle and lift stone to the wall. We have imagined the builders using this crane and scaffolding.'],
    ['lodging','A room above the high walk',[13.6,6.88,11.63],[35.49,23.1,10.05],
      'Follow the high walk to the door of the north-east tower. An upper room once stood here. Its shutters, roof and chimney suggest how it might have served the household.'])
}

// An imagined builder's treadwheel. The axle winds the line beside the
// walking drum, leaving the tread clear between the two sets of spokes.
function hoist(f,oak,dark,iron){
  const axle=-1.86,hub=1.94
  const circle=(x,z,r,n)=>Array.from({length:n},(_,i)=>{
    const a=i*2*Math.PI/n
    return [x+r*Math.cos(a),z+r*Math.sin(a)]
  })
  // Axle trestles, cross sills, splayed shores and the paired jib cheeks.
  for(const y of [-1.44,.78]){
    f.box(dark,-.68,y,.01,5.34,.32,.38)
    for(const s of [-1,1])f.beam([axle+s*1.24,y,.16],[axle,y,hub],.21,oak)
    f.box(dark,axle,y,hub-.16,.73,.29,.25)
    f.box(iron,axle,y,hub,.32,.095,.33)
  }
  for(const x of [0,1.64])f.box(dark,x,0,.245,.34,4.14,.25)
  for(const s of [-1,1]){
    const y=s*.19
    f.box(oak,0,y,3.48,.34,.235,6.42)
    f.beam([0,1.91*s,.32],[0,y,4.31],.22,dark)
    f.beam([1.64,1.55*s,.31],[0,y,2.8],.19,oak)
    f.beam([0,y,4.47],[3.69,y,6.14],.205,oak,.27)
    f.beam([0,y,1.66],[3.08,y,5.86],.198,dark)
    for(const z of [1.66,2.8,4.47])f.box(dark,0,y+s*.128,z,.077,.077,.077)
  }
  for(const z of [.62,3.82,5.59])f.box(iron,0,0,z,.366,.646,.105)
  f.prism(dark,circle(axle,hub,.133,10),-1.7,1.01)
  // Stagger the treads' colour. Leave an open quarter between the
  // outer spokes for stepping into the wheel.
  const tread=circle(axle,hub,1.453,24),inside=circle(axle,hub,1.379,24)
  for(const [i,[x,z]] of tread.entries()){
    const j=(i+1)%tread.length,[X,Z]=tread[j]
    f.prism(oak,[tread[i],tread[j],inside[j],inside[i]],-1.195,-.065,.78+i%4*.072)
    for(const y of [-1.15,-.11]){
      const rim=(x,z)=>[x+(x-axle)*.035,y,z+(z-hub)*.035]
      f.beam(rim(x,z),rim(X,Z),.134,dark,.14)
      if(i%(y<-.5?6:3)===0)f.beam([axle,y,hub],rim(x,z),.105,oak,.146)
    }
  }
  for(const y of [-1.15,-.11])f.prism(oak,circle(axle,hub,.24,8),y-.085,y+.085)
  // A wound barrel, two fixed sheaves and a four-legged sling.
  for(let i=0;i<7;i++)f.prism(oak,circle(axle,hub,.18,12),.052+i*.061,.11+i*.061,1.25)
  for(const [x,z] of [[0,6.49],[3.5,6.05]]){
    f.prism(dark,circle(x,z,.16,12),-.063,.063)
    f.box(iron,x,0,z,.106,.716,.106)
  }
  const rope=(a,b)=>f.beam(a,b,.046,oak,.046,1.32)
  const line=[[axle-.17,.26,hub+.07],[-.15,0,6.56],[0,0,6.67],
    [3.52,0,6.23],[3.67,0,6.13],[3.68,0,2.15]]
  for(let i=1;i<line.length;i++)rope(line[i-1],line[i])
  f.box(iron,3.68,0,2.13,.115,.115,.23)
  for(const s of [-1,1]){
    const x=3.68+s*.49
    f.box(dark,x,0,.879,.12,1.07,.128)
    for(const y of [-.486,.486])rope([3.68,0,2.07],[x,y,.87])
  }
  for(let j=-2;j<=2;j++)f.box(oak,3.68,j*.176,.98,1.33,.168,.078,.95+j*.069)
}
