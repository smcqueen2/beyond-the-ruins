import * as T from 'three'

// Thin leaves transmit the warmest light when seen against the sun.
// Apply this to the direct-light term after the shadow test, so a blade
// in the shade of the keep cannot glow. Leave sky lighting alone.
export function thinLeaves(shader){
 // A blade can cover a single MSAA subsample. Evaluate colour inside
 // the covered portion so a steep gradient cannot extrapolate to white.
 for(const stage of ['vertex','fragment']){
  const key='color_pars_'+stage
  shader[stage+'Shader']=shader[stage+'Shader'].replace('#include <'+key+'>',
   T.ShaderChunk[key].replaceAll('varying ','centroid varying '))
 }
 const lambert=T.ShaderChunk.lights_lambert_pars_fragment
 shader.fragmentShader=shader.fragmentShader.replace('#include <lights_lambert_pars_fragment>',
  lambert.replace('vec3 irradiance = dotNL * directLight.color;',`
   float through=saturate(dot(-geometryViewDir,directLight.direction));
   float grazing=1.-abs(dot(geometryViewDir,geometryNormal));
   float back=saturate(dot(-geometryNormal,directLight.direction));
   float transmit=(.088+.52*through*through*through)*(.31+.55*grazing+.48*back);
   vec3 scatter=vec3(1.,.93,.58)*transmit;
   vec3 irradiance=(.92*dotNL+scatter)*directLight.color;
  `))
}
