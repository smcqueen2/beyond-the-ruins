// Five fictional travellers, with the action timed from the moment the
// visitor enters the coach. All dimensions are relative to the cushion.
const travellers={
  chepstow:['letter','carrier','plaits',.94,0x653622,0,'facing',1.22,-.246,.046],
  denbigh:['scroll','walker','felt',.963,0x42291d,0,'lace',1.45,.313,-.045],
  kidwelly:['greeting','carrier','mantle',.978,0x42291d,0,'kerchief',3.44,.035,.065],
  laugharne:['apple','shepherd','turned',1.043,0x68503e,3,'strap',3.17,.129,.043],
  raglan:['guest','watchman','band',1.013,0x492f21,2,'facing',9.11,.14,-.048]
}
// The person alongside the wagon hears the visitor at the same time,
// even on a seek straight into the second part of the exchange.
export function arrivalBeat(site,time){
  return (time+travellers[site][7])%15.6
}
export function passenger(look,seat,trim){
  const site=seat?.site??'raglan'
  const [kind,source,hat,broad,hair,beard,cut,phase,bearing,sway]=travellers[site]
  const lady=source==='carrier',rich=lady||kind==='guest'
  Object.assign(look,{source,lady,rich,broad,hair,beard,hat,size:1,
    seat:{site,kind,cut,phase,bearing,sway},grips:[kind==='letter',kind==='scroll'],
    felt:kind==='scroll'?0x60302e:kind==='apple'?0x365444:0x5f253d,
    trim:kind==='scroll'?0x714432:kind==='apple'?0x414730:trim??0xb8914c})
}

const {sin,cos,PI}=Math
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const pulse=(t,a,b,c,d)=>ease((t-a)/(b-a))-ease((t-c)/(d-c))

// Rise from the lap, settle on the object or person, acknowledge the
// arrival, then look out past the curtain. Eyes lead the head turn.
export function travelling(look,time,t,breath){
  const {kind,site,bearing,sway}=look.seat
  const p=arrivalBeat(site,time)
  const examine=offset=>pulse(p+offset,2.34,3.46,5.43,6.38)
  // Catch the host’s eye before turning over the sealed letter.
  const present=offset=>kind==='letter'?pulse(p+offset,.07,1,1.52,2.5):0
  const gate=offset=>present(offset)+pulse(p+offset,8.29,9.39,11.86,13.27)
  const show=pulse(p,.66,1.82,4.52,6.39),study=examine(0),glance=examine(.18)
  const greet=pulse(p,9.18,10.09,11.88,12.82)
  const nod=pulse(p,6.81,7.18,7.29,7.78)+.71*pulse(p,11.12,11.52,11.61,12.02)
  const flutter=sin(5.3*t),wave=sin(1.74*t)
  const resting=.215+.00065*breath
  let left=[-.115,resting,.29,.018,.5,-1.18]
  let right=[.115,resting,.306,.025,-.55,1.24]
  // Three visitors face the back of the vehicle. For the other two
  // the same open side of the coach is on their right.
  const outward={letter:-1.14,scroll:-1.14,greeting:-1.21,apple:.79,guest:.85}[kind]
  let interest=-.32,depression=.55,warmth=.05,attitude=.04
  if(kind==='letter'){
    // The fingers close around the bound fold. The wax lies on the
    // outer face, clear of the little finger as she tilts the letter.
    left=[-.124+.037*show,.332+.172*show+.007*wave,.284+.083*show,
      -.173-.35*show,.8+.064*study-.39*present(0),.141-.26*study]
    right=[.149+.035*greet,resting+.122*greet,.288+.042*greet,.04-.27*greet,-.51,1.2-2.12*greet]
    interest=-.057
    warmth=.19
  }else if(kind==='scroll'){
    right=[.11-.039*show,.322+.103*show+.009*breath,.319+.062*show,
      -.113-.126*show,-.36,.617+.339*show]
    left=[-.137-.057*greet,resting+.179*greet,.31+.076*greet,
      .02-.28*greet,.47-.19*greet,-1.19+2.29*greet]
    interest=.093
    attitude=.103
  }else if(kind==='greeting'){
    const salute=show+.54*greet
    left=[-.132-.157*salute+.041*flutter*show,resting+.423*salute,
      .293+.014*show+.024*wave*salute,-1.31*salute,
      .474-.81*salute+.14*flutter*show,-1.21+.07*show]
    right=[.135-.012*study,resting-.006+.004*study,.3-.009*study,.06,-.51-.058*study,1.19]
    interest=outward
    depression=.239
    warmth=.33
    attitude=-.027
  }else if(kind==='apple'){
    right=[.113-.046*show,.281+.209*show+.009*wave,.316+.066*show,
      .034-.22*show,-.52+.173*show,-PI/2+.16*study*wave]
    interest=.164
    depression=.498
    warmth=.15
    attitude=.07
  }else{
    right=[.112+.113*show,resting+.198*show,.296+.12*show,
      .026-.34*show,-.56+.4*show,1.24-2.28*show]
    left=[-.123+.054*greet,resting+.078*greet,.303-.031*greet,.019,.56+.48*greet,-1.27]
    interest=.58
    depression=.046
    warmth=.23
    attitude=-.035
  }
  const yaw=bearing+.058*sin(.76*t)+(interest-bearing)*study+(outward-bearing)*gate(0)
  const listen=gate(0)+(kind==='greeting'?study:0)
  const turn=(.852+.117*listen)*yaw+.012*breath
  const pitch=.061+depression*study+.226*gate(0)+(outward<0?.085:.032)*listen
  const dip=.78*pitch+.106*nod+.026*wave
  const twist=.26*turn+.041*sin(.66*t)
  const lean=attitude+.018*breath+.047*study+.045*nod
  const roll=sway*(1-.73*greet)+.026*cos(.86*t)-.023*study+.019*nod
  const blink=t%9.38
  const gaze={
    yaw:(yaw+(interest-bearing)*(glance-study)+(outward-bearing)*(gate(.19)-gate(0))-turn)/.36,
    down:(pitch+depression*(glance-study)-dip+.073*nod)/.36,
    blink:pulse(blink,1.19,1.26,1.285,1.41)+pulse(blink,6.36,6.44,6.46,6.62),
    focus:.073+.182*glance,lift:.082+.237*show+.138*greet,
    smile:.038+warmth*(show+greet)+.065*nod,
    speak:pulse(p,9.08,9.4,10.1,10.28)*(.36+.211*sin(19*p)+.131*sin(31*p))
  }
  return {turn,dip,lean,twist,roll,left,right,gaze}
}
