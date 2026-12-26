// Normalised face controls. Only the authoring step knows the source rig.
const cues={
 guard:[.12,4.9,.38], lookout:[2.14,4.65,.46], archer:[.88,5.3,.31],
 bowman:[3.73,5.05,.4], sentry:[2.88,4.28,.36],
 partner:[1.67,5.37,.17], drill:[.46,4.53,.12], walker:[1.42,4.1,.24],
 shepherd:[2.53,5.4,.34], carrier:[.73,4.7,.19]
}
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)

export function expression(face,id,focus){
 const channels=face.morphTargetDictionary,weights=face.morphTargetInfluences
 if(!channels||!weights)return ()=>{}
 const [offset,period,width]=cues[id]
 const soldier=!['carrier','walker','shepherd'].includes(id)
 const set=(name,value)=>{if(name in channels)weights[channels[name]]=Math.min(1,Math.max(0,value))}
 return (t,dip=0,turn=0,alert=0,watch)=>{
  if(watch){
   const {yaw,down,blink,focus,lift}=watch,open=1-blink
   set('Blink',blink)
   set('Left',yaw*open)
   set('Right',-yaw*open)
   set('Down',down*open)
   set('Up',-down*open)
   set('Focus',focus*open)
   set('Lift',lift)
   set('Smile',0)
   return
  }
  // Fixed scene time permits pausing, scrubbing and swapping a distant actor.
  const clock=t+offset
  const phase=clock%(period*2)
  const pulse=x=>ease(x/.073)*(1-ease((x-.092)/.121))
  const blink=Math.max(pulse(phase-period*.61),pulse(phase-period*1.72))
  const open=1-blink
  const target=focus?.(phase,period,width,clock,alert,ease)
  const look=target?.look??width*Math.tanh(4*Math.sin(clock*1.19))+.07*Math.sin(clock*3.53)
  const carrying=id==='carrier'
  // Eyes lead the wrist and settle on the fruit before the head turns.
  const fruit=t%14,pass=t%25.4
  const inspect=carrying?ease((fruit-5.12)/.65)*(1-ease((fruit-6.49)/.61)):0
  // The eyes find the customer before the load moves out from the hip.
  // The shepherd's clock includes the five-second approach offset.
  const hold=(fruit+4)%14
  const offer=carrying?ease((hold-1.31)/.28)*(1-ease((hold-4.75)/.46)):0
  const pet=id==='shepherd'?ease((t%25-8.24)/.66)*(1-ease((t%25-10.39)/.59)):0
  const greet=id==='walker'?ease((pass-18.01)/.68)*(1-ease((pass-20.16)/.84)):0
  const yaw=look*(carrying?.48:1)*(1-alert)*(1-inspect-offer-pet)-.28*turn+.3*alert-.29*inspect-.32*offer-.19*pet
  const down=carrying?.36+.41*dip-.49*inspect-.38*offer:id==='shepherd'?.29+.16*Math.sin(.63*t)+.19*pet:target?.down??.12*Math.sin(.92*clock)
  set('Blink',blink)
  set('Left',yaw*open)
  set('Right',-yaw*open)
  set('Down',down*open)
  set('Up',-down*open)
  set('Focus',open*(carrying?.08+.23*dip+.34*inspect:soldier?.22+.1*Math.sin(clock*.93)+.33*alert:.06))
  set('Lift',.14*ease(Math.sin(clock*.89))*(1-dip)+.42*alert+.23*greet+.16*inspect+.27*offer+.13*pet)
  set('Smile',(id==='walker'?.18:.08)*(1-dip)*ease(.5+.5*Math.sin(clock*.77))+.36*greet+.17*inspect+.48*offer+.43*pet)
 }
}
