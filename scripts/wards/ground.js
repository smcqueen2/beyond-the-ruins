import * as T from 'three'
import {tex} from '@og/model.js'

// Paint a continuous pair of worn lines in plan metres. The original wear
// attribute is sampled at terrain vertices, too coarse for individual ruts.
// Limit the extra texture to the bounds of the paths, even on long ridges.
function tracks(site){
  const roads=site.paths.filter(p=>!p[7]||p[7]==='road')
  const xs=roads.flatMap(p=>[p[0],p[2]]),ys=roads.flatMap(p=>[p[1],p[3]])
  const x=Math.min(0,...xs)-5,y=Math.min(0,...ys)-5
  const extent=Math.max(Math.max(0,...xs)-x,Math.max(0,...ys)-y)+5
  const n=Math.min(1024,Math.ceil(extent*11)),scale=n/extent
  const pixels=new Uint8Array(n*n)
  for(const [a,b,c,d,w] of roads){
    const u=c-a,v=d-b,l2=u*u+v*v
    if(l2<1||w<1.45)continue
    const start=(m,h)=>Math.max(0,Math.floor((m-h-2)*scale))
    const end=(m,h)=>Math.min(n,Math.ceil((m-h+2)*scale))
    const i0=start(Math.min(a,c),x),i1=end(Math.max(a,c),x)
    const j0=start(Math.min(b,d),y),j1=end(Math.max(b,d),y)
    for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++){
      const X=x+(i+.5)/scale-a,Y=y+(j+.5)/scale-b,t=(X*u+Y*v)/l2
      if(t<0||t>1)continue
      const along=t*Math.sqrt(l2)
      const bend=.094*Math.sin(along*.63+b)+.052*Math.sin(along*1.04+a)
      const distance=Math.abs((X*v-Y*u)/Math.sqrt(l2)+bend)
      const lane=Math.min(w*.24,.73)
      const ridge=T.MathUtils.smoothstep(Math.abs(distance-lane),.044,.32)
      const strength=(1-ridge)*Math.min(1,along,Math.sqrt(l2)-along)
      pixels[j*n+i]=Math.max(pixels[j*n+i],Math.round(strength*255))
    }
  }
  const map=new T.DataTexture(pixels,n,n,T.RedFormat)
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=map.needsUpdate=true
  return {map,area:new T.Vector3(x,y,extent)}
}

export function ground(site,land){
  const {map,area}=tracks(site),m=land.material
  const compile=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+'-tracks'
  m.onBeforeCompile=function(s,r){
    compile.call(this,s,r)
    Object.assign(s.uniforms,{lanes:{value:map},boundsXY:{value:area},grit:{value:tex['stony_dirt_path-nor_gl']}})
    s.fragmentShader='uniform sampler2D lanes,grit;uniform vec3 boundsXY;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`
        float track=texture2D(lanes,(vec2(landPos.x,-landPos.z)-boundsXY.xy)/boundsXY.z).r;
        float dust=smoothstep(.025,.35,humus+.24*patchiness);
        float chips=texture2D(crag,uv*.82).r;
        float edge=smoothstep(.28,.93,trace.x+.37*grain.g+.43*tuft-.55*chips-.20*meadow);
        float trodden=max(track*.93,edge);
        vec3 earth=mix(gravel,texture2D(dirt,uv*.132).rgb,.18)*vec3(1.52,1.19,.84);
        earth=mix(earth,vec3(.20,.132,.071)*(.7+.6*dust+.72*chips),.23);
        earth*=1.12-.47*track+.32*(tuft-.25)+.23*(grain.g-.18);
        vec3 lawn=grass*(.88+.27*dust+.42*chips);
        vec3 verge=mix(lawn,earth,trodden);
        verge=mix(verge,mix(path,earth,.37),trace.y*(1.-trodden));
        float bank=smoothstep(.077,.36,slope+.21*grain.r+.14*coarse-.13*chips);
        vec3 bankRock=mix(rocks*.79,grass*.77,smoothstep(.03,.34,tuft+chips*.32)*.54);
        diffuseColor.rgb=mix(verge,bankRock,bank)*diffuse;
        #include <color_fragment>
      `)
      .replace('#include <normal_fragment_maps>',`
        #ifdef USE_NORMALMAP_TANGENTSPACE
          vec3 bedNormal=mix(texture2D(normalMap,vNormalMapUv).xyz,texture2D(grit,p*.36).xyz,trodden);
          bedNormal=bedNormal*2.-1.;
          bedNormal.xy*=normalScale;
          normal=normalize(tbn*bedNormal);
        #else
          #include <normal_fragment_maps>
        #endif
      `)
  }
}
