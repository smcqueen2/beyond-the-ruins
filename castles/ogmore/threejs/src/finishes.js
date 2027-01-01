import * as T from 'three'
import {tex,axis,plan,sides} from './model.js'
import {barkTexture} from './bark.js'
import {leadedGlass} from '../../../../scripts/wards/glazing.js'

// Only the two first-floor openings on the high west wall. See the glazing
// review for the Chepstow comparison. Keep the shuttered lower part clear.
function keepHeads(scene){
 const [west]=sides(...axis(plan.keep))[3]
 // Match tower() and opening() in architecture.js, down to the nine
 // segments in each arch. ShapeGeometry keeps these metre UVs.
 const r=.427,spring=14.03+1.54
 const outline=new T.Shape()
 outline.moveTo(-r,-.08)
 outline.lineTo(r,-.08)
 for(let i=0;i<=9;i++){
  const a=i*Math.PI/9
  outline.lineTo(r*Math.cos(a),r*Math.sin(a))
 }
 const glass=leadedGlass(new T.MeshStandardMaterial({
  color:0x53685c,roughness:.86,side:T.DoubleSide,opacity:.73
 }),scene.getObjectByName('Sky').material.uniforms)
 const lights=new T.InstancedMesh(new T.ShapeGeometry(outline),glass,2)
 lights.name='Keep window heads'
 lights.receiveShadow=true
 // Set the panes into the timber rail, behind the iron bars. They do
 // not cast an opaque shadow or change any of the baked surfaces.
 const pose=new T.Matrix4().makeRotationY(west.a)
 for(const [index,x] of [0,3.5].entries()){
  lights.setMatrixAt(index,pose.setPosition(west.pt(x,.31,spring)))
 }
 scene.add(lights)
}

// Display materials only. Cycles uses the corresponding mean albedos in cycles.py.
export function finishes(scene,sky){
 keepHeads(scene)
 // The display limbs use .29 UV units around the trunk and .19 per metre
 // along its spine. Keep the sawn-wood texture on architectural timber.
 const trees=scene.getObjectByName('Branching trees')
 if(trees)trees.material.map=barkTexture(T,1/.29,.73/.19)
 const done=new Set()
 const [gate,w,d]=axis(plan.gate)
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
    s.uniforms.gateOrigin={value:new T.Vector4(gate.x,-gate.y,gate.c,-gate.s)}
    s.uniforms.gateHalf={value:new T.Vector2(w*.5,d*.5)}
    s.vertexShader='varying vec3 coursePoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncoursePoint=position;')
    s.fragmentShader='varying vec3 coursePoint; uniform vec4 gateOrigin; uniform vec2 gateHalf;\n'+s.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     // Follow the outer faces of the gatehouse, fading towards the barrel.
     // Carry a shorter pair of stains down from the ends of the upper sill.
     vec2 offset=coursePoint.xz-gateOrigin.xy;
     vec2 gate=vec2(dot(offset,gateOrigin.zw),dot(offset,vec2(-gateOrigin.w,gateOrigin.z)));
     vec2 course=vec2(gate.x+.53*gate.y,coursePoint.y);
     float wash=texture2D(map,course*vec2(.31,.095)).g;
     float pocks=texture2D(map,vMapUv*6.3).g;
     float trace=texture2D(map,course*vec2(1.135,.058)+.23).g;
     vec2 gap=abs(gate)-gateHalf;
     float face=(1.-smoothstep(.23,.5,abs(gap.y)))*(1.-smoothstep(.41,.85,gap.x));
     float sill=(1.-smoothstep(.04,.33,abs(abs(gate.x)-.57)))*(1.-smoothstep(.0,.84,13.77-course.y))*step(course.y,13.77);
     float cornice=(1.-smoothstep(.01,1.82,16.3-course.y))*step(course.y,16.3);
     float trail=face*max(sill,cornice)*smoothstep(.17,.49,trace);
     float moisture=1.-smoothstep(8.9,10.1,coursePoint.y+.59*(wash-.45));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.24,.64,.12))),.53);
     diffuseColor.rgb*=clamp(.4+wash*.89+pocks*.58,.62,1.48)*mix(vec3(1.),vec3(.66,.73,.61),moisture);
     diffuseColor.rgb*=mix(vec3(1.),vec3(.55,.59,.57),trail);
    `).replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     roughnessFactor=clamp(roughnessFactor+.39*(pocks-.34)-.13*moisture-.16*trail,.42,.99);
    `).replace('#include <normal_fragment_maps>',`
     float grit=bumpScale*(.24*pocks+.18*diffuseColor.g);
     vec2 relief=vec2(dFdx(grit),dFdy(grit))/max(vec2(.0018),vec2(length(dFdx(coursePoint)),length(dFdy(coursePoint))));
     normal=perturbNormalArb(-vViewPosition,normal,clamp(relief,-.24,.24),faceDirection);
    `)
   }
  }else if(metal){
   // Sample a blurred sky reflection for the exposed bosses and pull rings.
   // No diffuse environment term is added to the existing lightmap.
   m.customProgramCacheKey=()=> 'blacksmith'
   m.onBeforeCompile=s=>{
    s.uniforms.highSky={value:sky}
    s.uniforms.scaleMap={value:tex['rock_pitted_mossy-Diffuse']}
    s.fragmentShader='uniform sampler2D highSky,scaleMap;\n'+s.fragmentShader.replace('#include <map_fragment>',`
     vec3 atIron=cameraPosition-vViewPosition*mat3(viewMatrix);
     vec2 ironUV=vec2(atIron.x-.41*atIron.z,atIron.y+.61*atIron.z);
     float scale=texture2D(scaleMap,ironUV*3.9).g;
     float oxide=1.-smoothstep(.185,.36,scale);
     diffuseColor.rgb*=mix(vec3(.65,.71,.8),vec3(1.44,.83,.47),oxide)*(.54+1.17*scale);
    `).replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     roughnessFactor=clamp(roughnessFactor+.37*oxide-.24*scale,.26,.91);
    `).replace('#include <metalnessmap_fragment>',`
     #include <metalnessmap_fragment>
     metalnessFactor*=1.-.84*oxide;
    `).replace('#include <opaque_fragment>',`
     vec3 dir=transformDirectionByInverseViewMatrix(reflect(-normalize(vViewPosition),normal),viewMatrix);
     vec3 reflection=texture2D(highSky,equirectUv(dir),5.).rgb;
     float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
     outgoingLight+=reflection*(.043+.20*edge)*(.24+.76*smoothstep(-.3,.6,dir.y))*(1.-.85*oxide);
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
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps
     .replaceAll('vNormalMapUv','timberUV(vNormalMapUv)')
     .replace('mapN.xy *= normalScale;', 'mapN.y*=sign(fract(vNormalMapUv.y*1.74)-.5); mapN.xy *= normalScale;'))
     .replace('#include <map_fragment>',`
     vec3 grain=texture2D(map,timberUV(vMapUv)).rgb;
     vec3 second=texture2D(map,timberUV(vMapUv*vec2(.94,1.25)+vec2(.12,.42))).rgb;
     vec3 oak=mix(grain,second,.22);
     float fine=texture2D(map,timberUV(vMapUv*vec2(2.47,.53)+.064)).r;
     float pale=smoothstep(.18,.47,second.r+.21*fine);
     oak=mix(oak,vec3(dot(oak,vec3(.31,.56,.13)))*vec3(1.21,1.16,1.07),.13+.46*pale);
     diffuseColor.rgb*=oak*(.87+.52*fine+.24*pale);
    `).replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     roughnessFactor=clamp(roughnessFactor+.045-.16*pale+.11*(fine-.24),.47,.98);
    `)
   }
  }
 })
}
