import * as T from 'three'
// The bright cloud in the equirectangular photograph lies at (0.596,0.179).
// Align that bearing and altitude with the key light in the world and mirror.
export function daylight(scene,panorama){
 const u={panorama:{value:panorama},keyDir:{value:new T.Vector3()},air:{value:new T.Color()},soft:{value:0},gain:{value:1},tint:{value:new T.Color()}}
 scene.background=null
 scene.fog=new T.FogExp2(0xc9d1da,.0036)
 // Keep vertical density per fragment, including in the water reflection.
 T.ShaderChunk.fog_pars_vertex+='\n#ifdef USE_FOG\nvarying vec3 pathToEye;\n#endif\n'
 T.ShaderChunk.fog_vertex+='\n#ifdef USE_FOG\npathToEye=mvPosition.xyz*mat3(viewMatrix);\n#endif\n'
 T.ShaderChunk.fog_pars_fragment+='\n#ifdef USE_FOG\nvarying vec3 pathToEye;\n#endif\n'
 T.ShaderChunk.fog_fragment=T.ShaderChunk.fog_fragment.replace(
  'float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );',
  `float rise=pathToEye.y;
   float start=max(0.,cameraPosition.y-5.);
   float endH=max(0.,cameraPosition.y+rise-5.);
   float dh=(endH-start)*.023;
   float column=exp(-.023*start)*(abs(dh)<.002?1.:(1.-exp(-dh))/dh);
   float optical=max(0.,length(pathToEye)-8.)*fogDensity*(.32+.68*column);
   float fogFactor=1.-exp(-optical*(.145+.95*optical));`)
 const dome=new T.Mesh(new T.SphereGeometry(1,48,24),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,depthTest:false,uniforms:u,
  vertexShader:`varying vec3 ray;
   void main(){ray=position;gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*ray,1.)).xyww;}`,
  fragmentShader:`varying vec3 ray;
  uniform sampler2D panorama;
  uniform vec3 keyDir,air,tint;
  uniform float gain,soft;
  void main(){
   vec3 d=normalize(ray);
   float turn=atan(d.z,d.x)-atan(keyDir.z,keyDir.x);
   float tilt=1.59*length(keyDir.xz)/max(.15,keyDir.y);
   float elevation=atan(max(.001,d.y)*tilt,length(d.xz));
   vec2 uv=vec2(.596+turn/6.2831853,.5+elevation/3.1415926);
   // The longitude jumps by one turn across atan's branch cut. Avoid
   // choosing the coarsest mip for just the two pixels at that seam.
   vec2 dx=dFdx(uv),dy=dFdy(uv);
   dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
   vec3 c=textureGrad(panorama,uv,dx,dy).rgb;
   float l=dot(c,vec3(.213,.715,.072));
   float bloom=max(0.,dot(keyDir,d));
   c=mix(c,vec3(.76,.84,.92)*(.29+.55*l),soft);
   c=c*gain*tint+(1.-soft)*(pow(bloom,25.)*.19+pow(bloom,650.)*2.7)*tint;
   gl_FragColor=vec4(mix(air,c,smoothstep(.037,.258,d.y)),1.);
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
