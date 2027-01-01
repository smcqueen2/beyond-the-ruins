import * as T from 'three'
import {cloudDrift,driftRay} from '../../../../scripts/cloud-drift.mjs'
// Use the same projection, colour treatment and horizon on the dome
// and in open water. The water material already has direct sun glints.
export const skyRadiance = /* glsl */ `
  ${driftRay}
  vec3 skyRadiance(vec3 d, sampler2D panorama, float bloom, float solarDisc) {
   vec3 sampleDir=cloudRay(d,keyDir);
   float turn=atan(sampleDir.z,sampleDir.x)-atan(keyDir.z,keyDir.x);
   float tilt=1.59*length(keyDir.xz)/max(.15,keyDir.y);
   float elevation=atan(max(.001,sampleDir.y)*tilt,length(sampleDir.xz));
   vec2 uv=vec2(.596+turn/6.2831853,.5+elevation/3.1415926);
   #ifdef WATER_SKY
   // The reflected ray already contains screen-space derivatives. The
   // heritage sky has a single level, so sampling it needs no gradient.
   vec3 c=textureLod(panorama,uv,0.).rgb;
   #else
   // The longitude jumps by one turn across atan's branch cut. Avoid
   // choosing the coarsest mip for just the two pixels at that seam.
   vec2 dx=dFdx(uv),dy=dFdy(uv);
   dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
   vec3 c=textureGrad(panorama,uv,dx,dy).rgb;
   #endif
   float l=dot(c,vec3(.213,.715,.072));
   // Preserve the blue openings in the panorama between the warm
   // cloud banks. Diffuse skies keep their lower contrast.
   float blue=(1.-soft)*smoothstep(.016,.125,c.b-c.r);
   c*=mix(vec3(1.),vec3(.72,.91,1.15),blue);
   c=mix(c,vec3(.76,.84,.92)*(.23+.66*l),soft);
   c=c*gain*tint+(1.-soft)*(pow(bloom,25.)*.19+pow(bloom,650.)*solarDisc)*tint;
   vec3 horizon=air*mix(vec3(.91,.96,1.05),vec3(1.38,1.2,1.04),pow(bloom,4.)*(1.-soft));
   return mix(horizon,c,smoothstep(.012,.195,d.y));
  }
`

// The bright cloud in the equirectangular photograph lies at (0.596,0.179).
// Align that bearing and altitude with the key light in the world and mirror.
export function daylight(scene,panorama){
 const u={panorama:{value:panorama},keyDir:{value:new T.Vector3()},air:{value:new T.Color()},soft:{value:0},gain:{value:1},tint:{value:new T.Color()}}
 u.cloudDrift=cloudDrift()
 scene.background=null
 scene.fog=new T.FogExp2(0xc9d1da,.0036)
 // Keep vertical density per fragment, including in the water reflection.
 T.ShaderChunk.fog_pars_vertex+='\n#ifdef USE_FOG\nvarying vec3 pathToEye;\n#endif\n'
 T.ShaderChunk.fog_vertex+='\n#ifdef USE_FOG\npathToEye=mvPosition.xyz*mat3(viewMatrix);\n#endif\n'
 T.ShaderChunk.fog_pars_fragment+='\n#ifdef USE_FOG\nvarying vec3 pathToEye;\n#endif\n'
 T.ShaderChunk.fog_fragment='{\n'+T.ShaderChunk.fog_fragment.replace('#ifdef USE_FOG','#ifdef USE_FOG\nvec3 hazeColour=fogColor;').replace(
  'float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );',
  `float rise=pathToEye.y;
   float start=max(0.,cameraPosition.y-5.);
   float endH=max(0.,cameraPosition.y+rise-5.);
   float dh=(endH-start)*.023;
   float column=exp(-.023*start)*(abs(dh)<.002?1.:(1.-exp(-dh))/dh);
   // Keep the nearby masonry clear. Haze builds fastest through the
   // valley floor and when the line of sight points into the sun.
   vec3 line=normalize(pathToEye);
   float forward=0.;
   #if (defined(STANDARD) || defined(LAMBERT)) && NUM_DIR_LIGHTS > 0
    vec3 sunBearing=directionalLights[0].direction*mat3(viewMatrix);
    float sunlit=clamp(directionalLights[0].color.g*.32,0.,1.);
    forward=pow(max(dot(line,sunBearing),0.),4.)*sunlit;
   #endif
   float optical=max(0.,length(pathToEye)-10.)*fogDensity*(.19+.81*column);
   // Low suspended moisture separates overlapping ridges, particularly
   // across a valley. Its cool tint falls away into the dome's horizon.
   float lowAir=column*(1.-smoothstep(.2,1.5,optical));
   float fogFactor=1.-exp(-optical*(.077+.13*lowAir+.81*optical)*(.91+.87*forward));
   vec3 valleyTint=mix(vec3(.91,.96,1.05),vec3(.71,.89,1.13),lowAir);
   hazeColour*=mix(valleyTint,vec3(1.38,1.2,1.04),forward);`)
  .replace('fogColor, fogFactor','hazeColour, fogFactor')+'\n}\n'
 const dome=new T.Mesh(new T.SphereGeometry(1,48,24),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,depthTest:false,uniforms:u,
  vertexShader:`varying vec3 ray;
   void main(){ray=position;gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*ray,1.)).xyww;}`,
  fragmentShader:`varying vec3 ray;
  uniform sampler2D panorama;
  uniform vec3 keyDir,air,tint;
  uniform float gain,soft;
  ${skyRadiance}
  void main(){
   vec3 d=normalize(ray);
   float bloom=clamp(dot(keyDir,d),0.,1.);
   gl_FragColor=vec4(skyRadiance(d,panorama,bloom,2.7),1.);
  }`
 }))
 dome.name='Sky';dome.frustumCulled=false;dome.renderOrder=-1000
 scene.add(dome)
 return (i,dir)=>{
  u.keyDir.value.copy(dir)
  u.soft.value=i===3?1:0
  u.gain.value=[1.54,1.46,1.74,1.29][i]
  u.tint.value.setHex([0xfffaf4,0xffead6,0xf6faff,0xf3f7ff][i])
  u.air.value.setHex([0xb9c6d0,0xd8d3cb,0xc5d4dd,0xbbc6cf][i])
  scene.fog.color.copy(u.air.value)
  scene.fog.density=[.00365,.00475,.00328,.0047][i]
 }
}
