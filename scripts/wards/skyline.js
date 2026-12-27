import * as T from 'three'

// Rasterise the oriented outlines once. Both the camera and shadow pass
// sample this one map in plan metres, including while the eye is moving.
export function skyline({areas,rim},extent){
  const n=Math.min(1024,Math.ceil(extent*6)),step=2*extent/n
  // Linear interpolation keeps isolated corners from sticking up at a
  // diagonal cut. One byte spans the full range of the surviving heights.
  const encode=z=>Math.max(0,Math.min(255,Math.round((z+10)*6)))
  const field=new Uint8Array(n*n).fill(encode(rim))
  for(const [x,y,w,d,degrees,height] of areas){
    const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a),r=Math.hypot(w,d)
    const first=u=>Math.max(0,Math.floor((extent+u-r)/step))
    const end=u=>Math.min(n,Math.ceil((extent+u+r)/step))
    for(let j=first(y);j<end(y);j++){
      const dy=(j+.5)*step-extent-y
      for(let i=first(x);i<end(x);i++){
        const dx=(i+.5)*step-extent-x
        if(Math.abs(dx*c+dy*s)<=w&&Math.abs(dy*c-dx*s)<=d)field[j*n+i]=encode(height)
      }
    }
  }
  const map=new T.DataTexture(field,n,n,T.RedFormat)
  map.minFilter=map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}
