import * as T from 'three'
import {duneSurface,duneNormal} from './dunes.js'
import {tussocks,cover,relief} from './heath.js'
import {openEnd} from './margins.mjs'
import {bendTracks,drift,driftLimit,wheelReach,wheelWear} from './track-bends.js'
import {tex} from '@og/model.js'

// Correlate the colour of the sward over patches of a few metres and
// across entire slopes. This very small mip chain keeps the broad pattern
// independent of the specks in the ground scans and of viewing distance.
function pasture(dunes){
  let seed=37127
  const noise=Uint8Array.from({length:128*128},()=>{
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    return seed>>>24
  })
  // Use the remaining channels for bedding on the scarp. Build a periodic
  // set of broken planes, each with its own tilt and mineral colour. The
  // two nearest centres give a shallow split at their common edge.
  const pixels=new Uint8Array(noise.length*4),height=new Float32Array(noise.length)
  for(let i=0;i<noise.length;i++){
    const x=(i%128+.5)/16,y=((i>>7)+.5)/16
    let first=100,next=100,grade=0,stone=0
    for(let v=Math.floor(y)-1;v<=Math.floor(y)+1;v++){
      for(let u=Math.floor(x)-1;u<=Math.floor(x)+1;u++){
        const j=4*((u&7)+8*(v&7))
        const dx=x-u-.1-noise[j]/319,dy=y-v-.1-noise[j+1]/319
        const d=dx*dx+dy*dy
        if(d<first){
          next=first;first=d
          grade=127+(noise[j+2]-128)*dx*.63+(noise[j+3]-128)*dy*.52
          stone=noise[j+3]
        }else if(d<next)next=d
      }
    }
    pixels[i*4]=noise[i]
    const edge=1-T.MathUtils.smoothstep(next-first,.0,.21)
    const face=(grade-127)/255,vein=(stone-127)/255
    pixels[i*4+1]=255*T.MathUtils.clamp(.58+.62*face+.32*vein-.235*edge,0,1)
    height[i]=.215*face+.032*vein-.021*edge
  }
  // The two projections repeat every 1/.062 metres along the face and
  // 1/.31 metres up the bedding plane. Record the slope of each texel
  // in those units, wrapping at both seams. Mips soften the distant beds.
  const encode=v=>Math.round(255*T.MathUtils.clamp(.5+v,.04,.96))
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    const i=x+y*128
    const left=height[((x-1)&127)+128*y],right=height[((x+1)&127)+128*y]
    const low=height[x+128*((y-1)&127)],high=height[x+128*((y+1)&127)]
    pixels[i*4+2]=encode((left-right)*64*.062)
    pixels[i*4+3]=encode((low-high)*64*.31)
  }
  // Three's DFG lookup leaves one sampler for both these periodic RGBA8
  // fields on 16-unit GPUs. Tile the smaller one twice along each axis,
  // then halve its UVs below to preserve texel spacing and mip selection.
  const n=dunes?128:256,depth=dunes?1:2
  const data=dunes?pixels:new Uint8Array(n*n*depth*4)
  if(!dunes){
    for(let y=0;y<n;y++){
      const start=(y%128)*128*4,row=pixels.subarray(start,start+128*4)
      data.set(row,y*n*4)
      data.set(row,(y*n+128)*4)
    }
    tussocks(data.subarray(n*n*4))
  }
  const map=new T.DataArrayTexture(data,n,n,depth)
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
    // Past the last junction, the shoulders grow over before the
    // compacted wheel marks. Keep the short paths, street and dune
    // crossings, whose surface treatments are separate, as they are.
    const pasture=(startOpen||endOpen)&&length>9&&w>=2&&site.id!=='swansea'&&site.terrain!=='dunes'
    const tail=Math.min(length*.72,21),runout=Math.min(12,length*.61)
    const lane=Math.min(w*.24,.73),shoulder=w*.84+1
    const start=(m,h)=>Math.max(0,Math.floor((m-h-4)*scale))
    const end=(m,h)=>Math.min(n,Math.ceil((m-h+4)*scale))
    const i0=start(Math.min(a,c),x),i1=end(Math.max(a,c),x)
    const j0=start(Math.min(b,d),y),j1=end(Math.max(b,d),y)
    for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++){
      const X=x+(i+.5)/scale-a,Y=y+(j+.5)/scale-b,t=(X*u+Y*v)/l2
      const along=t*length,remains=length-along
      if(along < -4||remains < -4)continue
      const stop=Math.min(startOpen?along:Infinity,endOpen?remains:Infinity)
      // Most texels in a diagonal road's bounding box touch neither
      // wheel. Only the open ends need a wider pass for both shoulders.
      const side=(X*v-Y*u)/length
      if(stop<(pasture?tail:runout)){
        if(Math.abs(side)>shoulder+driftLimit)continue
      }else if(Math.abs(Math.abs(side)-lane)>wheelReach)continue
      const across=side+drift(a,b,along),distance=Math.abs(across)
      const k=2*(j*n+i)
      let fade=1-T.MathUtils.smoothstep(stop,-1,runout)
      if(pasture&&stop<tail){
        const edge=T.MathUtils.smoothstep(distance,.24*w,.52*w)
        const wheel=1-T.MathUtils.smoothstep(Math.abs(distance-lane),.09,.54)
        const fray=.081*Math.sin(4.43*across+.52*stop+a)+.063*Math.sin(7.2*across-.92*stop+b)
        const reach=tail*Math.min(1,.78+.25*edge-.29*wheel+fray)
        fade=1-T.MathUtils.smoothstep(stop,-.32,reach)
      }
      const falloff=1-T.MathUtils.smoothstep(distance,w*.52,shoulder)
      const mask=fade*falloff*T.MathUtils.smoothstep(stop,-4,-2)
      pixels[k+1]=Math.max(pixels[k+1],Math.round(255*mask))
      if(t<0||t>1)continue
      const strength=wheelWear(distance,lane)*Math.min(1,along,remains)
      pixels[k]=Math.max(pixels[k],Math.round(strength*255))
    }
  }
  bendTracks(site,pixels,n,x,y,scale)
  const map=new T.DataTexture(pixels,n,n,T.RGFormat)
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=map.needsUpdate=true
  return {map,area:new T.Vector3(x,y,extent)}
}

// At walking distance resolve the smaller leaves, twigs and pale stalks
// of the grass scan. Transfer their colour relative to the coarse scan
// so the broad damp and dry patches keep their place. Green fragments
// creep over the edge of the track, thinning as the dirt takes over.
const clippings=`
        vec3 carpet=mix(pasture,field,.27);
        vec3 thread=clamp((thatch-carpet)/max(carpet,vec3(.086,.086,.043)),vec3(-.78),vec3(1.83));
        vec3 closeLawn=lawn*(1.+thread+.14*chaff);
        float sprig=clamp(7.72*(thatch.g-thatch.r),-.84,.96);
        vec3 fleck=closeLawn-lawn+sprig*trodden*(closeLawn-earth);
        verge+=nearCover*shortGrass*.96*fleck;
        // Rotate the slope back into the ground frame. Replace the
        // coarse grass relief only, leaving grit at the edge intact.
        replaceGrass=.88*nearCover*shortGrass;
        nearTilt+=1.16*(bladeTilt*rake)*shortGrass;
`

function closeGround(dunes){
  return `
    #ifdef USE_NORMALMAP_TANGENTSPACE
    // A second, close layer of the same meadow and gravel scans.
    float nearCover=(1.-smoothstep(2.,11.,length(vViewPosition)))*(1.-smoothstep(.06,.36,slope));
    ${dunes?'nearCover*=1.-rippled;':''}
    ${dunes?'vec2 lowUV=uv*.827;':`
    float replaceGrass=0.;
    mat2 rake=mat2(.882,-.471,.471,.882);
    vec2 lowUV=rake*uv*.413;`}
    lowUV+=vec2(.09*swale,.028*blade);
    vec2 soilUV=p*.94;
    // Capture tile gradients outside the conditional. In the distance
    // the fine layer contributes nothing and needs no texture reads.
    vec2 du=dFdx(lowUV),dv=dFdy(lowUV);
    vec2 ds=dFdx(soilUV),dt=dFdy(soilUV);
    if(nearCover>0.){
      float shortGrass=(1.-smoothstep(.07,.71,trace.y))*(1.-trodden);
      float pattern=0.;
      if(shortGrass>0.){
        vec3 thatch=textureGrad(map,lowUV,du,dv).rgb;
        float pale=dot(thatch,vec3(.33,.53,.14));
        float chaff=clamp((pale-.241)*3.47,-.69,1.2);
        vec2 bladeTilt=textureGrad(normalMap,lowUV,du,dv).xy*2.-1.;
        ${dunes?`
        pattern+=.7*chaff*shortGrass;
        nearTilt+=.93*bladeTilt*shortGrass;`:clippings}
      }
      if(trodden>0.){
        vec3 gritMask=textureGrad(dirt,soilUV,ds,dt).rgb;
        float grains=clamp((gritMask.g-.056)*10.,-.63,1.5);
        pattern+=.49*grains*trodden;
        vec2 gritTilt=textureGrad(grit,soilUV,ds,dt).xy*2.-1.;
        nearTilt+=.67*gritTilt*trodden;
      }
      verge*=1.+nearCover*pattern;
      nearTilt*=nearCover;
    }
    #endif
  `
}

// A large broken face spans many of the small tilted plates. Read the
// same slope field at ledge scale on both projections. Keep the long
// cuts in metres so they continue over the separate outcrop meshes.
const ledges=`
  vec2 seamShift=vec2(.037*spur+.016*blade,.054*fault+.016*breakage);
  float seamY=.092*(landPos.y+.126*landPos.x-.078*landPos.z);
  vec3 slabZ=sampleSward(vec2(.029*landPos.z,seamY)+seamShift).gba;
  vec3 slabX=sampleSward(vec2(.029*landPos.x,seamY)+seamShift).gba;
  vec3 slab=mix(slabZ,slabX,axial);
  float ledge=smoothstep(.055,.29,slope)*(1.-smoothstep(230.,415.,length(vViewPosition)));
  float plane=slab.x+.31*(plates.x-.54)+.29*(outcrop.g-.23);
  float cleft=1.-smoothstep(.27,.49,plane);
  float jut=smoothstep(.53,.74,plane);
  float exposedLip=ledge*(1.-smoothstep(.16,.42,slope));
  bank=mix(bank,smoothstep(.13,.28,slope+.18*(plane-.5)+.082*(fault-.5)),exposedLip*.68);
  // Keep the darkest joints discontinuous. Let fragments of the smaller
  // scan show through on a weathered lip instead of outlining each slab.
  float seam=smoothstep(.19,.77,.59*fault+.46*spur+.38*grain.r-.23*plates.x);
  vec3 crust=mix(vec3(.50,.53,.56),vec3(1.26,1.20,1.13),smoothstep(.26,.71,plane));
  crust*=1.-.23*cleft*seam+.15*jut;
  scree*=mix(vec3(1.),crust,ledge*(.69+.31*seam));
  scree+=ledge*jut*(.023+.039*spur)*detail*vec3(1.3,1.09,.91);
  shelf*=1.-ledge*(.58*cleft+.87*jut);
  // The chip normals already come from this projection. Reuse their
  // mineral channel to break up the turf at the lip of a cut. A gentle
  // ledge can hold soil in its joints, a steep face stays exposed.
  vec3 chipFace=sampleSward(cliff*vec2(.39,.93)+fold).gba;
  float faceRange=smoothstep(.048,.218,slope)*(1.-smoothstep(42.,96.,length(vViewPosition)));
  if(faceRange>0.){
    float chipScale=.83*(chipFace.x-.51)+.72*(outcrop.g-.22)+.42*(grain.r-.18);
    float soilPocket=.42*(swale-.5)+.48*(grain.g-.18)+.36*(spur-.5);
    float flake=mix(plates.x,slab.x,.16)+.38*chipScale-.19*soilPocket;
    float shadeLine=(1.-smoothstep(.25,.46,flake))*(.46+.54*seam);
    float face=smoothstep(.49,.72,flake);
    float ledgeSoil=(1.-smoothstep(.18,.48,slope))*smoothstep(.21,.75,
        .25*spur+.46*breakage+.39*seam+.25*cleft-.29*face-.21*chipScale+.84*soilPocket);
    float crumb=smoothstep(.16,.77,bank+.38*chipScale+.13*(jut-cleft)-.37*soilPocket);
    bank=mix(bank,crumb,faceRange*.69);
    // Cooler cracks and warmer broken faces follow the same relief
    // across both the continuous hill and separate rocky outcrops.
    float scuff=clamp(.59*chipScale+.21*(face-.38)-.45*shadeLine-.21*joint,-.53,.46);
    vec3 tint=mix(vec3(1.),vec3(.88,.97,1.07),shadeLine);
    tint=mix(tint,vec3(1.08,1.028,.973),.73*face);
    scree*=mix(vec3(1.),tint*(1.+scuff),faceRange);
    // Warm crumbled soil at the ragged edge of the cut. The joints
    // retain moss only on sheltered shelves, leaving the lips bare.
    float shoulder=4.*bank*(1.-bank)*faceRange*(1.-trodden);
    float stain=faceRange*ledgeSoil;
    float moss=stain*smoothstep(.26,.7,.49*cleft+.28*shadeLine+.41*(1.-dampness)
        +.23*soilPocket+.38*chips-.22*jut);
    shelf=max(shelf,.49*stain);
    vec3 crumbSoil=earth*(.51+.46*plates.x+.27*chips);
    scree=mix(scree,crumbSoil,.53*shoulder);
    scree=mix(scree,vec3(.049,.069,.021)*(.42+2.12*grain.g+.61*chipFace.x),.79*moss);
    scree*=1.-.17*stain;
  }
`

const ledgeNormals=`
  vec3 block=vec3(.51*axial*(slabX.y-.5),0.,.51*(1.-axial)*(slabZ.y-.5));
  block+=vec3(.126,1.,-.078)*(.94*(slab.z-.5));
  tilt+=block*ledge;
  tilt+=faceRange*(.32*block+.19*vec3(chipsXY.x,chipsXY.y,.77*chipsXY.x));
`

// At landscape scale the original grass scan tends to break the
// hillside into equally sized flecks. Dry exposed slopes together,
// leaving deeper green in the hollows. Heights are relative to each
// ward. These are visual variations, not reconstructed field boundaries.
const hillside=`
        float meadowHeight=landPos.y+14.*(cloud-.5)+3.6*(swale-.5);
        float lowMeadow=1.-smoothstep(-14.,4.,meadowHeight);
        float drainage=smoothstep(.006,.104,slope);
        float dry=smoothstep(.34,.86,.61*cloud+.18*swale+.19*drainage+.17*(1.-lowMeadow));
        float slopeCover=leaRange*meadowBank*(1.-trodden);
        vec3 hillTint=mix(vec3(.76,.93,.98),vec3(1.29,1.057,.89),dry);
        hillTint*=mix(vec3(1.),vec3(.88,.95,1.035),lowMeadow*(1.-drainage));
        lawn*=mix(vec3(1.),hillTint,slopeCover);
`

// Short paths to the conjectural timber ranges revealed by supported-edges.
// Keep the established routes through each ward. Only the last part
// of each spur grows over, leaving the wear at the junction untouched.
function doorTrails(site){
  // Path index and blend radius in plan metres. The west fork at White
  // Castle needs a short blend to avoid the adjoining path. Its eastern
  // counterpart already tapers via openEnd().
  const ends=site.id==='rhuddlan'?[[12,7],[13,7],[14,7],[15,10]]:
    site.id==='white-castle'?[[16,3.1],[17,14]]:[]
  return ends.map(([i,r])=>{
    const [,,x,y]=site.paths[i]
    return new T.Vector3(x,-y,1/(r*r))
  })
}

export function ground(site,land,lite=false){
  const dunes=site.terrain==='dunes'
  const cliffs=!lite&&!dunes
  const drip=!dunes&&site.id!=='swansea'
  const {map,area}=tracks(site),m=land.material,sward=pasture(dunes)
  const ends=doorTrails(site)
  const compile=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+'-tracks'+(dunes?'-'+site.id:'')+(lite?'-lite':'')+(drip?'-drip':'')+(ends.length?'-ends'+ends.length:'')
  m.onBeforeCompile=function(s,r){
    compile.call(this,s,r)
    if(drip)s.fragmentShader='#define WARD_WALL_GRIT\n'+s.fragmentShader
    if(ends.length){
      s.uniforms.trackPhase={value:1}
      s.uniforms.pathEnds={value:ends}
      // Share the original restoration uniform, finishing before the
      // timber ranges rise out of the turf at either site.
      s.vertexShader=`
        uniform vec3 pathEnds[${ends.length}];
        uniform float trackPhase;
        varying float regrowth;
      `+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float nearDoor=1.;
        for(int i=0;i<${ends.length};i++){
          vec2 d=position.xz-pathEnds[i].xy;
          nearDoor=min(nearDoor,dot(d,d)*pathEnds[i].z);
        }
        regrowth=(1.-sqrt(nearDoor))*(1.-smoothstep(.01,.39,trackPhase));
      `)
      s.fragmentShader='varying float regrowth;\n'+s.fragmentShader
    }
    Object.assign(s.uniforms,{lanes:{value:map},sward:{value:sward},boundsXY:{value:area},grit:{value:tex['stony_dirt_path-nor_gl']}})
    s.fragmentShader=`
      uniform sampler2D lanes,grit;
      uniform vec3 boundsXY;
      uniform highp sampler2DArray sward;
      vec4 sampleSward(vec2 uv){return texture(sward,vec3(${dunes?'uv':'uv*.5'},0.));}
    `+s.fragmentShader
      .replace('#include <color_fragment>',`
        vec2 wearRG=texture2D(lanes,(vec2(landPos.x,-landPos.z)-boundsXY.xy)/boundsXY.z).rg;
        float track=wearRG.r;
        float dust=smoothstep(.025,.35,humus+.24*patchiness);
        float chips=texture2D(crag,uv*.82).r;
        float edge=smoothstep(.28,.93,trace.x+.37*grain.g+.43*tuft-.55*chips-.20*meadow);
        ${ends.length?'wearRG.g=max(wearRG.g,regrowth*(.95+1.04*tuft+.46*grain.g-.23*track));':''}
        float endWear=1.-smoothstep(.02,1.24,wearRG.g*(1.07+.45*tuft+.33*grain.r));
        float trodden=max(track*.93,edge)*endWear;
        vec3 earth=mix(gravel,texture2D(dirt,uv*.132).rgb,.18)*vec3(1.52,1.19,.84);
        earth=mix(earth,vec3(.20,.132,.071)*(.7+.6*dust+.72*chips),.23);
        earth*=1.12-.47*track+.32*(tuft-.25)+.23*(grain.g-.18);
        // Cool damp grass and warmer dry patches over the whole hillside.
        // Broad swathes survive at the plan camera. The close scale retains
        // the original individual blades and the texture of the track.
        float blade=sampleSward(mat2(.005,-.002,.002,.005)*uv).r;
        float swale=sampleSward(mat2(.00057,.00071,-.00071,.00057)*uv+.004*blade).r;
        float cloud=sampleSward(uv*.00018+.005*swale).r;
        float dampness=smoothstep(.27,.73,.44*swale+.22*blade+.34*cloud);
        float rangeFade=smoothstep(9.,142.,length(vViewPosition));
        ${cliffs?'dampness=mix(dampness,.5,.42*smoothstep(.1,1.,rangeFade));':''}
        vec3 lawn=mix(grass*(.81+.23*dust+.32*chips),
          mix(pasture,field,.5)*vec3(.76,.91,.75),rangeFade*.59);
        lawn*=mix(vec3(.43,.66,.71),vec3(1.36,1.11,.88),dampness);
        lawn*=mix(vec3(1.),vec3(.82,.97,1.15),rangeFade);
        ${dunes?duneSurface(site):`
        ${cover}
        ${lite?'':hillside}
        vec3 verge=mix(lawn,earth,trodden);
        verge=mix(verge,mix(path,earth,.37),trace.y*(1.-trodden));
        `}
        // Broken beds and thin ledges follow the slope. Disturb the
        // bedding with a warp in metres so vertical faces never reduce
        // to a horizontal stretch of the meadow scan.
        vec2 cliff=vec2(landPos.x+.77*landPos.z,landPos.y);
        float spur=sampleSward(mat2(.0038,.0014,-.0014,.0038)*cliff+.006*swale).r;
        float fault=sampleSward(cliff*vec2(.0012,.006)+spur*.003).r;
        float breakage=sampleSward(cliff*.013+.018*blade).r;
        float bed=landPos.y+.117*landPos.x-.089*landPos.z+.79*spur+.74*fault+.28*breakage;
        float fissure=abs(fract(.53*bed+.32*blade+.19*outcrop.r)-.5);
        float joint=(1.-smoothstep(.01,.096,fissure))*smoothstep(.26,.76,spur);
        joint*=1.-smoothstep(.04,.53,fwidth(bed));
        float ridge=.49*spur+.33*fault+.34*breakage-.061*joint;
        float spall=smoothstep(.28,.86,ridge);
        vec2 fold=vec2(.076*spur+.031*breakage+.031*outcrop.r,.087*fault+.04*grain.r+.024*blade);
        float dip=landPos.y+.27*landPos.x-.37*landPos.z;
        float axial=smoothstep(-.38,.38,facing.z-facing.x);
        vec3 cutZ=sampleSward(vec2(.062*landPos.z,.31*dip)+fold).gba;
        vec3 cutX=sampleSward(vec2(.062*landPos.x,.31*dip)+fold).gba;
        vec3 plates=mix(cutZ,cutX,axial);
        float exposed=smoothstep(.15,.48,slope)*smoothstep(.05,.51,spall+.33*grain.g);
        float fracture=exposed*(1.-smoothstep(.17,.44,plates.x))*smoothstep(.19,.79,.76*breakage+.41*spur-.34*outcrop.g);
        vec3 scree=(outcrop*.62+grain*.21+detail*.17)*vec3(.5,.61,.77);
        scree*=mix(vec3(.45,.54,.61),vec3(1.21,1.09,.97),spall);
        scree*=.94+.46*(breakage-.37)-.23*joint;
        scree*=mix(vec3(1.),vec3(.67,.79,.94)*(.56+plates.x*.96),exposed);
        scree*=1.-.56*fracture;
        float bank=smoothstep(.086,.33,slope+.16*grain.r+.13*coarse-.12*chips+.107*(spur-.58));
        float shelf=(1.-smoothstep(.09,.59,slope))*.62*smoothstep(.22,.68,tuft+chips*.16+fault*.44);
        ${dunes?'bank*=1.-.78*rippled;':''}
        ${cliffs?ledges:''}
        float wallGrit=0.;
        vec2 nearTilt=vec2(0.);
        ${lite?'':closeGround(dunes)}
        vec3 bankRock=mix(scree,lawn*.51,shelf);
        diffuseColor.rgb=mix(verge,bankRock,bank)*diffuse;
        #include <color_fragment>
      `)
      .replace('#include <normal_fragment_maps>',`
        #ifdef USE_NORMALMAP_TANGENTSPACE
          // Both scans face +Z. The mesh stores its bitangent toward -Z.
          vec3 grassBed=texture2D(normalMap,uv*.25).xyz;
          // stone-contact.js washes loose grains out of the turf. Keep
          // the colour and relief registered without wearing a path.
          vec3 bedNormal=mix(grassBed,texture2D(grit,p*.36).xyz,mix(trodden,1.,wallGrit));
          bedNormal=bedNormal*2.-1.;
          bedNormal.xy+=nearTilt*(1.-wallGrit);
          ${lite||dunes?'':'bedNormal.xy-=(grassBed.xy*2.-1.)*replaceGrass*(1.-wallGrit);'}
          bedNormal.xy*=normalScale*vec2(1.,-1.);
          ${dunes?duneNormal:relief}
          // The plate normals live in metres, independent of pixel quads.
          // Project the two cross sections and fine chips onto the hillside.
          float cliffMix=bank*smoothstep(.035,.21,slope);
          vec2 chipsXY=${cliffs?'chipFace.yz':'sampleSward(cliff*vec2(.39,.93)+fold).ba'}-.5;
          vec3 tilt=vec3((cutX.y-.5)*axial,0.,(cutZ.y-.5)*(1.-axial));
          tilt+=vec3(.27,1.,-.37)*(plates.z-.5);
          tilt+=.40*vec3(chipsXY.x, chipsXY.y,.77*chipsXY.x);
          ${cliffs?ledgeNormals:''}
          vec3 bend=mat3(viewMatrix)*tilt;
          bend-=normal*dot(normal,bend);
          vec3 surface=normalize(tbn*bedNormal);
          normal=normalize(mix(surface,normal,.84*cliffMix)+bend*cliffMix);
        #else
          #include <normal_fragment_maps>
        #endif
      `)
  }
  return map
}
