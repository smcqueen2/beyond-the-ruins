// Sample the same camera code used in the tour against the real castle
// geometry exported for daylight. No browser or graphics device required.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { PerspectiveCamera, Triangle, Vector3 } from "three";
import plan from "../src/Layout.json" with { type:"json" };
import { exportGateScene } from "./export-gate.mjs";
import { stops } from "../src/stories.js";

const ground = await readFile(new URL("../assets/ground.bin",import.meta.url),"base64");
const bundle = await build({
  stdin:{resolveDir:fileURLToPath(new URL("../",import.meta.url)), contents:`
    export {route} from "./src/route.js";
    export {viewpoint,walkerOffset} from "./src/views.js";
    export {surfaceHeight,groundHeight} from "./src/ground.js";`},
  nodePaths:[fileURLToPath(new URL("../node_modules/",import.meta.url))],
  bundle:true, platform:"node", write:false, define:{GROUND:JSON.stringify(ground)}
});
const api = {};
new Function("module",bundle.outputFiles[0].text)(api);
const {route,viewpoint,surfaceHeight,walkerOffset,groundHeight} = api.exports;
// Project the front ridge and sill between the era switch and the opening
// household card. The bounds are CSS pixels measured on the collapsed guide.
const gate = plan.gates.west;
const [e,n] = gate.center.map((c,i) => c + gate.outward[i]*gate.depth/2);
const sill = groundHeight(...gate.center)-.1;
for (const [w,h,top,bottom] of [[320,568,176,257],[360,640,176,327],[412,763,183,390],[390,844,183,463]]) {
  const {eye,target,fov,shift} = viewpoint("west",w/h,true,h);
  const camera = new PerspectiveCamera(fov,w/h,.12,1200);
  camera.position.copy(eye);
  camera.lookAt(target);
  camera.setViewOffset(w,h,0,h*shift,w,h);
  camera.updateMatrixWorld();
  const row = y => (1-new Vector3(e,y,-n).project(camera).y)*h/2;
  assert.ok(row(sill+gate.height+gate.roof+.12)>top+3, "west ridge at "+h);
  assert.ok(row(sill)<bottom-8, "west sill at "+h);
}
const cells = new Map();
const cell = (east,north) => east*1024+north;
const hz = 60;
assert.equal(route(0,1,1),undefined);
for (let i=1;i<stops.length-1;i++) {
  let topSpeed = 0, maxTurn = 0;
  for (const aspect of [390/844, 1, 16/9]) {
    const a = route(i,i+1,aspect), b = route(i+1,i,aspect);
    const frames = a.seconds*hz;
    assert.equal(a.seconds,b.seconds);
    let last, facing;
    for (let n=0;n<=frames;n++) {
      const t = n/frames, previous = b.sample(1-t), now = a.sample(t);
      const {eye,target,fov,opacity} = now;
      assert.ok(Math.abs((now.shift??0)-(previous.shift??0))<1e-7);
      if (n===0||n===frames) {
        const mark = viewpoint(stops[n===0?i:i+1].view,aspect);
        assert.equal(fov,mark.fov);
        assert.equal(now.shift,mark.shift);
        assert.ok(eye.equals(mark.eye)&&target.equals(mark.target));
      }
      if (opacity>0) {
        assert.ok(eye.distanceTo(previous.eye)<1e-7);
        assert.ok(target.distanceTo(previous.target)<1e-7);
        assert.ok(eye.y-surfaceHeight(eye.x,-eye.z)>.6);
        const key = cell(Math.floor(eye.x),Math.floor(-eye.z));
        if (!cells.has(key)) cells.set(key,[]);
        cells.get(key).push({id:stops[i].key,t,p:new Vector3(eye.x,-eye.z,eye.y)});
      }
      const look = target.clone().sub(eye).normalize();
      if (last?.opacity>0 && opacity>0) {
        topSpeed = Math.max(topSpeed,eye.distanceTo(last.eye)*hz);
        maxTurn = Math.max(maxTurn,facing.angleTo(look)*hz*180/Math.PI);
      }
      last = now;
      facing = look;
    }
  }
  console.log(stops[i].key,"→",stops[i+1].key,topSpeed.toFixed(1),"m/s",maxTurn.toFixed(1),"degrees/s");
  assert.ok(topSpeed<18 && maxTurn<40);
}

// The two independent household viewpoints share no part of the guided
// camera path. Check the new tracking shot through both turns as well.
for (const id of ["walker","attendant"]) {
  const mark = viewpoint(id,16/9,false);
  for (let frame = 0; frame <= (id === "walker" ? 25.4*hz : 0); frame++) {
    const t = frame / hz;
    const offset = walkerOffset(t);
    const eye = mark.eye.clone().add(offset), target = mark.target.clone().add(offset);
    assert.ok(eye.y-surfaceHeight(eye.x,-eye.z)>1);
    assert.ok(Math.abs(target.y-surfaceHeight(target.x,-target.z)-.95)<.02);
    const key = cell(Math.floor(eye.x),Math.floor(-eye.z));
    if (!cells.has(key)) cells.set(key,[]);
    cells.get(key).push({id,t,p:new Vector3(eye.x,-eye.z,eye.y)});
  }
}
const {context,surfaces} = await exportGateScene();
const tri = new Triangle(), nearest = new Vector3();
const radius = .5; // Padded near plane and travel between samples.
function test(points) {
  const [a,b,c] = points;
  const x0 = Math.floor(Math.min(a[0],b[0],c[0])-radius), x1 = Math.max(a[0],b[0],c[0])+radius;
  const y0 = Math.floor(Math.min(a[1],b[1],c[1])-radius), y1 = Math.max(a[1],b[1],c[1])+radius;
  const z0 = Math.min(a[2],b[2],c[2])-radius, z1 = Math.max(a[2],b[2],c[2])+radius;
  tri.a.fromArray(a);tri.b.fromArray(b);tri.c.fromArray(c);
  for (let x=x0;x<=x1;x++) for (let y=y0;y<=y1;y++) {
    const samples = cells.get(cell(x,y));
    if (!samples) continue;
    for (const {p,t,id} of samples) {
      if (p.z<z0||p.z>z1) continue;
      tri.closestPointToPoint(p,nearest);
      if (nearest.distanceTo(p)<radius) assert.fail(id+" at "+t+" too close to "+nearest.toArray());
    }
  }
}
for (const [,points] of context) test(points);
for (const {charts} of Object.values(surfaces)) for (const {positions} of charts) {
  test(positions.slice(0,3));
  test(positions.slice(3));
}
console.log("All 11 reversible transitions and both household cameras clear the model.");
