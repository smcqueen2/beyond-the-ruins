import {streetscape} from './streetscape.js'
import {traffic} from './traffic.js'
import {oldGreen} from './old-green.js'
import {bridges} from './bridges.js'
import {eastBank} from './east-bank.js'

// An original townscape in the same frame as the riverfront. Only the
// principal crossings and public landmarks are individually represented.
export function newportCity(lite=false) {
  const kit=streetscape(lite)
  oldGreen(kit)
  bridges(kit)
  kit.batch('Town and railway bridges')
  riverside(kit)
  kit.batch('West bank')
  centre(kit)
  kit.batch('Queensway and town centre')
  eastBank(kit)
  kit.batch('Clarence Place')
  if(!lite) {
    skyline(kit)
    kit.batch('Distant streets',false)
  }
  kit.city.traffic=traffic(kit)
  return kit.city
}

const glass='#364954', trim='#d6cab5', slate='#525866'
const walls=['#ad795c','#927063','#ae6b4f','#bdad92','#975c4c','#bba28b','#bc987a','#d4c8ac']
function riverside({box,beam,tree,lite}) {
  // The strip of grass and railings around the inaccessible ruins.
  box(-14.72,3,-.14,23.45,78,.19,'#61783b')
  for(const s of [-1,1]) box(-1.55,s*20,-.14,2.91,32,.19,'#61783b')
  box(-27.2,10,.032,3.1,64,.066,'#bbb39e')
  const fence=(a,b)=>{
    const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/(lite ? 2.8 : .64))
    for(const z of [.28,1.51]) beam([...a,z],[...b,z],.092,.095,'#283536')
    for(let i=0;i<=n;i++) {
      const r=i%4===0 ? .115 : .056
      box(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n,.04,r,r,1.59,'#253635')
    }
  }
  const edge=[[.1,-37],[-16,-37],[-25.4,-24],[-25.4,38],[0,40]]
  for(let j=1;j<edge.length;j++) fence(edge[j-1],edge[j])
  for(const [x,y,h] of [[-19,-28,5],[-23,-17,5.9],[-24,26,7],[-21,37,5.2],[-29,14,6],[-29,31,8]])
    tree(x,y,.08,h)
  // Public walk downstream, and a planted margin upstream.
  for(const [lo,hi] of [[-300,-62],[70,330]]) {
    const mid=(hi+lo)/2,len=hi-lo
    box(-14,mid,-.03,26,len,.081,'#76874d')
    box(-2.1,mid,.025,5.7,len,.099,'#c6b59e')
    for(let j=lo;j<hi;j+=16) {
      tree(-7.5,j,0,6.1+2*Math.sin(j))
      if(!lite) tree(-19,j+6,0,7.6+1.6*Math.cos(j))
    }
    fence([.55,lo],[.55,hi])
  }
}

// Façade panels use an outwards facing quad per window. Keep the distant
// silhouette varied without loading a texture or a model for each frontage.
function centre({box,beam,quad,tree,random,lite}) {
  const block=(x,y,w,d,floors,colour,roof=false,details=true)=>{
    const h=floors*3.15+1
    box(x,y,0,w,d,h,colour)
    box(x,y,h-.24,w+.42,d+.42,.39,trim)
    if(roof) {
      for(const side of [-1,1])
        beam([x+side*(w/2+.2),y,h],[x,y,h+3.25],d+.56,.32,slate)
      box(x,y+d*.35,h,1.6,1.04,4.27,'#975d49')
    } else {
      box(x,y,h+.15,w-.55,d-.55,.16,'#757875')
      box(x+w*.18,y-d*.2,h+.3,w*.27,d*.23,1.3,'#a4a6a4')
    }
    if(!details) return
    for(const side of [-1,1]) {
      const width=side===1 ? d : w
      const point=(u,z)=>side===1 ? [x+w/2+.04,y+u,z] : [x+u,y-d/2-.04,z]
      const cols=Math.max(2,Math.floor(width/2.95)), pitch=width/cols
      for(let row=0;row<floors;row++) {
        const z=.88+row*3.15
        if(lite) {
          quad(point(-width*.46,z),point(width*.46,z),point(width*.46,z+1.82),point(-width*.46,z+1.82),glass)
          continue
        }
        for(let j=0;j<cols;j++) {
          const u=pitch*(j+.5)-width/2, l=u-pitch*.285, r=u+pitch*.285
          const window=(a,b,c,d,colour)=>quad(point(a,c),point(b,c),point(b,d),point(a,d),colour)
          window(l,r,z,z+1.82,random()>.79 ? '#768188' : glass)
          window(l,r,z+1.82,z+1.97,'#322f2d')
          window(l-.12,r+.12,z-.2,z,trim)
        }
      }
    }
  }
  // Open parking decks above the western arm. Leave the road clear below.
  const deck=[-128,-24]
  for(let k=0;k<5;k++) {
    const h=7.15+k*3.2
    box(...deck,h,42,53,.63,'#a7a49c')
    box(...deck,h+.6,42.18,53.18,.88,'#cdcbc2')
    box(...deck,h+1.48,41.8,52.7,.14,'#727575')
  }
  for(let i=-2;i<=2;i++) for(const y of [-49,-43,-5,1])
    box(-128+i*10,y,0,.95,1.02,20.77,'#89877e')
  block(-110,-54,8,11,7,'#b89f82')
  block(-150,1,11,14,6,'#9e765d')
  // Rows rising behind Queensway, with lower shops south of the junction.
  for(let i=0;i<6;i++) {
    block(-105-i*26,24+i*5,23,24,3+Math.floor(4*random()),walls[i])
    block(-120-i*26,53+i*5,21,21,4+Math.floor(4*random()),walls[7-i],false,i<3)
    tree(-93-i*26,9+i*5,.1,6.4)
  }
  for(let i=0;i<10;i++) {
    block(-102,-71-i*11.7,16,11.38,3+(i%3===0 ? 1 : 0),walls[i%8],true)
    block(-154,-74-i*11.7,23,11.22,3+i%2,walls[(i+4)%8],true,false)
    if(!(i%2)) tree(-90,-74-i*11.7,.05,6.2)
  }
  // Run the side street beneath the parking decks and the southern canopy.
  box(-118,-130,.02,7.3,180,.05,'#414447')
  // Screen the ends of the trips from the view through the open columns.
  for(const x of [-121.6,-114.4]) box(x,-46,0,.44,14,7.15,'#89877e')
  box(-118,-46,3.2,7.2,14,.34,'#a7a49c')
  box(-118,-203,4,12,12,.65,'#a7a49c')
  for(const x of [-123,-113]) box(x,-198,0,.65,.65,4,'#89877e')
  for(let i=0;i<4;i++) block(-187-i*31,-55,27,33,4+i%3,walls[i+2],false,i<2)
  // Fit both pitched spans between the shop backs and the side street.
  for(let i=0;i<2;i++) {
    const x=-137.15+i*10
    block(x,-111,9.96,64,2,'#b57f68',true,false)
    box(x,-111,10.43,1.9,55,.54,'#9eb2b1')
  }
  for(const [x,y,w,d,f] of [[-29,-239,20,54,5],[-110,-241,57,65,4],[-116,152,43,56,4],
    [-181,203,71,47,3],[-26,171,32,55,3],[-96,259,32,67,4],[-186,-143,29,39,5]]) block(x,y,w,d,f,walls[f],false,false)
}

function skyline({box,tree,random}) {
  for(let i=-11;i<=11;i++) for(let j=-11;j<=11;j++) {
    const x=i*42,y=j*42
    if(x>-65 && x<168 || Math.abs(y)<(x>0 ? 320 : 289) && x>-278 && x<338) continue
    if(x>318 && Math.abs(y+138)<25 || x<-278 && Math.abs(y-15)<20) continue
    const h=6+random()*17
    box(x,y,-1,24+random()*14,26+random()*12,h,walls[Math.floor(random()*8)])
    box(x,y,h-1,33,32,.63,slate)
    if(random()<.23) tree(x-18,y-18,0,8+4*random())
  }
}
