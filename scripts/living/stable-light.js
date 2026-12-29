// Dinefwr's two indoor stalls share a long timber range. Work in the
// stall's axes for the rack and straw, the room's axes for shutters.
// No additional render pass or light object. The wardrobe, the horse's
// coat and the painted eyes keep their own material hooks.
const local=`
  uniform mat4 stallFrame;
  uniform vec3 stallLip;
`
const aperture=`
  uniform vec3 stallOffset;
  float reveal(vec3 p,vec3 ray){
    // Project towards the sun on either long wall or an end shutter.
    vec2 reach=(vec2(6.591,1.341)-p.xz*sign(ray.xz))/max(abs(ray.xz),vec2(.001));
    float endPanel=step(reach.x,reach.y);
    float path=min(reach.x,reach.y);
    vec3 spot=p+ray*path;
    float hand=sign(spot.x);
    float centre=hand*(2.025+4.05*step(4.05,abs(spot.x)));
    float u=mix(spot.x-centre,spot.z,endPanel);
    float opening=(1.-smoothstep(.61,.70,abs(u)))*
      smoothstep(.81,.93,spot.y)*(1.-smoothstep(2.39,2.51,spot.y));
    float ledge=abs(abs(spot.y-1.6525)-.5865);
    // A thin line of light broadens away from the seam. Fade where
    // the two horizontal ledges and diagonal brace cover the joints.
    float brace=abs(spot.y-1.6525+.8585*hand*u);
    float spacing=1.388/STABLE_PLANKS;
    float gap=abs(fract((u+.694)/spacing+.5)-.5)*spacing;
    float width=.006+min(.047,.018*max(path,0.));
    float slit=1.-smoothstep(.001,width+min(.03,fwidth(u)),gap);
    return opening*smoothstep(.047,.103,min(ledge,brace))*slit*.024/width*step(.02,path);
  }
`
const frameLight=`
  {
    mat4 frame=viewMatrix*stallFrame;
    vec3 pos=(-vViewPosition-frame[3].xyz)*mat3(frame);
    vec3 facing=normal*mat3(frame);
    float edge=1.-max(0.,dot(normal,normalize(vViewPosition)));
    vec3 sky=reflectedLight.indirectDiffuse;
`
const yard=`
    // Diffuse return from the open face of the stall and the straw
    // beneath the horse. The crib is a smaller, higher patch of hay.
    // Use the viewer's indirect light so the return fades at dusk.
    float height=smoothstep(.07,.64,pos.y);
    float within=1.-smoothstep(.91,1.81,abs(pos.x));
    float lowSide=max(0.,.28-.72*facing.y)*within;
    vec3 crib=(pos-vec3(-.88,1.08,.64))*vec3(1.6,1.7,.91);
    float hay=1.-smoothstep(.09,1.16,dot(crib,crib));
    float openSide=max(0.,dot(facing,vec3(-.31,.51,.80)));
    outgoingLight+=sky*height*(
      vec3(.48,.31,.14)*(lowSide+.56*hay)+
      vec3(.33,.42,.57)*(openSide+.54*edge*edge));
`
const aisle=`
    vec3 room=pos+stallOffset;
    // Pale sky from the entrance end of the aisle. Warm light returns
    // off the bedding, strongest under the belly and at the lower rail.
    vec3 aisle=normalize(vec3(-room.x,2.7-room.y,1.5-room.z));
    float high=smoothstep(.01,1.98,room.y);
    float openSide=max(0.,dot(facing,aisle));
    float bounce=max(0.,-facing.y)*smoothstep(.26,.96,room.y);
    float sill=smoothstep(0.,.82,room.y);
    float revealSide=1.-smoothstep(5.3,6.62,abs(room.x));
    outgoingLight*=.34+.21*high+.15*openSide;
    outgoingLight+=sky*(vec3(.65,.73,.87)*openSide*(.15+.78*sill)
      +vec3(.44,.235,.11)*bounce+.26*high*edge*edge);
    outgoingLight*=.57+.43*revealSide;
    #ifdef STABLE_SHUTTERS
      vec3 leaking=vec3(.22,.26,.32);
    #endif
    #if NUM_DIR_LIGHTS > 0
      vec3 ray=directionalLights[0].direction*mat3(frame);
      float streak=reveal(room,ray);
      float sunSide=max(dot(ray,facing),0.);
      outgoingLight+=diffuseColor.rgb*directionalLights[0].color*
        (.104+.63*sunSide)*streak*vec3(1.,.91,.75);
      #ifdef STABLE_SHUTTERS
        vec2 wall=abs(room.x)>6.51?vec2(sign(room.x),0.):vec2(0.,sign(room.z));
        leaking+=directionalLights[0].color*.48*max(0.,dot(ray.xz,wall));
      #endif
    #endif
    #ifdef STABLE_SHUTTERS
      outgoingLight+=leaking*slitLight;
    #endif
`
const contact=`
    #ifdef STABLE_FITTINGS
      // Crease shadows around the boards, pail, manger and the horse.
      // These follow the litter itself, including the sloping bank.
      float floorWeight=1.-smoothstep(.03,.27,pos.y);
      float foot=1.-smoothstep(.19,.36,length(pos.xz-vec2(.79,.931)));
      float plank=1.-smoothstep(0.,.31,abs(abs(pos.x)-1.159));
      float cover=1.-smoothstep(.14,1.,length(pos.xz*vec2(1.48,.89)));
      outgoingLight*=1.-floorWeight*min(.82,.58*foot+.55*plank+.44*cover);
      vec3 nearLip=(pos-stallLip)*vec3(4.4,4.8,3.1);
      outgoingLight*=1.-.72*exp(-dot(nearLip,nearLip));
    #endif
  }
  #include <opaque_fragment>`

export function stableLight(T,frame,plan,lite){
  const offset=new T.Vector3()
  const outside=plan&&!plan.indoors
  if(plan&&!outside){
    const [x,n,y]=plan.origin
    offset.set(x-29.3,y-1.896,9.9-n).applyAxisAngle(new T.Vector3(0,1,0),Math.PI/18)
  }
  const lip=new T.Vector3(0,4,0)
  const uniforms={stallFrame:{value:frame.matrixWorld},stallLip:{value:lip}}
  if(!outside)uniforms.stallOffset={value:offset}
  const prepared=new WeakSet()
  function receive(root,fittings=false){
    root.traverse(mesh=>{
      const m=mesh.material
      if(!m?.isMeshStandardMaterial||m.transparent||prepared.has(m))return
      prepared.add(m)
      const previous=m.onBeforeCompile,key=m.customProgramCacheKey()
      const shutter=mesh.geometry.hasAttribute('chink')
      const mode=(outside?'yard':lite?'6':'9')+(fittings?'-stock':shutter?'-shutters':'')
      m.customProgramCacheKey=()=>key+'-stable-'+mode
      m.onBeforeCompile=(shader,renderer)=>{
        previous.call(m,shader,renderer)
        Object.assign(shader.uniforms,uniforms)
        if(shutter){
          shader.vertexShader='attribute float chink; varying float slitLight;\n'+
            shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nslitLight=chink;')
        }
        const room=outside?'':'#define STABLE_PLANKS '+(lite?'6.0':'9.0')+'\n'+
          (shutter?'#define STABLE_SHUTTERS\nvarying float slitLight;\n':'')+aperture
        shader.fragmentShader=local+room+(fittings?'#define STABLE_FITTINGS\n':'')+
          shader.fragmentShader.replace('#include <opaque_fragment>',frameLight+(outside?yard:aisle)+contact)
      }
    })
  }
  return {receive,lip}
}
