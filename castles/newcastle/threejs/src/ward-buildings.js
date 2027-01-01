import * as T from 'three';
import layout from './Layout.json';
import { point } from './site.js';
import { surface } from './finish.js';
import { randomStream } from './habitat.js';

const [north, east, south] = layout.plan.footings;
const { PI, hypot, sin, cos } = Math;
const distance = (a, b) => hypot(a[0] - b[0], a[1] - b[1]);

// A possible occupation of the ward, separate from the comparison masonry.
// Use the registered wall lines for position and scale. Only the west doorway
// of the hall has a recorded gap. The framing, heights and roofs are guesses.
export function wardBuildings(yard, maps) {
  const random = randomStream(1190);
  const buildings = new T.Group();
  buildings.name = 'Interpreted courtyard buildings';
  yard.add(buildings);
  const stone = new T.MeshStandardMaterial({ map: maps.gateStone, roughness: .96 });
  const wood = new T.MeshStandardMaterial({ map: maps.bark, roughness: .91 });
  const daub = new T.MeshStandardMaterial({ map: maps.pores, roughness: .98 });
  daub.color.multiplyScalar(1.82);
  const block = new T.BoxGeometry();
  const board = block.clone();
  // Sample one board of the existing timber map, clear of its rows of nails.
  const uv = board.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, .212 + .078*uv.getX(i), .62 + .18*uv.getY(i));

  // One instance batch per finish and building, including overlapping shingles.
  function assembly(name, x, y, z, yaw) {
    const frame = new T.Group();
    frame.name = name;
    frame.position.set(x,y,z);
    frame.rotation.y = yaw;
    frame.updateMatrix();
    buildings.add(frame);
    const batches = new Map();
    const pose = new T.Object3D();
    function box(material, colour, x,y,z, w,h,d, rx=0,ry=0,rz=0) {
      pose.position.set(x,y,z);
      pose.scale.set(w,h,d);
      pose.rotation.set(rx,ry,rz,'YXZ');
      pose.updateMatrix();
      if (!batches.has(material)) batches.set(material, []);
      batches.get(material).push([pose.matrix.clone(), new T.Color(colour).multiplyScalar(.8 + .37*random())]);
    }
    function contact(x,z,radius) {
      const p = new T.Vector3(x,0,z).applyMatrix4(frame.matrix);
      yard.userData.contacts.push([p.x,p.z,radius,.68]);
    }
    function finish() {
      for (const [material, parts] of batches) {
        const mesh = new T.InstancedMesh(material === wood ? board : block, material, parts.length);
        mesh.name = name + (material === wood ? ' timber' : material === stone ? ' stone' : ' infill');
        parts.forEach(([matrix, colour], i) => {
          mesh.setMatrixAt(i, matrix);
          mesh.setColorAt(i, colour);
        });
        mesh.castShadow = mesh.receiveShadow = true;
        frame.add(mesh);
      }
    }
    return {box, contact, finish};
  }

  // In each local frame X follows the ridge towards the south. The long
  // wall facing into the yard is at +Z. Lay a level floor above the slope.
  function house(name, a, b, depth, hall, door) {
    const length = distance(a,b), half = length/2, side = depth/2;
    const yaw = Math.atan2(a[1]-b[1], b[0]-a[0]);
    const x = (a[0]+b[0])/2 - side*sin(yaw), z = (a[1]+b[1])/2 - side*cos(yaw);
    const floor = Math.max(...[a,b,[a[0]-depth*sin(yaw),a[1]-depth*cos(yaw)],
      [b[0]-depth*sin(yaw),b[1]-depth*cos(yaw)]].map(p=>surface(...p))) + .12;
    const {box, contact, finish} = assembly(name,x,floor,z,yaw);
    const oak = 0xb99b79, pale = 0xe2bf99, shade = 0x634830;
    const timber = (...args) => box(wood,oak,...args);
    const eaves = hall ? 3.25 : 2.36, pitch = hall ? .71 : .82;
    const ridge = eaves + side*Math.tan(pitch);
    const bays = hall ? 5 : 3;
    const first = hall ? door+1.18 : length/bays, bay = (length-first)/(bays-1);
    const entry = door-half, jamb = hall ? .79 : .66, head = hall ? 2.26 : 1.95;
    // Deep stone sill beds keep the floor seated on the sloping ground.
    box(stone,0x918776,0,-.59,0, length,1.14,depth);
    box(daub,0x866a4b,0,-.027,0, length,.054,depth);
    function sill(cx,cz,width,angle) {
      const count = Math.ceil(width/.48);
      for (let row=0;row<7;row++) {
        let left = -width/2;
        for (let i=0;i<count;i++) {
          const right = i===count-1 ? width/2 : -width/2+width*(i+.8+.4*random())/count;
          const u = (right+left)/2;
          const px = cx + cos(angle)*u, pz = cz - sin(angle)*u;
          box(stone,0xb4afa4,px,.31-row*.18,pz, right-left-.009,.172,.34+random()*.06,0,angle);
          if (!row) contact(px,pz,.91);
          left = right;
        }
      }
    }
    sill(0,-side,length,0);
    for (const end of [-1,1]) sill(end*half,0,depth,PI/2);
    const left = entry-jamb, right = entry+jamb;
    sill((left-half)/2,side,half+left,0);
    sill((right+half)/2,side,half-right,0);
    const step = floor - surface(a[0]+door*cos(yaw)+.42*sin(yaw),a[1]-door*sin(yaw)+.42*cos(yaw));
    for (let i=0; i<Math.max(1,Math.ceil(step/.18)); i++) {
      box(stone,0xd4c6ae,entry,-.57-.17*i,side+.22+.31*i, 2*jamb+.26,1.12,.42);
      contact(entry,side+.31*i,1.25);
    }
    // The jambs frame a real opening. A leaf hangs open against the inner wall.
    for (const s of [-1,1]) timber(entry+s*jamb,1.17,side,.18,2.34,.23);
    timber(entry,head+.09,side,2*jamb+.34,.18,.24);
    const leaf = 2*jamb-.16;
    for (let i=0;i<8;i++) {
      const t = leaf*((i+.5)/8);
      box(wood,pale,left+.11+t*.15,head/2,side-.1-t*.989,leaf/8-.006,head-.07,.06,0,1.42);
    }
    for (const y of [.29, head-.28]) timber(left+.13+leaf*.075,y,side-.1-leaf*.495,leaf,.11,.08,0,1.42);

    // Divide the plastered hall into bays. The smaller building is boarded.
    function panel(l,r,lo,hi,front) {
      const centre = (l+r)/2, mid = (lo+hi)/2;
      if (hall) box(daub,0xffe5ba,centre,mid,front, r-l,hi-lo,.135);
      else {
        const n = Math.ceil((r-l)/.21);
        for (let j=0;j<n;j++) box(wood,0xe1b88c,l+(j+.5)*(r-l)/n,mid,front,(r-l)/n-.004,hi-lo,.135);
      }
    }
    for (const s of [-1,1]) {
      const face = s*side;
      timber(0,eaves-.065,face,length+.22,.18,.24);
      if (s<0) timber(0,.43,face,length,.16,.21);
      else {
        timber((left-half)/2,.43,face,half+left,.16,.21);
        timber((right+half)/2,.43,face,half-right,.16,.21);
      }
      for (let i=0;i<=bays;i++) {
        const u = (i ? first+(i-1)*bay : 0)-half;
        timber(u,(eaves+.35)/2,face,.17,eaves-.35,.2);
        if (i===bays) break;
        const span = i ? bay : first, end = u+span, mid = u+span/2;
        if (s>0 && entry>u && entry<end) {
          panel(u,left,.4,eaves,face);
          panel(right,end,.4,eaves,face);
          panel(left,right,head,eaves,face);
        } else if (s>0 && hall && (i===1 || i===3)) {
          panel(u,end,.4,1.42,face);
          panel(u,end,2.54,eaves,face);
          for (const dir of [-1,1]) {
            panel(dir<0 ? u : mid+.48,dir<0 ? mid-.48 : end,1.42,2.54,face);
            timber(mid+dir*.48,1.98,face,.10,1.24,.22);
            timber(mid,1.98+dir*.56,face,1.2,.1,.27);
            box(wood,pale,mid+dir*.73,1.98,face+.21,.44,1.1,.055,0,-dir*.38);
          }
          timber(mid,1.98,face,.065,1.12,.12);
        } else {
          panel(u,end,.4,eaves,face);
          timber(mid,(.5+eaves)/2,face,.12,hypot(span,eaves-.56),.16,0,0,
            (i%2?1:-1)*Math.atan2(span,eaves-.56));
        }
      }
    }
    // Boarded gables, tie beams and a high opening for smoke at either end.
    for (const s of [-1,1]) {
      const n = Math.ceil(depth/.2);
      for (let i=0;i<n;i++) {
        const v = ((i+.5)/n-.5)*depth;
        const top = ridge - Math.abs(v)*Math.tan(pitch) - (hall && Math.abs(v)<.45 ? .56 : 0);
        box(wood,0xd6ad7c,s*half,(top+.38)/2,v,.125,top-.38,depth/n-.004);
      }
      timber(s*half,eaves,0,.2,.18,depth);
      timber(s*half,(ridge+.36)/2,0,.185,ridge-.36,.19);
    }
    for (let i=1;i<bays;i++) {
      const u = first+(i-1)*bay-half;
      timber(u,eaves-.2,0,.18,.19,depth+.25);
      timber(u,(ridge+eaves)/2,0,.15,ridge-eaves,.16);
    }
    // The two slopes meet short of the curtain. Back the staggered rows
    // with a continuous dark soffit and project the rafters under the eaves.
    for (const s of [-1,1]) {
      const run = side + (s<0 && hall ? .29 : .45);
      const slope = run/cos(pitch), angle = s*pitch;
      const roof = (u,t,offset,w,h,d,colour,tilt=0) => {
        box(wood,colour,u,ridge-t*sin(pitch)+offset*cos(pitch),s*(t*cos(pitch)+offset*sin(pitch)),
          w,h,d,angle+s*tilt);
      };
      roof(0,slope/2,0,length+.54,.088,slope,shade);
      const rafters = Math.ceil(length/.64);
      for (let i=0;i<=rafters;i++) roof((i/rafters-.5)*length,slope/2,-.10,.105,.14,slope-.025,oak);
      for (const end of [-1,1]) roof((half+.285)*end,slope/2,.005,.1,.208,slope+.06,pale);
      const rows = Math.ceil(slope/.25);
      for (let j=0;j<rows;j++) {
        const step = slope/rows, width = .225, limit = half+.28;
        let l = -limit;
        while (l<limit) {
          const r = Math.min(limit,l+(j%2 && l===-limit ? width*.5 : width*(.8+.4*random())));
          roof((l+r)/2,(j+.5)*step+random()*.014,.079+random()*.008,
            Math.max(.004,r-l-.005),.035,step+.054,hall ? 0xd5c3ac : 0xb9a78a,-.115);
          l = r;
        }
      }
    }
    timber(0,ridge+.102,0,length+.78,.148,.19);
    if (hall) {
      // O’Neil describes a central hearth over an earlier one. Neither its
      // diameter nor these furnishings are taken as survey measurements.
      box(daub,0x352822,0,.014,0,1.36,.027,1.36);
      for (let i=0;i<12;i++) {
        const angle = i*PI/6;
        box(stone,0x908675,.76*sin(angle),.064,.76*cos(angle),.394,.125,.24,0,angle);
      }
      for (const end of [-1,1]) {
        const u = end*length*.23;
        timber(u,.46,-side+.53,length*.37,.08,.39);
        for (const foot of [-1,1]) timber(u+foot*length*.144,.215,-side+.53,.15,.43,.33);
      }
    }
    finish();
  }

  const [corner, se,,ne] = north.runs[0].axis.map(point);
  const width = distance(corner,se);
  const nw = [corner[0]+ne[0]-se[0], corner[1]+ne[1]-se[1]];
  house('Possible detached north building',nw,corner,width,false,distance(nw,corner)/2);
  const [back, front, gapStart] = east.runs[0].axis.map(point);
  const [gapEnd,,end] = east.runs[1].axis.map(point);
  house('Possible timber hall',front,end,distance(front,back)-.55,true,
    (distance(front,gapStart)+distance(front,gapEnd))/2);

  // Retain the earlier rounded return as a low broken wall. Exclude the
  // partitions and modern gravel, which belong to the multi-period comparison.
  const {box,contact,finish} = assembly('South-east wall remnant',0,0,0,0);
  const outer = south.runs[0], points = outer.axis.map(point);
  for (let i=1;i<points.length;i++) {
    const a = points[i-1], b = points[i], span = distance(a,b);
    const yaw = Math.atan2(a[1]-b[1],b[0]-a[0]);
    for (let row=0;row<5;row++) {
      let u = 0;
      while (u<span) {
        const v = Math.min(span,u+.18+random()*.31);
        const x = a[0]+(u+v)/2*cos(yaw), z = a[1]-(u+v)/2*sin(yaw);
        const y = surface(x,z)+row*.174-.14;
        if (row===0) contact(x,z,1.28);
        if (row<4 || random()<.48) {
          for (const s of [-1,1]) {
            if (row===4 && random()<.24) continue;
            const r = s*outer.width*.246;
            box(stone,0xb4aa94,x+r*sin(yaw),y,z+r*cos(yaw),v-u+.009,.18+random()*.05,
              outer.width*(.45+.11*random()),.22*(random()-.5),yaw+.16*(random()-.5),.28*(random()-.5));
          }
        }
        u = v;
      }
    }
  }
  finish();
}
