import * as THREE from "three";

// Alternate slate joints and lift the exposed tails over the course beneath.
export function slateCover(frame, material, width, run, level, rise) {
  const positions = [];
  const colours = [];
  const uv = [];
  const indices = [];
  const courses = Math.ceil(Math.hypot(run, rise) / .25);
  const columns = Math.ceil(width / .38);
  const spacing = width / columns;
  const tints = [0x626969, 0x6c7272, 0x747975, 0x7b807e, 0x666d71, 0x757c80].map(tint => new THREE.Color(tint));

  function face(vertices, tone, side, tint) {
    const start = positions.length / 3;
    for (const [x, t, lift] of vertices) {
      const z = side * run * (1 - t);
      positions.push(x, level + rise * t + lift, z);
      colours.push(tint.r * tone, tint.g * tone, tint.b * tone);
      uv.push(x * .40, t * Math.hypot(run, rise) * .40);
    }
    if (side > 0) indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
    else indices.push(start, start + 2, start + 1, start, start + 3, start + 2);
  }

  for (const side of [-1, 1]) {
    for (let row = 0; row < courses; row++) {
      const bottom = row / courses;
      const top = Math.min(1, (row + 1.28) / courses);
      const shift = row % 2 ? .5 : 0;
      for (let col = -1; col < columns; col++) {
        const left = Math.max(-width / 2, -width / 2 + (col + shift) * spacing + .008);
        const right = Math.min(width / 2, -width / 2 + (col + shift + 1) * spacing - .008);
        if (right - left < .03) continue;
        const colour = tints[(col * 13 + row * 7 + side * 2 + 60) % tints.length];
        const corner = .005 * (1 + (col + row + 2) % 3);
        const a = [left + corner, bottom, .060];
        const b = [right - corner, bottom + .09 / courses, .058];
        face([a, b, [right, top, .023], [left, top, .024]], 1, side, colour);
        face([[a[0], a[1], .020], [b[0], b[1], .020], b, a], .54, side, colour);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  frame.add(new THREE.Mesh(geometry, material));
}
