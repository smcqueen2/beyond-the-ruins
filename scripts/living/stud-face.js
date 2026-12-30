// Model the eye and nostril as open contours in a tilted frame.
// Several rings of hair and soft tissue sink back into the skull.
// Only the inner rings follow the moving lids and nostril wings.
const {PI,cos,sin,exp,max,min,abs}=Math
const sq=x=>x*x
const clamp=x=>max(0,min(1,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const tau=PI*2

function eye(m,poll,lid,s,hair,point,blend,seed){
  const {grid,vertex,cord,oval,lite}=m
  const iris=[0x613719,0x50301e,0x5b3921,0x694323][seed>>>10&3]
  const profile=[
    // Width, height, depth, dye, wetness and closure weight.
    [0,0,.016,0x0c0908,-.88,1],
    [.012,.0045,.015,0x100d0c,-.86,1],
    [.015,.0063,.0146,iris,-.83,1],
    [.018,.0097,.013,0x442a19,-.86,1],
    [.021,.0116,.011,0x241a14,-.82,1],
    [.024,.0123,.0101,0x15100f,-.78,1],
    [.025,.014,.012,0x211917,-.45,.97],
    [.029,.016,.0127,point,.16,.74],
    [.032,.019,.009,point,.32,.43],
    [.037,.025,.009,hair,.68,.11],
    [.042,.032,.004,hair,.78,0],
    [.051,.039,-.016,hair,.78,0]
  ]
  const light=lite?[0,1,2,4,6,8,10,11]:null
  grid((light||profile).length-1,lite?8:16,(j,t,u,a,b)=>{
    const i=light?light[j]:j
    const [w,h,d,col,nap,k]=profile[i]
    const outer=i>6
    // Flatten the lower lid, taper the corner towards the nose and
    // break the line of the upper lid with the overhanging brow.
    const along=w*a,up=h*b*(b<0?.76:1)*(1-.31*a*a-.12*a)
    const high=max(0,b)
    const depth=d+(outer?.006*high:0)-.002-.008*smooth((i-8)/3)
    const shade=outer?.87+.23*b-.16*max(0,a):1.03-.49*b
    const dye=i===6&&b<-.12?0x544139:col
    vertex(s*(.111+.875*depth-.485*along),1.754+up+.092*along,
      1.139+.485*depth+.875*along,dye,shade,nap,u,t,poll,lid,k)
    if(i>7)blend(smooth((i-7)/3))
  },s>0)
  // A low-contrast strip of sky immediately below the upper lid
  // carries a small brighter glint. Both close with the moving lid.
  const sky=[[-.01,.0038,.06],[-.006,.005,.68],[.001,.0055,1],[.006,.0049,.08]]
  const arc=sky.map(([a,h,r])=>{
    const d=.0137-.0016*(a/.011)**2
    return [s*(.111+.875*d-.485*a),1.754+h+.092*a,1.139+.485*d+.875*a,r]
  })
  cord(lid,0x636566,arc,.00118,.00084,-.41,4,[0,1,0])
  oval(lid,0xd4d2c5,.1217*s,1.759,1.148,.00165,.00175,.0022,-.73,.14,6)
  if(lite)return
  // Short tapering lashes and their reflected edge.
  for(let i=0;i<5;i++){
    const a=-.84+.33*i
    const x=s*(.1195-.012*a),y=1.754+.014*Math.sqrt(1-a*a)*(1-.31*a*a-.12*a)+.0023*a,z=1.145+.022*a
    cord(lid,0x261b19,[[x,y,z,1],[x+s*.004,y+.001,z-.001,.77],
      [x+s*(.005-.004*a),y+.003,z-.004,.025]],.00084,.0007,.15,3,[0,1,0])
  }
}

function nostril(m,poll,wing,s,muzzle,blend){
  const {grid,vertex,lite}=m
  const rim=[
    [0,0,.001,0x100c0c,1],
    [.012,.016,.003,0x150f0e,1],
    [.015,.021,.008,0x211815,1],
    [.017,.024,.013,0x3f312b,.89],
    [.020,.029,.014,muzzle,.68],
    [.024,.034,.009,muzzle,.34],
    [.03,.042,-.009,muzzle,0]
  ]
  grid(rim.length-1,lite?8:16,(i,t,u,a,b)=>{
    const [w,h,d,c,k]=rim[i]
    // Curl the upper wing over the dark recess. Keep a narrow light
    // edge on the lower roll even without a normal map.
    const across=w*(a*(1-.14*b)+.21*b*b-.08*b)
    const up=h*b-.29*w*a
    const roll=exp(-sq((i-4)/1.41))
    const depth=d+.003*b*t+.002*roll*(b-a)-.004*smooth((i-3)/3)
    const shade=.73+.15*b+roll*(.52-.27*a-.13*b)
    vertex(s*(.067+.707*depth-.638*across-.31*up),1.452+.919*up+.395*depth,
      1.325+.59*depth+.77*across-.26*up,c,shade,t<.5?-.26:.16,u,t,poll,wing,k)
    if(i>3)blend(smooth((i-3)/2.7))
  },s>0)
}

// Width of the irregular white marking in angular coordinates.
// A forehead star can be separate from a lower snip on the muzzle.
function marking(index,seed){
  const kind=seed&3
  const star=exp(-sq((index-12.66-.14*((seed>>>8)&7))/1.68))
  const snip=exp(-sq((index-4.39)/1.52))
  const narrow=(seed>>>5)&1
  const width=((seed>>>19)&15)*.011
  if(kind===0)return ((seed>>>13)&1)?.35*snip-.08:-1
  if(kind===1)return (.426+width)*star-.069+(narrow?.35*snip:0)
  if(kind===2)return .158+width+.28*star-.19*narrow*exp(-sq((index-8)/1.64))
  return .317+width+.19*star-.109*snip
}

export function face(T,m,bones,palette,seed,coatLight){
  const {grid,vertex,cord,oval,lite}=m
  const {poll,eyes,ears,nostrils,jaw}=bones
  const [hair,,point,muzzle]=palette
  const dye=new T.Color(hair),dark=new T.Color(point),skin=new T.Color(muzzle)
  const ink=new T.Color(),white=new T.Color(0xdfd1b8),pink=new T.Color(0xac7f72)
  const angle=(seed%251)*tau/251
  const offset=(((seed>>>12)&31)-15.5)*.008
  const skull=[
    [1.321,1.298,0,0],[1.339,1.301,.066,.047],[1.365,1.294,.076,.083],
    [1.381,1.288,.079,.084],[1.406,1.281,.086,.093],[1.43,1.274,.088,.095],
    [1.464,1.254,.079,.092],[1.508,1.232,.076,.09],[1.57,1.194,.081,.097],
    [1.612,1.151,.091,.119],[1.653,1.107,.108,.146],[1.705,1.087,.121,.151],
    [1.748,1.078,.124,.137],[1.785,1.068,.116,.128],[1.828,1.043,.109,.112],
    [1.862,1.024,.095,.087],[1.888,1.011,.067,.064],[1.902,1.004,.036,.031],[1.907,1,0,0]
  ]
  // Denser sampling at the nose and forehead gives both levels the
  // same markings without loading a texture for each animal.
  const rings=lite?skull.length-1:2*(skull.length-1)
  const start=m.count()
  grid(rings,lite?16:32,(row,t,u,a)=>{
    const b=u*tau-.5*a,s=sin(b),c=cos(b)
    const i=lite?row:.5*row
    const j=Math.floor(i),ratio=i-j
    const [y,z,w,d]=ratio?skull[j].map((q,h)=>(q+skull[j+1][h])*.5):skull[j]
    const x=w*s,py=y+.506*c*d,pz=z+.863*c*d
    const hollow=exp(-sq((abs(x)-.067)/.02)-sq((py-1.452)/.028)-sq((pz-1.325)/.027))
    const line=offset+.079*sin(i*.59+angle)+.025*cos(i*1.8+angle)
    const width=marking(i,seed)+.045*sin(i*3.74+12*s+angle)
    const mask=c>.45?smooth((width-abs(s-line)+.105)/.21)*smooth((width+.04)/.15):0
    const lips=1-smooth((i-4)/4)
    const pinkNose=(seed&128)?.72:.17
    ink.copy(dye).lerp(skin,lips).lerp(white,mask*smooth((i-1.4)/2))
      .lerp(pink,pinkNose*mask*lips).multiplyScalar(1-.53*hollow)
    // The orbit and cheek hollow continue onto the skull. Pick out the
    // short nap along the bridge and the two pads above the lip crease.
    const socket=exp(-sq((py-1.75)/.041)-sq((pz-1.139)/.056))
    const bridge=exp(-sq((i-9)/4)-sq(s/.46))*max(0,c)
    const pad=exp(-sq((abs(x)-.037)/.026)-sq((py-1.429)/.026))*max(0,c)
    const plane=.89+.11*c-.14*exp(-sq((i-9)/2))-.41*socket+.115*bridge
    const shade=(plane+.26*pad-.17*lips*(1-smooth((i-1)/2)))*coatLight(x,py,pz)
    const chin=(1-smooth((i-1.1)/1.6))*smooth((c+.88)/1.37)
    vertex(x*(1-.087*hollow),py,pz-.006*hollow,ink,shade,.71-.49*lips,u*3,t*2,poll,jaw,chin,.61-.48*lips)
  })
  const end=m.count(),blend=k=>m.soften(k,start,end,.00193,2911)
  for(let j=0;j<2;j++){
    const s=j?1:-1
    // Round the cheek into the hair below the eye. Match the
    // surrounding coat and borrow the nearest skull normals.
    const rings=lite?3:5
    grid(rings,rings*2,(_,t,u,a,b)=>{
      const v=PI*(t-.5),r=cos(v)
      const x=s*(.063+.055*a*r)
      const y=1.671+.104*sin(v)-.017*b*r
      const z=1.057+.017*sin(v)+.096*b*r
      vertex(x,y,z,hair,(.85+.14*sin(v))*coatLight(x,y,z),.74,u,t,poll,null,0,.61)
      if(a*r>-.08)m.soften(.81,start,end,.0036,1550)
    },s<0)
    eye(m,poll,eyes[j],s,hair,point,blend,seed)
    nostril(m,poll,nostrils[j],s,muzzle,blend)
    // A lip crease tapers towards the corner of the mouth. Its forward
    // edge follows the chin as the horse works its jaw.
    cord(poll,0x211817,[[.072*s,1.392,1.245,.16],[.077*s,1.37,1.294,.71],
      [.068*s,1.376,1.328,.92],[.054*s,1.386,1.349,1,poll,jaw,.25],
      [.029*s,1.397,1.362,1,poll,jaw,.48],[0,1.399,1.368,.84,poll,jaw,.52]],.0032,.0028,-.17)
    if(!lite){
      for(let k=0;k<6;k++){
        const a=.21+.21*k
        const x=s*.079*sin(a),y=1.381+.043*cos(a),z=1.288+.074*cos(a)
        cord(poll,0x604d40,[[x,y,z],[1.11*x,y-.004,z+.007,.58],
          [1.17*x,y-.013-.005*sin(31*k+angle),z+.012,.02]],.00081,.00074,.16,3)
      }
    }
    // Cupped ear with an inner fold and dark, tapered margin.
    grid(lite?5:10,lite?8:14,(_,t,u,a,b)=>{
      const w=max(0,sin(PI*t))**.72
      const inside=smooth((b-.19)*2)*smooth((t-.08)*9)
      const x=s*(.06+.042*t)+.042*w*a,y=1.834+.184*t
      const z=.986+.036*t+.026*w*a*a+.019*w*b
      ink.copy(dye).lerp(dark,.19+smooth((t-.55)/.45)*.81)
      ink.lerp(skin,.56*inside)
      const shade=.87+.19*t+inside*(.29*abs(a)-.39+.13*sin(19*t+6*a))
      vertex(x,y,z,ink,shade,.8,u,t,ears[j])
    })
  }
}
