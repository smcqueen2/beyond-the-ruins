import {cycle,sinceStrike} from './forge-clock.mjs'

// Local radiance on the worker and equipment. A PointLight per fire
// would affect unrelated rooms and alter the shaders of the whole castle.
// Cookfires reuse both sources for the coals and the front of the grate.
export function forgeLight(T,{at,seed,kind}){
  function point(...local){
    const [x,n,y]=at(...local)
    return {value:new T.Vector3(x,y,-n)}
  }
  const hearth=kind==='kitchen'
  const bed=hearth?point(-.16,0,.225):point(-.752,.049,.934)
  const iron=hearth?point(-.16,.224,.272):point(0,.32,.879)
  const prepared=new WeakSet()
  const heat={value:new T.Vector2()},phase=(seed%173)*.103
  function update(seconds){
    const t=seconds%cycle
    const age=sinceStrike(seconds)
    const blow=Math.max(0,1-age/.23)
    const fire=1+.086*Math.sin(phase+seconds*5.4)+.048*Math.sin(seconds*13.8)+.04*Math.cos(seconds*17)
    if(hearth)heat.value.set(1.37*fire,1.04+.22*Math.sin(phase+8.72*seconds))
    else heat.value.set(fire,.86+.55*blow*blow+.14*Math.cos(t*.8976))
  }
  function receive(group){
    group.traverse(mesh=>{
      const m=mesh.material
      if(!m?.isMeshStandardMaterial||m.transparent||prepared.has(m))return
      prepared.add(m)
      const prepare=m.onBeforeCompile,key=m.customProgramCacheKey()
      m.customProgramCacheKey=()=>key+'-forge-v1'
      m.onBeforeCompile=(shader,renderer)=>{
        prepare.call(m,shader,renderer)
        Object.assign(shader.uniforms,{forgeBed:bed,forgeIron:iron,forgeHeat:heat})
        shader.fragmentShader=`
          uniform vec3 forgeBed,forgeIron;
          uniform vec2 forgeHeat;
          float reflectedHeat(vec3 source,vec3 surface,vec3 viewPos,float extent){
            vec3 offset=(viewMatrix*vec4(source,1.)).xyz+viewPos;
            float d2=dot(offset,offset);
            float face=max(0.,dot(offset,surface)*inversesqrt(.0001+d2));
            return (.15+.85*face)*extent/(extent+d2);
          }
        `+shader.fragmentShader.replace('#include <opaque_fragment>',`
          float coals=reflectedHeat(forgeBed,normal,vViewPosition,.084)*forgeHeat.x;
          float bar=reflectedHeat(forgeIron,normal,vViewPosition,.0082)*forgeHeat.y;
          outgoingLight+=(diffuseColor.rgb+vec3(.034))*(
            vec3(2.22,.468,.071)*coals+vec3(3.48,1.066,.103)*bar);
          #include <opaque_fragment>`)
      }
    })
  }
  update(0)
  return {receive,update}
}
