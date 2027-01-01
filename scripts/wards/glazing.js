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

// Laugharne's projecting bays and Kidwelly's chapel and gate lights
// use slate behind the opening. Mark just the outward faces. Plain
// infill has no tile courses, so its last three roofPart bytes are free.
export function slateWindows(site,scene,model){
  const arch=site.id==='kidwelly'
  if(!arch&&site.id!=='laugharne')return
  const sky=scene.getObjectByName('Sky')?.material.uniforms
  const slate=model.find(m=>m.material.surfaceId===2&&m.geometry.attributes.roofPart)
  if(!slate||!sky)return
  const {position:p,roofPart:part}=slate.geometry.attributes
  const faces=new Map()
  for(const [poly,lo,hi,kind] of site.solids){
    if(kind!=='tile'||poly.length!==4)continue
    const [[x,y],[u,v],[a,b]]=poly,width=Math.hypot(x-u,y-v)
    let sill=0
    if(arch){
      // Keep the same panes across the stepped head. The two gate
      // lights and the chapel lights use different depths of relief.
      const depth=Math.hypot(a-u,b-v)
      if(Math.abs(depth-.09)<.001&&width<=.841)sill=lo>7?7.41:3.4
      else if(Math.abs(depth-.045)<.001&&width<=.641)sill=lo>10?10.05:6.45
      else continue
    }else if(Math.abs(hi-lo-2.14)>.001||Math.abs(width-3.38)>.001)continue
    const key=Math.fround(lo)
    if(!faces.has(key))faces.set(key,[])
    faces.get(key).push([x,-y,u,-v,hi,width,sill].map(Math.fround))
  }
  let count=0
  for(let i=0;i<p.count-3;i++){
    const row=faces.get(p.getY(i))
    if(!row||part.getX(i)!==0)continue
    const face=row.find(([x,z])=>p.getX(i)===x&&p.getZ(i)===z)
    if(!face)continue
    const [x,z,u,v,h,width,sill]=face
    if(p.getX(i+1)!==u||p.getZ(i+1)!==v||
       p.getY(i+1)!==p.getY(i)||p.getY(i+2)!==h||p.getY(i+3)!==h||
       p.getX(i+2)!==u||p.getZ(i+2)!==v||p.getX(i+3)!==x||p.getZ(i+3)!==z)continue
    count++
    // Store the centre offset and half-span at 5 mm intervals. The
    // sill code identifies each vertical run, including all its slices.
    const half=Math.round(width*100)
    for(let j=0;j<4;j++){
      const right=j===1||j===2
      if(arch)part.setXYZW(i+j,0,128+(right?half:-half),half,Math.round(sill*20))
      else part.setXYZW(i+j,0,right?1:0,j<2?0:1,count)
    }
  }
  if(count)glass(slate.material,sky,site.id)
}

// Separate, two-sided sheets spanning true openings. Unlike the opaque
// slate and iron batches, these let a little of the room show through.
export function leadedGlass(material,sky){
  material.transparent=true
  material.depthWrite=false
  material.forceSinglePass=true
  glass(material,sky,false,true)
  return material
}

function glass(material,sky,bay,sheet=false){
  const prior=material.onBeforeCompile,key=material.customProgramCacheKey()
  const arch=bay==='kidwelly'
  material.customProgramCacheKey=()=>key+(sheet?'-leaded-sheet':bay?'-'+bay+'-glazing':'-glazing')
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
        ${arch?`
        float sill=floor(slatePart.w+.5)*.05;
        bool upper=abs(sill-7.4)<.02;
        if(upper)sill=7.41;
        float y=cameraPosition.y-(vViewPosition*mat3(viewMatrix)).y;
        vec2 hallUV=vec2((slatePart.y-128.)/200.,y-sill);
        `:`
        vec2 hallUV=slatePart.yz*vec2(3.38,2.14);
        hallUV.x-=1.69;
        `}
      `:sheet?'{':'if(vColor.b>1.55 && vColor.r<1.1){'}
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
        ${bay||sheet?`
          // Let the reflected cloud bend slightly across each light.
          // Fade the bend with the lead when the diamonds are unresolved.
          vec2 bow=(fract(lead)-.5)*(.72+.61*wobble);
          wobble=.71*wobble+.46*vec2(bow.x+bow.y,bow.y-bow.x);
        `:''}
        ray.y+=.052*wobble.x*fade;
        ray.xz+=vec2(-face.z,face.x)*.056*wobble.y*fade;
        float top=smoothstep(-.18,.2,ray.y);
        vec3 skyGlass=textureLod(hallSky,cloudUV(ray,hallKey),3.).rgb;
        ${bay||sheet?`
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
        ${sheet?`
          // Opaque lead, slightly uneven glass and a softer transmission
          // at grazing angles. Filter the lattice away in distant views.
          vec3 tint=mix(vec3(.74,.96,.87),vec3(1.,1.,.95),.5+wobble.x*fade);
          // A downward view still catches diffuse skylight on the ripples.
          vec3 scatter=mix(vec3(.22,.29,.32),skyGlass,.36)*hallTint*hallGain;
          vec3 body=outgoingLight*.24+scatter*.16+viewLight*.036;
          vec3 leadLight=vec3(.004,.005,.005)+.055*totalDiffuse;
          vec3 quarry=tint*(body+reflection*1.48)*(1.+.52*wobble.y*fade);
          outgoingLight=mix(leadLight,quarry,pane*pane);
          diffuseColor.a=mix(1.,mix(diffuseColor.a,1.,fresnel),pane);
        `:bay?`
          ${arch?`
          // Trace the chapel's parabolic head and the gate's
          // elliptical head inside their stepped masonry surrounds.
          bool chapel=upper||sill<4.;
          float reach=upper?.42:(chapel?.205:.32);
          float across=clamp(abs(hallUV.x)/reach,0.,1.);
          float head=chapel?.55*(1.-across*across):.402*sqrt(1.-across*across);
          float height=(upper?2.62:(chapel?1.24:1.4))+head;
          float jamb=reach-abs(hallUV.x);
          if(upper)jamb=min(jamb,max(abs(hallUV.x)-.0385,hallUV.y-2.76));
          float rail=min(hallUV.y,height-hallUV.y);
          float inset=smoothstep(.002,.083,min(jamb,rail));
          float reveal=smoothstep(-.012,.026,min(slatePart.z/200.-abs(hallUV.x),rail));
          float grazing=abs(dot(dir,face));
          // Deep returns shade reflections when looking across an opening.
          reflection*=mix(.35,.97,smoothstep(.24,.8,grazing))*mix(.11,1.,reveal);
          `:`
          // Shade close to the existing uprights and the horizontal rail.
          // The slate's shallow grooves do not continue across the lights.
          float jamb=abs(fract(hallUV.x/.55+.5)-.5)*.55;
          float rail=min(abs(hallUV.y-1.465)-.055,min(hallUV.y,2.14-hallUV.y));
          float inset=smoothstep(0.,.094,min(jamb-.051,rail));
          `}
          float glassFalloff=(.42+1.19*inset)*(1.+.34*wobble.x*fade);
          vec3 silver=mix(vec3(.78,.95,.88),vec3(1.09,1.,.95),.48+wobble.y*fade);
          ${arch?`
          vec3 came=vec3(.083,.076,.064)*min(totalDiffuse,vec3(.42))*(1.-pane);
          outgoingLight=vec3(.004,.005,.006)*(.5+.5*inset)+came;
          `:'outgoingLight=.25*totalDiffuse;'}
          outgoingLight+=reflection*silver*pane*glassFalloff;
        `:'outgoingLight=outgoingLight*(.5+.24*pane)+reflection*pane;'}
      }
      #include <opaque_fragment>
    `)
  }
}
