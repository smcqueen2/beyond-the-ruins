import {benchHeight} from './wagon-seat.mjs'

const {PI,sin,cos,abs,exp,sqrt}=Math
const sides=[-1,1],oak=0x69412a,wear=0xa17648
const bell=x=>exp(-x*x)
export function cabin(m,b,{z,dir},party,front,rear,arch){
  const {plank,cord,grid,vertex,lite}=m
  const [roof,lining,skirt,trim,count,tie,form]=party
  const cloth=tie==='tied'?roof:skirt
  const piping=tie==='tied'?skirt:trim
  const Z=d=>z+d*dir

  // Plausible joinery for both benches. The shorter cushion on the
  // baggage end supports the existing goods exactly at their base.
  const far=dir>0?front-.351:rear+.351
  for(const centre of [z,far]){
    for(const s of sides){
      const x=.447*s
      plank(b,oak,[x,.827,centre],[x,1.094,centre],.081,.353)
    }
    plank(b,oak,[-.578,1.124,centre],[.578,1.124,centre],.425,.086)
  }
  plank(b,lining,[-.575,1.198,far],[.575,1.198,far],.411,.062)
  // Front welt, flattened contact plane, rear fold. Preserve the heel
  // space under the seat and the two places for tied parcels beside it.
  const section=[[.199,-.066],[.219,-.036],[.212,-.011],[.19,0],
    [.12,0],[0,0],[-.12,0],[-.19,0],[-.214,-.025],[-.205,-.065]]
  grid(section.length-1,lite?14:26,(i,t,u)=>{
    const [d,h]=section[i],x=(u-.5)*1.16
    const wave=sin(32*x+4*t)+.56*sin(69*x-t)
    const shadow=bell(d/.195)*(.712*bell(x/.211)+.63*bell((abs(x)-.45)/.105))
    const light=(.85+.044*wave-shadow)*(h<-.05?.55:1)
    vertex(x,benchHeight+h+(h?.0017*wave:0),Z(d),i===1?piping:cloth,light,.285,u*5,t*2,b)
  },dir<0,false)
  const back=Z(-.287)
  for(const s of sides){
    const x=.487*s
    plank(b,oak,[x,.827,back],[x,1.53,back],.073,.066)
    if(!lite)for(const y of [1.38,1.463])m.oval(b,piping,x,y,back+.033*dir,.013,.013,.005,-1.3,0,6)
  }
  plank(b,oak,[-.574,1.42,back],[.574,1.42,back],.053,.175)
  plank(b,wear,[-.578,1.503,back],[.578,1.503,back],.059,.013)
  if(!lite){
    for(let i=0;i<39;i++){
      const x=(i-19)*.028
      grid(1,1,(_,t,u)=>vertex(x+.017*u,1.178+.004*t+.003*u,Z(.215+.002*t),piping,.88,.2,u,t,b),dir<0,false)
    }
    for(const side of sides){
      const x=.504*side
      plank(b,oak,[x,.833,z],[x,1.108,Z(.172)],.054,.075)
      for(let i=0;i<11;i++){
        const q=Z(.52+.082*i)
        const a=(i%3)*.011
        // Splintered paint at hand height on the two sill caps.
        grid(1,1,(_,t,u)=>vertex(side*(.574+a+t*.009),1.3796,q+u*(.06+.051*sin(i*5)),
          u?oak:wear,.83,2,u,t,b),side===dir,false)
      }
    }
  }

  // Each tied-back end panel hangs from the curved bow, opening behind
  // the guest. Its two faces reverse at the hem so the colour outside
  // belongs to the canopy, and inside to the passenger's upholstery.
  for(const s of sides){
    function fold(t,u){
      const spread=(count===5?.493:.235+.059*(count-3))+.089*sin(PI*t)
      const cross=spread+(.644-spread)*u
      const phase=PI*(6*u+.21*t+.12*sin(4*t))
      const d=-.384+.027*cos(phase)+.01*sin(PI*t)
      const curve=sqrt(1-(cross/.671)**2)
      const crest=1.873+.481*curve+arch(Z(d))*(1-curve)
      return [s*cross,1.373+t*(crest-1.376),Z(d),cos(phase)]
    }
    const rows=lite?4:7,cols=lite?6:12
    for(const outer of [false,true])grid(rows,cols,(_,t,u)=>{
      const [x,y,p,w]=fold(t,u)
      const gain=(outer?.76:.59)+.138*w-.16*t**4
      vertex(x,y,p,outer?roof:cloth,gain,.28,u*1.46,t*3,b)
    },(s!==dir)!==outer,false)
    const edge=d=>Array.from({length:rows+1},(_,i)=>fold(i/rows,d).slice(0,3))
    cord(b,piping,edge(0),.011,.011,.19,4)
    if(lite)continue
    // Strap laid over the ridge. Hide the join of the two faces at the
    // opening and echo the fitted coachwork in the woven repeats.
    function braid(t,u,h,dye,gain){
      const f=t*rows,i=Math.min(rows-1,Math.floor(f))
      const a=fold(i/rows,0),b0=fold((i+1)/rows,0)
      const along=n=>a[n]+(b0[n]-a[n])*(f-i)
      vertex(along(0)+u*.053*s,along(1),along(2)+dir*h,dye,gain,.28,u,t*6,b)
    }
    grid(rows,5,(_,t,u)=>{
      const rim=u===0||u===1
      braid(t,u,.010,rim?piping:lining,rim?.89:.53)
    },s!==dir,false)
    for(let i=0;i<rows;i++){
      // Keep each device on the same face as its supporting strap.
      for(const t of [.236,.728]){
        const shape=form==='round'?.58:form==='diamond'?.64:.31
        grid(2,1,(j,v,u)=>{
          const width=j===1?shape:form==='bar'?.31:form==='round'?.31:.032
          braid((i+t+.302*(v-.5))/rows,.5+width*(u-.5),.012,piping,.91)
        },s!==dir,false)
      }
    }
  }
}
