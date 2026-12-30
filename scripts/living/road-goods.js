// The two hands are solved against the same moving frame in people-road.js.
// Lengths are costume metres. Open hands support the goods at y=0 and the
// vertical grips run along Y. The free stylus alone follows the right hand.
const {sin,cos,PI,abs,sign,pow}=Math
const goods=10,hand=8,tau=2*PI
const flax=0xd5ae64,pale=0xf0d4a2,umber=0x704025,brass=0xc4994e,iron=0x585351
const corner=x=>sign(x)*pow(abs(x),.28)

// Rounded folds and small wooden boards share a bevel profile. Thin
// contrasting ends pick up the light even on the compact costume.
function kit({strip,layers,rod,oval,close,medium}){
  function bar(dye,kind,a,b,r,t=r,n=close?6:4){
    rod(goods,dye,kind,a,b,r,t,n)
  }
  function spot(dye,kind,x,y,z,w,h=w,d=w,n=close?8:5){
    oval(goods,dye,kind,x,y,z,w,h,d,n)
  }
  function fold(dye,kind,x,y,z,w,h,d,wrinkle=0){
    const steps=close?6:4
    strip(goods,dye,kind,close?28:12,steps+3,(a,j)=>{
      if(j===0||j===steps+2)return [x,y+(j===0?-h:h),z]
      const b=PI*(j-1)/steps,u=sin(b),k=.953+.047*u
      const wave=wrinkle*(sin(7*a+b*.62)+.55*cos(11*a))
      return [x+w*k*corner(sin(a)),y-h*corner(cos(b))+wave,z+d*k*corner(cos(a)),.8+.21*u+wave*18]
    })
  }
  // A closed tube swept along a line in the XY plane. Taper at the
  // ends or use the end loops to bury the join inside another part.
  function bend(dye,kind,points,r,d=r,n=close?9:5){
    strip(goods,dye,kind,n,points.length,(a,j)=>{
      const [x,y,z=0,f=1]=points[j],p=points[Math.max(j-1,0)],q=points[Math.min(j+1,points.length-1)]
      const b=Math.atan2(q[0]-p[0],q[1]-p[1])
      return [x+r*f*cos(b)*sin(a),y-r*f*sin(b)*sin(a),z+d*f*cos(a),.9+.11*cos(a)]
    })
  }
  return {strip,layers,close,medium,bar,spot,fold,bend}
}

function onions({strip,bar,close}){
  // Buttresses on the outer skin continue into the dried neck. The
  // low bulb sits directly above the supporting right palm.
  const bulbs=[[.047,.053,0,.055,0xd28e37],[-.053,.098,.018,.049,0xb46527],
    [.028,.159,-.023,.044,0xe1a84b]]
  for(const [x,y,z,r,dye] of bulbs){
    const rings=[[-.965,0,.51],[-.925,.37,.71],[-.6,.855,.84],[-.12,1,1],
      [.42,.889,1.12],[.87,.539,1.09],[1.1,.237,.96],[1.43,.155,.79]]
    strip(goods,dye,2,close?24:9,rings.length,(a,j)=>{
      const [v,h,f]=rings[j],rib=cos(8*a+.34*v),width=r*h*(.979+.025*rib)
      return [x+width*sin(a),y+r*v,z+width*cos(a),f*(.94+.09*rib)]
    })
    const neck=[x,y+r*1.4,z]
    bar(0xb28c45,1,neck,[-.03,.22,0],.009,.006)
    if(close){
      for(let k=0;k<6;k++){
        const a=k*2.4
        bar(0x895323,1,[x+.011*sin(a),y-r*.89,z+.011*cos(a)],
          [x+.024*sin(a),y-r*(1.07+.09*sin(a)),z+.018*cos(a)],.0019,.0003,4)
      }
      strip(goods,pale,1,5,3,(a,j,u)=>{
        const v=.37*u-.12,dx=[.206,.73,.92][j]
        return [x+dx*r+r*v,y+r*(1.09-.21*j+.047*sin(a)),z+r*(.068+.14*u),.8+.12*j]
      },true)
    }
  }
  // Three twisting stems, pinched where the hand closes, fanning out above.
  if(close){
    for(let k=0;k<3;k++){
      strip(goods,[0xa27a36,flax,0xe4c47a][k],1,5,25,(a,j)=>{
        const t=j/24
        const f=t*15+tau*k/3
        return [-.03+.008*sin(f)+.006*sin(a),.19+t*.153,.006*cos(f)+.006*cos(a),.88+.15*cos(f)]
      })
    }
  }else bar(flax,1,[-.03,.191,0],[-.03,.343,0],.014,.012)
  for(let i=-1;i<=1;i++)bar(i?flax:0x9a693b,1,[-.03,.337,0],[-.039+.035*i,.411-.017*i*i,.011*i],.006,.001)
  bar(umber,2,[-.03,.321,0],[-.03,.333,0],.016)
}

function pitcher({layers,strip,bend,close}){
  // The darker inside and an elliptical pouring lip read as a hollow
  // vessel from above. Tilt and handle travel come from the goods bone.
  const olive=0x85863a
  const profile=[[0,0,.42],[0,.054,.62],[.009,.058,.7],[.018,.054,.89],[.062,.082,.96],
    [.109,.088,1],[.146,.081,1.05],[.182,.061,.96],[.209,.048,.97],[.239,.05,1.05],
    [.247,.057,1.06],[.255,.056,1.17],[.257,.048,1.14],[.247,.044,.68],
    [.217,.041,.44],[.181,.053,.21],[.117,.073,.12],[.041,0,.046]]
  strip(goods,olive,2,close?30:12,profile.length,(a,j)=>{
    const [h,r,light]=profile[j],lip=Math.max(0,-sin(a))**12*Math.max(0,h-.216)
    return [r*sin(a)-.49*lip,h+.16*lip,r*cos(a),light*(1+.028*sin(11*a))]
  })
  for(const [y,r] of [[.173,.066],[.193,.0555],[.238,.0505]]){
    layers(goods,pale,1,[[y-.004,r+.0042],[y,r+.004],[y+.004,r+.0017]],0,close?28:10)
  }
  bend(olive,2,[[.062,.072],[.093,.062],[.117,.066],[.126,.08],[.126,.156],
    [.123,.182],[.105,.201],[.082,.21],[.043,.211]],.0125,.015,close?12:6)
  if(close){
    // Pulled ribs of cream slip, ending shy of the handle.
    for(let k=0;k<11;k++){
      const a=tau*k/11
      if(sin(a)>.9)continue
      strip(goods,flax,1,4,7,(b,j,t)=>{
        const v=a+.144*sin(PI*t)+.041*(b/PI-1),r=.088+.004*sin(PI*t)-.0018*t
        return [r*sin(v),.083+.052*t,r*cos(v)]
      },true)
    }
  }
}

function rolls({strip,bar,close}){
  for(const [x,y,z,dye,edge] of [[0,.066,0,0x326664,0xe1b86b],[.014,.183,-.009,0xcf944f,0x682c37]]){
    // Turn the cross section on its side. Keep the near layers open
    // enough to see the spiral of the cloth winding into the core.
    const n=close?24:10,r=y>.1?.055:.066
    const profile=[[-.201,.08,.23],[-.206,.96,.88],[-.193,1,1],[-.12,.96,.86],
      [0,1,1],[.12,.96,.85],[.189,1,1],[.203,.97,.91],[.201,.05,.38]]
    strip(goods,dye,0,n,profile.length,(a,j)=>{
      const [u,k,f]=profile[j]
      return [x+u,y-r*k*sin(a),z+r*k*cos(a),f*(.96+.047*cos(a*5))]
    })
    for(const s of [-1,1]){
      strip(goods,edge,1,n,2,(a,j)=>[x+s*(.156+.019*j),y-r*sin(a),z+r*cos(a)])
      strip(goods,0xd4af80,1,close?50:18,2,(a,j,t)=>{
        const v=t*tau*(close?2.57:1.6),h=.007+(r-.012)*t+.003*j
        return [x+s*.207,y-h*sin(v),z+h*cos(v)]
      },true)
    }
  }
  for(const s of [-1,1]){
    const path=[[0,0],[.011,.042],[.06,.071],[.117,.062],[.181,.051],[.22,.038],[.24,-.009],
      [.217,-.056],[.171,-.071],[.051,-.069],[.011,-.044],[0,0]]
    strip(goods,umber,2,path.length-1,2,(a,j,t,i)=>[.12*s+(j-.5)*.023,...path[i]])
    if(close)bar(brass,3,[s*.12-.014,.141,.063],[s*.12+.014,.141,.063],.003)
  }
}

function wrapper({strip,fold,bar,close}){
  fold(0x545452,0,0,.023,0,.193,.023,.106,.001)
  // A pile of irregular folded wool. The raised seam follows the
  // upper cloth and a split in the cover exposes one striped corner.
  const n=close?23:9
  for(let i=0;i<3;i++){
    const x=[-.005,.003,.006][i],y=.067+.035*i,d=.094-.003*i
    fold([0x6b2627,0xa33e32,0x912b28][i],0,x,y,.001,.171,.021,d,.0028)
    strip(goods,i===1?0xc57b49:0x581f1f,0,n,2,(a,j,t)=>
      [x+(t-.5)*.328,y+.004*sin(3*a+.7*i)+.004*j,d+.002])
  }
  for(const side of [-1,1]){
    const profile=side>0?[[.175,.009],[.192,.061],[.185,.13],[.174,.171],[.095,.177],[-.008,.182],[-.024,.199]]:
      [[-.176,.017],[-.197,.06],[-.195,.117],[-.184,.163],[-.153,.171],[-.105,.18],[-.091,.199]]
    function edge(a,t,j){
      const [x,y]=profile[j],lift=t*t*(j/profile.length)**2
      return [x+side*(.104*lift+.002*sin(3*a)),y+.028*lift+.003*cos(2*a+.28*j),.104*(2*t-1),.48+Math.min(.59,4.8*y)]
    }
    strip(goods,0x878278,0,n,profile.length,(a,j,t)=>edge(a,t,j),true)
    strip(goods,0xb7ac90,1,n,2,(a,j,t)=>{
      const [x,y,z]=edge(a,t,profile.length-1)
      return [x+side*.007*j,y+.001-.006*j,z]
    },true)
  }
  strip(goods,0x414648,0,n,2,(a,j,t)=>[(t-.5)*.366,.007+j*(.024+.005*sin(4*a)),.106+.001*cos(5*a)],true)
  // One cinched end holds the wrapper in place while the other hangs open.
  const profile=[[.004,.117],[.138,.116],[.186,.106],[.188,.072],[.183,-.086],
    [.156,-.115],[.024,-.116],[-.005,-.102],[-.004,.083],[.004,.117]]
  strip(goods,0x68412c,2,profile.length-1,2,(a,j,u,i)=>[.124+.023*j,...profile[i]])
  for(const x of [.121,.148])bar(brass,3,[x,.088,.119],[x,.122,.119],.0032)
  for(const y of [.088,.122])bar(brass,3,[.121,y,.119],[.148,y,.119],.0032)
}

function staple({bend,bar,close}){
  // A strap folded over the head of a beam and driven back into the
  // timber. Blued corners fade into a polished hammer mark at each bend.
  bend(iron,6,[[0,-.013,0,0],[0,.019,0,.96],[0,.148],[.004,.165],[.016,.173],
    [.112,.173],[.126,.166],[.132,.154],[.132,.041,0,.89],[.132,.01,0,0]],.014,.014,close?8:4)
  if(close){
    bar(0x939699,6,[.005,.172,.009],[.123,.172,.009],.005)
    bar(0x3d352f,6,[.132,.048,0],[.132,.023,0],.012,.007)
    bar(0xb5b3a8,6,[.126,.166,.008],[.132,.152,.008],.005,.004)
  }
}

function weight({layers,bend,spot,close,medium}){
  layers(goods,0x4c4740,6,[[0,0],[0,.052],[.008,.059],[.062,.047],[.084,.032],[.088,0]],0,medium)
  layers(goods,0x837053,3,[[.013,.059],[.021,.057],[.025,.054]],0,medium)
  bend(iron,6,[[-.022,.078],[-.022,.106],[-.014,.121],[0,.127],[.014,.121],[.022,.106],[.022,.078]],.0065)
  if(close){
    // A small inset plug and three indentations, no ownership stamp.
    spot(brass,3,0,.051,.05,.014,.013,.004)
    for(const x of [-1,0,1])spot(0x4b3929,6,x*.006,.052-.004*abs(x),.054,.0018)
  }
}

function chock({strip,bar,bend,close}){
  // End grain at the high end, with the lower bevel relieved for the
  // fingers. Duplicate the edges so flat cuts survive smooth shading.
  const profile=[[-.177,.002],[.153,.002],[.177,.015],[.177,.122],
    [.156,.143],[.027,.107],[-.091,.054],[-.177,.023]]
  const n=profile.length
  strip(goods,0xa16537,7,n*2,2,(a,j,u,i)=>{
    const [x,y]=profile[Math.floor((i+1)/2)%n]
    return [x,y,(j-.5)*.114,.73+.32*y/.143]
  })
  for(const s of [-1,1])strip(goods,0xa16537,7,n,2,(a,j,u,i)=>{
    const [x,y]=profile[i]
    return (s>0?!j:j)?[x,y,s*.057,.77+.28*y/.143]:[.032,.054,s*.057,1]
  })
  // A darkened edge where the iron tyre rides the grain.
  strip(goods,0x644129,7,4,2,(a,j,t,i)=>{
    const [x,y]=profile[i+4]
    return [x,y+.001,(j-.5)*.075]
  },true)
  for(const sign of [-1,1]){
    bar(0x4b3f30,6,[.122,.046,0],[.122,.046,.062*sign],.013)
    if(close){
      for(let i=0;i<4;i++)bar(i%2?0x825332:0xc48d5d,7,
        [-.17+.033*i,.012+.011*i,sign*.057],[.082-.014*i,.024+.018*i,sign*.057],.0011,.0002,4)
    }
  }
  bend(0xbb8d54,1,[[.176,.086],[.214,.095],[.244,.083],[.252,.06],[.242,.042],[.213,.031],[.176,.046]],.007)
}

function gloves({fold,strip,close,bar}){
  for(const s of [-1,1]){
    const x=s*.008,z=s*.011,y=s<0?.011:.034,dye=s<0?0x8a4f2e:0xb97a45
    fold(dye,2,x,y,z,.06,.011,.049,.0009)
    // Open flared cuff, stitched pale binding and separate soft fingers.
    const cuff=[[-.05,.046,.011,1],[-.107,.06,.014,.92],[-.129,.067,.013,.9],
      [-.132,.068,.014,1.08],[-.129,.064,.01,.38],[-.069,.043,0,.21]]
    strip(goods,dye,2,close?18:9,cuff.length,(a,j)=>{
      const [dx,w,h,f]=cuff[j]
      return [x+dx,y+h*sin(a),z+w*cos(a),f]
    })
    strip(goods,pale,1,close?18:9,2,(a,j)=>[x-.122+j*.009,y+.015*sin(a),z+.067*cos(a)])
    const lengths=[.062,.086,.095,.084]
    for(let k=0;k<4;k++){
      const tip=lengths[k],span=k-1.5
      strip(goods,dye,2,close?10:5,close?7:4,(a,j)=>{
        const t=j/(close?6:3),f=t===1?0:1-.14*t
        return [x+.05+tip*t,y+.009*f*sin(a)-.006*t*t,
          z+span*(.021+.008*t)+.011*f*cos(a),.94+.14*sin(a)]
      })
    }
    bar(dye,2,[x-.023,y,z+.037],[x+.051,y-.002,z+.078],.018,.009)
    if(close)for(let i=-1;i<2;i++){
      const u=z+.02*i
      bar(0xd69c5b,2,[x-.046,y+.0106,u],[x+.052,y+.011,u],.0012,.0005,4)
    }
  }
}

function tablet({fold,bar,strip,close}){
  // Two leaves, hinged to the left of the writing area. A dark bed of
  // wax ends at y=.018. Its near edge stays clear of the moving nib.
  for(const x of [-.136,.008]){
    // Step down from the raised edges of the wooden frame into wax.
    const frame=[[0,0,0],[0,.068,.077],[.021,.068,.077],[.022,.065,.075],[.022,.057,.064],[.016,.057,.064]]
    strip(goods,0x99592e,7,close?24:11,frame.length,(a,j)=>{
      const [h,w,d]=frame[j]
      return [x+corner(sin(a))*w,h,corner(cos(a))*d,.68+.33*(h/.022)]
    })
    fold(0x473221,2,x,.017,0,.058,.001,.065)
    if(close)for(let i=0;i<5;i++){
      const u=x+i*.016-.036
      bar(0x735d3f,1,[u,.018,.028],[u+.008,.018,.044],.0008,.0004,4)
    }
  }
  for(const z of [-.045,.045]){
    bar(umber,2,[-.077,.022,z],[-.052,.022,z],.0034)
    bar(umber,2,[-.064,.022,z],[-.064,0,z],.004)
  }
  const stylus=[[-.105,0],[-.086,.003],[-.064,.004],[.042,.005],[.059,.008],[.069,.009],[.07,0]]
  strip(hand,brass,3,close?10:6,stylus.length,(a,j)=>{
    const [h,r]=stylus[j]
    return [r*sin(a),h,r*cos(a)*(h>.05?.28:1)]
  })
}

function sprig({strip,bar,layers,close,medium}){
  layers(goods,0xe0d4b6,1,[[-.016,0],[-.008,.024],[.019,.021],[.043,.015],
    [.083,.014],[.105,.019],[.131,.011],[.133,0]],.0009,medium)
  for(const y of [.005,.114])bar(0x865633,1,[0,y,0],[0,y+.009,0],.021-y*.047)
  const stems=[[[0,.119,0],[0,.235,0]],[[0,.187,0],[-.071,.274,-.024]],
    [[0,.235,0],[.039,.326,.027]],[[.028,.302,.021],[.097,.34,.01]]]
  for(const [a,b] of stems)bar(0x694022,7,a,b,.006,.003)
  const leaves=[[-.034,.226,-.011,-.092,.027,.064],[.007,.249,.004,.1,.048,-.027],
    [-.071,.274,-.024,-.062,.081,.028],[-.071,.274,-.024,.007,.049,-.069],
    [.039,.326,.027,-.052,.083,.019],[.097,.34,.01,.064,.038,.031],
    [.012,.264,.009,.033,.025,.085]]
  for(const [j,[x,y,z,u,v,w]] of leaves.entries()){
    const length=Math.hypot(u,w)
    const point=(f,k)=>{
      const d=k*.024*sin(PI*f)
      return [x+f*u+w*d/length,y+f*v+.021*sin(PI*f)-abs(k)*.009*sin(PI*f),z+f*w-u*d/length,.94+.26*f-.21*abs(k)]
    }
    strip(goods,[0x4f6d22,0x6f8833,0x789937][j%3],1,3,close?10:5,(a,i,t,k)=>point(i/(close?9:4),k-1),true)
    if(close){
      const [a,b,c]=[0,.5,1].map(f=>point(f,0).slice(0,3))
      bar(0xb5bb60,1,a,b,.0018,.001,4)
      bar(0xb5bb60,1,b,c,.001,.0002,4)
    }
  }
}

function braid({strip,close,bar}){
  // Pinch the braid into the fists. Match the passenger's diamonds,
  // with a small free end of unequal length beyond each grip.
  function point(t,h,depth=0){
    const y=.05-.067*sin(PI*t),z=.006*sin(tau*t)
    const edge=Math.min(1,Math.min(t,1-t)*11)
    return [.304*(t-.5),y+h*(.049+.019*edge),z+depth+.006*h*sin(PI*t),.9+.11*sin(3*PI*t)]
  }
  const count=close?35:13
  for(const [lo,hi,col] of [[-1,1,0x822c42],[-.975,-.842,0xf0ba54],[.842,.975,0xf0ba54]]){
    strip(goods,col,0,count,lo===-1?4:2,(a,j,u)=>{
      const f=lo===-1?j/3:j
      const [x,y,z,l]=point(u,lo+(hi-lo)*f)
      return [x,y,z+(lo===-1?0:.0018),l]
    },true)
  }
  const n=close?5:3
  for(let i=0;i<n;i++){
    const t=(i+.5)/n*.78+.11
    const shape=[[-.34,0],[0,.46],[.34,0],[0,-.46],[-.34,0]]
    for(let k=0;k<4;k++){
      const p=([u,h])=>point(t+u*.78/n,h).slice(0,3)
      bar(0xf0c275,3,p(shape[k]),p(shape[k+1]),.0025,.0025,4)
    }
  }
  for(const s of [-1,1]){
    bar(0x802a3c,0,[s*.152,-.007,0],[s*.152,.101,0],.01)
    const len=s>0?.068:.121
    strip(goods,0x962d4c,0,close?9:5,4,(a,j,u)=>{
      const h=j/3
      return [s*(.152+.011*h+.043*h*u),.004-len*h,.032*h*sin(a+.55*h),.97+.11*sin(a)]
    },true)
  }
}

const wares={coity:onions,flint:pitcher,kenfig:rolls,ogmore:wrapper,rhuddlan:staple,
  skenfrith:weight,tenby:chock,chepstow:gloves,denbigh:tablet,laugharne:sprig,raglan:braid}

export function roadGoods(parts,look){
  wares[look.road.id]?.(kit(parts))
}
