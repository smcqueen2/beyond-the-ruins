import {cloudProjection} from './clouds.js'

// The iron batch also carries the blue-tinted panels of the rebuilt
// openings. Their UVs are in metres along the window, including the head.
export function glazing(site,scene,model){
  if(!site.lights?.length)return
  const sky=scene.getObjectByName('Sky')?.material.uniforms
  const material=model.find(m=>m.material.surfaceId===5)?.material
  if(!sky||!material)return
  const prior=material.onBeforeCompile,key=material.customProgramCacheKey()
  material.customProgramCacheKey=()=>key+'-glazing'
  material.onBeforeCompile=function(s,r){
    prior.call(this,s,r)
    Object.assign(s.uniforms,{
      hallSky:sky.panorama,hallKey:sky.keyDir,hallGain:sky.gain,
      hallTint:sky.tint,hallSoft:sky.soft
    })
    s.vertexShader='varying vec2 hallUV;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      hallUV=uv;
    `)
    s.fragmentShader=`
      uniform sampler2D hallSky;
      uniform vec3 hallKey,hallTint;
      uniform float hallGain,hallSoft;
      varying vec2 hallUV;
      ${cloudProjection}
    `+s.fragmentShader.replace('#include <opaque_fragment>',`
      if(vColor.b>1.55 && vColor.r<1.1){
        vec2 lead=vec2(hallUV.x*4.4+hallUV.y*2.86,hallUV.y*2.86-hallUV.x*4.4);
        vec2 cell=floor(lead);
        vec3 h=fract(cell.xyx*vec3(.1031,.1030,.0973));
        h+=dot(h,h.yzx+33.33);
        vec2 wobble=fract((h.xx+h.yz)*h.zy)-.5;
        vec3 dir=normalize(-vViewPosition)*mat3(viewMatrix);
        vec3 face=normal*mat3(viewMatrix);
        vec3 ray=reflect(dir,face);
        vec2 px=clamp(fwidth(lead),vec2(.002),vec2(2.));
        float fade=1.-smoothstep(.26,.94,max(px.x,px.y));
        ray.y+=.052*wobble.x*fade;
        ray.xz+=vec2(-face.z,face.x)*.056*wobble.y*fade;
        float top=smoothstep(-.18,.2,ray.y);
        vec3 skyGlass=textureLod(hallSky,cloudUV(ray,hallKey),3.).rgb;
        skyGlass=mix(skyGlass,vec3(dot(skyGlass,vec3(.21,.72,.07))),hallSoft*.73);
        vec3 viewLight=mix(vec3(.068,.079,.061),skyGlass,top)*hallTint*hallGain;
        float fresnel=.073+.61*pow(1.-clamp(abs(dot(face,dir)),0.,1.),5.);
        vec2 seam=.5-abs(fract(lead)-.5);
        vec2 coverage=(1.-smoothstep(.024-.5*px,.024+.5*px,seam))*min(vec2(1.),.055/px);
        float pane=1.-max(coverage.x,coverage.y)*fade;
        vec3 reflection=viewLight*fresnel*(1.+.28*wobble.y*fade);
        outgoingLight=outgoingLight*(.5+.24*pane)+reflection*pane;
      }
      #include <opaque_fragment>
    `)
  }
}
