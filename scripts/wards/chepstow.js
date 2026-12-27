import {MathUtils} from 'three'

// Only the far banks outside the baked terrain. The illustrated Wye runs
// along the local plan's x axis. A modern DTM ridge intersects its channel.
// Taper those high returns over a longer shoulder towards the same water.
export function wye(site,sample){
  if(site.id!=='chepstow'||!sample||!site.bounce?.ground)return sample
  const [cx,cy,bearing,level,width]=site.water
  if(bearing!==180)return sample
  const far=Math.max(248,site.bounce.ground.bound+10)
  return (x,y)=>{
    const h=sample(x,y),u=cx-x,d=Math.abs(u)
    const foot=level+2.1
    if(d<=far||h===null||h<=foot)return h
    // Match the nominal meander outside its 245 m transition.
    const bend=17*Math.sin(u*.015)+9*Math.sin(u*.022)
    const r=Math.abs(y-cy-bend-width*.5)-width*.5
    if(r>184)return h
    const grade=Math.max(0,r-4)
    const incline=.24+.46*MathUtils.smoothstep(grade,0,74)
    const rise=grade*incline*(1+.13*Math.sin(u*.036+y*.021)+.045*Math.sin(u*.089+.064*y))
    // Ease the corner where the slope meets the measured hilltop.
    const h0=h-foot,span=Math.min(29,h0,rise)
    const edge=Math.max(0,span-Math.abs(h0-rise))
    const crown=Math.min(h0,rise)-.25*edge*edge/Math.max(1,span)
    const weight=MathUtils.smoothstep(d,far,far+52)*(1-MathUtils.smoothstep(r,134,184))
    return h+(crown-h0)*weight
  }
}
