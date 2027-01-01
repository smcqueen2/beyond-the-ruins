import * as T from 'three';
import layout from './Layout.json';
import { gate, gatePoint, point, height, towerAngle, towerPoint } from './site.js';
import { gateMaterials } from './gate-materials.js';
import { randomStream } from './habitat.js';
import { surface } from './finish.js';
import { wardBuildings } from './ward-buildings.js';

const { sin, cos, PI } = Math;
const [south, west] = layout.plan.towers;

// The grade drops below both surveyed door openings. Bed the existing
// threshold slabs into the hill without widening or raising the openings.
// Only the c. 1190 interpretation adds the short flights beyond the sills.
function chamberAccess(scene, yard, maps) {
  const stone = gateMaterials(maps);
  // The existing shaft bases start at threshold level. The displayed
  // grade falls away by up to 15 cm at their projecting front corners.
  // Bed both slightly inside the bevels in both eras, as for the sills.
  const footing = new T.BoxGeometry(.286,.22,.268);
  for (const side of [-1,1]) {
    const bed = new T.Mesh(footing,stone.mortar);
    bed.name = 'Bedding under south portal shaft';
    bed.position.copy(gatePoint(side*(gate.outerRadius-.025),gate.threshold-.106,gate.depth/2-.034));
    bed.rotation.y = gate.angle;
    bed.castShadow = bed.receiveShadow = true;
    scene.add(bed);
  }
  for (const t of [south,west]) {
    const isWest = t===west;
    const threshold = isWest ? t.wardDoor.threshold : Math.max(.07,height(...point(t.centre))+.19);
    const width = isWest ? t.wardDoor.clear : 1.28;
    const sill = isWest ? .26 : .035;
    const depth = t.wallDepths[isWest ? 1 : 2];
    const frame = new T.Group();
    frame.position.copy(isWest ? towerPoint(t,t.width/2,threshold,0) :
      towerPoint(t,-t.wardDoorOffset,threshold,-t.length/2));
    frame.rotation.y = towerAngle(t)+(isWest ? PI/2 : PI);
    const steps = frame.clone();
    scene.add(frame);
    yard.add(steps);
    const bed = new T.Mesh(new T.BoxGeometry(width,1.08,depth+2*sill-.014),stone.mortar);
    bed.position.set(0,-.646,-depth/2);
    bed.castShadow = bed.receiveShadow = true;
    frame.add(bed);
    for (let i=1;i<=(isWest ? 5 : 2);i++) {
      const w = width/2 + i*.024;
      const d = .32;
      const outline = new T.Shape();
      outline.moveTo(-w,0);
      for (const [x,z] of [[w,0],[w,-d+.034],[w-.031,-d],[.1,-d-.008],[-w+.04,-d],[-w,-d+.026]]) outline.lineTo(x,z);
      const geometry = new T.ExtrudeGeometry(outline,{depth:.81,bevelSize:.008,bevelThickness:.008,bevelSegments:1});
      geometry.rotateX(-PI/2);
      const step = new T.Mesh(geometry,stone.paving[i%4]);
      step.position.set(0,-.818-i*(isWest ? .184 : .151),sill+(i-1)*(d+.009));
      step.castShadow = step.receiveShadow = true;
      steps.add(step);
    }
  }
}

// Loose equipment gives scale to the approach and the open yard. Keep its
// two draw calls separate from the masonry and the architectural light maps.
function equipment(yard, maps) {
  const random = randomStream(1193);
  const contacts = yard.userData.contacts = [];
  const timber = new T.MeshStandardMaterial({map:maps.bark,roughness:.92,vertexColors:true});
  const detail = new T.MeshStandardMaterial({map:maps.pores,roughness:.79,vertexColors:true});
  const batches = new Map();
  const frame = new T.Object3D();
  function place(x,z,rotation) {
    const p = gatePoint(x,0,z);
    frame.position.set(p.x,surface(p.x,p.z),p.z);
    frame.rotation.set(0,gate.angle+rotation,0);
    frame.updateMatrix();
  }
  function shade(x,z,radius,strength) {
    const p = new T.Vector3(x,0,z).applyMatrix4(frame.matrix);
    contacts.push([p.x,p.z,radius,strength]);
  }
  const colour = new T.Color();
  function add(geometry,x,y,z,hex,material=timber) {
    if (!batches.has(material)) batches.set(material,{p:[],n:[],c:[],uv:[],index:[]});
    const {p,n,c,uv,index} = batches.get(material), base=p.length/3;
    geometry.translate(x,y,z).applyMatrix4(frame.matrix);
    const a=geometry.attributes;
    p.push(...a.position.array);
    n.push(...a.normal.array);
    const gain=.83+.25*random();
    colour.set(hex).multiplyScalar(gain);
    for(let i=0;i<a.position.count;i++) {
      c.push(colour.r,colour.g,colour.b);
      uv.push(a.uv.getX(i)*.47,a.uv.getY(i)*.84);
    }
    for(const i of geometry.index.array) index.push(base+i);
  }
  const oak=0xf3c398, dark=0xb67c50, band=0x42372b;
  function plank(x,y,z,w,h,d,colour=oak) {
    add(new T.BoxGeometry(w,h,d),x,y,z,colour);
  }
  function barrel(x,y,z,r,h) {
    if (y<.1) shade(x,z,r*2.13,.86);
    // Taper the staves continuously into the two heads. Their shoulders
    // meet the iron hoops at the same stations, including the wider bilge.
    const sides=14, arc=2*PI/sides, rim=.81*r;
    const radius = t => r*(1-.19*(2*t-1)**2);
    const lathe = (pairs,n=sides,start=0,span=2*PI) =>
      new T.LatheGeometry(pairs.map(([r,h])=>new T.Vector2(r,h)),n,start,span);
    // Back the narrow joints just behind the staves at every height.
    const line=[0,.08,.28,.5,.72,.92,1].map(t=>[radius(t),h*t]);
    add(lathe([[0,0],...line.map(([w,t])=>[w-.005,t])]),x,y,z,dark);
    for(let i=0;i<sides;i++) {
      const start=arc*(i+.011), span=arc*.978;
      const stave=lathe(line,1,start,span);
      // Sample one board between the rows of studs in medieval_wood.
      // Mirror the wood across the existing rings to keep its scale.
      const {uv}=stave.attributes;
      const u0=.2*(i%5)+.056+.021*sin(1.48*i), v0=.624+.012*sin(i*2.31);
      for(let j=0;j<uv.count;j++) {
        const ring=j%line.length;
        uv.setXY(j,(u0+uv.getX(j)*.086)/.47,(v0+(ring%2)*.176)/.84);
      }
      add(stave,x,y,z,oak);
      // Recess the lid behind the chamfered exposed ends.
      const lip=lathe([[rim,0],[rim-.004,.004],[rim-.018,.004],
        [rim-.022,0],[rim-.022,-.028]],1,start,span);
      const edge=lip.attributes.uv;
      for(let j=0;j<edge.count;j++) {
        edge.setXY(j,(u0+edge.getX(j)*.086)/.47,(v0+edge.getY(j)*.046)/.84);
      }
      add(lip,x,y+h,z,0xecbd8d);
    }
    for(const t of [.08,.28,.72,.92]) {
      // The band has a returned edge at both ends and follows the taper.
      const low=radius(t-.021),high=radius(t+.021),half=.021*h;
      const hoop=lathe([[low-.005,-half],[low+.005,-half],[low+.008,.003-half],
        [high+.008,half-.003],[high+.005,half],[high-.005,half]]);
      add(hoop,x,y+t*h,z,0x786d5f,detail);
    }
    const lid=new T.CylinderGeometry(rim-.017,rim-.017,.013,sides);
    const uv=lid.attributes.uv;
    for(let j=0;j<uv.count;j++) {
      uv.setXY(j,.16+uv.getX(j)*1.34,(.621+uv.getY(j)*.184)/.84);
    }
    add(lid,x,y+h-.024,z,oak);
  }
  function pot(x,y,z,scale) {
    shade(x,z,.3*scale,.72);
    const profile=[[.094,0],[.166,.085],[.175,.24],[.10,.32],[.088,.38],[.104,.394],
      [.105,.411],[.082,.411],[.076,.38],[.074,.31],[0,.297]];
    const g=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r*scale,h*scale)),14);
    add(g,x,y,z,0xcf8454,detail);
  }

  // A small two-wheeled handcart, parked clear of the route and the
  // camera's turn. Set the axle to the actual hill at both tyre contacts.
  place(-.64,-18.5,1.29);
  const at = side => {
    const p=new T.Vector3(.68*side,0,0).applyMatrix4(frame.matrix);
    return surface(p.x,p.z);
  };
  const left=at(-1), right=at(1);
  frame.position.y=(left+right)/2;
  frame.rotation.z=Math.atan2(right-left,1.36);
  frame.updateMatrix();
  shade(0,0,1.33,.48);
  for(let i=-3;i<=3;i++) plank(i*.148,.63,0,.144,.082,1.68);
  plank(0,.477,0,1.63,.123,.135,dark);
  for (const s of [-1,1]) {
    for(const z of [-.745,.745]) plank(s*.525,.847,z,.087,.68,.093,dark);
    for(let j=0;j<3;j++) plank(s*.566,.751+j*.165,0,.06,.134,1.63);
    plank(s*.406,.561,1.01,.071,.083,3.55,dark);
    plank(s*.406,.226,1.13,.076,.62,.082,dark);
    const x=s*.68;
    shade(x,0,.34,.69);
    shade(s*.406,1.13,.21,.52);
    add(new T.TorusGeometry(.461,.046,5,22).rotateY(PI/2),x,.494,0,oak);
    add(new T.CylinderGeometry(.506,.506,.072,22,1,true).rotateZ(PI/2),x,.494,0,band,detail);
    add(new T.CylinderGeometry(.094,.098,.217,10).rotateZ(PI/2),x,.494,0,oak);
    for(let i=0;i<6;i++) add(new T.BoxGeometry(.047,.91,.042).rotateX(i*PI/6),x,.494,0,oak);
  }
  barrel(0,.669,-.26,.286,.74);
  for(const [x,z,r,h] of [[-7.18,-5.27,.34,.98],[-8.04,-5.52,.28,.8],[-7.66,-6.06,.247,.69],
    // At the west tower keep the larger foot clear of the steep batter.
    [-17.53,-29.57,.315,.91],[-16.95,-30.05,.261,.76],[-.62,-17.23,.306,.86]]){
    place(x,z,random());
    barrel(0,-.045,0,r,h);
  }
  for(const [x,z,h] of [[-6.69,-5.52,1.13],[-6.9,-5.89,.8],[-16.79,-29.4,1]]) {
    place(x,z,0);
    pot(0,-.016,0,h);
  }
  for(const [material,{p,n,c,uv,index}] of batches) {
    const g=new T.BufferGeometry();
    g.setIndex(index);
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setAttribute('color',new T.Float32BufferAttribute(c,3));
    const mesh=new T.Mesh(g,material);
    mesh.name='Cart, casks and pottery';
    mesh.receiveShadow = mesh.castShadow = true;
    yard.add(mesh);
  }
}

export function courtyard(scene, maps) {
  const yard=new T.Group();
  yard.name='Illustrative ward buildings, equipment and access';
  chamberAccess(scene,yard,maps);
  equipment(yard,maps);
  wardBuildings(yard,maps);
  scene.add(yard);
  return yard;
}
