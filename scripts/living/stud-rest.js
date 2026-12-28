// Absolute time lets the host pause or revisit any point in a glance.
// Periods differ between actions and between animals. The ears prick
// before the muzzle turns and the long tail hair follows the dock.
const {sin,cos,abs,imul}=Math
function ease(x){return x<=0?0:x>=1?1:x*x*(3-2*x)}
function pulse(t,start,rise,hold,fall){
  t-=start
  return ease(t/rise)*(1-ease((t-rise-hold)/fall))
}
function blink(t){return pulse(t,0,.066,.028,.113)}

export function resting({body,neck,poll,eyes,ears,tail,tip,nostrils,jaw},mode,seed,side){
  // A separate stream leaves the coat, equipment, gait and rider alone.
  let state=imul(seed^0x513871,1664525)>>>0
  const next=()=>((state=(imul(state,1664525)+1013904223)>>>0)/4294967296)
  const mounted=mode==='mount',hitched=mode==='cart'||mode==='carriage'
  const grazing=mode==='graze'
  const reach=grazing?.235:mounted?.54:hitched?.68:1
  const lead=side||(next()>.5?1:-1)
  const pace=.88+.23*next(),phase=next()*19
  const scan=15.2+next()*5.6,glance=next()*scan
  const air=1.39+.41*next(),pause=next()*5
  const twitch=4.19+next()*3.4,flick=5.27+next()*4.9
  const startle=next()*7,fly=next()*9
  const eyesOpen=3.3+2.33*next(),watch=next()*4.8
  const habit=next(),settle=next()*14
  const restingPitch=grazing?1.651:(next()-.4)*.078

  return (seconds,idle)=>{
    if(!idle){
      // A full stride takes over the head and tail. Reset only the extra
      // joints so jumping from a paused close-up still replays exactly.
      jaw.rotation.x=jaw.position.x=poll.rotation.z=0
      for(let j=0;j<2;j++){
        ears[j].rotation.z=0
        nostrils[j].scale.setScalar(1)
      }
      return
    }
    const t=seconds*pace+phase
    const shift=(t+glance)%scan
    const prick=pulse(shift,.7,.22,1.41,.69)
    const attend=pulse(shift,1.06,.73,.91+.91*habit,1.34)
    const other=pulse(shift,8.13,1.06,.68,1.12)
    const seek=lead*(attend-.69*other)
    const nose=pulse(shift,4.87,.63,.38,.93)
    const nod=pulse(shift,5.38,.29,.18,.49)
    const snort=pulse(shift,5.46,.143,.14,.4)+.68*pulse(shift,6.16,.127,.07,.29)
    const breath=sin(air*t+.33*sin(.61*t)+pause)
    const exhale=.46+.5*breath
    const chewing=(t+settle)%(grazing?6.3:13.6)
    const mouth=pulse(chewing,.42,.53,grazing?3.67:1.09,1.18)
    const chew=.5+.5*sin(5.89*t+.63*cos(4.37*t))
    jaw.rotation.x=idle*(.015*mouth*chew+.0043*snort)
    jaw.position.x=idle*.0023*mouth*sin(5.89*t-.9)
    const blinkTime=(t+watch)%(3*eyesOpen)
    const shut=blink(blinkTime)+blink(blinkTime-.88*eyesOpen)+
      blink(blinkTime-1.76*eyesOpen)+blink(blinkTime-1.76*eyesOpen-.367)
    const swat=(t+fly)%(2*flick)
    const brush=pulse(swat,.09,.32,.42,.68)*sin(5.98*swat-.34)-
      .83*pulse(swat,flick,.31,.31,.66)*sin(5.64*(swat-flick))
    const after=pulse(swat,.248,.32,.49,.74)*sin(5.98*swat-1.38)-
      .83*pulse(swat,flick+.18,.33,.35,.66)*sin(5.64*(swat-flick)-1.24)
    const freedom=hitched?.53:1
    const movement=idle*reach
    if(!mounted){
      const lean=sin(.413*t+settle)*(.46+.51*ease(.5+.5*sin(.81*t)))
      const weight=idle*(hitched?.51:1)
      body.position.x+=weight*(.016*lean+.008*seek-body.position.x)
      body.rotation.z+=weight*(-.014*lean-.008*seek-.005*sin(t*.82))
      body.scale.x+=idle*.004*breath
    }
    // A bridled animal has less room to lower or turn its head. The
    // whole bit remains on the poll rig, including while chewing.
    neck.rotation.x+=idle*(restingPitch+.019*breath+reach*(.171*nose-.081*attend+.086*other)-neck.rotation.x)
    neck.rotation.y+=idle*(reach*(.233*seek+.044*sin(.67*t+settle))-neck.rotation.y)
    poll.rotation.x+=idle*((grazing?-1.266:0)+.023*sin(1.41*t)+reach*(.092*nod+.041*prick-.076*nose)-poll.rotation.x)
    poll.rotation.y+=idle*(reach*(.13*seek+.035*sin(.91*t+phase))-poll.rotation.y)
    poll.rotation.z=movement*(.041*seek-.024*sin(.7*t))
    for(let j=0;j<2;j++){
      const sign=j?1:-1
      const same=sign===lead
      const q=(t+startle+(same?0:2.47))%twitch
      const dart=pulse(q,.12,.103,.136,.258)+.71*pulse(q,.72,.147,.03,.23)
      const listen=same?prick:pulse(shift,.96,.24,.73,.68)
      const ear=ears[j]
      const back=.31+.09*sin(.775*t+sign*1.44)-.24*listen-.16*other
      ear.rotation.x+=idle*(-back-.27*dart-ear.rotation.x)
      ear.rotation.y+=idle*(sign*(1.21*back+.63*dart-.11*listen)+.3*seek-ear.rotation.y)
      ear.rotation.z=idle*sign*(-.22*back-.12*dart+.027*sin(.91*t+sign))
      const eye=eyes[j]
      eye.scale.y+=idle*(1-.972*shut-eye.scale.y)
      const dilation=idle*(.069*exhale+.185*snort+.018*sign*seek)
      nostrils[j].scale.set(1+.48*dilation,1+.51*dilation,1+dilation)
    }
    tail.rotation.z+=idle*(freedom*lead*(.39*brush+.036*sin(.97*t))-tail.rotation.z)
    tip.rotation.z+=idle*(freedom*lead*(.45*after+.057*sin(.97*t-.53))-tip.rotation.z)
    tail.rotation.x+=idle*(.025+.063*freedom*abs(brush)-tail.rotation.x)
  }
}
