import {linenCover} from './linen.mjs'

// The two palms share a lift and wrist pitch. Fit all the goods into
// the porter's existing skinned costume, with the tray level in the yard.
const {sin,cos,PI,sign,abs,pow}=Math
const left=5,c=cos(.31),s=sin(.31)
const point=(x,y,z,light=1)=>[.226+x,c*y-s*z,s*y+c*z,light]
const corner=a=>sign(a)*pow(abs(a),.34)

// Coity links the roots in this basket to the carter's plait and the
// gardener's stall. The mix and the weave are illustrative. The handles
// and floor use the same wrist frame as the other household errands.
function harvest(skin,line,close,floor){
  // Centre, radius, inclination, bearing, skin and optional crown.
  // The last onion lies across the shoulders of the four inner roots.
  const crop=[
    [-.128,-.004,.044,.32,-1.26,0xe5cf99,0x9e695e],
    [-.056,.054,.044,.43,-.49,0xb5692c],
    [.053,.053,.046,.25,.61,0xe2d29e,0x8c9652],
    [.128,.002,.042,.49,1.19,0xd58b37],
    [.053,-.052,.046,.42,1.56,0xebbe68],
    [-.055,-.052,.041,.29,-1.88,0x8d3736,0x762d36],
    [-.006,-.002,.048,1.57,1.26,0xd99441]
  ]
  if(close){
    // Flat split rods follow the curved floor. Their upper faces darken
    // beneath each bulb. Two bindings twist over and under the rim.
    for(let row=-5;row<=5;row++){
      skin(row%2?0xb08756:0x947049,7,4,10,(a,j,u,i)=>{
        const z=row*.019+(i<2?-.009:.009)
        const x=(j/4.5-1)*.179*Math.sqrt(1-(z/.111)**2)
        const warp=(j+row)%2?1:-1
        let light=.89+.13*warp
        for(const [cx,cz,r] of crop){
          const d=((cx-x)**2+(cz-z)**2)/(r*r)
          light*=1-.56*Math.max(0,1-d)
        }
        return [x,floor+.0007*warp+(i===1||i===2?.002:.0003),z,light]
      })
    }
    for(const side of [0,1]){
      skin(side?0xc38e53:0x996235,7,84,3,(a,j)=>{
        const twist=18*a+side*PI+(j-1)*1.19
        const d=(j===1?.0105:.009)*cos(twist)
        return [(.206+d)*sin(a),.067+.009*sin(twist),(.122+d)*cos(a),
          (j===1?1:.76)*(.94+.16*sin(twist))]
      })
    }
  }

  const bulb=[[-.92,0],[-.88,.39],[-.61,.825],[-.22,.99],[.17,.978],
    [.59,.796],[.91,.473],[1.14,.209],[1.37,.113]]
  const root=[[-.97,.038],[-.68,.173],[-.52,.51],[-.22,.88],[.05,1],
    [.39,.968],[.64,.82],[.787,.451],[.75,.06]]
  for(const [id,[x,z,r,tilt,bearing,dye,crown]] of crop.entries()){
    const s=sin(tilt),c=cos(tilt),dx=sin(bearing),dz=cos(bearing)
    const profile=crown?root:bulb
    const rows=close?[0,1,2,3,4,5,6,7,8]:crown?[0,2,3,4,5,7,8]:[0,2,4,5,6,7,8]
    const lower=rows.map(j=>c*profile[j][0]-s*profile[j][1])
    // Coarser facets lower the support points for the top onion.
    const centre=id===6?(close?.119:.11525):floor-r*Math.min(...lower)
    function local(h,u=0,v=0){
      const d=h*s+v*c
      return [x+dx*d+dz*u,centre+h*c-v*s,z+dz*d-dx*u]
    }
    // Keep the same ring at the colour break on a turnip's shoulder.
    // Fine ridges spiral up the onion skins towards the papery neck.
    function section(colour,rows){
      skin(colour,1,close?16:8,rows.length,(a,j)=>{
        const [h,w]=profile[rows[j]]
        const rib=cos((crown?3:6)*a+.64*h+id)
        const width=r*w*(.989+.025*rib+.018*sin(3*a+id))
        const p=local(r*h,width*sin(a),width*cos(a))
        return [...p,(.94+.115*rib+.07*sin(a+id))*Math.min(1.13,.52+8*(p[1]-floor))]
      })
    }
    section(dye,crown?rows.slice(0,rows.indexOf(4)+1):rows)
    if(crown){
      section(crown,rows.slice(rows.indexOf(4)))
      // Broad ribbed leaves, drooping away from a narrow, pale stalk.
      for(let k=0;k<(close?3:2);k++){
        const angle=k*2.39+id*.72,l=.055+.021*sin(k*3.82+id)
        const n=close?7:5
        skin([0x70813a,0x485d2a,0x7c9049][k],0,4,n,(a,j,u,i)=>{
          const t=j/(n-1),swell=sin(PI*t)
          const d=t*t*.052+.012*t
          const w=(.001+.016*swell*swell*(.87+.19*sin(j*3.8)))*sin(a)
          const h=.71*r+l*t-.022*t**3+.004*swell*cos(a)
          return [...local(h,d*cos(angle)-w*sin(angle),d*sin(angle)+w*cos(angle)),
            i===0?1.29:i===2?.61:.86+.22*t]
        })
      }
    }else{
      const neck=local(r*1.29)
      for(let j=0;j<(close?3:1);j++){
        line(j===1?0xc89243:0x95642e,7,neck,local(r*(1.76+.13*cos(j+id)),
          .007*sin(4*j+id),.007*cos(4*j+id)),.004,.0007,4)
      }
      if(close&&id===6){
        // A papery strip curls away from the shoulder. Only the onion
        // on its side exposes the dry roots at the opposite end.
        const curl=[[.84,.53,.1],[.74,.71,.13],[.54,.88,.18],[.29,1.01,.22],
          [.1,1.15,.13],[.17,1.22,.08],[.32,1.19,.012]]
        skin(0xe8b161,7,6,curl.length,(a,j)=>{
          const [h,w,b]=curl[j],angle=2.26+.064*j+b*sin(a)
          const d=r*(w+.011*cos(a))
          return [...local(r*h+.003*sin(a),d*sin(angle),d*cos(angle)),.92+.12*cos(a)+.04*j]
        })
        for(let j=0;j<7;j++){
          const a=j*2.4+id
          line(0x876039,7,local(-r*.89,.006*sin(a),.006*cos(a)),
            local(-r*(1.14+.09*cos(a)),.014*sin(a),.014*cos(a)),.0015,.0002,3)
        }
      }
    }
  }
}

export function burden({strip,rod,oval,close,medium,wide},look){
  const {kind,site}=look.duty
  const seed=look.seed,wood=[0xa8713d,0x925c30,0x8a5729,0xac7641][seed%4]
  const band=look.trim
  const line=(ink,k,a,b,r,t=r,n=close?7:4,joint=left)=>rod(joint,ink,k,point(...a).slice(0,3),point(...b).slice(0,3),r,t,n)
  const dot=(ink,k,x,y,z,r,n=close?7:4)=>oval(left,ink,k,...point(x,y,z).slice(0,3),r,r,r,n)
  function skin(ink,k,n,rows,sample,joint=left){
    strip(joint,ink,k,n,rows,(a,j,u,i)=>point(...sample(a,j,u,i)))
  }

  // Shallow loops immediately below both thumbs. Keep the outer
  // profile in the palm even on the simplified distant hands.
  for(const side of [-1,1]){
    const a=[side*.179,.011,-.057],b=[side*.209,.01,-.029]
    const d=[side*.209,.01,.029],e=[side*.179,.011,.057]
    for(const [p,q] of [[a,b],[b,d],[d,e]])line(0x60341d,2,p,q,.015,.015,close?6:4)
  }
  if(kind==='cloth'){
    // Folded lengths with a pair of contrasting selvedges running
    // around each fold. Tiny differences between the folded corners.
    const shades=[0xbeaa84,look.coat,0xe7d7b8,0xf3e0bd]
    for(let i=0;i<4;i++){
      const h=i*.044-.024,x=(i-1)*.006,z=.014*cos(seed+i*4)
      const w=.204-.005*i,d=.124-i*.003
      function fold(a,j,pad=0){
        const b=j*PI/6
        const crease=(.0027*sin(11*a+i)+.0021*cos(5*a-i))*sin(b)
        const u=.96+.04*sin(b)+pad
        return [x+corner(sin(a))*w*u,h-.025*cos(b)+crease,z+corner(cos(a))*d*u,.77+.23*sin(b)+.04*cos(11*a)]
      }
      skin(shades[i],1,close?32:12,9,(a,j)=>{
        if(j===0||j===8)return [x,h+(j===0?-.024:.024),z,.98]
        return fold(a,j-1)
      })
      skin(i===1?band:look.coat,0,close?32:12,2,(a,j)=>fold(a,j*.46+2.4,.009))
    }
    // Taut tapes sit in the shallow indent between rounded folds.
    for(const dx of [-1,1]){
      const profile=[[.014,.14],[.125,.14],[.138,.127],[.138,.085],[.138,-.085],
        [.138,-.127],[.125,-.14],[.014,-.14],[-.04,-.14],[-.053,-.127],[-.053,.127],[-.04,.14]]
      skin(0x775037,2,profile.length,2,(a,j,u,i)=>{
        const [y,z]=profile[i]
        return [dx*(.11+.021*(dx<0?j:1-j)),y,z,1-.16*abs(z)]
      })
      if(close){
        line(0xa48046,3,[dx*.114,.139,-.04],[dx*.114,.139,-.013],.003)
        line(0xa48046,3,[dx*.127,.139,-.04],[dx*.127,.139,-.013],.003)
        for(const z of [-.04,-.013])line(0xd4ae68,3,[dx*.113,.139,z],[dx*.128,.139,z],.0027)
      }
    }
    return
  }

  const tray=kind==='tools'||kind==='fish'
  const n=close?wide:12,top=tray?.042:.072
  // Turn the willow around the lip and back down inside. The pale plait
  // crosses the darker rods at every other upright.
  // A shallow bed of rushes supports the goods above the outer base.
  const floor=kind==='cups'?.015:kind==='fruit'||kind==='roots'?.026:kind==='fish'?.023:.021
  const basket=[
    [0,0,-.048,.45],[.177,.099,-.048,.53],[.188,.106,-.04,.9],
    [.201,.119,.012,.81],[.208,.126,top-.013,.78],[.214,.13,top-.009,1.16],
    [.211,.128,top,1],[.199,.116,top,.87],[.195,.112,top-.008,.65],
    [.179,.099,floor,.49],[0,0,floor,.49]
  ]
  const shape=tray?corner:a=>a
  skin(wood,7,n,basket.length,(a,j,u,i)=>{
    const [w,d,y,t]=basket[j]
    const twist=tray?0:(i%2?1:-1)*(j%2?1:-1)
    return [w*shape(sin(a)),y+.0012*twist,d*shape(cos(a)),t*(1+twist*.145)]
  })
  if(close&&!tray){
    for(let row=0;row<5;row++)skin(row%2?0xd29d55:0xc18841,7,n,2,(a,j,u,i)=>{
      const warp=(i%2?1:-1)*(row%2?1:-1),r=.004*warp+.003
      return [(.192+row*.004+r)*sin(a),-.032+.019*row+.01*j,(.11+.003*row+r)*cos(a),.94+.17*warp]
    })
  }
  if(site==='coity'&&kind==='roots')return harvest(skin,line,close,floor)
  if(kind==='tools'){
    // Short cross-peen hammer with a wedged eye, chisel and drift.
    const metal=0x777877
    line(0xae743c,7,[-.17,.038,-.056],[.135,.054,.034],.021,.013)
    line(metal,6,[.096,.053,.101],[.151,.053,-.034],.031,.022,4)
    line(0xbac0c1,6,[.096,.053,.101],[.098,.053,.095],.032,.032,4)
    line(0x57402b,7,[-.172,.032,.068],[-.045,.032,.057],.022,.016)
    line(0xc29248,3,[-.059,.032,.058],[-.042,.032,.057],.019)
    line(metal,6,[-.043,.032,.058],[.065,.032,.046],.009,.016,4)
    line(0x979490,6,[-.022,.027,-.073],[.16,.028,-.07],.012,.005)
    if(close)for(const x of [-.16,.16])for(const z of [-.121,.121])dot(0x403f40,6,x,.024,z,.006)
  }else if(kind==='fish'){
    // Side by side on their flanks, with a split tail and dark back.
    for(let i=0;i<3;i++){
      const d=i%2?-1:1,z=(i-1)*.071,h=.042+(i%2)*.002
      const profile=[[-.153,.003],[-.111,.029],[-.072,.037],[.018,.033],[.082,.021],[.117,.007],[.132,0]]
      skin(i===1?0xa8c4bd:0xb7c2ce,6,close?14:7,profile.length,(a,j)=>{
        const [x,r]=profile[j]
        return [d*x,h+r*.62*sin(a),z+d*r*cos(a),.61-.46*cos(a)+.07*sin(a*3)]
      })
      for(const side of [-1,1])line(0x617068,2,[.11*d,h,z],[.169*d,h,z+.026*side],.012,.004,4)
      if(close){
        dot(0xd4c283,3,-.122*d,h+.012,z+.008,.007)
        dot(0x1d201e,2,-.122*d,h+.016,z+.008,.0045)
        line(0x866463,2,[-.102*d,h+.017,z-.017],[-.096*d,h+.018,z+.016],.002)
        line(0x7a8281,6,[-.074*d,h+.023,z],[-.022*d,h+.019,z-.021],.008,.001,4)
      }
    }
  }else if(kind==='cups'){
    if(close)for(let i=0;i<20;i++){
      const a=i*PI/10,x=.158*sin(a),z=.083*cos(a)
      line(0xc89d53,7,[x,.031,z],[x+.037*cos(a),.068+.006*sin(7*a),z-.024*sin(a)],.005,.002,4)
    }
    for(const side of [-1,1]){
      const x=.084*side,z=side*.009,glaze=side>0?0x58724a:0xa95b33
      const wall=[[.014,0],[.014,.043],[.03,.043],[.076,.063],[.114,.054],[.132,.057],
        [.14,.057],[.14,.049],[.127,.048],[.078,.053],[.034,.033],[.033,0]]
      skin(glaze,2,medium,wall.length,(a,j)=>{
        const [y,r]=wall[j]
        return [x+r*sin(a),y,z+r*cos(a),j>7?(j>=10?.12:.28):j>4?1.19:.87]
      })
      for(const y of [.117,.132])skin(0xe1c284,1,medium,2,(a,j)=>{
        const r=.0555+(y-.117)*.17
        return [x+r*sin(a),y+.004*j,z+r*cos(a)]
      })
      for(let i=0;i<6;i++){
        const at=k=>[x+side*(.049+.033*sin(k*PI/6)),.087+.034*cos(k*PI/6),z]
        line(glaze,2,at(i),at(i+1),.008)
      }
    }
  }else if(kind==='bread'){
    for(const [x,y,z,r] of [[-.102,.064,.008,.082],[.073,.065,.026,.087],[.002,.098,-.055,.063]]){
      const loaf=[[-.56,0,.54],[-.55,.81,.7],[-.31,.98,.9],[.09,1,.94],[.47,.77,1],[.64,.44,1.22],[.68,0,1.13]]
      skin(seed%2?0xc47c35:0xd99447,1,medium,loaf.length,(a,j)=>{
        const [h,w,t]=loaf[j]
        return [x+r*w*sin(a),y+r*(h+.021*sin(a*5)),z+r*w*cos(a),t+.134*sin(7*a+j)+.084*cos(5*a-2*j)]
      })
      if(close)for(const offset of [-.23,.23])for(let j=-2;j<2;j++){
        const cut=k=>[x+r*(offset+k*.059),y+r*(.686-.047*k*k),z+r*.28*k]
        const start=cut(j),end=cut(j+1)
        line(0x925323,1,start,end,.0058,.0053)
        start[1]+=.004
        end[1]+=.004
        line(0xf7c681,1,start,end,j===-2?.001:.0046,j===1?.001:.0046)
      }
    }
  }else{
    const roots=kind==='roots',pear=site==='chepstow'
    const colours=roots?[0xa14336,0xc9ae61,0xe1ce93]:[0xaa3220,0xd19e34,0x88903f]
    const items=[[-.126,.061,0],[-.052,.064,.052],[.041,.063,.058],[.122,.061,.004],
      [.058,.064,-.046],[-.054,.06,-.05],[0,.112,.005]]
    // The top apple keeps its palm-local coordinates when the pilgrim
    // lifts it. The stalk and leaf must travel with the same fruit.
    const offer=look.walking&&look.role==='porter'&&site==='kenfig'&&kind==='fruit'
    for(const [i,[x,y,z]] of items.entries()){
      const joint=offer&&i===6?16:left
      const green=pear&&i%2,ink=green?0x9a9c46:colours[(i+seed)%3]
      const r=.043+.003*cos(seed+i),angle=seed+i*2
      const m=close?7:5
      skin(ink,1,close?11:6,m+1,(a,j)=>{
        const b=PI*j/m,h=-cos(b),w=r*sin(b)*(1-(green?.32:roots?-.15:.021)*h)
        return [x+w*sin(a),y+r*(green?1.31:.97)*(h-(j===m?.22:0)),z+w*cos(a),.9+.14*h+.11*cos(a*3)]
      },joint)
      const h=y+r*(green?1.23:.86)
      if(close)line(0x684125,7,[x,h-.009,z],[x+.008*cos(angle),h+.018,z+.008*sin(angle)],.0028,.0021,4,joint)
      if(roots||close&&i%2===0)for(let l=0;l<(roots&&close?3:1);l++){
        const a=angle+l*2.1,u=cos(a),v=sin(a)
        skin(l===1?0x627939:0x465d29,0,6,3,(t,j)=>{
          const d=(roots?.024:.016)*j,w=(j===1?.015:.001)*sin(t)
          return [x+d*u-w*v,h+.012*j+.004*cos(t),z+d*v+w*u]
        },joint)
      }
    }
    if(pear&&kind==='fruit'&&look.walking&&look.role==='porter')linenCover(strip,point,close)
  }
}
