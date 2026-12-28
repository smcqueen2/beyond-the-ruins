import {jug,tau} from './trade-workshop.js'
import {bucket} from './trade-yard.js'

const {sin,cos,PI}=Math

// Each open plot has a hand-span of bare earth on the near right.
// Keep the pieces in the oak and wares batches, ahead of the moving leaves.
export function gardenTools(w){
  if(w.kind!=='garden')return
  const {site,rod,turn,cord,hoop,oval,lite}=w
  const x=.95,z=.52,y=.211
  if(site==='candleston'){
    // The hall's cloth order leaves offcuts for tying up the pea stems.
    // A length of linen leads from the reel to the nearest peg.
    const a=x-.044
    rod([a,y,z],[a,y+.244,z],.024,0x87542c)
    turn(a,y,z,[[0,.085],[.024,.085],[.028,.062],[.123,.064],[.159,.053],
      [.161,.082],[.181,.082],[.181,.022]],0x975827,lite?8:14)
    for(let i=0;i<(lite?4:8);i++){
      const f=i/(lite?3:7)
      hoop(a,y+.047+.109*f,z,.065-.009*f,.065-.009*f,lite?.014:.009,
        i%2?0xc5a574:0xe2d5a8,lite?7:12)
    }
    for(const s of [-1,1]){
      rod([x+.08,y-.015,z+s*.071],[x+.11,y+.294+.043*s,z+s*.103],.012,0x956438,.02)
    }
    cord(lite?4:10,t=>[a+.144*t,y+.132-.032*sin(t*PI),z+.057+.04*t],.009,0xceb786)
  }else if(site==='coity'){
    // Dry onion skins and short cut tops above a terracotta bowl.
    turn(x,y,z,[[0,.076],[.031,.106],[.118,.146],[.13,.144,0xe3ab6a],
      [.123,.134],[.034,.096],[.033,0]],0x944629,lite?9:16)
    for(let i=0;i<6;i++){
      const a=i*tau/5,r=i===5?0:.081
      const u=x+r*sin(a),v=z+r*cos(a),h=y+(i===5?.163:.118)+.007*sin(a*2)
      oval(u,h,v,.05,.052,.049,i%2?0xc67b39:0xdcae58,lite?5:8)
      rod([u,h+.039,v],[u+.018*cos(a),h+.088,v+.019*sin(a)],.014,0x857339,.005)
      if(!lite)rod([u,h+.073,v],[u-.024*sin(a),h+.113,v+.036*cos(a)],.007,0x999249,.001)
    }
  }else if(site==='chepstow'){
    bucket(w,x,z,.132,.256,y)
    // The dipper leans on the rim, its bowl just breaking the water.
    rod([x+.007,y+.232,z+.012],[x+.15,y+.275,z-.016],.011,0xb68a51,.014)
    turn(x-.028,y+.194,z+.018,[[0,.015],[.041,.057],[.047,.057,0xcf9961],
      [.048,.048],[.024,0,0x422615]],0x84582e,lite?6:12)
  }else if(site==='laugharne'){
    jug(w,x-.024,y,z,.122,.318,0x577152)
  }
}
