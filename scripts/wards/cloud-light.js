// A break in the clouds lights the approach while broad patches of
// shade cross the slopes. Set it once in world metres. The entire ward
// runs in its own Three bundle, including the reflection and late arrivals.
export function cloudLight(chunks,look,land,sun){
  const tag='getDirectionalLightInfo( directionalLight, directLight );'
  const input=chunks.lights_fragment_begin
  if(!input.includes(tag)||input.includes('vec2 breakLight='))return
  const [east,north]=look
  // Give the brighter patch a long axis from the yard to the entrance.
  // Let it cover longer approaches without widening it across the valley.
  const length=Math.hypot(east,north)
  const x=length?east/length:1,z=length?-north/length:0
  const rate=Math.min(.024,1.63/Math.max(1,length))
  const axes=[rate*x,-.031*z,rate*z,.031*x].map(q=>q.toFixed(7)).join(',')
  const phase=(.96-.46*length*rate).toFixed(6)
  const patch=`
      vec2 breakLight=pointM.xz-pointM.y*fromSun.xz/max(.26,fromSun.y);
      vec2 cloudBase=mat2(${axes})*breakLight+vec2(${phase},.13);
      vec2 layer=cloudBase+.52*sin(cloudBase.yx*.83+vec2(-.8,.37));
      vec4 cellLight=sin(vec4(layer.x+.84,layer.y+1.4,
        1.34*layer.x+1.8*layer.y+.97,2.79*layer.y-layer.x*1.71+.63));
      vec2 fray=sin(vec2(4.03*layer.x-1.99*layer.y,3.87*layer.y+4.12*layer.x)+cellLight.yw);
      float gap=dot(cellLight,vec4(.33,.32,.19,.16))+dot(fray,vec2(.079,.047));
      float amount=smoothstep(-.35,.47,gap);
  `
  const colour='mix(vec3(.29,.367,.49),vec3(1.14,1.114,1.085),amount)'
  // Insert in the direct-light loop before shadowing. Ambient light,
  // indirect bounces and the overcast preset retain their original values.
  chunks.lights_fragment_begin=input.replace(tag,tag+`
    {
      vec3 fromSun=directLight.direction*mat3(viewMatrix);
      vec3 pointM=cameraPosition+geometryPosition*mat3(viewMatrix);
      ${patch}
      directLight.color*=${colour};
    }
  `)
  // The landscape has a dense grid and a much heavier surface shader.
  // Evaluate broad shade at its vertices to keep that fragment program
  // small and identical across the different entrance bearings.
  if(!land)return
  const m=land.material,before=m.onBeforeCompile,key=m.customProgramCacheKey()
  // Rock shelves share this material but have no woodland grid.
  m.defaultAttributeValues={...m.defaultAttributeValues,groveShade:[0]}
  m.customProgramCacheKey=()=>key+'-ground-sun-groves'
  m.onBeforeCompile=function(s,r){
    before.call(this,s,r)
    s.uniforms.cloudSun={value:sun.position}
    s.vertexShader='attribute float groveShade;uniform vec3 cloudSun;varying float cloudCover;\n'+s.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        {
          vec3 fromSun=normalize(cloudSun);
          vec3 pointM=position;
          ${patch}
          cloudCover=amount;
          cloudCover*=1.-groveShade;
        }
      `)
    const lights=input.replace(tag,tag+'\n directLight.color*='+colour.replace('amount','cloudCover')+';')
    s.fragmentShader='varying float cloudCover;\n'+s.fragmentShader.replace('#include <lights_fragment_begin>',lights)
  }
}
