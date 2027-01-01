// In the coach the knees stay bent and the soles stay planted. Cut the
// hose around that pose and bear the dress against the cushion and legs.
// The folds, shoes and props use the same skinned draw as the sleeves.
const {PI,sin,cos,max,min,sqrt}=Math
const fixed=0,chest=1,left=5,right=8,brass=0xc59644

export function seatedHose(strip,n,x,z,hose){
  const knee=x*.94
  // Height, centre depth, width, thickness, angle from vertical.
  const rows=[
    [-.271,z,.039,.045,0],[-.218,z,.043,.047,0],
    [-.166,z*.82+.057,.051,.055,.04],[-.11,z*.61+.126,.058,.067,.09],
    [-.066,z*.45+.184,.056,.062,.06],[-.02,.35,.053,.058,0],
    [.024,.361,.058,.066,.16],[.062,.365,.062,.063,.56],
    [.085,.352,.066,.061,1.06],[.087,.301,.07,.066,1.5],
    [.089,.216,.075,.066,PI/2],[.087,.147,.081,.074,PI/2],
    [.088,.043,.085,.08,PI/2],[.088,-.04,.077,.074,PI/2]
  ]
  strip(fixed,hose,0,n,rows.length,(a,j)=>{
    const [y,v,w,d,b]=rows[j]
    const crease=.0019*sin(7*a+.4*j)
    const along=(d+crease)*cos(a)
    const centre=x+(knee-x)*min(1,j/7)
    return [centre+(w+crease)*sin(a),y+along*sin(b),v+along*cos(b),.75+24*crease]
  })
}

export function lap({strip,wide,close,layers,oval,sheet},{lady,rich,coat,trim,cut,seat}){
  const end=lady?-.303:seat.kind==='guest'?-.232:seat.kind==='scroll'?-.16:-.131
  const broad=lady?0:.016
  // Front and back points of each cross section (y,z), half-width.
  // Over the thighs the upper surface follows both knees. Behind it
  // the cloth flattens against the bench, then wraps over its edge.
  const rows=[
    [.214,.125,.214,-.127,.166],[.195,.157,.133,-.153,.181],
    [.184,.201,.048,-.147,.19],[.179,.262,.005,-.11,.203],
    [.174,.326,.001,-.032,.209],[.159,.392,.001,.057,.211],
    [.134,.443,.001,.158,.208],[.091,.47,.001,.217,.208],
    [.048,.476,-.03,.246,.208],[.01,.47,-.069,.241,.212],
    [end*.51,.467,end*.51-.027,.238,.219],
    [end*.77,.476,end*.77-.014,.236,.231],
    [end+.027,lady?.51:.486,end+.026,.244,.239],
    [end,lady?.517:.485,end,.242,.242]
  ]
  // Every strip, including the narrow brass edging, stays on its
  // original fold when the coat moves. The belt below remains rigid.
  const bind=sheet?.('seated',wide,rows.length)
  function cloth(a,j,extra=0){
    const [y,z,back,base,width]=rows[j]
    const s=sin(a),c=cos(a),f=j/(rows.length-1)
    bind?.(a/(2*PI),f)
    const knee=Math.exp(-((j-5)**2)/6)
    const w=width+broad*min(1,j/3)
    const bias=close?sin(11*a+.8*f)+.45*sin(16*a-1.7*f)+.28*cos(21*a-.5*f):
      .83*sin(4*a-.51*f)+.29*cos(6*a+f)
    const side=max(0,-c)
    const r=(.002+.009*f)*bias+extra
    const spread=1.14-.14*s*s
    const fold=c*sqrt(1+s*s)
    const u=min(1,max(0,.5+.5*fold))
    const press=side*knee
    const dip=knee*max(0,c)*(.016*Math.exp(-39*s*s)+.006*s)
    const lift=r*(.5+.5*c)*knee-.009*f**3*cos(4*a)+.008*f**3*s
    const height=back+(y-back)*u-dip+lift
    return [(w+r)*s*spread,j>=3&&j<=7?max(-.0004,height):height,
      base+(z-base)*u+r*c,.79+.113*bias+.078*c-.18*press]
  }
  strip(fixed,coat,rich&&!lady?.08+.14*cut:-.1,wide,rows.length,(a,j)=>cloth(a,rows.length-1-j))
  strip(fixed,trim,0,wide,2,(a,j)=>cloth(a,rows.length-1-j,.0019))
  if(rich&&close)for(const i of [12,13]){
    strip(fixed,brass,3,wide,2,(a,j)=>{
      const p=cloth(a,i,.003)
      p[1]+=.003*j
      return p
    })
  }
  const belt=rich?0x533027:0x482d22
  layers(fixed,belt,2,[[.191,.178,.15],[.197,.182,.153],
    [.225,.179,.148],[.229,.15,.119]],.001,wide)
  oval(fixed,brass,3,0,.211,.154,.029,.016,.005)
  if(close)for(let j=-3;j<=3;j++){
    const a=j*.34
    if(j)oval(fixed,brass,3,.18*sin(a),.212,.151*cos(a),.004,.005,.004,6)
  }
}

// A pinned jewel and twin chains follow the actual upper garment,
// including the fuller front of the travelling women's gowns.
export function fastening({strip,oval,medium,close},look,seam){
  if(!look.rich||look.seat.kind==='greeting')return
  const guest=look.seat.kind==='guest'
  const stone=guest?0x267669:0x712128
  const row=guest?8:9
  const [x,y,z]=seam(0,row)
  oval(chest,brass,3,x,y,z+.005,.029,.031,.009,medium)
  oval(chest,stone,4,x,y,z+.014,.017,.021,.009,medium)
  if(!close)return
  for(let j=0;j<10;j++){
    const a=j*PI/5
    oval(chest,0xe7cca0,3,.022*sin(a),y+.025*cos(a),z+.012,.003,.003,.003,6)
  }
  for(const sign of [-1,1])for(const border of guest?[0,1]:[0]){
    strip(chest,brass,3,6,19,(a,j)=>{
      const t=j/18
      const v=row+(12-row)*t+.42*sin(PI*t)*border
      const i=Math.floor(v),f=v-i,b=sign*.96*t
      const u=seam(b,i),q=seam(b,i+1)
      const point=k=>u[k]+f*(q[k]-u[k])
      const r=j%2?.0027:.0038
      return [point(0)+r*cos(a)+.007*sin(b),point(1)-r*cos(a)*sign,
        point(2)+r*sin(a)+.008*cos(b),j%2?.74:1.12]
    })
  }
}

export function handLuggage({strip,rod,oval,medium,close},look){
  const paper=0xe2c99b,cord=0x8a3828
  if(look.seat.kind==='guest'&&close){
    strip(right,brass,3,12,4,(a,j)=>{
      const r=j===1||j===2?.011:.009
      return [.006+r*cos(a),-.01+r*sin(a),.009+j*.002]
    })
    oval(right,0x296d68,4,.017,-.01,.012,.003,.005,.004,7)
  }else if(look.seat.kind==='scroll'){
    // Roll the sheet tightly in the clerk's fist, opening out at each
    // end. Leave a shaded hollow inside and a double tie above the thumb.
    const roll=[[-.104,.021],[-.109,.023],[-.109,.027],[-.103,.027],
      [-.051,.023],[-.039,.017],[.037,.017],[.047,.024],[.084,.025],
      [.155,.03],[.16,.03],[.16,.024],[.152,.024],[.139,.018]]
    strip(right,paper,1,medium,roll.length,(a,j)=>{
      const [h,r]=roll[j]
      return [r*sin(a),h+.0015*cos(3*a),r*cos(a),j<2||j>10?.54:.91+.07*cos(a)]
    })
    for(const h of [.057,.066,-.073])rod(right,cord,0,[0,h,0],[0,h+.005,0],.026)
    if(close)for(const sign of [-1,1]){
      rod(right,cord,0,[0,.061,.025],[sign*.023,.033,.034],.0025)
      rod(right,cord,0,[sign*.023,.033,.034],[sign*.038,-.004,.051],.0025,.0015)
    }
  }else if(look.seat.kind==='letter'){
    // Folded parchment. The bound spine passes between the four
    // fingers and thumb. The wax and the folds stay outside the grip.
    rod(left,paper,1,[0,-.064,0],[0,.064,0],.011,.011,medium)
    const cover=[[0,0],[-.006,.011],[-.006,.168],[-.004,.172],
      [.004,.172],[.006,.168],[.006,.011],[0,0]]
    strip(left,paper,1,cover.length,5,(a,j,u,i)=>{
      const [x,z]=cover[i]
      return [x,-.061+.0305*j,z,j===0?.69:.9+.084*cos(3*j)]
    },true)
    for(const y of [-.061,.061])rod(left,paper,1,[0,y,0],[0,y,.168],.006,.005,6)
    const seal=[-.009,-.008,.099]
    if(close)for(const z of [.018,.166])rod(left,0xb99769,1,[-.007,.056,z],seal,.0016,.0014,5)
    for(const y of [-.045,.047])rod(left,cord,0,[-.008,y,.097],seal,.003)
    rod(left,0x952620,4,seal,[-.019,-.008,.099],.023,.021,medium)
    if(close)for(let j=0;j<6;j++){
      const a=PI*j/3
      oval(left,0xb13c2a,4,-.019,-.008+.011*cos(a),.099+.011*sin(a),.0019,.005,.004,6)
    }
  }
}
