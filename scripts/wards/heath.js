import * as T from 'three'
import {breeze} from '@og/breeze.js'

// A periodic height field for tussocks seen from above. A shared axis
// per patch gathers the tall blades into irregular streaks. Offset the
// seed heads slightly downwind of their darker, broader roots.
export function tussocks(){
  const n=256,mask=n-1,pixels=new Uint8Array(n*n*4)
  let seed=14258
  const r=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  const base=(x,y)=>4*((x&mask)+n*(y&mask))
  for(let i=0;i<141;i++){
    const x=n*r(),y=n*r(),azimuth=(r()-.5)*2.56,reach=8+24*r(),spread=3+8*r()
    const alongX=Math.cos(azimuth),alongY=Math.sin(azimuth),size=.67+.6*r()
    for(let j=0;j<16;j++){
      const along=(r()+r()-1)*reach,across=(r()+r()-1)*spread
      const u=x+along*alongX-across*alongY,v=y+along*alongY+across*alongX
      const length=(1.84+3.97*r())*size,width=(1.44+2.19*r())*size
      const rotation=azimuth+(r()-.5)*1.45,head=164+88*r()
      const c=Math.cos(rotation),s=Math.sin(rotation)
      const rx=Math.hypot(c*length,s*width),ry=Math.hypot(s*length,c*width)
      for(let ix=Math.ceil(u-rx);ix<=u+rx;ix++){
        for(let iy=Math.ceil(v-ry);iy<=v+ry;iy++){
          const p=(c*(ix-u)+s*(iy-v))/length,q=(c*(iy-v)-s*(ix-u))/width
          const d=p*p+q*q
          if(d>=1)continue
          const k=base(ix,iy),blade=Math.max(0,1-1.57*(d-.32*p+.0256))
          pixels[k]=Math.max(pixels[k],head*blade*(1.43-.43*blade))
          pixels[k+1]=Math.max(pixels[k+1],Math.min(255,(1-d)*314))
        }
      }
    }
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=base(x,y)
    pixels[i+2]=Math.round(127.5+.5*(pixels[base(x-1,y)]-pixels[base(x+1,y)]))
    pixels[i+3]=Math.round(127.5+.5*(pixels[base(x,y-1)]-pixels[base(x,y+1)]))
  }
  const map=new T.DataTexture(pixels,n,n,T.RGBAFormat)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=map.needsUpdate=true
  return map
}

const heading=breeze.heading.value
export const cover=`
  // Keep the blade geometry and near-field grass scan inside 24 m.
  // Broad changes of direction come from the same pasture and slope
  // as the underlying ground. The direction stays fixed in flight.
  const vec2 lay=vec2(${heading.x.toFixed(5)},${(-heading.y).toFixed(5)});
  mat2 flow=mat2(lay.x,-lay.y,lay.y,lay.x);
  vec2 lea=flow*uv+vec2(7.3*cloud-.72*landPos.y,4.1*cloud+.93*swale+.84*landPos.y);
  vec4 tuftField=texture2D(heath,lea*vec2(.027,.033));
  float leaRange=smoothstep(24.,83.,length(vViewPosition));
  float meadowBank=(1.-smoothstep(.063,.24,slope))*(1.-smoothstep(.02,.47,trace.y));
  float density=smoothstep(.26,.68,.39*swale+.46*cloud+.15*blade);
  float growth=leaRange*meadowBank*(.48+.74*density);
  float straw=smoothstep(.27,.72,.61*cloud+.28*swale+.16*blade-.047);
  vec3 tips=mix(vec3(.66,.88,.69),vec3(1.21,.93,.54),straw);
  // Let the existing wheel tracks fade through rough grass only at
  // their open ends. Leave the actual ruts and path blend untouched.
  float openTip=smoothstep(.71,.98,wearRG.g);
  float roughGrass=growth*(1.-smoothstep(.05,.74,trace.x)*(1.-openTip));
  lawn*=1.+roughGrass*(tips*tuftField.r-vec3(.71,.72,.64)*tuftField.g);
`

export const relief=`
  vec2 lean=(tuftField.ba-vec2(.50196))*flow;
  bedNormal.xy+=vec2(.4847,-.6157)*lean*roughGrass*(1.-trodden);
`
