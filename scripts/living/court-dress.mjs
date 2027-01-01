// Invented cuts and stones for the two speakers at court. No family arms.
// The waist, sleeves, long back and shirt remain in the tailor's skinned draw.
const {sin,cos,PI,max,min,floor}=Math
const chest=1,brass=0xc0924b,silver=0xb4b4aa,pearl=0xe0d8ba

// Front drop, side bias, gathering, binding, pin angle, stone and fastener.
// The pin is on the cloth, so an asymmetric fall also moves the fastening.
const cuts={
  candleston:[.024,-.047,5,0x482634,-.56,0x794435,'stud'],
  cilgerran:[.066,.008,7,0x274054,0,0x4b6e6d,'pair'],
  coity:[.012,.053,6,0x772e22,.52,0x704032,'braid'],
  dinefwr:[.068,0,8,0x782d26,0,0x80342c,'drop'],
  kidwelly:[.031,-.026,7,0x541f38,-.38,0x642b45,'pair'],
  laugharne:[.022,.046,5,0x214334,.47,0x1a5149,'stud'],
  ogmore:[.053,-.038,6,0x62232b,-.35,0x256561,'braid'],
  raglan:[.038,.002,8,0x4b183a,0,0x1e4646,'chain'],
  swansea:[.011,-.058,6,0x613524,-.57,0x7c391f,'braid']
}
export function courtCut(look){
  if(!look.rich||look.armour||look.mounted||look.seat||look.road)return
  const id=look.partner?.portrait
  if(!Object.hasOwn(cuts,id))return
  // The two speakers at Coity and Dinefwr share a household, not a cut.
  if(!look.lady&&(id==='coity'||id==='dinefwr'))
    return id==='coity'?[.057,-.012,7,0x5e3824,0,0x344857,'chain']:
      [.019,.043,5,0x632923,.58,0x384d49,'stud']
  return cuts[id]
}

// Heights at the sternum, outside of the shoulder and nape. The higher
// side opening clears the gesturing sleeve. Folds gather under the pin.
const rings=[
  [.302,.361,.202,.303,.178],[.314,.373,.222,.3,.177],
  [.332,.391,.252,.293,.173],[.362,.409,.291,.284,.165],
  [.397,.427,.344,.265,.15],[.423,.443,.39,.229,.134],
  [.447,.456,.431,.168,.111],[.461,.466,.457,.122,.096],
  [.47,.469,.469,.079,.074]
]
const tau=2*PI,fullness=[0,0,.002,.006,.011,.014,.0065,.003,0]

// Only riders and court speakers use this pair of joints after the hem.
// A signed weight picks the side. Panel seams at 0 and pi have zero pull,
// so any one triangle uses at most the chest and one moving shoulder.
export function shoulderPanel(x,y,z,light,pull){
  return [x,y,z,light,pull<0?10:11,Math.abs(pull)]
}

export function courtMantle({strip,wide,close},look,cut){
  const [drop,bias,pleats,edging,angle,stone,clasp]=cut
  const metal=clasp==='stud'||clasp==='pair'?silver:brass
  const phase=look.cut*PI
  const n=wide,turn=tau/n
  function point(i,j){
    const a=i*turn,s=sin(a),c=cos(a),t=1-j/8
    const [front,side,back,width,depth]=rings[j]
    const forward=max(0,c),behind=max(0,-c)
    const pull=(a-angle)*pleats
    const fold=sin(pull+.57*t+.35*sin(3*a+phase))+.43*cos(2*pull-phase-.75*t)
    const crease=sin(pull+1.7*t)+.41*cos(3*a-phase)
    const r=(.0034+.005*t)*t*fold
    const drape=forward**4*(bias*s-drop*forward**4)
    // The wider sleeve cap rises with the arm. Keep fullness over the
    // shoulder and a little room in front for the coin-bearing hand.
    const sleeve=look.lady?0:s*s
    const cap=sleeve*fullness[j]
    const y=side+cap+(front-side)*forward**2+(back-side)*behind**2+
      (drape+.0047*crease-.013*behind*s)*t*t
    const x=(width*(1+.43*t*(look.broad-1))+r)*s
    const z=(depth+.042*t*s*s+r+.009*t*forward**2)*c-.012*s*s*t+
      .079*t*t*sleeve*forward
    const value=.89+.135*fold*(.39+.61*t)-.12*(1-t)**5-.095*(j===1)
    // The lower wool follows the sleeve most closely over the shoulder.
    // Ease the pull towards the pin and sew the last ring to the neck.
    const pullWeight=s*(1-.42*c*c)*[.81,.89,.96,1,1,1,.69,.23,0][j]
    if(!close){
      // Fourteen samples around the shoulders cannot resolve the fine
      // pleats. Let two broad folds fan out below the pin instead. The
      // facing shares the same cut, and the neckline stays sewn shut.
      const u=(Math.atan2(s,c)-angle)/(.81+.39*t)
      const fall=max(0,(4-j)/4)*forward**3
      const pleat=-cos(5.8*u+.34*t)+.31*sin(3*u+phase)
      const contact=Math.exp(-8*u*u-1.1*(j-4)**2)
      const tone=.94+.16*t*pleat-.25*contact-.17*(1-t)**4
      return [x,y+.008*fall*pleat,z+.007*fall*pleat,value*tone,pullWeight]
    }
    return [x,y,z,value,pullWeight]
  }
  const band=(colour,start,count)=>strip(chest,colour,0,n,count,(a,j,u,i)=>shoulderPanel(...point(i,start+j)))
  // Contiguous bands replace two superimposed skins. No coincident faces.
  band(edging,0,2)
  band(look.trim,1,8)
  if(close){
    // Thin raised piping, broken into bright and dark twists.
    strip(chest,metal,3,n,2,(a,j,u,i)=>{
      const p=point(i,1),q=point(i,j?2:0)
      const f=j?.126:.166
      return shoulderPanel(p[0]+f*(q[0]-p[0])+.0011*sin(a),p[1]+f*(q[1]-p[1]),
        p[2]+f*(q[2]-p[2])+.0011*cos(a),.71+.18*cos(2*a)+.11*sin(15*a),p[4]+f*(q[4]-p[4]))
    })
  }

  // Interpolate the two rendered panel triangles. The fastenings follow
  // actual creases even on the 14-column compact cut.
  function on(a,row){
    const i=floor(a/turn),u=a/turn-i,j=floor(row),v=row-j
    const p=point(i,j),q=u>v?point(i+1,j):point(i,j+1),r=point(i+1,j+1)
    return [0,1,2,4].map(k=>p[k]*(1-max(u,v))+q[k]*Math.abs(u-v)+r[k]*min(u,v))
  }
  function mount(a,row,size,gem){
    const p=on(a,row)
    const yaw=a*.65,tilt=.425
    const ring=(dye,material,steps,profile)=>strip(chest,dye,material,steps,profile.length,(b,j)=>{
      const [radius,h,light]=profile[j]
      const x=size*radius*sin(b),y=size*radius*cos(b)
      const z=size*h*cos(tilt)-y*sin(tilt)
      return shoulderPanel(p[0]+x*cos(yaw)+z*sin(yaw),p[1]+y*cos(tilt)+size*h*sin(tilt),
        p[2]+z*cos(yaw)-x*sin(yaw),light,p[3])
    })
    if(!close){
      // Keep the coloured stone visible in the smaller fastening.
      // Sink the foot beneath the bezel so both meet when seen edge-on.
      ring(metal,3,6,[[1,-.2,.49],[1,.27,.96],[.7,.49,1.23],[0,.42,.46]])
      ring(gem,3,6,[[.65,.41,.65],[.54,.65,1.29],[0,.76,1.05]])
      return
    }
    const large=size>.017
    ring(metal,3,large?18:10,[[.86,-.3,.4],[1,.18,.76],[.9,.35,1.15],[.61,.34,.59],[.56,.46,1]])
    ring(gem,gem===pearl?1:3,large?12:8,[[.58,.37,.57],[.56,.55,.89],[.32,.7,1.05],[0,.74,.85]])
  }
  const pin=clasp==='drop'?3.6:4
  mount(angle,pin,clasp==='chain'?.027:.024,stone)
  if(!close||clasp==='stud')return
  const targets=clasp==='chain'?[-.72,.72]:clasp==='pair'?[.61]:
    clasp==='drop'?[0]:[angle<0?.55:-.55]
  for(const end of targets){
    const pendant=clasp==='drop',row=pendant?1.7:4.45
    const sag=clasp==='braid'?1.12:clasp==='chain'?1.51:pendant?0:1.77
    mount(end,row,pendant?.015:.011,pearl)
    // A cord follows the panel instead of crossing through the folds.
    // Use one continuous strip with a tapered section at each end.
    const steps=pendant?8:24
    strip(chest,metal,3,6,steps+1,(b,j)=>{
      const f=j/steps,a=angle+(end-angle)*f
      const p=on(a,pin+(row-pin)*f-sag*sin(PI*f))
      const rad=(clasp==='braid'?.0038:.0027)*(j%2?.76:1)
      const offset=rad*sin(b)
      return shoulderPanel(p[0]+(pendant?offset:0),p[1]+(pendant?0:offset)+.002,
        p[2]+.0046+rad*cos(b),j%2?.83:1.06,p[3])
    })
  }
}
