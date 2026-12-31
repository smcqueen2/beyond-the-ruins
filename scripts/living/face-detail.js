import {residentLook} from '../../castles/ogmore/threejs/src/resident-look.mjs'

const {abs,min,max,sign}=Math
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const band=(x,centre,width)=>ease(1-abs(x-centre)/width)

// Keep the cast seed independent of the number of costume choices. Each
// fitted portrait has its own proportions, colouring and resting expression.
export function features({seed,source,role}){
  let state=seed^0x45d9f3b
  for(const c of role)state=Math.imul(state^c.charCodeAt(0),16777619)
  function pick(){
    state^=state<<13
    state^=state>>>17
    state^=state<<5
    return (state>>>0)/4294967296
  }
  const unit=()=>2*pick()-1
  return {
    eye:source==='carrier'?.182:source==='shepherd'?.177:.175,
    lip:{watchman:.102,walker:.105,shepherd:.110,carrier:.118}[source],
    chin:unit(),mouth:unit(),cheek:unit(),smirk:unit(),bridge:unit(),tip:unit(),
    spacing:unit(),slant:unit(),brow:unit(),browArc:unit(),sides:unit(),
    freckles:pick(),flush:unit(),tan:unit(),iris:pick(),age:pick(),
    beard:Math.floor(6*pick()),stubble:pick(),silver:pick(),
    warmth:pick(),response:pick(),reserve:pick()
  }
}

// The three ladies share a carrier head. Couple the lower jaw to the
// cheek fullness, chin projection and nose, retaining small personal
// offsets inside the original fitting ranges. No new random draw.
const outlines=[
  [.046,.36,-.0018,-.24],
  [.066,-.22,.0048,.32],
  [-.067,.119,.0014,.036]
]
export function outline(look){
  if(look.role!=='lady')return
  const [jaw,cheeks,depth,nose]=outlines[(look.seed>>>4)%outlines.length]
  look.jaw=jaw+.25*look.jaw
  look.cheeks=cheeks+.25*look.cheeks
  look.depth=depth+.25*look.depth
  look.nose=nose+.25*look.nose
}

// Median sRGB sampled on the cheek and lower neck of the four local
// portraits. The same tint drives the mapped skin, the distance
// head, the throat and every bare arm. No bitmap is needed at distance.
const swatches={
  walker:  [0xd7a384,0xb58c6f],
  watchman:[0xca9981,0xaa7e64],
  shepherd:[0xcf9176,0xba866c],
  carrier: [0xc38669,0xbc8765]
}
export function matchSkin(T,look){
  const f=features(look)
  const [cheek,neck]=swatches[look.source]
  const depth=look.tone*(.939+.143*f.tan)
  f.tint=new T.Color().setRGB(1,.974+.064*f.tan,.862+.211*look.skinWarmth+.056*f.tan)
    .multiplyScalar(depth)
  // Use the same linear-space balance as the unshaded resident skin.
  // Retain a little of the worker's original colour on exposed hands.
  const light=new T.Color().setRGB(1.035,1,.985).multiply(f.tint)
  const tint=new T.Color().setHex(cheek).lerp(new T.Color().setHex(look.skin),.05)
  look.skin=tint.multiply(light).getHex()
  look.throat=tint.setHex(neck).multiply(light).getHex()
  return f
}

// Fit in the GLB's neck frame before the common 0.84 scale. Carry the
// eyeball, both lids and lashes together under a small shear, leaving
// their opening and closure distances unchanged. Fade out before hair,
// shoulders, caps and helmets. The original UVs and maps stay shared.
export function shape(face,look,f){
  const g=face.geometry,p=g.attributes.position
  const morph=name=>g.morphAttributes.position[face.morphTargetDictionary[name]]
  const smile=morph('Smile'),lift=morph('Lift')
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),u=abs(x)
    const jaw=min(1,max(0,(.156-y)/.082))
    let taper=1-.55*ease((.043-y)/.046)
    if(look.role==='falconer'&&y<.072){
      // The lower edge of a cropped neck can protrude over the shirt
      // as the keeper turns. Tuck it inside the fitted throat, fading
      // the correction out below the point of the chin.
      const exposed=ease((.072-y)/.038)*(1-ease((z-.08)/.026))
      const fit=(.051+.011*ease((y-.018)/.039))/max(.001,Math.hypot(x,z))
      taper-=exposed*max(0,taper-fit)
    }
    const nose=ease((z-.107)/.028)*band(x,0,.044)*band(y,f.lip+.028,.037)
    const cheek=ease((z-.036)/.048)*band(u,.053,.048)*band(y,.133,.046)
    const front=ease((z-.046)/.049)*ease((.09-u)/.029)*ease((.225-y)/.027)*ease((y-.029)/.029)
    const chin=front*ease((f.lip-.006-y)/.028)
    const lips=front*band(y,f.lip,.027)*ease((.052-u)/.026)
    const orbit=front*ease((y-f.eye+.036)/.019)*ease(u/.014)
    const brow=orbit*ease((y-f.eye-.002)/.016)
    const ridge=front*band(x,0,.02)*band(y,f.eye-.014,.043)
    const mouthCorner=lips*ease(u/.023)
    const dx=sign(x)*(.0031*orbit*f.spacing+.0029*mouthCorner*f.mouth)
      +.0008*nose*f.sides
    const dy=.0048*chin*f.chin+.0028*cheek*f.cheek+.0036*nose*f.tip
      +mouthCorner*(.0017*f.smirk+.001*sign(x)*f.sides)
      +orbit*(u-.031)*.075*f.slant+brow*(.0037*f.brow+.0024*f.browArc*band(u,.039,.02))
    const dz=.0041*ridge*f.bridge+.0033*chin*f.mouth+.0023*lips*f.smirk
    p.setXYZ(i,(x*(1+.87*jaw*look.jaw+.153*cheek*look.cheeks+.245*nose*look.nose)+dx)*taper,
      y+dy,(z+look.depth*jaw+.013*nose*look.nose+.01*cheek*look.cheeks+dz)*taper)
    // Let one side respond slightly more without adding a morph target.
    smile.setY(i,smile.getY(i)*(1+.17*sign(x)*f.sides))
    lift.setY(i,lift.getY(i)*(1-.19*sign(x)*f.sides))
  }
  // The watchman's static profiles displace vertices without normals.
  // Before animating, sample the final profile once for the lighting.
  // Restore the private rest positions so the GPU applies the blend once.
  const profile=look.source==='watchman'
  if(profile){
    const fitted=p.clone(),point=face.position.clone()
    for(let i=0;i<p.count;i++){
      face.getVertexPosition(i,point)
      fitted.setXYZ(i,point.x,point.y,point.z)
    }
    g.setAttribute('position',fitted)
  }
  g.computeVertexNormals()
  if(profile)g.setAttribute('position',p)
}

// Keep Ogmore's filtered whisker and clump functions. Fit the moustache
// to the source lip and vary the cheek line and extent of each cut.
export const portraitLook={...residentLook,beard:residentLook.beard
  .replace('float line=86.', 'y-=beardCut.x; float line=86.+beardCut.y')
  .replace('smoothstep(19.,30.,x)','smoothstep(21.,33.,x)')
  .replace('max(chin*mouth,lip)',
    'max(chin*mouth*(1.-smoothstep(beardCut.z,beardCut.z+15.,x)),lip*beardCut.w)')}

const colour=`
  // Keep the painted highlights and dark pupils. Tint only midtones
  // on the moving cornea. Skin detail follows the undeformed UV surface.
  float irisLuma=dot(diffuseColor.rgb,vec3(.24,.66,.10));
  float irisBand=smoothstep(.012,.065,irisLuma)*(1.-smoothstep(.19,.39,irisLuma));
  diffuseColor.rgb=mix(diffuseColor.rgb,irisLuma*irisTint,.76*eye*irisBand);
  vec3 mm=complexion.xyz*1000.;
  #ifdef HOUSEHOLD_FRINGE
    float frame=max(smoothstep(190.,209.,mm.y),smoothstep(54.,68.,abs(mm.x)));
    float lock=frame*(1.-smoothstep(.014,.068,irisLuma));
    float direction=mm.x*2.73-mm.y*.94+.41*mm.z;
    float fibre=.15*sin(direction)*(1.-smoothstep(.7,3.,fwidth(direction)));
    diffuseColor.rgb+=fringeTone*lock*(.38+2.12*sqrt(irisLuma)+fibre);
  #endif
  vec2 facePoint=vec2(abs(mm.x),mm.y-faceTone.w);
  float skinWeight=flesh*smoothstep(74.,117.,mm.z);
  float orbit=1.-smoothstep(4.,16.,abs(facePoint.x-34.)*.38+abs(facePoint.y+13.));
  float brow=1.-smoothstep(4.,12.,abs(facePoint.x-34.)*.21+abs(facePoint.y-17.));
  diffuseColor.rgb*=1.-skinWeight*(faceTone.z*orbit+faceTone.y*brow);
  diffuseColor.rgb*=1.+vec3(.057,-.14,-.126)*faceTone.x*cheek*skinWeight;
  vec2 patchUV=mm.xy*vec2(.195,.214)+mm.z*vec2(.036,-.027)+sunSpots.y;
  vec2 cellUV=floor(patchUV);
  vec3 r=fract(cellUV.xyx*vec3(.1031,.103,.0973));
  r+=dot(r,r.yzx+33.33);
  vec3 spot=fract((r.xxy+r.yzz)*r.zyx);
  float aa=clamp(length(fwidth(patchUV))*.46,.012,.39);
  float radius=.067+.096*spot.z;
  float d=length(fract(patchUV)-.22-.56*spot.xy);
  float freckles=(1.-smoothstep(radius-aa,radius+aa,d))*smoothstep(.35,.71,spot.x);
  float sun=1.-smoothstep(4.,24.,abs(facePoint.y+30.)+.38*max(0.,facePoint.x-46.));
  diffuseColor.rgb*=1.-vec3(.49,.71,.68)*skinWeight*freckles*sun*sunSpots.x*(1.-smoothstep(.17,.39,aa));
`

export function complexion(face,look,f){
  // Left includes a little supporting lid motion. Only the two eye
  // spheres travel over 0.8 mm in all four GLBs. Keep the wet corneal
  // reflection and iris colour off the lashes and the closed lids.
  const g=face.geometry,shift=g.morphAttributes.position[face.morphTargetDictionary.Left]
  for(let i=0;i<shift.count;i++){
    const travel=Math.hypot(shift.getX(i),shift.getY(i),shift.getZ(i))
    g.attributes.cornea.setX(i,travel>.0008?1:0)
  }
  const material=face.material,prepare=material.onBeforeCompile
  const key=material.customProgramCacheKey()
  material.customProgramCacheKey=()=>key+'-living-portrait-1'
  const tints=[[.87,1.12,1.22],[1.36,1.01,.61],[1.72,.98,.51],[.97,1.15,.83],[1.14,1.09,.67]]
  const tint=tints[Math.floor(tints.length*f.iris)]
  const cut=[[0,68,.53],[-12,71,.24],[-6,21,.81],[-18,58,.87],[7,73,.92],[-7,69,1.04]][f.beard]
  material.color.multiply(f.tint)
  material.onBeforeCompile=(shader,renderer)=>{
    prepare.call(material,shader,renderer)
    const u=shader.uniforms
    u.irisTint={value:tint}
    u.faceTone={value:[f.flush,.18*f.browArc+.075,.165*f.age,1000*f.eye]}
    u.sunSpots={value:[.85*f.freckles**2,91*f.iris]}
    if(look.lady){
      u.fringeTone={value:material.color.clone().setHex(look.hair).multiplyScalar(.78)}
      shader.fragmentShader='#define HOUSEHOLD_FRINGE\nuniform vec3 fringeTone;\n'+shader.fragmentShader
    }else{
      u.beardCut={value:[1000*f.lip-102,...cut]}
      if(!look.armour){
        u.hairTint.value.setHex(look.hair).multiplyScalar(.48+.39*f.stubble)
        const density=[.09,.47,.96,.92][look.beard]*(.79+.28*f.stubble)
        u.beard.value.set(density,look.beard===3?.36+.31*f.silver:.13*f.silver)
      }
    }
    shader.fragmentShader=`uniform vec4 faceTone, beardCut;
      uniform vec2 sunSpots;
      uniform vec3 irisTint;
    `+shader.fragmentShader.replace('#include <metalnessmap_fragment>',
      colour+'#include <metalnessmap_fragment>')
  }
}

// Individual resting brow and smile, preserving the paired eye target
// and the scene clock. Re-evaluate on each frame, including after pause.
export function reactions(face,f,motion){
  const keys=face.morphTargetDictionary,weights=face.morphTargetInfluences
  return (t,dip,turn,gaze)=>{
    motion(t,dip,turn,0,gaze)
    const open=1-weights[keys.Blink]
    const response=.61+.58*f.response
    weights[keys.Focus]=min(.93,.82*weights[keys.Focus]+.193*f.reserve*open)
    weights[keys.Lift]=min(.65,response*weights[keys.Lift]+.069*(1-f.reserve))
    const smile=gaze?.smile??weights[keys.Smile]
    weights[keys.Smile]=min(.65,.122*f.warmth+smile*(.46+.79*f.warmth))
    if(keys.Speak!==undefined)weights[keys.Speak]=gaze?min(1,gaze.speak*(.84+.25*f.response)):0
  }
}
