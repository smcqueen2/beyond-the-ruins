import {groundScatter} from '@og/ground-scatter.js'
import {rainGround} from '@og/rain-ground.js'
import {openEnd,wetMargins} from './margins.mjs'
import {groundAt} from './relief.mjs'

// Some approach cameras stand just beyond the end of a graded lane.
// Let its last few metres break up into a scuffed strip, with no new
// wheel tracks or change to the underlying slope, bridges or water.
function approachWear(site){
  if(site.terrain==='dunes')return
  const [east,north]=site.entrance.eye
  for(const path of site.paths){
    const [a,b,c,d,w,z=0,Z=0,type='road']=path
    if(type!=='road')continue
    const length=Math.hypot(c-a,d-b)
    if(length<1)continue
    for(const [x,y,end] of [[a,b,z],[c,d,Z]]){
      const u=(2*x-a-c)/length,v=(2*y-b-d)/length
      const reach=(east-x)*u+(north-y)*v
      if(reach< -5||reach>8||Math.abs((east-x)*v-(north-y)*u)>w||!openEnd(site,path,x,y))continue
      return {
        // Keep the original rounding and convert north to world -Z.
        line:[x,-y,u,-v].map(n=>Number(n.toFixed(4))),
        half:Number((w*.5).toFixed(3)),
        // The ground under Castle Square can carry scuff marks but
        // plants or loose stones would poke through its modern paving.
        outer:site.id==='swansea'?null:[x,y,x+9*u,y+9*v,w,end,end],
        soil:`max(trodden,
          (1.-smoothstep(5.,11.,abs(dot(landPos.xz-vergePath.xy,vergePath.zw))))*
          (1.-smoothstep(vergeHalf-.72,vergeHalf+.32,
            abs(dot(landPos.xz-vergePath.xy,vec2(-vergePath.w,vergePath.z))+.36*(swale-.5))+.62*(blade-.5)+.29*(chips-.2)))*
          (.69+.25*swale+.27*(blade-.5)))`
      }
    }
  }
}

// Shallow clods gather above the wet track. Keep their shade and broken
// edges registered to the same relief as the rain. The broad, interpolated
// road trace also picks up the eroded shoulders beyond the wheel marks.
// Use the gravel and grass already sampled by the ward's terrain material.
const roadMargin={key:'-lane',shader:`
     float closeLane=1.-smoothstep(5.,23.,radius);
     float roadWidth=max(earthWear,clamp(trace.x,0.,1.)*endWear);
     float shoulder=4.*roadWidth*(1.-roadWidth)*(1.-earthRut);
     float clods=clamp(1.74*(rise-.54)+1.32*(body.g-.404)+.74*(chips-.56),-.62,.78);
     float straw=clamp(2.57*(tuft-.30)+1.93*(meadow-.23)+.55*(blade-.5),-.55,.66);
     float fray=.53*clods-.67*straw+.91*wash-.54*basin;
     tread=mix(tread,smoothstep(.13,.85,tread+fray),closeLane*shoulder);
     float lipShade=4.*tread*(1.-tread)*shoulder;
     vec3 grassLight=mix(vec3(.51,.74,.66),vec3(1.46,1.22,.89),smoothstep(-.31,.32,straw));
     vec3 fineEarth=vec3(1.+clods*(1.-.58*earthRut));
     vec3 sodLight=mix(vec3(1.),mix(grassLight,fineEarth,tread)*(1.-.45*lipShade),closeLane);
     vec2 bankFall=sodStep.x*earthDy-sodStep.y*earthDx;
     float area=earthDx.x*earthDy.y-earthDx.y*earthDy.x;
     float bendScale=inversesqrt(dot(bankFall,bankFall)+56.*area*area+1e-16);
     tilt+=.184*lipShade*closeLane*sign(area)*bankFall.yx*bendScale;
`}

// On worn ground, let the same two tracks that collect rain turn towards
// the light. Sample both sides of the line in plan metres so a bend keeps
// its profile in a reflected view and while the visitor walks round it.
// A screen derivative of the interpolated wear would jump at every texel.
// A narrow lip of displaced grit rolls into a compressed bed. Differentiate
// the profile h = .047 t - .091 t², with t the wheel mask. A patch of
// loose stones softens the indentation.
function wheelRelief(material){
  const before=material.onBeforeCompile,key=material.customProgramCacheKey()
  material.customProgramCacheKey=()=>key+'-wheel-relief'
  material.onBeforeCompile=function(s,r){
    before.call(this,s,r)
    const hook='#include <lights_physical_fragment>'
    s.fragmentShader=s.fragmentShader.replace(hook,`
      float wheelSpan=max(dot(earthDx,earthDx),dot(earthDy,earthDy));
      float wheelCover=earthReach*endWear*(1.-earthPool)*(1.-smoothstep(.0036,.04,wheelSpan));
      if(wheelCover>.001&&track>.001){
        vec2 centre=(vec2(landPos.x,-landPos.z)-boundsXY.xy)/boundsXY.z;
        vec2 stepUV=vec2(.085,0.)/boundsXY.z;
        vec2 across=vec2(textureLod(lanes,centre+stepUV.xy,0.).r-textureLod(lanes,centre-stepUV.xy,0.).r,
                         textureLod(lanes,centre+stepUV.yx,0.).r-textureLod(lanes,centre-stepUV.yx,0.).r);
        float firmness=clamp(1.21-.76*chips-.43*grain.g,.54,1.);
        float fall=wheelCover*firmness*smoothstep(.001,.12,track);
        vec2 tilt=across*((.182*track-.047)/.17);
        vec3 turn=mat3(viewMatrix)*vec3(tilt.x,0.,-tilt.y);
        turn-=nonPerturbedNormal*dot(nonPerturbedNormal,turn);
        normal=normalize(normal+turn*fall);
        float rim=1.-smoothstep(.04,.33,abs(track-.27));
        diffuseColor.rgb*=1.+fall*(rim*(.08+.39*chips)-.15*track*track);
      }
      `+hook)
  }
}

// The hill and its slopes use one wear field. Gravel courts and thresholds
// can sit metres above it, so shade those floors with their own contacts.
// The rain shader limits both treatments to upward-facing ground.
export function rainOnTracks(site,scene,land,fixed,tex,{shadedCourt,modest,lite,screen}){
  const atlas=tex['ground-nor_gl'],dunes=site.terrain==='dunes'
  const moisture=dunes?'-.93':site.terrain==='valley'?'.31':'0.'
  const approach=approachWear(site)
  // Inlining each approach as constants produced black and violet grass
  // at Denbigh on Intel HD 4600 in lite mode. Share one expression and
  // supply the road as data. Its presence is part of rainGround's soil key.
  if(approach){
    const m=land.material,before=m.onBeforeCompile
    m.onBeforeCompile=function(s,r){
      before.call(this,s,r)
      s.uniforms.vergePath={value:approach.line}
      s.uniforms.vergeHalf={value:approach.half}
      s.fragmentShader='uniform vec4 vergePath; uniform float vergeHalf;\n'+s.fragmentShader
    }
  }
  // On dune sites trace.y starts at .61, including on worn roads. Use
  // the exposed sand mask and the signed depth of buried paths instead.
  rainGround(land.material,atlas,{
    soil:approach?.soil??'trodden',rut:'track*endWear',sky:'1.-.85*occluded-.56*loss',
    cover:dunes?'(1.-bank)*(1.-rippled)*smoothstep(-.96,.0,trace.x)*(1.-smoothstep(.7,.99,trace.y))':
      '(1.-bank)*(1.-smoothstep(.17,.91,trace.y))',
    moisture,lite,screen,roadAir:dunes?null:scene.fog?.color,turfMargin:lite?null:roadMargin
  })
  if(!lite)wheelRelief(land.material)
  const floor=fixed.find(m=>m.material.surfaceId===21)
  if(floor)rainGround(floor.material,atlas,{
    soil:'1.-.36*occluded',moisture:'-.27-occluded',
    sky:shadedCourt?'1.-.89*occluded-.56*shelter':'1.-.89*occluded',
    cover:'1.-.6*crownDamp',lite,screen
  })
  // Tenby's permanent hill is a separate rock receiver. Restrict its
  // finish to the existing narrow footpath between the doors.
  const summit=site.id==='tenby'&&fixed.find(m=>m.material.surfaceId===20)
  if(summit)rainGround(summit.material,atlas,{soil:'tread',cover:'tread',moisture:'-.74',lite,screen})
  return roadside(site,scene,land.geometry,tex['rock_pitted_mossy-Diffuse'],modest,approach)
}

// Read the final axes of the larger instanced stones. Keep their
// contact shadows on the actual road triangles. A crease, cut edge
// or steep lip cannot safely carry a single small planar patch.
export function* gravelShadows(scene,geometry,modest){
  if(modest)return
  const gravel=scene.getObjectByName('Road gravel')
  if(!gravel?.count)return
  const {position,wear}=geometry.attributes
  const axis=Array.from({length:Math.sqrt(position.count)},(_,i)=>position.getX(i))
  const at=groundAt(axis,position.array,wear.array,()=>[])
  const m=gravel.instanceMatrix.array
  for(let i=0;i<16*gravel.count;i+=16){
    const a=Math.hypot(m[i],m[i+2])
    if(a<.026)continue
    const x=m[i+12],y=-m[i+14],z=at(x,y)[0]
    const h=m[i+13]+m[i+5]-z
    if(!(h>.006))continue
    const d=1.68*a
    const w=at(x-d,y)[0],e=at(x+d,y)[0],n=at(x,y+d)[0],s=at(x,y-d)[0]
    const dx=(e-w)/(2*d),dy=(n-s)/(2*d)
    if(dx*dx+dy*dy>.21||Math.abs(e+w-2*z)>.002||Math.abs(n+s-2*z)>.002)continue
    // A path edge can meet the stone obliquely between those samples.
    // Test the corners of the visible footprint in its own orientation.
    const c=m[i]/a,t=-m[i+2]/a,r=2.29*a,b=2.36*Math.hypot(m[i+8],m[i+10])
    let gap=0
    for(let j=0;j<4;j++){
      const u=((j&1)-.5)*r,v=((j>>1)-.5)*b
      const east=u*c-v*t,north=u*t+v*c
      gap=Math.max(gap,Math.abs(at(x+east,y+north)[0]-z-east*dx-north*dy))
    }
    if(gap<.002)yield {x,y,z,dx,dy,c,s:t,r,b,h}
  }
}

// The existing close gravel at the entrance extends out to 26 m. Follow
// the graded roads farther into the ward, leaving the largest chips on
// the shoulders and gathering short stalks just beyond them.
function roadside(site,scene,geometry,grain,modest,approach){
  const wet=wetMargins(site),roads=[]
  let west=Infinity,south=Infinity,east=-Infinity,north=-Infinity,area=0,seed=3279
  for(const letter of site.id)seed=Math.imul(seed,31)+letter.charCodeAt(0)
  const paths=approach?.outer?[...site.paths,approach.outer]:site.paths
  for(const [x,y,X,Y,w,z=0,Z=0,kind='road'] of paths){
    if(kind!=='road')continue
    const length=Math.hypot(X-x,Y-y)
    if(length<.1)continue
    const half=w*.5,pad=half+1
    roads.push({x,y,z,dz:Z-z,half,length,c:(X-x)/length,s:(Y-y)/length})
    west=Math.min(west,x-pad,X-pad);south=Math.min(south,y-pad,Y-pad)
    east=Math.max(east,x+pad,X+pad);north=Math.max(north,y+pad,Y+pad)
    area+=length*w
  }
  if(!roads.length)return
  function cover(x,y,z){
    // The modern square has its own paving. Keep the edge of every
    // threshold clear of stalks that could stick up through the deck.
    if(site.id==='swansea'&&Math.abs(x+26.675)<15.5&&Math.abs(y-4)<22.5)return 0
    let nearest=1,gauge,offset
    for(const road of roads){
      const a=x-road.x,b=y-road.y,t=a*road.c+b*road.s
      if(t<0||t>road.length)continue
      const d=Math.abs(a*road.s-b*road.c)
      if(d-road.half>=nearest||Math.abs(z-road.z-road.dz*t/road.length)>.19)continue
      nearest=d-road.half;gauge=Math.min(road.half*.48,.73);offset=d
    }
    if(nearest>=.82||wet(x,y,z,.26))return 0
    for(const [u,v,w,d] of site.gates){
      if((u-x)**2+(v-y)**2<.25*(w*w+d*d)+.5)return 0
    }
    if(nearest>0)return site.terrain==='dunes'?0:-.68*(.82-nearest)
    return Math.abs(offset-gauge)<.22?.24:nearest>-.46?.94:.51
  }
  return groundScatter(scene,geometry,{cover,bounds:[west,south,east,north],grain,
    density:Math.min(8,2900/area),lite:modest,seed,contacts:gravelShadows(scene,geometry,modest)})
}
