import {cloudProjection} from './clouds.js'

// The iron batch also carries the blue-tinted panels of the rebuilt
// openings. Their UVs are in metres along the window, including the head.
export function glazing(site,scene,model){
  if(!site.lights?.length)return
  const sky=scene.getObjectByName('Sky')?.material.uniforms
  const material=model.find(m=>m.material.surfaceId===5)?.material
  if(!sky||!material)return
  glass(material,sky,false)
}

// Laugharne uses a dark slate block behind the mullions. Mark only
// the front of each tier, including the single tier over the estuary.
// Plain infill has no tile courses. Reuse the spare roofPart bytes
// for coordinates on the glass, keeping its type and original UVs.
export function bayWindows(site,scene,model){
  if(site.id!=='laugharne')return
  const sky=scene.getObjectByName('Sky')?.material.uniforms
  const slate=model.find(m=>m.material.surfaceId===2&&m.geometry.attributes.roofPart)
  if(!slate||!sky)return
  const {position:p,roofPart:part}=slate.geometry.attributes
  const faces=new Map()
  for(const [poly,lo,hi,kind] of site.solids){
    if(kind!=='tile'||poly.length!==4||Math.abs(hi-lo-2.14)>.001)continue
    const [[x,y],[u,v]]=poly
    if(Math.abs(Math.hypot(x-u,y-v)-3.38)>.001)continue
    faces.set(Math.fround(lo),[x,-y,u,-v,hi].map(Math.fround))
  }
  let count=0
  for(let i=0;i<p.count-3;i++){
    const face=faces.get(p.getY(i))
    if(!face||part.getX(i)!==0)continue
    const [x,z,u,v,h]=face
    if(p.getX(i)!==x||p.getZ(i)!==z||p.getX(i+1)!==u||p.getZ(i+1)!==v||
       p.getY(i+1)!==p.getY(i)||p.getY(i+2)!==h||p.getY(i+3)!==h||
       p.getX(i+2)!==u||p.getZ(i+2)!==v||p.getX(i+3)!==x||p.getZ(i+3)!==z)continue
    count++
    for(let j=0;j<4;j++)part.setXYZW(i+j,0,j===1||j===2?1:0,j<2?0:1,count)
  }
  if(count)glass(slate.material,sky,true)
}

function glass(material,sky,bay){
  const prior=material.onBeforeCompile,key=material.customProgramCacheKey()
  material.customProgramCacheKey=()=>key+(bay?'-bay-glazing':'-glazing')
  material.onBeforeCompile=function(s,r){
    prior.call(this,s,r)
    Object.assign(s.uniforms,{
      hallSky:sky.panorama,hallKey:sky.keyDir,hallGain:sky.gain,
      hallTint:sky.tint,hallSoft:sky.soft
    })
    if(!bay)s.vertexShader='varying vec2 hallUV;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      hallUV=uv;
    `)
    s.fragmentShader=`
      uniform sampler2D hallSky;
      uniform vec3 hallKey,hallTint;
      uniform float hallGain,hallSoft;
      ${bay?'':'varying vec2 hallUV;'}
      ${cloudProjection}
    `+s.fragmentShader.replace('#include <opaque_fragment>',`
      ${bay?`
      if(slatePart.x<.5&&slatePart.w>.5){
        vec2 hallUV=slatePart.yz*vec2(3.38,2.14);
        hallUV.x-=1.69;
      `:'if(vColor.b>1.55 && vColor.r<1.1){'}
        vec2 lead=vec2(hallUV.x*4.4+hallUV.y*2.86,hallUV.y*2.86-hallUV.x*4.4);
        vec2 cell=floor(lead)${bay?'+slatePart.w*31.':''};
        vec3 h=fract(cell.xyx*vec3(.1031,.1030,.0973));
        h+=dot(h,h.yzx+33.33);
        vec2 wobble=fract((h.xx+h.yz)*h.zy)-.5;
        vec3 dir=normalize(-vViewPosition)*mat3(viewMatrix);
        vec3 face=${bay?'nonPerturbedNormal':'normal'}*mat3(viewMatrix);
        vec3 ray=reflect(dir,face);
        vec2 px=clamp(fwidth(lead),vec2(.002),vec2(2.));
        float fade=1.-smoothstep(.26,.94,max(px.x,px.y));
        ${bay?`
          // Let the reflected cloud bend slightly across each light.
          // Fade the bend with the lead when the diamonds are unresolved.
          vec2 bow=(fract(lead)-.5)*(.72+.61*wobble);
          wobble=.71*wobble+.46*vec2(bow.x+bow.y,bow.y-bow.x);
        `:''}
        ray.y+=.052*wobble.x*fade;
        ray.xz+=vec2(-face.z,face.x)*.056*wobble.y*fade;
        float top=smoothstep(-.18,.2,ray.y);
        vec3 skyGlass=textureLod(hallSky,cloudUV(ray,hallKey),3.).rgb;
        ${bay?`
          // Match the sky dome's diffuse ceiling under cloud. A little
          // of the broad sky scatters through the uneven outer surface.
          float luma=dot(skyGlass,vec3(.213,.715,.072));
          skyGlass=mix(skyGlass,vec3(.76,.84,.92)*(.163+.78*luma),hallSoft);
          skyGlass=mix(skyGlass,vec3(.31,.39,.47),.19);
        `:'skyGlass=mix(skyGlass,vec3(dot(skyGlass,vec3(.21,.72,.07))),hallSoft*.73);'}
        vec3 viewLight=mix(vec3(.068,.079,.061),skyGlass,top)*hallTint*hallGain;
        float fresnel=.073+.61*pow(1.-clamp(abs(dot(face,dir)),0.,1.),5.);
        vec2 seam=.5-abs(fract(lead)-.5);
        vec2 coverage=(1.-smoothstep(.024-.5*px,.024+.5*px,seam))*min(vec2(1.),.055/px);
        float pane=1.-max(coverage.x,coverage.y)*fade;
        vec3 reflection=viewLight*fresnel*(1.+.28*wobble.y*fade);
        ${bay?`
          // Shade close to the existing uprights and the horizontal rail.
          // The slate's shallow grooves do not continue across the lights.
          float jamb=abs(fract(hallUV.x/.55+.5)-.5)*.55;
          float rail=min(abs(hallUV.y-1.465)-.055,min(hallUV.y,2.14-hallUV.y));
          float inset=smoothstep(0.,.094,min(jamb-.051,rail));
          float glassFalloff=(.42+1.19*inset)*(1.+.34*wobble.x*fade);
          vec3 silver=mix(vec3(.78,.95,.88),vec3(1.09,1.,.95),.48+wobble.y*fade);
          outgoingLight=.25*totalDiffuse+reflection*silver*pane*glassFalloff;
        `:'outgoingLight=outgoingLight*(.5+.24*pane)+reflection*pane;'}
      }
      #include <opaque_fragment>
    `)
  }
}
