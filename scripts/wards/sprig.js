import * as T from 'three'

// Light a whole shrub around its root, or a crown around the fork.
// The intersecting planes share that curvature even on their backs.
export function roundLeaves(mesh,crowns){
  const {position,normal}=mesh.geometry.attributes,p=position.array,n=normal.array
  for(let i=0,j=0;i<crowns.length;i+=4){
    const end=crowns[i],a=crowns[i+1],b=crowns[i+2],c=crowns[i+3]
    for(;j<end;j+=3){
      const x=p[j]-a,y=Math.max(.059,p[j+1]-b),z=p[j+2]-c
      const k=1/Math.sqrt(x*x+y*y+z*z)
      n[j]=x*k;n[j+1]=y*k;n[j+2]=z*k
    }
  }
  const material=mesh.material,before=material.onBeforeCompile
  material.onBeforeCompile=function(s,r){
    before.call(this,s,r)
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',
      T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;',''))
  }
}

// The small shrubs and the distant crowns use one leaf spray. Keep its
// original 384px footprint and cutout density. The light and dark sides
// of the leaf meet along the midrib, even on a bent shoot.
export function sprig(broadleaf=false){
  const n=384,mid=n/2,pixels=new Uint8ClampedArray(n*n*4)
  let seed=6029
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  function stroke(x,y,a,length,width,tone=0,curl=0){
    // Walk the longer axis so even a diagonal twig only visits a
    // narrow strip of pixels. Clip the strip to the texture bounds.
    const c=Math.cos(a),s=Math.sin(a),flip=Math.abs(s)>Math.abs(c)
    const u=flip?s:c,v=flip?c:s,base=flip?y:x,side=flip?x:y
    const pad=width+Math.abs(curl)+.5,reach=pad/Math.abs(u)
    const i0=Math.max(0,Math.floor(base+Math.min(0,u*length)-pad))
    const i1=Math.min(n,Math.ceil(base+Math.max(0,u*length)+pad))
    for(let i=i0;i<i1;i++){
      const dx=i+.5-base,centre=side+dx*v/u
      const j0=Math.max(0,Math.floor(centre-reach)),j1=Math.min(n,Math.ceil(centre+reach))
      for(let j=j0;j<j1;j++){
        const dy=j+.5-side,t=(u*dx+v*dy)/length
        if(t<0||t>1)continue
        const arc=4*t*(1-t),d=(flip?-1:1)*(u*dy-v*dx)-curl*arc
        const alpha=Math.min(1,.5+width*(tone?arc:1-.53*t)-Math.abs(d))
        if(alpha<=0)continue
        // Store straight alpha so thin edges do not darken twice.
        const k=(flip?j+i*n:i+j*n)*4,prior=(1-alpha)*pixels[k+3]/255
        const cover=alpha+prior,f=alpha/cover
        const shade=tone*(.92+.14*t+(d*curl<0?.12:-.12))+(Math.abs(d)<.4?18:0)
        pixels[k]+=f*((tone?shade*(.91+.16*t):127)-pixels[k])
        pixels[k+1]+=f*((tone?shade:98)-pixels[k+1])
        pixels[k+2]+=f*((tone?shade*.83:72)-pixels[k+2])
        pixels[k+3]=cover*255
      }
    }
  }
  // A few shorter shoots cross the fork in front of the long twigs.
  for(let i=0;i<23;i++){
    const a=i<20?6.283*random():.42+(i-20)*2.094
    const reach=i<20?89+69*random():21,c=Math.cos(a),s=Math.sin(a)
    const base=i<20?0:-14
    stroke(mid+base*c,mid+base*s,a,reach,1.65)
    for(let j=0;j<9;j++){
      const dist=base+reach*(.33+.67*j/8),length=24+31*random()
      const x=mid+c*dist,y=mid+s*dist,b=a+(j%2?1:-1)*(.36+.94*random())
      const along=dist*Math.cos(a-b),limit=Math.sqrt(171*171-dist*dist+along*along)-along
      const dx=Math.cos(b),dy=Math.sin(b)
      stroke(x,y,b,Math.min(limit,length),.93)
      for(let k=0;k<7;k++){
        const run=length*(.18+.74*k/6),side=k%2?1:-1
        if(run>limit)break
        const u=x+dx*run,v=y+dy*run
        const angle=b+side*(.47+.84*random()),size=(9+7*random())*(broadleaf?1.17:1)
        const tone=105+98*random()+29*run/length+.28*dist
        stroke(u,v,angle,size,size*(.17+.15*random()),tone,side*(.34+.89*random()))
      }
    }
  }
  // The sRGB broadleaves are filtered next to clear pixels. Preserve the
  // pigment in those texels so distant, sparse sprays don't turn black.
  if(broadleaf)for(let i=0;i<pixels.length;i+=4){
    if(!pixels[i+3])pixels.set([171,178,146],i)
  }
  const map=new T.DataTexture(new Uint8Array(pixels.buffer),n,n)
  if(broadleaf)map.colorSpace=T.SRGBColorSpace
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=map.needsUpdate=true
  map.anisotropy=4
  return map
}
