import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { leadedGlass } from "../../../../scripts/wards/glazing.js";

// The gate bake describes opaque surfaces. Collect these thin, inferred
// fittings independently so they never cast a stone shadow or fill a ruin.
export function windowGlass(sky) {
  const sheets = [];
  function glaze(frame, { x, y }, outline) {
    const shape = new THREE.Shape(outline.map(([u, v]) => new THREE.Vector2(u, v)));
    // ShapeGeometry keeps its original metre coordinates as UVs. Recess
    // the lead behind the front edge of the mullion, ahead of the splay.
    const pane = new THREE.ShapeGeometry(shape);
    frame.updateWorldMatrix(true, false);
    pane.translate(x, y, -.135).applyMatrix4(frame.matrixWorld);
    sheets.push(pane);
  }
  function layer() {
    const material = leadedGlass(new THREE.MeshStandardMaterial({
      color: 0x53685c, roughness: .86, opacity: .73, side: THREE.DoubleSide,
    }), {
      panorama: sky.panorama, keyDir: sky.sunDirection, soft: sky.overcast,
      gain: sky.brightness, tint: { value: new THREE.Vector3(1, 1, 1) },
    });
    const group = new THREE.Group();
    group.name = "Inferred leaded windows";
    group.userData.inferred = true;
    group.add(new THREE.Mesh(mergeGeometries(sheets), material));
    return group;
  }
  return { glaze, layer };
}
