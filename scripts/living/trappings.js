import {attach} from './trappings-cases.js'
import {breaststrap} from './trappings-chest.js'

// The wide scene and the exercise circuit tell different stories. These
// are invented textile patterns, with no family or heraldic attribution.
// Each row gives lining, woven border, facing, construction and fitting.
const ride={
  chepstow:      [0x28364e,0xe2bf81,0x974329,'fold','letter'],
  coity:         [0x622f28,0xd4a562,0x405349,'step','sack'],
  denbigh:       [0x602e41,0xe7cf9f,0x93614b,'check','chequer'],
  dinefwr:       [0xa04a36,0xe3bb70,0x513228,'band','billet'],
  flint:         [0x293955,0xb7bfaf,0x9f7247,'curve','flask'],
  harlech:       [0x49312a,0xcb8037,0x932f25,'fold','mantle'],
  kidwelly:      [0x9e3b34,0xdeab50,0x6a2d39,'curve','festoon'],
  llanblethian:  [0x44322b,0xc38c60,0x554739,'band','mend'],
  rhuddlan:      [0x244050,0xcca166,0x8c4c36,'step','loops'],
  tenby:         [0x414d5a,0xddd2a3,0x9d5b39,'curve','line'],
  'white-castle':[0x974a34,0xd6aa66,0x694130,'fold','bread']
}

const halt={
  'castell-y-bere':[0x492e21,0xc99458,0xab6136,'step','wool'],
  coity:         [0x73312a,0xe0ae78,0x526458,'band','linen'],
  criccieth:     [0x273d4a,0xddd2ae,0x809ba1,'curve','braid'],
  flint:         [0x2f4766,0xc5a05a,0xbeb58f,'step','discs'],
  grosmont:      [0x6d2c3e,0xe9cea8,0xb28244,'fold','oval'],
  harlech:       [0x693222,0xd8a354,0x9e4229,'band','boss'],
  llanblethian:  [0x543223,0xd29b67,0x98845e,'fold','pouch'],
  ogmore:        [0x933526,0xd2ad61,0x492c23,'step','hide'],
  raglan:        [0x4c1e30,0xdca84c,0xab4556,'curve','brocade'],
  rhuddlan:      [0x334e59,0xc7a660,0x508294,'band','dispatch'],
  'white-castle':[0x55301e,0xdcc696,0x964f36,'fold','tabs']
}

const {PI,sin,cos,abs}=Math
const tau=2*PI
const samples=(n,fn)=>Array.from({length:n+1},(_,j)=>fn(j/n))

// Raised woven border following both pleats and hem. The second row is
// a narrow return along the inner edge of the same strip. Break up its
// rhythm at the corners, where the wearer has more fabric to turn.
function edging({m,body,cut,style,base,braid,face,kind}){
  const n=style==='fold'?9:style==='step'?12:style==='curve'?7:8
  const subdivisions=style==='curve'?5:style==='step'?2:3
  const detail=m.lite?(style==='curve'?3:2):subdivisions
  const height=t=>{
    const a=t*n
    const crease=abs(a-Math.floor(a)-.5)*2
    if(style==='step')return .086+.019*cos(a*tau)
    if(style==='curve')return .081+(.5-.5*cos(a*tau))*(kind==='brocade'?.05:.034)
    if(style==='fold')return .073+.034*crease
    return .091+.002*sin(a*tau)
  }
  const near=m.lite?.010:.006
  for(const side of [-1,1]){
    // Carry the binding up the exposed rear edge on travelling and
    // dress cloths. Turn it round the corner in short stepped folds.
    if(['brocade','festoon','letter','line'].includes(kind)||style==='check'){
      const festoon=kind==='festoon'||kind==='brocade'
      m.grid(m.lite?2:3,m.lite?6:14,(_,u,v)=>{
        const d=.081+.26*v
        const t=.014+u*(.034+(festoon?.019:.008)*cos(6*PI*v))
        const tint=u===0||u===1?braid:face
        m.vertex(...cut(t,side>0?1-d:d,near+.002),tint,.89+.08*sin(23*v),.18,t,v,body)
      },side<0,false)
    }
    if(style==='check'){
      // Flat colours meet at the cell boundary. No diagonal gradients
      // between alternating blocks, even on the compact mesh.
      for(let i=0;i<16;i++)for(let j=0;j<2;j++){
        m.grid(m.lite?1:2,1,(_,u,v)=>{
          const t=(i+u)/16,d=.05+.029*(j+v)
          m.vertex(...cut(t,side>0?1-d:d,near),(i+j)%2?base:braid,
            .74+.12*v,.19,t*3,d*4,body)
        },side<0,false)
      }
      continue
    }
    m.grid(n*detail,m.lite?1:3,(_,t,v)=>{
      const d=.049+(height(t)-.049)*v
      const tint=v===1?braid:v>.48?face:base
      const h=near+.0018*sin(v*PI)
      m.vertex(...cut(t,side>0?1-d:d,h),tint,.78+.21*v+.08*sin(23*t),.23,t*5,v,body)
    },side<0,false)
    if(!m.lite&&kind==='brocade'&&side<0){
      m.cord(body,braid,samples(n*detail,t=>{
        const d=height(t)
        return cut(t,d,near+.002)
      }),.006,.004,.11,4)
    }
  }
}

export function trappings(m,body,cut,site,turn,cloth){
  const design=(turn?ride:halt)[site]
  if(!design)return
  const [base,braid,face,style,kind]=design
  // The circuit camera looks out from the centre of the ring. For the
  // stationary scenes the attendant stands on the negative X side.
  const side=turn>0?1:-1
  const w={m,body,cut,cloth,side,base,braid,face,style,kind}
  edging(w)
  attach(w)
  if(!turn&&m.chest)breaststrap(w)
}
