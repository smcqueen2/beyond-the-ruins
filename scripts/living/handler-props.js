const {sin,cos,PI,max,min}=Math

// Lay the fingers flat against the widening cheek. The thumb opens
// sideways along the noseband rather than curling under the buckle.
export function strokingPalm(strip,braced){
  return (bone,dye,kind,n,rows,sample)=>strip(bone,dye,kind,n,rows,(...args)=>{
    const p=sample(...args)
    const flat=max(0,min(1,(p[2]+.055)/.058))
    if(p[1]>.024&&p[0]<-.013){
      p[1]-=.55*(p[0]+.013)
      p[0]+=.71*flat*(-.013-p[0])
    }
    if(!braced)p[0]+=flat*max(0,p[2])*.208
    return p
  })
}

// With the wrist turned up, spread the thumb and unroll the fingertips
// against the planted foot of the pot or the cloth under the loaf.
export function carryingPalm(strip,side){
  return (bone,dye,kind,n,rows,sample)=>strip(bone,dye,kind,n,rows,(...args)=>{
    const p=sample(...args),x=side*p[0]
    if(x<-.012){
      if(p[1]>.022)p[1]-=.72*(x+.012)
      p[0]=side*(-.012+.006*Math.tanh((x+.012)/.006))
    }
    return p
  })
}

function hasp({strip,rod,oval,close}){
  const iron=0x574d44,edge=0xb49e7f
  // The tongue has snapped at the staple. A worn rolled hinge and a
  // contrasting broken edge show which way the fitting went together.
  rod(8,iron,6,[0,-.089,0],[0,.051,0],.014,.016)
  strip(8,iron,6,8,5,(a,j)=>{
    const w=[.014,.032,.029,.027,.024][j]
    const y=[.025,.061,.094,.138,.158][j]
    return [sin(a)*w,y+.003*sin(2*a+j),cos(a)*.011,.99+.13*sin(3*a)]
  })
  for(const side of [-1,1]){
    const x=.021*side,tail=.197+side*.009
    rod(8,iron,6,[x,.127,0],[x,tail,0],.009,.008)
    rod(8,edge,6,[x,tail-.004,0],[x-.004,tail+.004,0],.008,.006)
    if(close)oval(8,edge,6,x*.58,.085,.009,.006,.007,.004)
  }
  rod(8,iron,6,[-.041,-.082,0],[.041,-.082,0],.018)
  rod(8,edge,6,[-.049,-.082,0],[.049,-.082,0],.008)
}

function jug({layers,strip,rod,close,medium}){
  const centre=-.17
  const clay=0x94462d,glaze=0x617059,slip=0xd49449
  const profile=[[-.123,0],[-.123,.058],[-.117,.066],[-.106,.065],[-.079,.094],
    [-.029,.114],[.011,.117],[.041,.105],[.07,.079],[.092,.052],[.131,.053],
    [.136,.062],[.145,.061],[.146,.053],[.134,.045],[.089,.044],[.063,.061],[.042,0]]
  layers(8,clay,4,profile.map(([y,w],j)=>[y,w,w,0,centre,j>=14?.29:j>=10?1.37:.83+.039*j]),.0009,medium)
  for(const [y,r,w] of [[.04,.107,.078],[.092,.054,.055],[.135,.063,.062]]){
    const height=y===.04?.034:y===.092?.036:.011
    strip(8,glaze,4,medium,4,(a,j)=>{
      const f=j/3,rad=r+(w-r)*f+.002*sin(PI*f)
      return [centre+rad*sin(a),y+height*f,rad*cos(a),.78+.12*j]
    })
  }
  if(close)strip(8,slip,4,72,2,(a,j)=>{
    const wave=.006*sin(9*a),r=.092-wave-.003*j
    return [centre+r*sin(a),.058+wave+.004*j,r*cos(a)]
  })
  // The middle of the handle passes through the right fist. The base
  // lies 19 mm above the open left palm's joint centre.
  const path=[[-.088,-.067],[-.042,-.08],[-.01,-.071],[0,-.047],[0,.044],
    [-.014,.076],[-.051,.098],[-.087,.105],[-.121,.097]]
  for(let j=1;j<path.length;j++)rod(8,clay,4,[...path[j-1],0],[...path[j],0],.016,.016,close?9:5)
}

function loaf({strip,close}){
  // A flat heel, broad shoulder, uneven crust and a folded linen sling.
  // The hand bone is banked, so local -X points up and +Y across.
  const n=close?38:14
  const profile=[[.018,0],[.018,.76],[.024,.921],[.041,.987],[.056,1],
    [.079,.889],[.096,.704],[.108,.417],[.114,0]]
  const at=(a,h,r,light)=>{
    const bend=.002*sin(3*a)+.0011*sin(9*a+10*h)
    return [-h-bend*r,.189*r*sin(a)-.089,.134*r*cos(a),light]
  }
  strip(8,0xae5c25,4,n,profile.length,(a,j)=>{
    const [h,r]=profile[j]
    return at(a,h,r,.61+.071*j+.097*sin(17*a)+.056*sin(j*9+a*5))
  })
  strip(8,0xd8c39c,1,n,5,(a,j)=>{
    const fold=.004*sin(4*a+.3*j)+.009*sin(3*a)+.007*cos(a+.8)
    const [h,r]=[[.015,.16],[.017,.85],[.033,1],[.047,1.029],[.051,1.018]][j]
    return at(a,h+fold*j/4,r,.92+.13*cos(8*a+j))
  })
  // Parallel cuts open through the flour-dusted crust. The last one
  // runs down the heel, where it is visible from the side of the load.
  for(const x of [-.66,-.23,.18,.63]){
    strip(8,0xe6b876,4,close?11:5,3,(a,j,u)=>{
      const v=2*u-1,s=Math.sqrt(1-x*x)*.831*v
      const w=x+.18*s+.061*(j-1)*sin(PI*u)
      const r=min(.996,Math.hypot(s,w))
      const h=.117-.026*r*r-.027*r**6+(j===1?.004:0)
      return [-h,w*.189-.089,s*.134,j===1?1.35:.91+.119*sin(7*v)]
    },true)
  }
  if(close)for(let k=0;k<3;k++)strip(8,0xd79d55,4,n,2,(a,j)=>
    at(a,.072+.008*k+.003*j+.001*sin(8*a),.942-.079*k-.021*j,.84+.215*sin(11*a+k)))
}

export function packWares(kit,look){
  if(look.role==='archer')return hasp(kit)
  if(look.handler.id==='pennard')return jug(kit)
  return loaf(kit)
}
