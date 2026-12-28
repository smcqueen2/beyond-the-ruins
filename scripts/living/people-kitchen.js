import {spoonLength,gripAngle} from './cook-motion.mjs'

// A turn of linen over the gathered sleeve. The turned edge belongs to
// the forearm, past the elbow blend. Keep both wrists clear of the pot.
export function rolledSleeve({strip,medium,close},{trim,skin,cut,role,coat,artisan},forearm){
  const linen=artisan&&role==='cooper'?trim:artisan&&role==='carpenter'&&cut<.56?coat:cut>.53?0xd9c9a5:0xc3b49a
  const rolls=[[-.391,.033],[-.398,.048],[-.392,.063],[-.384,.067],[-.378,.064],
    [-.373,.068],[-.359,.066],[-.354,.062],[-.347,.06],[-.345,.053]]
  function fold(a,j){
    const [y,w]=rolls[j]
    const crease=Math.sin(5*a+.27*j)+.46*Math.cos(3*a-.41*j)
    const r=w+.0028*crease
    return [r*Math.sin(a),y+.0036*Math.sin(2*a+.34)+.0018*crease,r*Math.cos(a),
      (j===4?.64:.91)+.075*crease]
  }
  strip(forearm,linen,1,medium,rolls.length,fold)
  if(close)strip(forearm,trim,0,medium,2,(a,j)=>{
    const [x,y,z,t]=fold(a,6)
    return [x*1.016,y-.0028*j,z*1.016,t]
  })
  const arm=[[-.568,.024,.026],[-.552,.028,.031],[-.526,.029,.033],[-.49,.032,.036],
    [-.465,.035,.039],[-.425,.039,.044],[-.394,.042,.046],[-.36,.044,.047]]
  strip(forearm,skin,4,medium,arm.length,(a,j)=>{
    const [y,w,d]=arm[j],t=j/(arm.length-1)
    return [w*Math.sin(a),y,d*Math.cos(a)+.004*t,.89+.07*Math.cos(a-t)-.16*t**6]
  })
}

export function tiltSpoon([x,y,z,t],amount=1){
  const a=gripAngle*amount,c=Math.cos(a),s=Math.sin(a)
  return [x,y*c+z*s,z*c-y*s,t]
}

// The handle, bowl and hoop around the butt all follow the same palm.
// Sweep over the back of the bowl and turn inwards at the lip so the
// hollow is visible as the spoon rises above the broth.
export function spoon({strip,medium,close},{cut}){
  const hand=5,wood=cut>.42?0xa76b37:0x83522e
  const shaft=[[-.424,.009,.007,-.004],[-.398,.012,.009,-.003],[-.366,.012,.011],
    [-.302,.0125],[-.21,.013],[-.095,.014],[.049,.015],[.079,.016],
    [.09,.019],[.104,.018],[.111,.015],[.116,0]]
  function rings(dye,profile){
    strip(hand,dye,7,medium,profile.length,(a,j)=>{
      const [y,w,d=w,z=0]=profile[j]
      return tiltSpoon([w*Math.sin(a),y,z+d*Math.cos(a)])
    })
  }
  rings(wood,shaft)
  if(close)for(const y of [.062,.07]){
    rings(0x614125,[[y,.016],[y+.0025,.016]])
  }
  const shape=[[-.017,0],[-.016,.35],[-.009,.72],[.003,.96],[.009,1],
    [.013,.983],[.014,.912],[.005,.82],[-.004,.58],[-.009,.25],[-.01,0]]
  strip(hand,wood,7,close?28:12,shape.length,(a,j)=>{
    const [z,r]=shape[j],v=r*Math.cos(a)
    const w=.043*(1-.22*v),light=j<4?.75:j<7?1:.68
    return tiltSpoon([r*w*Math.sin(a),-spoonLength+.063*v,z-.005*v*v,light+.054*Math.sin(4*a)])
  })
}
