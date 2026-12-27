// Check the returns against the actual curtain and keep, including the
// compact path, the light retry, shadow clipping and a reversed reveal.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const require = createRequire(new URL("package.json", root));
const { build } = require("esbuild");
const src = new URL("src/", root);
const shared = await readFile(new URL("architecture.js", src), "utf8");
const result = await build({
  stdin: { resolveDir: fileURLToPath(src), contents: shared + `
    import { compactFacing } from "../../../newcastle/threejs/src/facing.js";
    import { jointWidth } from "./surfaces.js";
    import { restoration } from "./restoration.js";
    export function preview(compact, finish) {
      compactFacing(compact);
      const stone = new THREE.MeshStandardMaterial();
      const rubble = new THREE.MeshStandardMaterial({vertexColors:true});
      const m = {stone, gate:{mortar:stone, rubble, ashlar:Array(4).fill(stone)}};
      const whole = new THREE.Group(), scene = new THREE.Scene();
      curtain(whole, new THREE.Group(), plan.curtains[0], m, 0);
      const wall = batch(whole);
      const layers = new Map([["C01", wall]]);
      const reveal = restoration(scene, layers, m, finish && (g => jointWidth(g, compact)));
      const keep = plan.buildings.keep;
      const ground = groundHeight(...keep.center) - .28;
      return {scene, wall, ground, keep, reveal, line:plan.curtains[0], T:THREE};
    }` },
  define: { GROUND: JSON.stringify((await readFile(new URL("assets/ground.bin", root))).toString("base64")) },
  bundle: true, platform: "node", write: false, external:["three", "three/*"]
});
const api = {};
new Function("module", "require", result.outputFiles[0].text)(api, require);

for (const [compact, finish] of [[false,true], [true,true], [true,false], [false,false]]) {
  const {scene, wall, ground, keep, reveal, line, T} = api.exports.preview(compact, finish);
  const end = scene.getObjectByName("North curtain return");
  const core = scene.getObjectByName("Keep parapet core");
  assert.ok(end && core && !end.visible && !core.visible);
  const original = wall.children.map(mesh => mesh.material);
  reveal.show("later", true);
  assert.ok(end.visible && core.visible);
  const [[x,n],[u,v]] = line.line.slice(-2);
  const slope = (v - n) / (u - x);
  const north = e => n + slope * (e - x);
  const half = line.thickness * Math.hypot(1, slope) / 2;
  const vertex = new T.Vector3();
  const origin = new T.Vector3(keep.center[0], ground, -keep.center[1]);
  const west = -keep.size[0] / 2;
  const down = new T.Raycaster(new T.Vector3(), new T.Vector3(0,-1,0));
  const lateral = new T.Raycaster(new T.Vector3(), new T.Vector3(1,0,0));
  const [previousE, previousN] = line.line.at(-3);
  const bisector = (Math.atan2(n - previousN, x - previousE) + Math.atan(slope)) / 2;
  let triangles = 0, top = 0, bytes = 0;
  function shader(material) {
    const s = {uniforms:{}, vertexShader:"#include <begin_vertex>", fragmentShader:"void main() {"};
    material.onBeforeCompile(s);
    return s;
  }
  for (const group of [end,core]) for (const mesh of group.children) {
    const g = mesh.geometry, p = g.attributes.position;
    for (const a of [...Object.values(g.attributes), g.index]) if (a) bytes += a.array.byteLength;
    triangles += (g.index || p).count / 3;
    assert.ok(mesh.castShadow && mesh.receiveShadow);
    const colour = shader(mesh.material), depth = shader(mesh.customDepthMaterial);
    for (const pass of [colour,depth]) {
      assert.equal(pass.uniforms.progress, reveal.progress);
      assert.equal(pass.uniforms.part.value, group === end ? 9 : 10);
    }
    assert.equal(colour.fragmentShader, depth.fragmentShader);
    for (let i=0; i<p.count; i++) {
      vertex.fromBufferAttribute(p,i);
      if (group === end) {
        const e = vertex.x;
        const northing = -vertex.z;
        assert.ok(e <= 18.05 && e - x + (northing - n) * Math.tan(bisector) > -.00001);
        if (e < 18) {
          const h = 5.8 + .65 * Math.sin(northing * .29 + e * .16);
          assert.ok(vertex.y < h - .18 && vertex.y > h - .26, "Lower bed must stay below all cut edges");
        }
        assert.ok(Math.abs(-vertex.z - north(e)) <= half + .00001);
        top = Math.max(top, vertex.y);
      } else {
        vertex.sub(origin).applyAxisAngle(new T.Vector3(0,1,0), -keep.angle * Math.PI / 180);
        const parapet = vertex.y > keep.height + .00001;
        assert.ok(vertex.y > 7.30 && vertex.y < keep.height + .70);
        if (Math.abs(vertex.z - .8) < .70) assert.ok(vertex.y > 10.28, "Keep window");
        assert.ok(Math.abs(vertex.z) < keep.size[1] / 2);
        assert.ok(vertex.x >= west - (parapet ? .045 : 0));
        assert.ok(vertex.x <= west + (parapet ? .485 : keep.wall));
      }
    }
  }
  assert.ok(triangles <= (compact ? 3000 : 7000));
  assert.ok(bytes < (compact ? 240000 : 700000));
  assert.ok(end.children.length + core.children.length <= 3);
  for (let d = -half + .01; d < half; d += .04) {
    const z = -north(18.038) + d;
    down.ray.origin.set(18.038,16,z);
    const ceiling = down.intersectObject(wall.children[0],false)[0].point.y;
    assert.ok(ceiling < 9.1);
    assert.ok(ceiling >= top && ceiling - top < .005);
    for (let y=6.14; y<top; y+=.07) {
      lateral.ray.origin.set(16,y,z);
      assert.ok(lateral.intersectObject(end,true).length, "Open curtain end");
    }
  }
  for (let e = 14.62; e < 18; e += .15) {
    for (let d = -.91; d < .91; d += .087) {
      down.ray.origin.set(e,16,-north(e)+d);
      const bare = down.intersectObject(wall.children[0], false)[0];
      const bed = down.intersectObject(end, true)[0];
      assert.ok(bare && bed && bed.point.y < bare.point.y && bare.point.y < 8.1 && bare.point.y > 7.72, "Open or excessive lower bed");
    }
  }
  // Check the skin and bed remain together through the closing lift.
  // Include the shadow pass and reverse from a nearly complete keep.
  reveal.start();
  const passes = [end, core].flatMap(group => group.children.flatMap(mesh =>
    [shader(mesh.material), shader(mesh.customDepthMaterial)]));
  for (const t of [.34, .37, .42, .72, .37, 0]) {
    reveal.progress.value = t;
    for (const pass of passes) assert.equal(pass.uniforms.progress.value, t);
    assert.ok(end.visible && core.visible);
  }
  reveal.reset();
  assert.ok(!end.visible && !core.visible);
  assert.ok(wall.children.every((mesh, i) => !mesh.customDepthMaterial && mesh.material === original[i]));
  console.log({compact, finish, triangles, bytes, curtainTop:top});
}
