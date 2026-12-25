// Sample a damped spring's impulse response over the recent path. There is
// no accumulated simulation state, so seeking, loading and resuming agree.
function response(omega,loss){
 const w=Math.sqrt(omega*omega-loss*loss)
 const weights=Array.from({length:24},(_,i)=>{
  const dt=(i+.5)/36
  return Math.exp(-loss*dt)*Math.sin(w*dt)
 })
 const sum=weights.reduce((a,b)=>a+b)
 return weights.map(x=>x/sum)
}
const wool=response(16,7),leather=response(10,5)
const clamp=x=>Math.max(-1,Math.min(1,x))
export function drape(time,path,exposure=1){
 let left=0,right=0,drag=0,hang=0
 for(let i=0;i<wool.length;i++){
  const d=(i+.5)/36,t=time-d
  const {angle,spin,stride}=path(d)
  const gust=exposure*(.48+.32*Math.sin(2.4*t)+.21*Math.sin(5.03*t)+.11*Math.cos(12.7*t))
  const wind=gust*Math.cos(angle+.61)
  const wave=.22*spin+.61*stride
  left+=wool[i]*(wave+wind*(.65+.49*Math.sin(13*t)))
  right+=wool[i]*(-wave+wind*(.6+.55*Math.cos(9.7*t)))
  drag+=wool[i]*(.016*wind+.014*stride)
  hang+=leather[i]*(.12*stride+.065*spin)
 }
 return {left:clamp(left),right:clamp(right),drag,hang}
}
