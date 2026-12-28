// Light through the side openings. Use the existing sky contribution so
// colour and brightness follow the viewer's time of day. Both palms cast
// a soft contact shadow on the chest or lap even on the biggest terrain,
// where a texel of the directional shadow map is wider than a finger.
export function cabinLight(T,bench,side){
  bench.updateWorldMatrix(true,false)
  const left=new T.Vector3(),right=new T.Vector3()
  const prepared=new WeakSet()
  const light={
    cabinFrame:{value:bench.matrixWorld},cabinSide:{value:side},
    cabinLeft:{value:left},cabinRight:{value:right}
  }
  function receive(group){
    group.traverse(mesh=>{
      const m=mesh.material
      if(!m?.isMeshStandardMaterial||m.transparent||prepared.has(m))return
      prepared.add(m)
      const previous=m.onBeforeCompile,key=m.customProgramCacheKey()
      m.customProgramCacheKey=()=>key+'-cabin-1'
      m.onBeforeCompile=(shader,renderer)=>{
        previous.call(m,shader,renderer)
        Object.assign(shader.uniforms,light)
        shader.fragmentShader=`
          uniform mat4 cabinFrame;
          uniform vec3 cabinLeft,cabinRight;
          uniform float cabinSide;
          float handShade(vec3 delta){
            float back=smoothstep(.025,.078,max(delta.y,delta.z));
            vec3 q=delta*vec3(11.,8.,8.);
            return back*exp(-dot(q,q));
          }
        `+shader.fragmentShader.replace('#include <opaque_fragment>',`
          {
            mat4 berth=viewMatrix*cabinFrame;
            vec3 seatPoint=(-vViewPosition-berth[3].xyz)*mat3(berth);
            vec3 cabinNormal=normal*mat3(berth);
            vec3 opening=vec3(.803*cabinSide,.318,.503);
            float windowLight=max(0.,dot(opening,cabinNormal));
            float opposite=max(0.,dot(opening*vec3(-1.,1.,.46),cabinNormal));
            float edge=1.-max(0.,dot(normal,normalize(vViewPosition)));
            float gripShade=handShade(cabinLeft-seatPoint)+handShade(cabinRight-seatPoint);
            float reach=smoothstep(-.24,.27,seatPoint.y+.46*seatPoint.z);
            vec3 bounce=vec3(1.14,1.,.84)*windowLight+vec3(.26,.32,.39)*opposite;
            outgoingLight+=reflectedLight.indirectDiffuse*reach*bounce*(1.06+.42*edge*edge);
            outgoingLight*=mix(.64,1.,reach)*(1.-.57*gripShade);
          }
          #include <opaque_fragment>`)
      }
    })
  }
  function update(person){
    person.palm(left)
    person.palm(right,true)
  }
  return {receive,update}
}
