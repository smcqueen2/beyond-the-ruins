import {crossing} from './crossing.js'
// At the plan camera the close wake detail has fallen below a pixel.
// Broaden the current bands using the existing flow and depth fields.
// Fade them out as the eye drops towards the stepping stones.
export function riverRange(water){
 crossing(water)
 const material=water.material
 const marker='float glint=pow('
 if(!material.fragmentShader.includes(marker))throw Error('River lighting stage changed')
 material.fragmentShader=material.fragmentShader.replace(marker,`
  float distanceMix=smoothstep(34.,83.,rangeM)*smoothstep(.065,.32,eyeRay.y);
  float bendFlow=lane+.85*sin(.16*run+.21*lane)+.37*sin(.38*lane-.09*run);
  vec2 curl=vec2(run*.24-sec*.19,bendFlow*.93);
  vec3 swellBand=texture2D(normalSampler,curl*.054).rgb;
  vec3 longWake=texture2D(driftMap,vec2(.018*lead,.037*bendFlow)+.019*swellBand.rg).rgb;
  // Shallow gravel is visible only on the mapped banks.
  float shelf=coverage*(1.-smoothstep(.11,.49,field.g*1.28+tidalRise));
  float channelBand=smoothstep(.218,.76,.59*longWake.b+.21*ribbons.b+.36*swellBand.r+.11*field.b);
  float threads=(.112*longWake.r+.057*longWake.g+.058*ribbons.r)*energy;
  float threadFoam=(.173*jet+.079*foam+.24*wakeTrain)*energy;
  vec3 channelColour=mix(vec3(.011,.029,.023),vec3(.039,.115,.085),channelBand);
  channelColour*=mix(.39,1.,shade)*mix(1.,field.r*field.a,coverage);
  vec3 washed=mix(channelColour,vec3(.19,.166,.082)*(.76+.63*field.b),shelf*.83);
  vec3 filaments=vec3(.68,.86,.82)*(threads+threadFoam)*(.42+.58*shade);
  body=mix(body,mix(body,washed,.92)+filaments,distanceMix);
  `+marker)
}
