// Exercise the real, unscaled opening profiles and transformations used
// by the viewer. The lighting export deliberately omits the glazing.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { Raycaster, Vector3 } from "three";

const base = new URL("../", import.meta.url);
const result = await build({
  stdin: {
    resolveDir: fileURLToPath(base),
    contents: `
      import * as T from "three";
      import { castle } from "./src/architecture.js";
      import { windowGlass } from "./src/glazing.js";
      const plain = new T.MeshStandardMaterial(), colour = new T.MeshStandardMaterial({vertexColors:true});
      const four = Array(4).fill(plain);
      const glass = windowGlass({});
      const fitted = [];
      castle({
        stone:plain, facing:colour, vault:plain, dressed:plain, ribs:four, trim:plain,
        slate:plain, slateFace:colour, ridge:plain, wood:plain, iron:plain, recess:plain,
        gate:{ mortar:plain, rubble:colour, ashlar:four, lining:four, timber:four, iron:plain },
        glaze(frame,spec,outline) {
          glass.glaze(frame,spec,outline);
          fitted.push({matrix:frame.matrixWorld.clone(),spec});
        }
      });
      module.exports = {fitted,layer:glass.layer()};
    `
  },
  define: { GROUND: JSON.stringify(await readFile(new URL("assets/ground.bin",base),"base64")) },
  nodePaths: [fileURLToPath(new URL("node_modules/",base))],
  bundle:true, platform:"node", write:false
});
const api = {};
new Function("module",result.outputFiles[0].text)(api);
const {fitted,layer} = api.exports;
assert.equal(fitted.length,16);
assert.equal(layer.userData.inferred,true);
assert.equal(layer.children.length,1);
const [mesh] = layer.children;
assert.ok(mesh.material.transparent && !mesh.material.depthWrite && !mesh.castShadow);
for (const attr of Object.values(mesh.geometry.attributes)) assert.ok(attr.array.every(Number.isFinite));
for (const {matrix,spec:{x,y,width,height}} of fitted) {
  assert.ok(y>3.9 && width>=.58);
  function hits(u,v) {
    const eye = new Vector3(x+u,y+v,.05).applyMatrix4(matrix);
    const ray = new Vector3(0,0,-1).transformDirection(matrix);
    return new Raycaster(eye,ray,0,.25).intersectObject(mesh).length>0;
  }
  for (const sign of [-1,1]) {
    assert(hits(sign*width*.27,height*.46));
    assert(!hits(sign*width*.54,height*.46));
  }
  assert(!hits(.04,-.03));
  assert(!hits(.04,height+.03));
  if (height>3) {
    assert(hits(.09,height-.15)); // just under the chapel head
    assert(!hits(.48,height-.15)); // clear of the sloping stonework
  }
}
console.log("Coity: 16 glazed openings, one inferred mesh. Sills, jambs and chapel arch passed.");
