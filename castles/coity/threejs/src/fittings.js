import * as T from "three";
import plan from "./Layout.json";
import { groupAt, block, section, archProfile } from "./masonry.js";
import { groundHeight } from "./ground.js";
import { batch } from "./architecture.js";

// These are illustrative fittings, independent of the surveyed openings.
// As with the residents, the static indirect-light proxy omits these small
// additions. They cast and receive real directional shadows in the viewer.
function gateFrame(key) {
  const {center,outward:[e,n]}=plan.gates[key];
  return groupAt(center,groundHeight(...center)-.1,Math.atan2(e,-n));
}

function door(frame, m, width, bottom, top, side, count, pitch, compact) {
  const leaf = new T.Group();
  frame.add(leaf);
  leaf.rotation.y = pitch;
  const h = top-bottom, w = width/count;
  const {timber,iron}=m.gate;
  for (let i=0;i<count;i++) {
    const x = -side*(i+.5)*w;
    block(leaf,timber[(i+count)%3],w-.007,h,.081,x,bottom+h/2,0);
  }
  const centre = -side*width/2;
  for (const t of [.16,.5,.84]) {
    const y = bottom+h*t;
    block(leaf,m.wood,width-.036,.124,.071,centre,y,-.073);
    block(leaf,iron,.87*width,.081,.024,-side*.415*width,y,.049);
    const pin = new T.Mesh(new T.CylinderGeometry(.046,.046,.21,8),iron);
    pin.position.set(side*.006,y,.061);
    leaf.add(pin);
    const tip = block(leaf,iron,.092,.092,.027,-side*.84*width,y,.049);
    tip.rotation.z = Math.PI/4;
    if (!compact) for (let i=0;i<count-1;i++) {
      const head = new T.Mesh(new T.OctahedronGeometry(.024),iron);
      head.position.set(-side*(i+.5)*w,y,.065);
      leaf.add(head);
    }
  }
  const latch = -side*(width-.119);
  const mid = bottom+h*.428;
  block(leaf,iron,.123,.16,.029,latch,mid,.056);
  const pull = new T.Mesh(new T.TorusGeometry(.078,.014,6,16),iron);
  pull.position.set(latch,mid-.063,.091);
  leaf.add(pull);
}

function west(m,compact) {
  const gate = plan.gates.west;
  const {depth,opening,spring,rise,height,roof,flanks:[left,right]} = gate;
  const frame=gateFrame("west"), stone=m.gate.ashlar;
  const front = depth/2;
  const face = new T.Group();
  face.position.z=front;
  frame.add(face);
  for (const side of [-1,1]) {
    const post = side*(opening/2-.077);
    const pivot=new T.Group();
    pivot.position.set(post,0,front-.86);
    frame.add(pivot);
    door(pivot,m,opening/2-.065,.185,2.94,side,8,-side*1.185,compact);
    block(face,m.gate.timber[2],.145,3.06,.19,post,1.56,-.76);
    block(face,stone[2],.38,.17,.28,side*(opening/2+.14),spring-.04,.086);
    block(face,stone[1],.30,.10,.23,side*(opening/2+.14),spring-.166,.067);
    // A narrow return below the impost ends the weather mould.
    block(face,stone[3],.135,.32,.22,side*(opening/2+.24),spring-.12,.075);
  }
  block(face,m.gate.timber[0],opening+.10,.185,.24,0,spring-.011,-.76);
  const line=archProfile(opening+.38,spring,rise+.19,false);
  const lip=archProfile(opening+.58,spring,rise+.29,false);
  const grille=archProfile(opening,spring,rise,false);
  for (let i=0;i<line.length-1;i++) {
    section(face,stone[(7*i+1)%4],[line[i],line[i+1],lip[i+1],lip[i]],.20,0,0,.009);
    const x=(grille[i][0]+grille[i+1][0])*.5;
    const h=(grille[i][1]+grille[i+1][1])*.5-spring;
    block(face,m.gate.timber[i%3],.078,h+.07,.091,x,spring+.5*h,-.764);
  }
  // Separate blocks cross each worn sill. Follow the original crossfall
  // so the ends disappear naturally where they meet the beaten earth.
  const norm=Math.hypot(...gate.outward);
  for(const end of [-1,1]) {
    const z=end*(front-.2), x=gate.center[0]+gate.outward[0]*z/norm, n=gate.center[1]+gate.outward[1]*z/norm;
    const grade=groundHeight(x,n)-frame.position.y;
    const span=opening/7;
    for(let j=0;j<7;j++) {
      const centre=j-3, rise=.038+.004*Math.sin(7.31*j)+.002*centre*centre;
      block(frame,stone[(j*3)%4],span-.015,.088,.42+.11*Math.cos(5*j),
        span*centre,grade+rise-.044,z,.016*Math.sin(3.6*j));
    }
  }
  // A thin projecting course above the passage.
  const level=spring+rise+.52, step=(right-left)/11;
  for(let i=0;i<11;i++) {
    section(face,stone[(i*5+2)%4],[[-.02,0],[.119,0],[.185,.055],[.185,.12],[.04,.19],[-.02,.19]],
      step-.008,left+(i+1)*step-.004,level,0,-Math.PI/2);
  }
  // Follow the inferred gable pitch, tucked below the roof verges.
  const run=(right-left)/2+.24, slope=Math.hypot(run,roof), mid=(left+right)/2;
  for (const side of [-1,1]) {
    const rake=new T.Group();
    rake.position.set(mid+side*run*.5,height+roof*.5-.154,.163);
    rake.rotation.z=-side*Math.atan2(roof,run);
    face.add(rake);
    block(rake,m.gate.timber[1],slope+.06,.194,.139,0,0,0);
    block(rake,m.gate.timber[2],slope+.11,.065,.165,0,-.072,.017);
    for(let i=0;i<6;i++) {
      const x=(i-2.5)*slope/6;
      block(rake,m.iron,.034,.034,.028,x,.027,.078);
    }
    block(face,m.gate.timber[0],.19,.21,.56,mid+side*(run-.38),height-.17,.066);
  }
  return frame;
}

function shutters(frame,m,x,y,z,width,h) {
  for (const side of [-1,1]) {
    const leaf = new T.Group();
    leaf.position.set(x+side*(width/2+.10),y,z+.16);
    leaf.rotation.y=side<0?.16:-.24;
    frame.add(leaf);
    for (let i=0;i<3;i++) {
      block(leaf,m.gate.timber[(side+1+i)%3],width/6-.008,h,.053,side*(i+.5)*width/6,h*.5,0);
    }
    for (const t of [.19,.79]) {
      block(leaf,m.gate.iron,width*.63,.047,.045,side*width*.15,h*t,.04);
      block(leaf,m.gate.iron,.054,.126,.128,0,h*t,-.012);
    }
  }
}

// One piece of stock per door board, shutter, rail or post. Keep the
// long axis in local metres even after the leaf swings about its hinge.
// Only these inferred fittings use the negative UV range in surfaces.js.
function grain(source,geometry) {
  const box=source.geometry;
  if (box.type!=="BoxGeometry") return;
  const {width,height,depth}=box.parameters;
  const sizes=[width,height,depth];
  const [long,wide,thin]=[0,1,2].sort((a,b)=>sizes[b]-sizes[a]);
  const centre=source.matrixWorld.elements;
  const phase=.618*source.parent.children.indexOf(source)+.183*centre[12]+.31*centre[13]+.073*centre[14];
  const seed=Math.floor(256*(phase-Math.floor(phase)));
  const {normal,position}=box.attributes, {uv}=geometry.attributes;
  for (let i=0;i<uv.count;i++) {
    const j=box.index.getX(i);
    const side=normal.getComponent(j,wide) ? thin : wide;
    const along=normal.getComponent(j,long) ? thin : long;
    uv.setXY(i,-128.5-seed-position.getComponent(j,side),position.getComponent(j,along));
  }
}

// block() already measures each face in metres. Centre these local UVs
// on the iron straps and mark them above the ordinary 0–1 range of the
// torus, rivet heads and hinge pins.
function strap(source,geometry) {
  if (source.geometry.type!=="BoxGeometry") return;
  const {uv}=geometry.attributes;
  for (let i=0;i<uv.count;i+=6) {
    const w=uv.getX(i+5)*.5, h=uv.getY(i)*.5;
    for (let j=i;j<i+6;j++) uv.setXY(j,4+uv.getX(j)-w,uv.getY(j)-h);
  }
}

export function fittingUV(m,source,geometry) {
  if (m.gate.timber.includes(source.material) || source.material===m.wood) grain(source,geometry);
  if (source.material===m.gate.iron || source.material===m.iron) strap(source,geometry);
}

// Use the same eight-row daylight probe as the ward ironwork. Limit
// this finish to the door and shutter fittings, leaving bridge pins alone.
function hardware(source,maps,steelLight) {
  const iron=source.clone();
  iron.map=maps.mineral;
  iron.onBeforeCompile=shader=>{
    shader.uniforms.steelProbe={value:maps["ward-steel"]};
    shader.uniforms.steelLight=steelLight;
    const varying="varying vec4 plate;\n";
    shader.vertexShader=varying+shader.vertexShader.replace("#include <uv_vertex>",`
      #include <uv_vertex>
      vec2 p=uv-vec2(4.,0.);
      plate=uv.x>2. ? vec4(p,abs(p)) : vec4(uv*.13,4.,4.);
      vMapUv=vec2(position.x-.49*position.z,position.y+.58*position.z)*1.82;
    `);
    shader.fragmentShader=varying+"uniform sampler2D steelProbe; uniform float steelLight;\n"+shader.fragmentShader
      .replace("#include <map_fragment>",`
        float grit=texture2D(map,vMapUv).r;
        float oxide=smoothstep(.34,.54,grit);
        vec2 margin=plate.zw-abs(plate.xy);
        float worn=1.-smoothstep(.0,.005+.007*grit,min(margin.x,margin.y));
        float fade=1.-smoothstep(.003,.023,length(fwidth(plate.xy)));
        float pin=step(3.,plate.z);
        float polish=worn*fade+.39*pin;
        diffuseColor.rgb=mix(vec3(.071,.078,.081),vec3(.174,.094,.051),oxide)
          *(.63+grit+.65*polish);
      `).replace("#include <normal_fragment_maps>",`
        float ridge=.00069*grit-.0042*worn;
        vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);
        vec3 slope=dx*(dFdx(ridge)/max(.000001,dot(dx,dx)))+
                   dy*(dFdy(ridge)/max(.000001,dot(dy,dy)));
        normal=normalize(normal+clamp(slope,vec3(-.48),vec3(.48))*fade);
        roughnessFactor=.53+.23*oxide-.22*polish;
        metalnessFactor=.47-.24*oxide+.14*polish;
      `).replace("#include <opaque_fragment>",`
        vec3 ray=reflect(-normalize(vViewPosition),normal)*mat3(viewMatrix);
        float u=.5+atan(ray.z,ray.x)/6.2831853;
        float v=clamp(.5-asin(clamp(ray.y,-1.,1.))/3.1415926,.053,.947);
        vec3 glint=textureLod(steelProbe,vec2(u,1.-(steelLight+v)/8.),2.2).rgb;
        outgoingLight+=glint*(.072+.24*polish)*(1.-.67*oxide);
        #include <opaque_fragment>
      `);
  };
  return iron;
}

export function fittings(layers,m,compact,maps,steelLight) {
  const forged=hardware(m.gate.iron,maps,steelLight);
  for (const id of ["C04-fittings","C05-fittings"]) {
    for (const mesh of layers.get(id)?.children ?? []) {
      if (mesh.material===m.iron || mesh.material===m.gate.iron) mesh.material=forged;
    }
  }
  m={...m,gate:{...m.gate,iron:forged}};
  function attach(id,name,group) {
    group.userData.inferred=true;
    group.name=id+" · "+name;
    layers.set(id,batch(group,(_,source,geometry)=>fittingUV(m,source,geometry)));
  }
  attach("C08-west-fittings","West gate leaves, hood and timber verge",west(m,compact));
  const domestic = new T.Group();
  const middle=gateFrame("middle");
  domestic.add(middle);
  shutters(middle,m,4.55,4.13,plan.gates.middle.depth/2,.65,.79);
  const keep=plan.buildings.keep;
  const tower=groupAt(keep.center,groundHeight(...keep.center)-.28,T.MathUtils.degToRad(keep.angle)+Math.PI);
  domestic.add(tower);
  shutters(tower,m,.85,8.58,keep.size[1]/2,1.03,1.2);
  shutters(tower,m,-.92,4.78,keep.size[1]/2,.67,.95);
  function northFace(key) {
    const {center,angle,size} = plan.buildings[key];
    const frame = groupAt(center,groundHeight(...center)-.1,T.MathUtils.degToRad(angle)+Math.PI);
    frame.translateZ(size[1]/2);
    domestic.add(frame);
    return frame;
  }
  const hall=northFace("hall"), kitchen=northFace("kitchen"), passage=northFace("passage");
  shutters(hall,m,-2.55,4.85,0,.85,1.46);
  shutters(hall,m,0,4.85,0,1.1,1.52);
  shutters(kitchen,m,-2.6,4.65,0,.72,1.19);
  shutters(kitchen,m,0,4.65,0,.72,.91);
  for(const [x,width,h] of [[-4.35,.95,2.14],[.27,1.06,2.24],[4.56,.97,2.15]]) {
    const spring=h*.73-.16, rise=h*.27;
    const recess=archProfile(width,spring,rise,true);
    const infill=section(passage,m.wood,[[-width*.5,-.18],...recess,[width*.5,-.18]],.062,x,0,-.21);
    // A separate, recessed head spans the rectangular leaf. Run
    // the grain across it so its joints end at the springing.
    const {position,uv,normal}=infill.geometry.attributes;
    for (let i=0;i<position.count;i++) if (Math.abs(normal.getZ(i))>.99) {
      const across=.60*(position.getY(i)-spring)/rise;
      const along=.17+.13*(x-.27)+.43*(position.getX(i)+width/2);
      uv.setXY(i,-528-across,along);
    }
    const pivot=new T.Group();
    pivot.position.set(x+width*.5,0,-.085);
    passage.add(pivot);
    door(pivot,m,width,-.13,spring,1,5,0,compact);
  }
  attach("C06-fittings","Interpreted shutters and passage doors",domestic);
}
