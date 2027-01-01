import {driftRay} from '../cloud-drift.mjs'

// Keep the panorama's bright spot aligned with the key, including in
// the low resolution water fallback. Below it, relax the angular stretch
// so the photograph's low clouds stay clear of the horizon haze.
export const cloudProjection=`
  ${driftRay}
  vec2 cloudUV(vec3 ray,vec3 key){
    vec3 d=cloudRay(ray,key);
    float turn=atan(d.z,d.x)-atan(key.z,key.x);
    float tilt=1.59*length(key.xz)/max(.15,key.y);
    tilt=mix(1.,tilt,smoothstep(.03,key.y,d.y));
    float up=atan(max(.001,d.y)*tilt,length(d.xz));
    return vec2(.596+turn/6.2831853,.5+up/3.1415926);
  }`

export function clouds(scene){
  const dome=scene.getObjectByName('Sky')
  // The dome is drawn at the far plane. Reject samples already covered
  // by the castle and land before doing the panorama lookup.
  dome.renderOrder=1000
  dome.material.depthTest=true
  dome.material.fragmentShader=`
    varying vec3 ray;
    uniform sampler2D panorama;
    uniform vec3 keyDir,air,tint;
    uniform float gain,soft;
    ${cloudProjection}
    void main(){
      vec3 d=normalize(ray);
      vec2 uv=cloudUV(d,keyDir);
      // Ignore whole turns at atan's longitude seam when choosing a mip.
      vec2 dx=dFdx(uv),dy=dFdy(uv);
      dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
      vec3 c=textureGrad(panorama,uv,dx,dy).rgb;
      float l=dot(c,vec3(.213,.715,.072));
      float bloom=max(0.,dot(keyDir,d));
      float blue=(1.-soft)*smoothstep(.016,.125,c.b-c.r);
      c*=mix(vec3(1.),vec3(.73,1.12,1.45),blue);
      c+=vec3(.012,.029,.037)*blue*(1.-smoothstep(.12,.66,d.y));
      c=mix(c,vec3(.76,.84,.92)*(.163+.78*l),soft);
      c=c*gain*tint+(1.-soft)*(pow(bloom,25.)*.19+pow(bloom,650.)*2.7)*tint;
      gl_FragColor=vec4(c,1.);
      // In lighter 3D, match the materials' direct display conversion.
      // In the full viewer both operations leave linear light for post.
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      vec3 horizon=linearToOutputTexel(vec4(air,1.)).rgb
        *mix(vec3(.91,.96,1.05),vec3(1.38,1.2,1.04),pow(bloom,4.)*(1.-soft));
      gl_FragColor.rgb=mix(horizon,gl_FragColor.rgb,smoothstep(.005,.116,d.y));
    }`
  return dome.material.uniforms.cloudDrift
}
