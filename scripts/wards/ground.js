import * as T from 'three'
import {openEnd} from './margins.mjs'
import {tex} from '@og/model.js'

// Correlate the colour of the sward over patches of a few metres and
// across entire slopes. This very small mip chain keeps the broad pattern
// independent of the specks in the ground scans and of viewing distance.
function pasture(){
  let seed=37127
  const noise=Uint8Array.from({length:128*128},()=>{
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    return seed>>>24
  })
  const map=new T.DataTexture(noise,128,128,T.RedFormat)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=map.needsUpdate=true
  return map
}

// Paint a continuous pair of worn lines in plan metres. The original wear
// attribute is sampled at terrain vertices, too coarse for individual ruts.
// Limit the extra texture to the bounds of the paths, even on long ridges.
function tracks(site){
  const roads=site.paths.filter(p=>!p[7]||p[7]==='road')
  const xs=roads.flatMap(p=>[p[0],p[2]]),ys=roads.flatMap(p=>[p[1],p[3]])
  const x=Math.min(0,...xs)-5,y=Math.min(0,...ys)-5
  const extent=Math.max(Math.max(0,...xs)-x,Math.max(0,...ys)-y)+5
  const n=Math.min(1024,Math.ceil(extent*11)),scale=n/extent
  const pixels=new Uint8Array(n*n*2)
  for(const road of roads){
    const [a,b,c,d,w]=road
    const u=c-a,v=d-b,l2=u*u+v*v
    if(l2<1||w<1.45)continue
    const length=Math.sqrt(l2),startOpen=openEnd(site,road,a,b),endOpen=openEnd(site,road,c,d)
    const start=(m,h)=>Math.max(0,Math.floor((m-h-4)*scale))
    const end=(m,h)=>Math.min(n,Math.ceil((m-h+4)*scale))
    const i0=start(Math.min(a,c),x),i1=end(Math.max(a,c),x)
    const j0=start(Math.min(b,d),y),j1=end(Math.max(b,d),y)
    for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++){
      const X=x+(i+.5)/scale-a,Y=y+(j+.5)/scale-b,t=(X*u+Y*v)/l2
      const along=t*length,remains=length-along
      if(along < -4||remains < -4)continue
      const bend=.094*Math.sin(along*.63+b)+.052*Math.sin(along*1.04+a)
      const distance=Math.abs((X*v-Y*u)/length+bend)
      const lane=Math.min(w*.24,.73)
      const ridge=T.MathUtils.smoothstep(Math.abs(distance-lane),.044,.32)
      const k=2*(j*n+i)
      const stop=Math.min(startOpen?along:Infinity,endOpen?remains:Infinity)
      const fade=1-T.MathUtils.smoothstep(stop,-1,Math.min(12,length*.61))
      const falloff=1-T.MathUtils.smoothstep(distance,w*.52,w*.84+1)
      const mask=fade*falloff*T.MathUtils.smoothstep(stop,-4,-2)
      pixels[k+1]=Math.max(pixels[k+1],Math.round(255*mask))
      if(t<0||t>1)continue
      const strength=(1-ridge)*Math.min(1,along,remains)
      pixels[k]=Math.max(pixels[k],Math.round(strength*255))
    }
  }
  const map=new T.DataTexture(pixels,n,n,T.RGFormat)
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=map.needsUpdate=true
  return {map,area:new T.Vector3(x,y,extent)}
}

export function ground(site,land){
  const {map,area}=tracks(site),m=land.material,sward=pasture()
  const compile=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+'-tracks'
  m.onBeforeCompile=function(s,r){
    compile.call(this,s,r)
    Object.assign(s.uniforms,{lanes:{value:map},sward:{value:sward},boundsXY:{value:area},grit:{value:tex['stony_dirt_path-nor_gl']}})
    s.fragmentShader='uniform sampler2D lanes,grit,sward;uniform vec3 boundsXY;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`
        vec2 wearRG=texture2D(lanes,(vec2(landPos.x,-landPos.z)-boundsXY.xy)/boundsXY.z).rg;
        float track=wearRG.r;
        float dust=smoothstep(.025,.35,humus+.24*patchiness);
        float chips=texture2D(crag,uv*.82).r;
        float edge=smoothstep(.28,.93,trace.x+.37*grain.g+.43*tuft-.55*chips-.20*meadow);
        float endWear=1.-smoothstep(.02,1.24,wearRG.g*(1.07+.45*tuft+.33*grain.r));
        float trodden=max(track*.93,edge)*endWear;
        vec3 earth=mix(gravel,texture2D(dirt,uv*.132).rgb,.18)*vec3(1.52,1.19,.84);
        earth=mix(earth,vec3(.20,.132,.071)*(.7+.6*dust+.72*chips),.23);
        earth*=1.12-.47*track+.32*(tuft-.25)+.23*(grain.g-.18);
        // Cool damp grass and warmer dry patches over the whole hillside.
        // Broad swathes survive at the plan camera. The close scale retains
        // the original individual blades and the texture of the track.
        float blade=texture2D(sward,mat2(.005,-.002,.002,.005)*uv).r;
        float swale=texture2D(sward,mat2(.00057,.00071,-.00071,.00057)*uv+.004*blade).r;
        float cloud=texture2D(sward,uv*.00018+.005*swale).r;
        float dampness=smoothstep(.27,.73,.44*swale+.22*blade+.34*cloud);
        float rangeFade=smoothstep(9.,142.,length(vViewPosition));
        vec3 lawn=mix(grass*(.81+.23*dust+.32*chips),
          mix(pasture,field,.5)*vec3(.76,.91,.75),rangeFade*.59);
        lawn*=mix(vec3(.43,.66,.71),vec3(1.36,1.11,.88),dampness);
        lawn*=mix(vec3(1.),vec3(.82,.97,1.15),rangeFade);
        vec3 verge=mix(lawn,earth,trodden);
        verge=mix(verge,mix(path,earth,.37),trace.y*(1.-trodden));
        float bank=smoothstep(.087,.32,slope+.16*grain.r+.13*coarse-.12*chips);
        vec3 bankRock=mix(rocks*vec3(.59,.67,.82),lawn*.64,
          smoothstep(.09,.43,tuft+chips*.32)*.47*(1.-smoothstep(.17,.59,slope)));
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
