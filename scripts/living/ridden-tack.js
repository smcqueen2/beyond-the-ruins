// One continuous pair of reins. The bit is rigid on the head. The
// leather follows the outside of the neck and slides through both
// gloved hands. Spare length hangs in a fold just ahead of the pommel.
// Positions are relative to the barrel, in metres, until read by grip.
const {min,max,sqrt}=Math
const base=1.062,seat=1.49-base
const hide=-.33,brass=0xbf9555,metal=-1.3
const clamp=(a,x,b)=>max(a,min(b,x))

function sideRein(m,{body,poll,neck},s,turn){
  const title=s<0?'Left rein':'Right rein'
  const station=(name,x,y,z)=>m.bone(title+' '+name,s*x,y-base,z,body)
  const jaw=station('cheek',.18,1.418,1.056)
  const lower=station('lower neck',.225,1.488,.847)
  const middle=station('mid neck',.216,1.586,.686)
  const upper=station('upper neck',.157,1.682,.534)
  const palm=station('grip',.062,1.82,.34)
  const hem=station('return',.047,1.727,.303)
  const knots=[jaw,lower,middle,upper,palm,hem]
  const path=[[.1*s,1.414,1.207,1,poll]]
  for(const b of knots){
    const p=b.position
    path.push([p.x,p.y+base,p.z,1,b])
  }
  const a=jaw.position,c=lower.position,d=middle.position,e=upper.position
  const h=palm.position,b=h.clone(),n=h.clone()

  // The turnback encloses the rear of the brass bit ring. Its far
  // end blends into the first span rather than floating at a nod.
  m.cord(poll,0x613923,[[.091*s,1.414,1.214],[.09*s,1.414,1.201],
    [.108*s,1.414,1.195],[.127*s,1.412,1.165,.85,poll,jaw,.28]],.005,.011,hide)
  m.oval(poll,brass,.113*s,1.414,1.192,.004,.006,.006,metal,0,m.lite?4:6)

  function follow(walk){
    b.set(.1*s,1.414-1.771,1.207-.998).applyQuaternion(poll.quaternion)
      .add(poll.position).applyQuaternion(neck.quaternion).add(neck.position)
    n.set(0,.206,.339).applyQuaternion(neck.quaternion).add(neck.position)
    // Yield to the mouth, checking the inside rein a little in a
    // moving turn. Limit the stroke to the reach of the existing arms.
    h.set(.062*s,seat+.33,.34)
    const draw=b.distanceTo(h)-.958
    h.x+=.078*(b.x-.1*s)
    h.y+=clamp(-.012,.005+.17*(b.y-.352),.023)
    h.z+=clamp(-.007,.011+.57*draw-.018*s*turn*walk,.043)
    // Preserve space around the throat even as the chin drops.
    // The shorter the chord, the more of the leather can hang below it.
    const sag=clamp(.035,.092-1.09*(b.distanceTo(h)-.948),.147)
    c.lerpVectors(b,h,.414)
    c.x=n.x+s*(.217+.103*sag)
    c.y-=sag
    a.lerpVectors(b,h,.175)
    a.x=.5*(b.x+c.x)+.017*s
    a.y-=.673*sag
    d.lerpVectors(b,h,.60)
    d.x=n.x*.61+s*(.206+.115*sag)
    d.y-=.87*sag
    e.lerpVectors(b,h,.778)
    e.x=n.x*.21+s*(.15+.101*sag)
    e.y-=.51*sag
    return b.distanceTo(a)+a.distanceTo(c)+c.distanceTo(d)+d.distanceTo(e)+e.distanceTo(h)
  }
  return {path,follow,hand:h,hem:hem.position}
}

export function reins(m,bones,turn){
  const left=sideRein(m,bones,-1,turn),right=sideRein(m,bones,1,turn)
  const fold=m.bone('Rein fold',0,1.69-base,.301,bones.body)
  const knots=[...left.path,[0,1.69,.301,1,fold],...right.path.reverse()]
  const leather=[]
  // Smooth the short arcs between stations once, in the bind pose.
  // The GPU then deforms each entire section with its two neighbours.
  for(let i=0;i<knots.length-1;i++){
    const b=knots[i],c=knots[i+1]
    // Leather doubles back sharply inside the fist. Keep the curve
    // on one side of a glove independent of the bend on the other.
    const a=i===5||i===9?b:knots[i-1]||b,d=i===4||i===8?c:knots[i+2]||c
    const steps=m.lite?2:4
    for(let j=0;j<steps;j++){
      const t=j/steps
      const point=[]
      for(let k=0;k<3;k++){
        const start=.5*(c[k]-a[k]),end=.5*(d[k]-b[k])
        point.push(b[k]+(c[k]-b[k])*t+t*(1-t)*((1-t)*start-t*end+(2*t-1)*(c[k]-b[k])))
      }
      leather.push([...point,1,b[4],c[4],t])
    }
  }
  leather.push(knots.at(-1))
  m.cord(bones.body,0x40261b,leather,.006,.009,hide)
  if(!m.lite){
    const edge=leather.map(([x,y,z,...rest])=>[x+.005*Math.sign(x),y+.004,z,...rest])
    m.cord(bones.body,0x845b38,edge,.0015,.0018,hide,3)
  }
  function update(walk){
    const paid=left.follow(walk)+right.follow(walk)
    // Subtract each rounded bottom corner, then project the remaining
    // length downwards from the grip to the start of the corner.
    const length=clamp(.055,.5*(2.372-paid)-.055,.171)
    const drop=.028+sqrt(length*length-.0016)
    const mid=fold.position.lerpVectors(left.hand,right.hand,.5)
    mid.y-=drop
    mid.z-=.039
    left.hem.set(mid.x-.047,mid.y+.028,mid.z+.002)
    right.hem.set(mid.x+.047,mid.y+.028,mid.z+.002)
  }
  function grip(side,out){
    out.copy(side<0?left.hand:right.hand)
    out.y-=seat
    return out
  }
  return {update,grip}
}
