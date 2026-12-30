// The horse pricks one ear and shifts its weight before the Skenfrith
// carter feels the pull on the keeper. Both read the same 14.2 s clock.
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const cue=(p,a,b,c,d)=>ease((p-a)/(b-a))-ease((p-c)/(d-c))

export function tug(p){
  return cue(p,3.78,4.25,4.64,5.51)+cue(p,10.17,10.69,11.03,11.94)
}
