// These incidents belong to the imagined journeys in cast and work.
// Each piece hangs from the lower outer slat, inside the two girth
// straps. All use the original skin and follow the barrel as it breathes.
const {cos,sin,PI,sqrt}=Math
const flax=0xc8a66c,oak=0x905d37,pale=0xe3c78d,red=0x883825
const cordovan=0x59372b,leather=0x834626,iron=0x444848,brass=0xc5954b
const metal=-1.3,hide=-.38
const pair=[-1,1]

export function packDetail(m,b,site){
  const {lite}=m
  // A flat braid or strap follows a bent path. The first radius
  // controls its thickness along X, the second its visible width.
  const braid=(colour,path,w=.004,d=.003,sheen=.16,n=4)=>m.cord(b,colour,path,d,w,sheen,n)
  const bar=(colour,a,c,d,h,sheen=.12)=>m.plank(b,colour,a,c,d,h,sheen)
  const pin=(colour,x,y,z,r)=>m.oval(b,colour,x,y,z,.003,r,r,metal,0,4)
  if(site==='candleston'){
    // Linen cut into plant ties. Each strip doubles back through
    // the slats and parts into a few frayed threads at the bottom.
    for(let i=0;i<3;i++){
      const z=.061*(i-1),y=[.962,.943,.987][i],a=z*1.25+.009
      const tint=[0xd6c2a1,0xb49468,0xe7dbc5][i]
      braid(tint,[[.561,1.122,z],[.588,1.129,z],[.597,1.113,z],
        [.586,1.07,z+.007],[.595,1.037,z-.006],[.602,y,a,.87]],.022,.005)
      braid(flax,[[.57,1.123,z],[.581,1.095,z-.012],[.587,1.027,z+.005,.59]],.015)
      if(!lite)for(let j=-2;j<=2;j++){
        const f=a+j*.007
        braid(tint,[[.602,y+.004,f],[.605,y-.012+.005*sin(j*4),f+.003,.25]],.0024,.002)
      }
    }
    return
  }
  if(site==='carreg-cennen'){
    // A shoe tied open end upwards, with a paler edge rubbed by wear.
    braid(leather,[[.573,1.122,0],[.589,1.098,0],[.588,1.009,0],[.585,.955,0,.81],
      [.584,.944,0,.18]],.101,.007,hide)
    const n=lite?8:14
    const arc=Array.from({length:n+1},(_,i)=>{
      const a=(i/n-.5)*PI
      return [.603,1.029-.074*cos(a),.074*sin(a)]
    })
    braid(iron,[[.603,1.115,-.062],[.603,1.107,-.062,1.17],...arc,
      [.603,1.107,.062,1.17],[.603,1.115,.062]],.015,.009,metal,6)
    if(!lite)braid(0x969489,arc.map(([x,y,z])=>[x+.006,y+(y-1.029)*.127,z*1.125]),.002,.002,metal)
    for(const s of pair){
      braid(flax,[[.567,1.122,s*.051],[.592,1.131,s*.044],[.616,1.09,s*.079],
        [.59,1.076,s*.072]],.006,.004)
      for(const j of [0,1,2])pin(0x24221e,.612,1.055-.031*j,s*(.071-.002*j),.005)
    }
    return
  }
  if(site==='cilgerran'){
    // The netting needle's point lies behind one broken diamond.
    for(const s of pair)for(let i=-2;i<=2;i++){
      const z=i*.034,y=1.082+.039*s*i
      const u=.102-Math.abs(z)
      braid(i%2?0x92734b:flax,[[.59,y-u,z+u*s],[.59,y+u,z-u*s]],.0032)
    }
    for(const s of pair)braid(0x936744,[[.592,.971,.102*s],[.59,1.085,.102*s],
      [.59,1.193,.102*s],[.59,1.192,-.102*s]],.004)
    bar(cordovan,[.579,1.094,-.109],[.579,1.095,.109],.016,.024,hide)
    braid(oak,[[.602,.955,.036],[.607,.982,.027],[.603,1.161,-.028],
      [.596,1.207,-.044,.027]],.025,.007)
    const count=lite?7:14
    for(let i=0;i<count;i++){
      const t=i/count,y=1.009+.115*t,z=.019-.034*t
      bar(i%2?pale:flax,[.612,y-.005,z-.032],[.612,y+.006,z+.032],.009,lite?.016:.008)
    }
    braid(flax,[[.597,1.05,.082],[.615,1.028,.043],[.612,1.009,-.012],
      [.606,.982,-.044],[.609,.978,-.056,.23]])
    return
  }
  if(site==='dinefwr'){
    // A worn travelling spoon sits alongside a narrow carved case.
    braid(0x71492f,[[.591,.941,.069,.2],[.593,.962,.068],[.592,1.141,.027]],.031,.01)
    braid(flax,[[.602,.966,.066],[.603,1.134,.026]],.003)
    braid(oak,[[.591,1.128,.031],[.591,1.215,.012,.83],[.591,1.221,.011,.4]],.015,.009)
    braid(0xb5804a,[[.59,.967,-.056,.61],[.59,1.137,-.047],[.591,1.187,-.039]],.011,.008)
    m.oval(b,flax,.593,1.202,-.037,.013,.049,.033,-.12,.13,lite?6:10)
    m.oval(b,oak,.6,1.206,-.037,.009,.039,.024,-.12,.13,lite?4:8)
    braid(cordovan,[[.566,1.091,-.098],[.608,1.091,-.086],
      [.608,1.104,.083],[.566,1.104,.098]],.023,.008,hide)
    bar(red,[.616,1.098,.002],[.616,1.101,.068],.004,.043,hide)
    if(!lite)for(let i=0;i<4;i++){
      pin(flax,.619,1.085,.008+i*.017,.0035)
      pin(flax,.619,1.113,.008+i*.017,.0035)
    }
    return
  }
  if(site==='dolforwyn'){
    // Fracture between the two plates of an iron hasp. The staple
    // curves out from the lower half with daylight under its crown.
    bar(0x70432b,[.585,.966,0],[.585,1.191,0],.026,.153)
    for(const s of pair){
      const z=s*.019
      bar(iron,[.602,1.166,z],[.602,1.08+.009*s,z],.01,.039,metal)
      bar(0xbec0b8,[.604,1.08+.009*s,z],[.604,1.073+.009*s,z],.012,.039,metal)
      bar(iron,[.602,1.052+.009*s,z],[.602,.996,z],.012,.039,metal)
      pin(brass,.608,1.144,z,.007)
      pin(brass,.608,1.01,z,.005)
    }
    braid(0x66625a,[[.604,1.031,-.018],[.621,1.031,-.018],[.622,1.031,0],
      [.621,1.031,.018],[.604,1.031,.018]],.005,.005,metal,6)
    bar(iron,[.608,1.176,-.061],[.608,1.176,.061],.017,.018,metal)
    return
  }
  if(site==='dolwyddelan'){
    // The cover is unlatched. Its open weave reveals the slat behind.
    const n=lite?12:20
    const rim=Array.from({length:n+1},(_,j)=>{
      const t=2*PI*j/n
      return [.599,1.022+.088*cos(t),.104*sin(t)]
    })
    braid(0xaa7036,rim,.009,.008,.18,lite?4:6)
    for(const s of pair){
      braid(cordovan,[[.572,1.122,.037*s],[.595,1.126,.037*s],[.614,1.104,.037*s],
        [.59,1.093,.037*s]],.012,.005,hide)
    }
    const rows=lite?3:5
    for(let i=1-rows;i<rows;i++){
      const v=i/rows,l=sqrt(1-v*v)
      const z=.104*v,y=1.022+.088*v
      bar(flax,[.596,1.022-.088*l,z],[.596,1.022+.088*l,z],.005,.011)
      bar(pale,[.601,y,-.104*l],[.601,y,.104*l],.006,.01)
    }
    return
  }
  if(site==='montgomery'){
    // One russet apple in the sagging sling, resting against two
    // overlapping linen straps. The basket above has one fewer fruit.
    const x=.561,y=.976
    m.oval(b,0xb63c1f,x,y,0,.055,.052,.055,.13,-.23,lite?6:10)
    braid(0x604123,[[x,1.022,0],[x+.01,1.044,.012,.6]],.003)
    braid(0x888038,[[x+.008,1.039,.008,.18],[x+.018,1.036,-.008],
      [x+.022,1.028,-.023,.05]],.008,.002)
    for(const s of pair){
      braid(s===1?flax:0x916335,[[.565,1.122,s*.09],[.589,1.114,s*.086],
        [.596,1.059,s*.078],[.595,.991,s*.061],[.606,.94,s*.035],
        [.582,.918,0],[.535,.923,-s*.018],[.524,.947,-s*.046],
        [.52,1.071,-s*.073]],.014,.006)
      pin(brass,.596,1.1,.084*s,.007)
    }
    braid(pale,[[.594,.993,-.064],[.609,.968,-.039],[.616,.966,0],
      [.609,.968,.039],[.594,.993,.064]],.006)
    return
  }
  if(site==='newcastle'){
    // Green stems, lighter leaf undersides and a split hazel clip.
    const n=lite?6:11
    for(let j=0;j<n;j++){
      const t=2*j/(n-1)-1,z=.022*t
      const y=.963+.023*sin(j*8)
      const x=.597+.008*cos(j*3)
      braid(0xaca344,[[x,1.172+.022*sin(j*3),z],[x,1.084,z*.64],[x,1.037,2*z]],.003)
      braid([0x647234,0x879545,0x495f29][j%3],[[x,1.069,z,.13],
        [x+.008,1.025,2.8*z],[x+.01,y+.026,3.6*z,.7],[x+.008,y,4.2*z,.02]],.015,.004)
    }
    for(const s of pair){
      braid(oak,[[.567,1.119,.065*s],[.61,1.126,.033*s],
        [.617,1.092,.01*s],[.615,1.061,.023*s,.48]],.01,.006)
    }
    bar(flax,[.622,1.086,-.037],[.622,1.084,.037],.005,.009)
    return
  }
  if(site==='pennard'){
    // Torn wadding, straw exposed under the raised lip and a pair
    // of mismatched stitches where the padding was drawn together.
    braid(0xab875b,[[.566,1.123,0],[.587,1.133,0],[.593,1.078,0],
      [.587,1.007,.012],[.59,.958,.01,.89]],.101,.01)
    for(let i=-2;i<=2;i++){
      const z=.035*i
      braid(i%2?0xb69568:0x99744f,[[.592,1.119,z],[.601,1.093,z],
        [.591,1.059,z],[.599,.99,z+.011],[.591,.961,z+.01]],.019,.008)
    }
    braid(0x573e27,[[.603,1.031,-.078,.07],[.603,1.042,.011],[.602,1.056,.079,.12]],.016,.004)
    const count=lite?5:14
    for(let i=0;i<count;i++){
      const z=-.057+.112*i/count
      braid(i%2?0xe5bf6d:0xb19144,[[.603,1.043,z],[.616,1.027+.019*sin(2*i),z+.01],
        [.618,.992+.031*cos(3*i),z+.028,.15]],.003)
    }
    for(const s of pair){
      const z=s*.047
      braid(s===1?red:pale,[[.592,1.068,z-.008],[.616,1.056,z],
        [.613,1.019,z+.009],[.593,1.012,z+.01]],.005,.005)
    }
    return
  }
  if(site==='swansea'){
    // Paired halves of a split tally. Matching cut spacing is visible
    // even though one piece has slipped lower on its tie.
    for(const s of pair){
      const z=s*.031,y=1.065+s*.034
      bar(s===1?flax:0xc89761,[.596,y-.091,z],[.596,y+.102,z],.021,.048)
      for(const d of [-.067,-.049,-.018,.016,.034]){
        const width=s*.021
        bar(0x6e462b,[.607,y+d,z+width],[.607,y+d+.006,z-.006*s],.004,.007)
      }
      pin(iron,.609,y+.071,z,.007)
      braid(cordovan,[[.572,1.122,z+.023*s],[.602,1.117,z+.024*s],
        [.615,y+.071,z],[.605,y+.055,z+.006*s,.17]],.006,.005,hide)
    }
  }
}
