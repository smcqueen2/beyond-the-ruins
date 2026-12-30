// A conjectural linen cover on Chepstow's fruit delivery. The outer
// corner lifts furthest. The far selvedge stays against the basket.
const {sin,cos}=Math
const angles=[1.01479,.84,.61,.36,.135]
export const linenJoints=angles.length
const y=.150318,z=-.035,pitch=.31
const c=cos(pitch),s=sin(pitch)

// Level basket coordinates about the midpoint between the grips.
// The fold rolls over the back shoulder of the pile. Derive the pinch
// from the same arc as the cloth even when one person is off screen.
export function linenCorner(lift){
  const a=angles[0]*lift
  return [-.116-.007*lift,
    y+(.096-y)*cos(a)+(.122-z)*sin(a),
    z+(.122-z)*cos(a)-(.096-y)*sin(a)]
}

export function linenPose(bones,lift){
  const wrist=bones[5]
  for(let j=0;j<linenJoints;j++){
    const b=bones[16+j],a=angles[j]*lift
    const dy=y*(1-cos(a))-z*sin(a),dz=z*(1-cos(a))+y*sin(a)
    // burden.js authored the level load in the pitched left palm.
    b.position.set(-.007*a/angles[0],c*dy-s*dz,s*dy+c*dz)
      .applyQuaternion(wrist.quaternion).add(wrist.position)
    b.quaternion.copy(wrist.quaternion)
    b.rotateX(-a)
  }
}

// Four cross sections of a cloth lying over the fruit. Narrow
// longitudinal folds converge at the pinched blue edge.
const sq=x=>x*x
const hump=x=>Math.exp(-sq(x))
const sat=x=>Math.max(0,Math.min(1,x))
const ease=x=>x*x*(3-2*x)
function drape(x,t,close){
  const pinch=hump((x+.116)/.021)
  const dome=hump((x-.012)/.078),round=hump(x/.143)
  const back=-.032+.007*sin(30*x+2.1)
  const edge=.122-.071*sat((x+.096)/.25)**2.7
  const outer=ease(sat((Math.abs(x)-.062)/.085))*(x>0?1:.24)
  const tail=ease(sat((x-.116)/.04))
  const fall=sq(sat(1-t/.265))
  const z=back+(edge-back)*t-fall*(.01+.012*outer+.034*tail)
  const fold=sin(126*x+1.7*t)+.55*sin(237*x-2.3*t)
  const free=1-ease(sat((x-.117)/.05))
  const crest=.12+.022*round+.046*dome-.024*(1-free)
  const front=.081+.006*cos(93*x)+.007*round
  const corner=.096+.38*(.122-z)
  const h0=.111+.035*round+.009*dome
  const h1=.087+.052*round+.012*dome
  const mix=(a,b,q)=>a+(b-a)*q
  const h=t<.26?mix(h0,crest,ease(t/.26)):
    t<.55?mix(crest,h1,ease((t-.26)/.29)):mix(h1,front,(t-.55)/.45)
  const p=pinch*ease(sat((t-.5)/.26))
  const hem=.015*hump((x-.131)/.026)*hump((z-.008)/.043)
  const support=.006*hump((x+.057)/.041)*hump((z-.056)/.035)
    -.009*hump((x+.129)/.023)*hump(z/.058)
  // Compact pears have no stalk. Let that side settle lower. The far
  // corner rests on the inner rim in both meshes throughout the lift.
  const sag=close?0:(.009+.006*hump((x-.132)/.04))*ease(sat((.85-t)/.31))*ease(sat(t/.135))
  const y=mix(h+hem+support-sag-fall*(.007+.027*outer+.0158*tail)+(.0034+.004*t)*fold,corner,p)
  return [x,y,z,.86+.11*fold*(1-p)+.08*dome+.04*t]
}

// Adjacent bands use identical boundary samples, including at the
// coloured threads, so lifting a corner never opens a slit in the weave.
export function linenCover(strip,point,close){
  const cream=0xe6d6ad,blue=0x335670,red=0x9a482e,gold=0xc29557
  const joints=[-.097,-.055,.002,.057,.108,.154]
  const bands=[
    [-.129,-.116,cream,2],[-.116,-.111,blue,1],[-.111,-.106,cream,1],
    [-.106,-.097,blue,2],[-.097,-.093,cream,1],[-.093,-.09,red,1],
    [-.09,-.055,cream,5],[-.055,.002,cream,8],[.002,.057,cream,8],
    [.057,.108,cream,7],[.108,.117,red,1],[.117,.12,gold,1],
    [.12,.127,cream,1],[.127,.141,blue,2],[.141,.144,cream,1],
    [.144,.148,blue,1],[.148,.154,cream,1]
  ]
  for(const [a,b,dye,count] of bands){
    const k=Math.max(0,joints.findIndex(x=>x>=b)-1)
    const primary=16+k,other=k===4?5:primary+1
    const n=close?count:Math.ceil(count*.5)
    function weave(ink,start,end,steps,hem=0){
      strip(primary,ink,1,steps+1,n+1,(_,j,u)=>{
        const x=j===n?b:a+(b-a)*j/n
        const weight=sat((x-joints[k])/(joints[k+1]-joints[k]))
        const t=start+(end-start)*u
        const [,y,z,light]=drape(x,t,close)
        return [...point(x,y-hem*u,z,light*(hem?1-.32*u:1)),other,weight]
      },true)
    }
    weave(dye,0,.902,close?16:8)
    weave(dye===cream?gold:dye,.902,.925,1)
    weave(dye,.925,1,close?3:1)
    weave(dye,1,.974,1,.0024)
  }
}
