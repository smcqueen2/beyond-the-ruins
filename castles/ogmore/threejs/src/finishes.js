import * as T from 'three'
// Display materials only. Cycles uses the corresponding mean albedos in cycles.py.
export function finishes(scene,sky){
 const done=new Set()
 scene.traverse(o=>{
  const m=o.material
  if(!m||m.surfaceId===undefined||m.surfaceId<11||m.surfaceId>20)return
  if(done.has(m))return
  done.add(m)
  const stone=!!m.bumpMap,metal=m.metalness>0,timber=!!m.normalMap
  if(stone){
   // Temper the warm flecks in the local sandstone scan and vary the wash on
   // a larger scale than individual blocks. Retain contact darkening at grade.
   m.color.multiply(new T.Color(1.41,1.21,1.1));m.bumpScale=.011
   m.customProgramCacheKey=()=> 'limestone'
   m.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 coursePoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncoursePoint=position;')
    s.fragmentShader='varying vec3 coursePoint;\n'+s.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     vec2 course=vec2(coursePoint.x*.63+coursePoint.z*.81,coursePoint.y);
     float wash=texture2D(map,course*vec2(.31,.095)).g;
     float pocks=texture2D(map,course*3.8).g;
     float moisture=1.-smoothstep(8.9,10.1,coursePoint.y+.59*(wash-.45));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.24,.64,.12))),.53);
     diffuseColor.rgb*=clamp(.45+wash*.73+pocks*.64,.62,1.48)*mix(vec3(1.),vec3(.66,.73,.61),moisture);
    `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+.19*(pocks-.38)-.13*moisture,.42,.99);')
   }
  }else if(metal){
   // Sample a blurred sky reflection for the exposed bosses and pull rings.
   // No diffuse environment term is added to the existing lightmap.
   m.customProgramCacheKey=()=> 'blacksmith'
   m.onBeforeCompile=s=>{
    s.uniforms.highSky={value:sky}
    s.fragmentShader='uniform sampler2D highSky;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 dir=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
     vec3 reflection=texture2D(highSky,equirectUv(dir),5.).rgb;
     float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
     outgoingLight+=reflection*(.043+.20*edge)*(.24+.76*smoothstep(-.3,.6,dir.y));
     #include <opaque_fragment>
    `)
   }
  }else if(timber){
   m.color.multiplyScalar(1.18)
   m.normalScale.setScalar(.66)
   m.customProgramCacheKey=()=> 'sawnOak'
   m.onBeforeCompile=s=>{
    // Fold the grain inside the centre of the source boards, away from the
    // photographed nail rows. Apply the identical UV to the normal map.
    s.fragmentShader='vec2 timberUV(vec2 uv){return vec2(uv.x,.616+.192*abs(2.*fract(uv.y*1.74)-1.));}\n'+s.fragmentShader
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps.replaceAll('vNormalMapUv','timberUV(vNormalMapUv)'))
     .replace('#include <map_fragment>',`
     vec3 grain=texture2D(map,timberUV(vMapUv)).rgb;
     vec3 second=texture2D(map,timberUV(vMapUv*vec2(.94,1.25)+vec2(.12,.42))).rgb;
     vec3 oak=mix(grain,second,.22);
     float fine=texture2D(map,timberUV(vMapUv*vec2(2.47,.53)+.064)).r;
     float pale=smoothstep(.18,.47,second.r+.21*fine);
     oak=mix(oak,vec3(dot(oak,vec3(.31,.56,.13)))*vec3(1.21,1.16,1.07),.13+.46*pale);
     diffuseColor.rgb*=oak*(.87+.52*fine+.24*pale);
    `)
   }
  }
 })
}
