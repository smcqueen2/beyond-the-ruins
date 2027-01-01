import {MathUtils} from 'three'

// On these sites a distant ridge in the modern DTM crosses the illustrated
// channel. Taper the high returns over a shoulder towards the same water.
// Leave the original castle area, water elevations and survey data intact.
const rivers=new Set(['candleston','llanblethian','kidwelly','skenfrith','cilgerran','chepstow'])
export function riverBanks(site,sample){
  if(!rivers.has(site.id)||!sample||!site.bounce?.ground||!site.water?.[4])return sample
  const [cx,cy,bearing,level,width]=site.water
  const a=bearing*Math.PI/180,c=Math.cos(a),s=bearing===180?0:Math.sin(a)
  // Project the entire square lighting footprint onto the river axis.
  const protectedArea=(site.bounce.ground.bound+10)*(Math.abs(c)+Math.abs(s))+Math.abs(cx*c+cy*s)
  const far=Math.max(248,protectedArea)
  const dunes=site.id==='candleston'
  const wye=site.id==='chepstow'
  const extent=wye?184:262
  return (x,y)=>{
    const h=sample(x,y),u=(x-cx)*c+(y-cy)*s,d=Math.abs(u)
    const foot=level+2.1
    // Candleston's illustrated stream meets the first high ridge at about
    // 220 m upstream. Ease that bank before the ridge, beyond the atlas.
    const upstream=dunes&&u<0
    const start=upstream?protectedArea:far
    if(d<=start||h===null||h<=foot)return h
    // Follow the same transition into the nominal meander as landscape.js.
    const turn=upstream?MathUtils.smoothstep(d,Math.max(...site.radius),245):1
    const bend=turn*(17*Math.sin(u*.015)+9*Math.sin(u*.022))
    const r=Math.abs((x-cx)*s-(y-cy)*c-bend-width*.5)-width*.5
    if(r>extent)return h
    const grade=Math.max(0,r-4)
    const incline=.24+.46*MathUtils.smoothstep(grade,0,74)
    const rise=grade*incline*(1+.13*Math.sin(u*.036+y*.021)+.045*Math.sin(u*.089+.064*y))
    // Ease the corner where the slope meets the measured hilltop.
    const h0=h-foot,span=Math.min(29,h0,rise)
    const edge=Math.max(0,span-Math.abs(h0-rise))
    const crown=Math.min(h0,rise)-.25*edge*edge/Math.max(1,span)
    const weight=MathUtils.smoothstep(d,start,start+(wye?52:87))*(1-MathUtils.smoothstep(r,134,extent))
    return h+(crown-h0)*weight
  }
}
