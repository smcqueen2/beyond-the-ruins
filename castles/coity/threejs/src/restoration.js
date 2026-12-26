import { Group, MeshDepthMaterial, RGBADepthPacking } from "three";
import plan from "./Layout.json";
import { groundHeight } from "./ground.js";
import { batch } from "./architecture.js";
import { block, groupAt, section } from "./masonry.js";
import { masonryFacing } from "./facing.js";

// Cadw 11254 and the Royal Commission west gate section A–B. Looking in
// from the west, only the north (left) spring of the INNER arch remains.
// Give it a solid broken edge, including the two raised sections
// of the parapet, so the gap can also be inspected from inside the ward.
function westRemains(m, finishJoints) {
  const { center, depth, outward:[e,n], flanks:[left,right], opening, spring } = plan.gates.west;
  const gate = groupAt(center, groundHeight(...center)-.1, Math.atan2(e,-n));
  gate.name = "West gate · surviving north pier and south footings";
  const back = -depth/2, jamb = -opening/2;
  const edge = [[jamb,-.6],[jamb,spring],[jamb+.12,3.37],[-1.28,3.65],[-1.07,3.79],
    [-1.15,3.98],[-1.06,4.27],[-.89,4.32],[-.98,4.54],[-.81,4.85],
    [-.86,5.02],[-.69,5.14],[-.62,5.59]];
  const core = [[left,-.6], ...edge, [left,5.59]];
  const mortar=finishJoints ? m.gate.mortar : m.stone;
  section(gate,mortar,core,.84,0,0,back);
  const gap = [...edge, [0,5.59], [0,-.6]];
  function face(x,z,yaw,width,bottom,top,seed,outlines=[]) {
    const panel = new Group();
    panel.position.set(x,0,z);
    panel.rotation.y = yaw;
    gate.add(panel);
    masonryFacing(panel,m.gate.rubble,{left:0,right:width,bottom,top,seed,outlines,
      kind:"gateRubble",gate:true,ironBeds:true,tone:[.81,.79,.78]});
  }
  face(left,back+.84,0,-left,-.6,5.59,804,[gap.map(([x,y])=>[x-left,y])]);
  face(0,back,Math.PI,-left,-.6,5.59,805,[gap.map(([x,y])=>[-x,y])]);
  face(jamb,back+.84,Math.PI/2,.84,-.6,spring,806);
  face(left,back,-Math.PI/2,.84,-.6,5.59,807);
  function remnant(x,z,w,d,h,seed,bottom=-.55) {
    block(gate,mortar,w,h-bottom,d,x+w/2,(h+bottom)/2,z+d/2);
    face(x,z+d,0,w,bottom,h,seed);
    face(x+w,z,Math.PI,w,bottom,h,seed+1);
    face(x+w,z+d,Math.PI/2,d,bottom,h,seed+2);
    face(x,z,-Math.PI/2,d,bottom,h,seed+3);
    if (!finishJoints) return;
    // A few centimetres of broken rubble on the exposed tops. Clip it
    // with the pier as it disappears into the reconstructed gate.
    const cols=Math.round(w/.31), rows=Math.round(d/.33);
    for(let i=0;i<cols;i++) for(let j=0;j<rows;j++){
      const k=seed+27*i+13*j;
      const piece=block(gate,m.gate.ashlar[k%4],.92*w/cols,.12,.92*d/rows,
        x+(i+.5)*w/cols,h-.017+.025*Math.sin(k*.77),z+(j+.5)*d/rows,.13*Math.sin(k));
      piece.rotation.x=.139*Math.sin(7.31*k);
      piece.rotation.z=.123*Math.cos(1.17*k);
    }
  }
  remnant(left,back,1.26,.81,6.39,811,5.59);
  remnant(-1.9,back,1.26,.79,6.25,815,5.59);
  remnant(left,back+.84,.83,2.33,3.42,819);
  remnant(left+.83,back+.84,1.15,2.21,2.31,823);
  for (let i=0;i<4;i++) remnant(-jamb,back+i*.68,right+jamb,.68,.82-.17*i,830+4*i);
  // Share one draw per material, as in the complete castle. Apply
  // the narrowing while each face still has its own index buffer.
  return batch(gate, (_,mesh,geometry) => {
    if (finishJoints && mesh.material === m.gate.rubble) finishJoints(geometry);
  });
}

// Heights in metres above the site's common datum. The uneven crests are
// illustrative. Keep the outline, aligned openings and shadows in register
// by evaluating the same profile in the colour and directional depth passes.
const profile = `
  vec2 p = vec2(point.x,-point.z);
  float height = 0.;
  if (part == 1) { // inner and outer curtains
    height = p.x < 18. ? 5.8 + .65*sin(p.y*.29+p.x*.16) : 9.1;
    if (p.x < -35.) height = p.y > 7. ? 6.4+.33*sin(p.y) : 5.2+.14*p.y;
  } else if (part == 2) { // two tall keep faces, annexe and central pier
    vec2 d = p-vec2(26.7,5.6);
    vec2 k = vec2(dot(d,vec2(.6293,.7771)),dot(d,vec2(.7771,-.6293)));
    height = 4.2;
    if (k.y < -3.2) height = 13.5-.36*k.x-2.1*sin(1.1*k.x);
    if (k.x < -4.) height = 13.85-2.14*smoothstep(1.,4.,k.y)-1.15*sin(k.y*1.8);
    if (k.x > 9.7) height = 12.1+.38*sin(k.y*3.);
    if (length(k)<.85) height = 9.7;
  } else if (part == 3) { // middle gate, low guardroom
    height = 3.45 + 2.9*smoothstep(-1.,2.7,p.y);
  } else if (part == 4) { // north-east gate
    height = 12.1 + .31*sin(p.x*2.);
  } else if (part == 5) { // hall, kitchen, chapel and garderobe
    height = 6.1 + 4.8*smoothstep(21.,31.,-p.y) + .61*sin(p.x*1.6);
    if (p.x>57.) height = 10.4;
  } else if (part == 6) { // outer towers, barn, porch and south gate
    height = p.x < -37. ? 6.3 : 3.11+.025*p.y;
  }
  vec2 stone = floor(p*2.85);
  height += .36*(fract(sin(dot(stone,vec2(41.,53.)))*785.)-.5);
  float build = mix(.4,19.,progress);
  if (part == 7 || part == 8) build = mix(2.28,11.75,progress);
  if (part == 8 ? point.y < build : point.y > max(build,height)) discard;
`;

function reveal(material, part, progress) {
  const previous = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key+"|coity-ruins";
  material.onBeforeCompile = function(shader,renderer) {
    previous.call(this,shader,renderer);
    shader.uniforms.progress = progress;
    shader.uniforms.part = {value:part};
    shader.vertexShader = "varying vec3 point;\n"+shader.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\n point = (modelMatrix*vec4(position,1.)).xyz;");
    shader.fragmentShader = "varying vec3 point; uniform float progress; uniform int part;\n"+
      shader.fragmentShader.replace("void main() {","void main() {\n"+profile);
  };
  return material;
}

export function restoration(scene,layers,palette,finishJoints) {
  const gate = westRemains(palette,finishJoints);
  gate.visible = false;
  scene.add(gate);
  const parts = {
    C01:1, C02:2, "C02-rebuilt":2, C04:3, C05:4, C06:5, "C06-rebuilt":5,
    C08:6, "C08-barn-rebuilt":6, "C08-south":6,
    "C08-west":7, "C08-west-rebuilt":7, "C08-west-roof":7, "C08-west-fittings":7
  };
  const progress = { value:0 }, depths = new Map(), surfaces = new Map(), original = new Map();
  const deferred = [];
  function prepare(mesh,part) {
    const source = mesh.material;
    const key = source.id+"-"+part;
    if (!surfaces.has(key)) {
      const copy = source.clone();
      copy.onBeforeCompile = source.onBeforeCompile;
      copy.customProgramCacheKey = () => source.customProgramCacheKey();
      surfaces.set(key,reveal(copy,part,progress));
    }
    if (!depths.has(part)) {
      depths.set(part,reveal(new MeshDepthMaterial({depthPacking:RGBADepthPacking}),part,progress));
    }
    mesh.material = surfaces.get(key);
    mesh.customDepthMaterial = depths.get(part);
  }
  gate.traverse(mesh => {
    if (!mesh.isMesh) return;
    mesh.castShadow = mesh.receiveShadow = true;
    prepare(mesh,8);
  });
  function show(variant,roofs) {
    gate.visible = true;
    progress.value = 0;
    for (const [id,layer] of layers) {
      if (layer.userData.activity || id === "C10" || id === "C11") continue;
      if (layer.userData.roof && !roofs) continue;
      if (layer.userData.variant && layer.userData.variant !== variant) continue;
      // Avoid drawing the vanished roofs, gate fittings and rebuilt west
      // gate at all until the visitor starts the clock.
      layer.visible = !!parts[id] && parts[id] !== 7;
      if (!layer.visible) deferred.push(layer);
      for (const mesh of layer.children) {
        original.set(mesh,mesh.material);
        // Later floor beams in the south range are absent today. The west
        // roof verges must rise with the gate, including its timber edges.
        const floor = id.startsWith("C06") && palette.gate.timber.includes(mesh.material);
        prepare(mesh, floor ? 0 : parts[id] ?? 0);
      }
    }
  }
  function start() {
    for (const layer of deferred) layer.visible = true;
    deferred.length = 0;
  }
  function reset() {
    start();
    gate.visible = false;
    for (const [mesh,material] of original) {
      mesh.material = material;
      mesh.customDepthMaterial = undefined;
    }
    original.clear();
  }
  return {show,start,reset,progress};
}
