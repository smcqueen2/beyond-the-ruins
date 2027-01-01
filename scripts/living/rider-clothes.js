// Cut in the same joint frames as people-tailor.js. All fittings remain
// in the single skinned costume draw, including the moving cuff borders.
import {shoulderPanel} from './court-dress.mjs'

const {PI,sin,cos,sqrt,abs,min,max}=Math
const mail=0x77746e,leather=0x523324,brass=0xc5974e,iron=0x969899
const linen=0xd4bd93,body=1,skull=2

export function saddleSeat(strip,n,coat){
  // Rise towards the pommel and, more sharply, up the cantle. Let the
  // cloth settle a few mm into the leather rather than leave an air gap.
  const crest=[[-.207,.106],[-.18,.102],[-.138,.028],[-.074,.002],
    [0,0],[.082,.008],[.145,.045],[.178,.089],[.205,.104]]
  const rows=[[.768,.095,.11,-.022],[.791,.136,.149,-.02],
    [.825,.178,.165,-.01],[.898,.188,.167,0],[.956,.178,.139,0],[1.006,.158,.125,0]]
  strip(0,coat,0,n,rows.length,(a,j)=>{
    const [y,w,d,bias]=rows[j]
    const fold=.004*sin(8*a+.21*j)+.0017*cos(13*a)
    const z=bias+(d+fold)*cos(a)
    let i=1
    while(z>crest[i][0])i++
    const [start,h]=crest[i-1],[end,top]=crest[i]
    const height=.763+h+(top-h)*(z-start)/(end-start)
    return [(w+fold)*sin(a),max(y+.32*fold,height+.003*j),z,.86+fold*17]
  })
}

// A continuous lining, from the throat up behind the ears and over
// the head. The opening broadens at the jaw and curves over both brows.
export function ridingHood({strip,layers,oval,close,wide,medium},look){
  const {head,wool,binding}=look.rider
  const padded=head==='linen'||head==='hood'
  const cloth=head==='linen'?linen:head==='hood'?wool:mail
  const n=close?39:17
  const rows=[
    [-.039,.108,.106,.026],[-.012,.098,.103,.16],[.016,.086,.108,.6],
    [.053,.084,.114,.99],[.097,.088,.117,1.087],[.144,.091,.114,1.073],
    [.171,.09,.111,.91],[.186,.086,.108,.589],[.192,.087,.105,.21],
    [.196,.087,.105,0],[.216,.085,.101,0],[.236,.077,.095,0],
    [.251,.059,.074,0],[.266,.038,.047,0],[.272,0,0,0]
  ]
  const seam=(j,u,extra=0)=>{
    const [y,w,d,gap]=rows[j],a=gap+(2*PI-2*gap)*u
    const folds=.0016*sin(a*13+.4*j)+.0011*cos(9*a-.6*j)
    const r=extra+folds
    return [(w+r)*sin(a),y+.52*folds,(d+r)*cos(a)+.006,
      .92+.08*cos(9*a)+.1*sin(a*5+.04*j)]
  }
  strip(skull,cloth,padded?1:5,n,rows.length,(a,j,u)=>seam(j,u),true)
  for(const sign of [-1,1]){
    const start=sign<0?1:0
    strip(skull,head==='linen'?0xa48a66:padded?binding:0x413731,padded?1:2,3,10,
      (a,j,u)=>seam(j,start+sign*u*.012,.0018),true)
    if(padded&&close)for(let i=0;i<4;i++)strip(skull,head==='linen'?0xb49b71:wool,1,3,14,(a,j,u)=>{
      const p=seam(j,start+sign*(.05+.096*i+.007*u),.0019)
      p[3]*=1.22
      return p
    },true)
    if(close)oval(skull,brass,3,sign*.08,.062,.064,.005,.006,.004,6)
  }
  if(padded||head==='mail'){
    if(head==='mail'){
      layers(skull,binding,1,[[.19,.095,.115,.005],[.202,.095,.114,.005],[.205,.089,.112,.005]],.001)
      oval(skull,brass,3,.06,.197,.095,.007,.008,.006)
    }
    return
  }

  // Close, open-faced steel caps. One has a high tapered crown, another
  // a shallow raised comb along the fore-and-aft centre line.
  const pointed=head==='cone',rib=head==='ridge'
  const steel=pointed?0x8b8981:rib?0x81848a:iron
  const crown=[[.178,.098,.12],[.183,.103,.124],[.194,.101,.122],[.219,.097,.117],
    [.245,.089,.108],[.267,.068,.084],[.283,.039,.051],[.29,0,0]]
  const cap=(a,j,extra=0)=>{
    const [y,w,d]=crown[j],u=j/7,c=cos(a)
    // Sweep up over the brow, then down behind the ears. Carry the
    // leaning profile into the band, comb and fasteners as one sheet.
    const sweep=(.012*max(0,c)**2-.022*max(0,-c))*(1-u)
    const taper=pointed?1-.165*u:1
    const spine=rib?.004*abs(c)**18*sin(PI*u):0
    return [(w*taper+extra)*sin(a),y+(pointed?.054*u*u:0)+sweep+spine*u,
      (d*taper+extra+spine)*c+.005-.009*u,.97+.04*cos(a*11)-.26*(j===0)]
  }
  strip(skull,steel,6,wide,8,(a,j)=>cap(a,j))
  strip(skull,0x534d44,6,wide,2,(a,j)=>cap(a,j,.002))
  strip(skull,rib?brass:leather,rib?3:2,wide,2,(a,j)=>cap(a,j+1,.0018))
  if(pointed)oval(skull,iron,6,0,.342,-.004,.009,.01,.009)
  if(rib)for(const front of [0,PI])strip(skull,0xb49b71,3,5,7,(a,j,u)=>{
    const p=cap(front,j+1,.001)
    p[0]=.02*(u-.5)
    p[1]+=.009*sin(u*PI)*j/6
    p[2]+=.008*cos(front)*sin(u*PI)*(1-j/6)
    return p
  },true)
  if(close)for(let i=0;i<13;i++){
    const a=2*PI*(i+.5)/13,p=cap(a,1,.002),q=cap(a,2,.002)
    oval(skull,rib?0x474640:brass,3,(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2,
      .0034,.0036,.0034,6)
  }
}

function baldric({strip,oval,close},seam){
  // Leather fitted to the actual chest rings, tucked into the belt.
  const cut=(u,j,extra)=>{
    const a=.73-.133*j+.217*(u-.5)
    const p=seam(a,j+2)
    p[0]+=sin(a)*extra
    p[2]+=cos(a)*extra
    return p
  }
  strip(body,leather,2,7,11,(a,j,u)=>cut(u,j,.006),true)
  if(close)for(const edge of [.063,.92])strip(body,0xa6784e,2,2,11,(a,j,u)=>cut(edge+.039*u,j,.007),true)
  for(const j of [3,6]){
    const [x,y,z]=cut(.5,j,.008)
    oval(body,brass,3,x,y,z,.007,.007,.005,6)
  }
}

export function riderShoulders(kit,look,seam){
  const {strip,wide,medium,close,oval}=kit
  const {cut,wool,binding,patrol}=look.rider
  const narrow=cut==='collar'||cut==='strap',colour=cut==='mantle'?wool:mail
  if(cut==='strap')baldric(kit,seam)
  const rows=[[.288,.296,.173],[.298,.294,.17],[.328,.284,.164],
    [.38,.271,.147],[.403,.253,.142],[.44,.178,.111],[.464,.113,.097],[.473,.081,.077]]
  const collar=(a,j,r=0)=>{
    const [y,w,d]=rows[j],s=sin(a),c=cos(a),drop=1-j/7
    // Shape the weight below the pin. The shoulder heads keep the
    // original clearance for the rein and greeting poses.
    const cloth=cut==='mantle',low=max(0,1-j/3)
    const fold=sin(8*a-.36*j)+.39*sin(14*a+.1*j)
    const gather=cos(5*a+(cloth?2.75:-.27)+.63*s-.31*drop)
    const loose=(cloth?.014:.008)*drop*(fold*(1-.64*low)-.63*low*gather)
    const hem=narrow?.071+.027*s*s:cut==='mantle'?-.021-.042*s:.022*s*s
    const widths=narrow?.061*drop:0
    // The off-centre mantle drops lower on one arm. Ease that panel
    // over the head of the sleeve, leaving the neck and binding fixed.
    const rise=cloth?(.022+.017*s)*s*s*sin(PI*j/7):0
    const tuck=narrow?0:low
    const weight=(cloth?.021:.014)*c*c+.009*gather
    // Keep the pin, chain and collar on the chest while lifting the
    // outer cloth and binding with the arm that gathers the reins.
    const pull=s*max(0,1-2*c*c)*min(1,drop*2.6)
    return shoulderPanel((w-widths+loose+r+.4*rise-.017*tuck)*s,
      y+hem*drop+.01*fold*drop+.014*s*s+rise-weight*tuck,
      (d+(narrow?-.021*drop:0)+.036*s*s+loose+r-.013*tuck)*c-.007*s*s,
      .88+.14*fold-.144*gather*drop-.217*(1-drop)**4-.094*(j===1),pull)
  }
  strip(body,colour,cut==='mantle'?0:5,wide,8,(a,j)=>collar(a,j))
  strip(body,cut==='mail'?leather:binding,cut==='mail'?2:1,wide,2,(a,j)=>collar(a,j,.002))
  if(!narrow){
    const a=cut==='mantle'?-.55:.054
    const [x,y,z]=collar(a,3,.005)
    oval(body,brass,3,x,y,z,.022,.022,.009,medium)
    if(close)oval(body,wool,4,x,y,z+.009,.012,.013,.004,8)
    if(cut==='chain')for(const side of [-1,1]){
      const pin=collar(side*.78,3,.014)
      oval(body,brass,3,pin[0],pin[1],pin[2],.013,.013,.009,8)
      strip(body,brass,3,6,close?25:10,(b,j)=>{
        const f=j/(close?24:9),p=collar(a+(side*.78-a)*f,3,.015)
        return [p[0],p[1]-.035*sin(PI*f)+.003*sin(b),p[2]+.025*sin(PI*f)+.003*cos(b),1+.21*cos(j*PI)]
      })
    }
  }
  if(narrow||cut==='mail'&&patrol)return
  // Keep the centre over the saddle roll, with more length in the side
  // folds. Anchor the top edge to the body and let the hem bone trail it.
  const n=close?12:6
  const bind=kit.sheet?.('cape',wide,n)
  const back=(u,f,extra=0)=>{
    bind?.(u,f)
    const t=(u-.5)*2,edge=abs(t)
    const pleat=sin(24*u+2*f)+.36*sin(46*u-.4*f)
    const fall=sin(PI*f),pull=cos(13*u-.69*f+.67*t*t)
    const length=patrol?.325:cut==='mantle'?.41:.395
    const drag=.058*edge*edge+.016*sin(7*u)*edge
    const y=1.406-(length+drag)*f+.011*f*pleat
    const z=-.101-.099*sin(f*1.52)-.061*f*f+.049*t*t-.014*pleat-extra
    // Mix torso and hem in the rig's rest frame with a fixed shoulder
    // seam. The upper binding tucks under the rear of the collar.
    // Settle the middle against the back. Keep both the upper seam and
    // the hem over the saddle roll in their original positions.
    return [(.168+.104*sqrt(f)-.017*fall)*t,y-.013*fall*pull,
      z+fall*(.014+.012*pull),.82+.19*pleat-.14*fall*pull,9,f]
  }
  strip(0,wool,0,wide,n,(a,j,u)=>back(u,1-j/(n-1)),true)
  strip(0,binding,1,wide,2,(a,j,u)=>back(u,1-.032*j,.002),true)
}

export function gloveEdge(strip,hand,band,rider,compact){
  const n=compact?7:16
  const {binding,wool,id}=rider
  strip(hand,wool,2,n,3,(a,j)=>{
    const p=band(a,2,1.85+.35*sin(PI*j/2))
    p[2]+=.006*j-.003
    return p
  })
  for(const edge of compact?[0]:[0,1])strip(hand,binding,1,n,2,(a,j)=>{
    const p=band(a,2,2.4)
    p[2]+=.01*edge+.002*j-.003
    return p
  })
  if(!compact){
    const count=id==='denbigh'?16:9
    for(let i=0;i<count;i++)strip(hand,binding,1,3,2,(a,j,u)=>{
      const p=band(2*PI*(i+.5*u+.16*j)/count,2,2.5)
      p[2]+=.001+.004*j
      return p
    },true)
  }
}
