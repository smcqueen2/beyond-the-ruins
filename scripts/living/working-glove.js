// The guard's spear rises along hand Y. The smith holds both tools along
// hand Z, so the knuckles turn across the wrist. Work in millimetres,
// with the same wrist centre as the arm solver and the props left fixed.
const {PI,sin,cos,min,max}=Math

export function workingGlove(strip,look,hand,s,grip,compact){
  const smith=look.role==='smith',tongs=smith&&s<0
  const hide=smith?0x67402a:0x533224
  const rows=smith?
    [[-89,13,19,24],[-72,16,31,34],[-62,18,31,35],[-56,25,18,32],
     [-40,32,14,29],[-29,32,14,27],[-11,32,14,26],[12,32,14,24],
     [26,31,13,21],[36,31,10,16],[39,31,0,0]]:
    grip?
    [[-89,13,19,24],[-72,13,31,35],[-62,13,32,36],[-56,13,28,34],
     [-43,14,28,37],[-30,18,26,40],[-20,25,20,42],[-10,31,15,42],
     [2,33,15,40],[11,32,13,35],[20,29,0,0]]:
    [[-89,13,19,24],[-72,13,31,35],[-62,13,32,36],[-56,13,28,34],
     [-43,10,26,37],[-32,8,26,40],[-19,7,24,42],[-7,6,21,42],
     [5,4,17,39],[13,4,11,35],[18,3,0,0]]
  strip(hand,hide,2,compact?8:14,rows.length,(a,j)=>{
    const [z,x,w,h]=rows[j],back=cos(a),side=s*sin(a)
    const crease=sin(5*a+.83*j)*.7+.3*cos(9*a-.6*j)
    const ridge=j===2?1.27:j===3?.54:j<2?.72:.94
    const fold=sin(j*PI/10)*crease
    const light=ridge+.1*back+.09*fold-.14*max(0,-back)
    // The tong reins flare towards the wrist. Leave the same outer
    // knuckle height, taking the difference out of the pad underneath.
    const tuck=tongs&&j>=4?max(0,-back)*max(0,21*(237-z)/347-10):0
    return [s*(x+(w+fold)*back+tuck)*.001,(h+1.6*fold)*side*.001,z*.001,light]
  })

  // The finger rows turn around the shaft. For the tongs, follow the
  // two rails as they converge towards the pin and bridge their gap.
  // On the empty hand the little finger bends further than the index.
  for(let i=0;i<4;i++){
    const base=[-30,-10,10,30][i],width=[9.6,10.8,11,10.5][i]
    const reach=[64,79,85,76][i],last=compact?6:11
    strip(hand,hide,2,compact?5:9,last+1,(a,j)=>{
      const f=j/last,tip=j===last
      const joint=cos(5*PI*f+.3*i)
      const r=width*(tip?0:j===last-1?.82:1+.068*joint)
      const edge=-s*sin(a),back=-cos(a)
      const crease=(edge>0?i<3:i>0)?edge*edge:0
      const light=.94+.14*back+.096*joint-.29*crease-.13*tip
      const y=base+edge*r+(grip?-1.7:(i-1.75)*3.2)*f*f
      if(!grip){
        const bend=(1.39-.27*i)*f
        const z=reach*f-6*(1-f)
        const x=5-.33*z*bend+1.4*joint
        return [s*(x+r*back*cos(bend))*.001,y*.001,(z+r*back*sin(bend))*.001,light]
      }
      const b=-.45+(3.72+.15*min(i,2))*f
      const radius=tongs?8.6:smith?18.4:18.9
      const spread=tongs?21*(237-y)/347:0
      const d=radius+width-.35+r*back
      const x=s*(d*cos(b)+spread*max(-1,min(1,5*cos(b))))
      const z=d*sin(b)
      return smith?[x*.001,-z*.001,y*.001,light]:[x*.001,y*.001,z*.001,light]
    })
  }

  // The thumb starts in the heel of the palm. Its pad crosses the
  // curled index, or parts from the first finger as the guard gestures.
  const thumb=smith?
    [[36,15,-31,15],[34,19,-18,17],[30,24,-5,17],[24,27,7,17],
     [15,30,19,16],[5,33,27,15],[-6,33,30,14],[-17,31,30,13],
     [-25,25,27,12],[-30,20,24,10],[-33,18,22,1]]:
    grip?
    [[9,11,-59,17],[2,16,-47,19],[-6,23,-39,19],[-16,29,-31,17],
     [-25,33,-23,16],[-32,35,-13,15],[-34,36,-3,14],[-33,34,9,13],
     [-30,30,20,12],[-25,26,27,10],[-22,24,30,1]]:
    [[7,11,-59,17],[3,17,-49,19],[-7,24,-40,19],[-17,31,-32,17],
     [-25,36,-25,15],[-32,40,-17,14],[-38,43,-9,13],[-43,45,1,12],
     [-47,46,9,11],[-48,46,16,9],[-48,45,19,1]]
  strip(hand,hide,2,compact?6:10,compact?6:11,(a,j)=>{
    if(compact)j*=2
    const [x,y,z,r]=thumb[j],p=thumb[max(0,j-1)],q=thumb[min(10,j+1)]
    const b=Math.atan2(q[0]-p[0],q[2]-p[2])
    return [s*(x+r*cos(a)*cos(b))*.001,(y+s*r*sin(a))*.001,
      (z-r*cos(a)*sin(b))*.001,.93+.1*s*sin(a)-(j===4||j===8?.18:0)]
  })
}
