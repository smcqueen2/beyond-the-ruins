import {footprints} from './footprints.js'

// Extend only Ogmore's own materials. The base surface library is shared
// with other castles whose ground datum and plan are different.
export function groundFinish(scene,images,reconstruction){
 const floor=scene.children.find(o=>o.material?.surfaceId===0).material
 const wall=floor.onBeforeCompile
 floor.onBeforeCompile=(shader,renderer)=>{
  wall.call(floor,shader,renderer)
  shader.uniforms.builtPhase=reconstruction
  shader.fragmentShader='uniform float builtPhase;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
   // The revealed low platforms were textured as vertical stonework.
   // Give their upper surfaces a continuous weathered, mossy finish.
   if(builtPhase<.7){
    float exposed=1.-smoothstep(.0,.7,builtPhase);
    float upward=smoothstep(.74,.98,(N*mat3(viewMatrix)).y);
    float top=exposed*upward*(1.-smoothstep(10.05,10.2,P.y));
    vec3 chips=texture2D(grainMap,P.xz*mat2(.34,.18,-.18,.34)).rgb;
    float bloom=texture2D(grainMap,P.xz*.104+.27).r;
    float moss=smoothstep(.34,.63,bloom+.47*chips.g);
    vec3 crust=chips*mix(vec3(.66,.72,.74),vec3(.29,.49,.21),moss);
    diffuseColor.rgb=mix(diffuseColor.rgb,crust,top*.88);
   }
   #include <roughnessmap_fragment>`)
 }
 const m=scene.children.find(o=>o.material?.map===images['leafy_grass-Diffuse']).material
 const prior=m.onBeforeCompile
 const traces=footprints(scene,images.contact)
 m.onBeforeCompile=(s,r)=>{
  prior.call(m,s,r)
  Object.assign(s.uniforms,traces,{builtPhase:reconstruction})
  s.fragmentShader='uniform float builtPhase,yardPresent,roomsPresent;\n'+s.fragmentShader
  s.fragmentShader=s.fragmentShader.replace('float wheel=','float wheel=yardPresent*')
   .replace('float walked=','float walked=yardPresent*')
   .replace('texture2D(contact,vMapUv*(3.7*7./1024.)+.5).r','contactLight')
   .replace('vec3 earth=mix(grass,soil,blend)',`
   vec3 traces=texture2D(contact,p*(7./1024.)+.5).rgb;
   float contactLight=traces.r*mix(1.,traces.g,yardPresent);
   // Long cool swathes of growth follow the steep sides of the ditch.
   // The narrow cuts between them catch darker grit and glancing light.
   vec2 bank=mat2(.799,-.602,.602,.799)*p;
   float furrow=texture2D(map,bank*vec2(.18,.061)+.19*tuft).r;
   float bankSlope=smoothstep(.032,.175,slope)*(1.-smoothstep(22.,46.,length(p-vec2(1.,-8.))));
   float dampCut=smoothstep(.112,.37,furrow+.49*localCover);
   float cut=bankSlope*smoothstep(.32,.56,localCover+.52*tuft+.45*furrow);
   grass*=mix(vec3(1.),mix(vec3(.47,.69,.85),vec3(.94,1.03,.94),dampCut),bankSlope);
   grass*=mix(vec3(1.),vec3(.8,.93,1.07),.81*closeUp);
   blend=max(blend,.71*cut);
   soil*=mix(vec3(1.),vec3(.62,.73,.76),bankSlope);
   // Long grass comes back over the compacted ground when the yard empties.
   float court=1.-smoothstep(12.,19.,length(p-vec2(5.,8.)));
   float lawn=court*(1.-smoothstep(.02,.43,builtPhase));
   blend*=1.-lawn*mix(.51,.92,smoothstep(.07,.29,localCover+.19*tuft));
   float trackWear=(1.-traces.b)*roomsPresent*smoothstep(.15,.85,builtPhase);
   blend=max(blend,smoothstep(.14,.88,trackWear*(.81+.55*tuft+.38*localCover)));
   contactLight*=1.-.24*cut-.13*trackWear;
   compacted=max(compacted,max(cut*.61,trackWear*.68));
   vec3 earth=mix(grass,soil,blend)`)
 }
}
