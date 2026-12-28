import {tau,sides} from './trade-workshop.js'

const {sin,cos,PI}=Math

// Broad, cupped leaves with a creased spine, pale vein and a rippled
// edge. Only the tight inner leaves meet over the heart.
export function cabbage({stock,oval,lite,rand},x,y,z,r){
  const offset=rand(0,tau),n=lite?5:10
  const tints=[0x3a582c,0x658347,0x96ad55,0xc5ca78]
  oval(x,y+.62*r,z,.62*r,.612*r,.62*r,0xadc265,lite?5:9)
  for(let i=0;i<n;i++){
    const a=offset+i*2.4,k=i/n
    const rad=r*rand(.95,1.09)
    const c=cos(a),s=sin(a)
    stock.grid(lite?2:4,lite?3:6,(u,t)=>{
      const edge=2*u-1
      const bend=sin(PI*t*.88)
      const forward=rad*(.15+(.34+.18*k)*bend+t*(.798-.9*k)-edge*edge*.134)
      const across=rad*edge*(.075+.414*bend+.116*t)
      const fringe=edge*edge*(.201+.143*sin(17*t+i))+.11*Math.abs(edge)
      const h=rad*(t*(.27+k*.815)+.622*bend+fringe*bend)
      const rib=u===.5&&i%3!==1
      const colour=tints[Math.min(3,Math.floor(2.6*k)+(rib?1:0))]
      stock.vertex([x+c*forward-s*across,y+h,z+s*forward+c*across],colour,.45+.63*t)
    })
  }
}

function leek({rand,stock,rod,lite},x,z){
  const h=rand(.287,.49)
  rod([x,.2,z],[x,.219+h*.282,z],.023,0xb4c591,.017)
  for(let i=0;i<(lite?4:7);i++){
    const a=i*2.4+rand(-.3,.3),l=rand(.5,.99)
    stock.grid(2,lite?2:4,(u,t)=>{
      const d=.115*t*t*l,edge=u-.5,bend=edge*.047*(1-t*t)
      const y=.209+h*(.26+t*.84-.54*t*t*l)+.019*Math.abs(edge)
      stock.vertex([x+d*cos(a)+bend*sin(a),y,z+d*sin(a)-bend*cos(a)],t<.26?0xd2d393:
        edge?0x598448:0x447048,.79+.168*sin(i)+.23*t)
    })
  }
}

function wattle({lite,rand,rod,cord,beam}){
  beam([-1.184,.064,0],[1.184,.064,0],1.475,.301,.83,0x503522)
  for(const s of sides)for(const along of [false,true]){
    const length=along?2.4:1.506,n=along?10:6
    const at=(t,y,b=0)=>along?[length*(t-.5),y,s*(.754+b)]:[s*(1.2+b),y,length*(t-.5)]
    for(let j=0;j<=n;j++){
      if(!along&&(!j||j===n))continue
      rod(at(j/n,-.112),at(j/n,rand(.292,.361),rand(-.012,.012)),.024,0x8e6441,.018)
    }
    for(let i=0;i<(lite?4:7);i++){
      const y=.014+(lite?.062:.036)*i
      cord(lite?n:2*n,t=>at(t,y+.007*sin(19*t),.027*cos(PI*(n*t+i))),
        lite?.027:.018,i%2?0x987249:0x745431)
    }
  }
}

function peas({rod,cord,rand,lite,oval,stock}){
  for(let i=-2;i<=2;i++){
    const x=.475*i,h=rand(.955,1.073)
    rod([x,.165,-.47],[x+.008,h,-.56],.022,0x855e36,.013)
    const curve=t=>[x+.08*sin(10*t),.209+t*(h-.238),-.478-.078*t+.059*cos(t*10)]
    cord(14,curve,.007,0x5c7233)
    for(let j=0;j<(lite?5:11);j++){
      const t=(j+1)/(lite?6:12),[a,y,z]=curve(t)
      const dx=j%2?.1:-.1
      stock.grid(2,3,(u,v)=>{
        const k=sin(PI*v)
        stock.vertex([a+dx*v,y+.044*k+.025*v,z+(u-.5)*.122*k+.041*v],
          u===.5?0x8eab44:0x48692d,.78+.24*v)
      })
      if(j%3===1)oval(a+dx*.43,y+.04,z,.02,.016,.016,rand()<.5?0xefe3be:0xbac161,5)
    }
  }
  for(let i=0;i<3;i++)
    cord(14,t=>[1.90*(t-.5),.542+i*.188-.022*sin(t*PI*4),-.524],.008,0x966d40)
}

// Optional speculative growing frame. The right sash is propped open.
function frame({beam,rod,glass,rand}){
  for(const s of sides){
    beam([s*1.182,.174,-.718],[s*1.182,1.027,-.718],.061)
    beam([s*1.182,.178,.707],[s*1.182,.73,.707],.061)
    beam([s*1.182,1.013,-.718],[s*1.182,.717,.707],.061)
    for(let j=0;j<4;j++){
      const at=(i,t)=>[s*1.182,.228+t*(.794-.30*i/4),-.717+1.424*i/4]
      if(j)rod(at(j,0),at(j,1),.011,0x79512f)
      glass.face(at(j,0),at(j,1),at(j+1,1),at(j+1,0),0x9dd2cd)
    }
  }
  for(const s of sides){
    const at=(i,t)=>[-1.182+2.364*i/8,.228+(s<0?.794:.497)*t,s<0?-.718:.707]
    for(const y of [0,1])beam(at(0,y),at(8,y),.06)
    for(let j=0;j<8;j++){
      if(j)rod(at(j,0),at(j,1),.013,0x805b3c)
      glass.face(at(j,0),at(j,1),at(j+1,1),at(j+1,0),0xb8dcca,rand(.82,1.21))
    }
  }
  for(const s of sides){
    const at=(u,v)=>[.593*s+.288*(u-2),1.066+(s<0?-.289:.281)*v,-.718+1.425*v]
    for(let j=0;j<=4;j++){
      beam(at(j,0),at(j,1),j===0||j===4?.052:.022,.045)
      if(j<4)for(let i=0;i<4;i++){
        const a=i*.25,b=(i+1)*.25
        glass.face(at(j,a),at(j,b),at(j+1,b),at(j+1,a),0xc2ebe1,rand(.8,1.25))
      }
      if(s>0&&(j===0||j===4)){
        const [x]=at(j,1)
        beam([x,.726,.64],at(j,.84),.031)
      }
    }
    for(let j=0;j<=4;j++)beam(at(0,j*.25),at(4,j*.25),j%4?.022:.051,.041)
  }
}

// An explicitly imaginary walk-up greenhouse, open at the front so
// the gardener can reach the plants. Keep the wattle bed underneath.
function greenhouse({beam,rod,glass,rand,lite}){
  const iron=0x433c32
  const ridge=2.31,eave=1.79,width=1.18,depth=.755
  function panes(point,rows,cols){
    for(let j=0;j<=rows;j++){
      beam(point(0,j/rows),point(1,j/rows),j===0||j===rows?.052:.023,.033,.81)
      if(j===rows)break
      for(let i=0;i<cols;i++){
        const a=i/cols,b=(i+1)/cols
        glass.face(point(a,j/rows),point(b,j/rows),point(b,(j+1)/rows),point(a,(j+1)/rows),0x9bc8bb,rand(.81,1.19))
      }
    }
    for(let i=1;i<cols;i++)beam(point(i/cols,0),point(i/cols,1),i%2?.027:.047,.034,.73)
  }
  const across=lite?4:8
  panes((u,v)=>[width*(2*u-1),.267+v*(eave-.267),-depth],lite?2:4,across)
  for(const side of sides){
    panes((u,v)=>[side*width,.267+v*(eave-.267),depth*(2*u-1)],lite?2:4,lite?2:4)
    panes((u,v)=>[width*(2*u-1),ridge+(eave-ridge)*v,side*depth*v],lite?1:3,across)
    for(const s of sides){
      const x=s*width,z=side*depth
      beam([x,-.10,z],[x,eave+.026,z],.077)
      beam([x,eave,z],[x,ridge,0],.066)
      beam([x,1.35,z],[x-.354*s,eave,z],.046)
      beam([x-.044*s,1.61,z+.038*side],[x+.044*s,1.61,z+.038*side],.012,.086,.97,iron)
      if(!lite)rod([x,1.61,z+.042*side],[x,1.61,z+.059*side],.013,0x9e926f)
    }
    const x=side*width
    beam([x,eave,0],[x,ridge,0],.044)
    for(const s of sides){
      const z=s*depth
      // Triangular end lights and a short solid kickboard.
      glass.face([x,eave,0],[x,eave,z],[x,ridge-.009,0],[x,ridge,0],0x9bc8bb)
      beam([x,.06,z],[x,.06,0],.05,.21,.79)
    }
  }
  beam([-width,eave,depth],[width,eave,depth],.066)
  beam([-width-.061,ridge+.02,0],[width+.061,ridge+.02,0],.089,.06,.69)
  // Tie the pea strings to the roof, clear of the outer leaves.
  for(let j=-2;j<=2;j++){
    const x=j*.475
    rod([x,1,-.554],[x,1.801,-depth],.004,0xb7a678)
  }
}

export function garden(w){
  const {kind,rand,lite,oval,stock}=w
  wattle(w)
  if(w.tall){greenhouse(w);peas(w)}
  else if(kind==='glasshouse')frame(w)
  else peas(w)
  const uCount=lite?10:36,vCount=lite?8:24
  stock.grid(uCount,vCount,(u,v)=>{
    const x=2.32*(u-.5),z=1.46*(v-.5),soil=.224+rand(-.016,.019)+.015*cos(z*15)
    stock.vertex([x,soil,z],0x513b28,rand(.56,1.18))
  })
  for(let i=0;i<(lite?37:w.tall?65:143);i++){
    const r=rand(.019,.063)
    oval(rand(-1.1,1.1),.229,rand(-.64,.64),r,.026,r*.75,rand()>.78?0x83623c:0x503924,4)
  }
  const closed=kind==='glasshouse'&&!w.tall
  const start=closed?-.481:-.131
  for(let i=0;i<2;i++)for(let j=0;j<5;j++){
    const x=.43*(j-2)+rand(-.03,.03)
    cabbage(w,x,.211,start+i*.386,rand(.17,.211))
  }
  const n=closed?2:1,startOfLeeks=stock.positions.length
  for(let i=0;i<n;i++)for(let j=-5;j<=5;j++){
    leek(w,j*.202+rand(-.018,.012),.518-i*.264+rand(-.03,.03))
  }
  if(lite||kind==='glasshouse')return
  const {phase,dynamic}=w
  return ()=>{
    const p=stock.mesh.geometry.attributes.position
    const rest=p.array.slice(startOfLeeks)
    p.setUsage(dynamic)
    return seconds=>{
      const gust=.68+.32*sin(1.42*seconds+phase)
      for(let i=0;i<rest.length;i+=3){
        const h=Math.max(0,rest[i+1]-.36)
        const a=2.45*seconds+phase+rest[i]*3
        p.array[startOfLeeks+i]=rest[i]+gust*.27*h*h*sin(a)
      }
      p.clearUpdateRanges()
      p.addUpdateRange(startOfLeeks,rest.length)
      p.needsUpdate=true
    }
  }
}
