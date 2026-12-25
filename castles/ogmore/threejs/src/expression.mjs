// Normalised face controls. Only the authoring step knows the source rig.
const cues={
 guard:[.12,4.9,.38], walker:[1.42,4.1,.24],
 shepherd:[2.53,5.4,.34], carrier:[.73,4.7,.19]
}
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)

export function expression(face,id){
 const channels=face.morphTargetDictionary,weights=face.morphTargetInfluences
 if(!channels||!weights)return ()=>{}
 const [offset,period,width]=cues[id]
 const set=(name,value)=>{if(name in channels)weights[channels[name]]=Math.min(1,Math.max(0,value))}
 return (t,dip=0,turn=0,alert=0)=>{
  // Fixed scene time permits pausing, scrubbing and swapping a distant actor.
  const clock=t+offset
  const phase=clock%(period*2)
  const pulse=x=>ease(x/.073)*(1-ease((x-.092)/.121))
  const blink=Math.max(pulse(phase-period*.61),pulse(phase-period*1.72))
  const open=1-blink
  const look=width*Math.tanh(4*Math.sin(clock*1.19))+.07*Math.sin(clock*3.53)
  const carrying=id==='carrier'
  const yaw=look*(carrying?.48:1)*(1-alert)-.28*turn+.3*alert
  const down=carrying?.36+.41*dip:id==='shepherd'?.29+.16*Math.sin(.63*t):.12*Math.sin(.92*clock)
  set('Blink',blink)
  set('Left',yaw*open)
  set('Right',-yaw*open)
  set('Down',down*open)
  set('Up',-down*open)
  set('Focus',open*(carrying?.08+.23*dip:id==='guard'?.22+.1*Math.sin(t*.93):.06))
  set('Lift',.14*ease(Math.sin(clock*.89))*(1-dip)+.42*alert)
  set('Smile',(id==='walker'?.18:.08)*(1-dip)*ease(.5+.5*Math.sin(clock*.77)))
 }
}
