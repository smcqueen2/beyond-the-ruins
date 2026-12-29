// Keep both kinds of regrowth out of the straw and the cultivated bed.
// Their edges follow the actual rails (trade-yard) and wattle (trade-garden)
// in the same frame as company.scenes. The terrain itself stays intact.
export function occupiedGround(plans) {
  const beds = [];
  const changes = [];
  for (const { kind, origin:[east,north], angle } of plans) {
    if (kind !== "stable" && kind !== "garden") continue;
    const c = Math.cos(angle), s = Math.sin(angle);
    const [width,depth] = kind === "stable" ? [1.22,1.6] : [1.24,.80];
    beds.push((x,z,r) => {
      const dx = x-east, dn = -z-north;
      const u = Math.max(0,Math.abs(dx*c+dn*s)-width);
      const v = Math.max(0,Math.abs(dx*s-dn*c)-depth);
      return u*u+v*v <= r*r;
    });
  }
  function covered(x,z,r) {
    for (const bed of beds) if (bed(x,z,r)) return true;
    return false;
  }
  function field(mesh,count) {
    const total = mesh.count;
    if (count === total) return;
    // A tile first seen with the household present must still bound all
    // its sprays when the reconstruction is switched off.
    mesh.computeBoundingSphere();
    changes.push(active => { mesh.count = active ? count : total; });
  }
  function scatter({ geometry }) {
    const { position, stem, foot } = geometry.attributes;
    if (!stem && !foot) return;
    // Ogmore's groundScatter emits three triangles per stalk, with the
    // first edge at its root. Only the grass contacts have zero relief.
    // Keep each complete blade and contact together, leaving chips alone.
    const index = geometry.index.array, hidden = [];
    let count = 0;
    for (let i=0; i<index.length;) {
      const a = index[i], blade = stem?.getX(a);
      const shade = foot && !foot.getZ(a) && !foot.getW(a);
      const length = blade ? 9 : foot ? 6 : 3;
      const b = index[i+(blade ? 1 : 2)];
      if ((blade || shade) && covered((position.getX(a)+position.getX(b))*.5,
          (position.getZ(a)+position.getZ(b))*.5,.19)) {
        hidden.push(...index.subarray(i,i+length));
      } else {
        if (count !== i) index.copyWithin(count,i,i+length);
        count += length;
      }
      i += length;
    }
    if (!hidden.length) return;
    index.set(hidden,count);
    changes.push(active => geometry.setDrawRange(0,active ? count : Infinity));
  }
  let previous = false;
  function update(active) {
    if (active === previous) return;
    previous = active;
    for (const change of changes) change(active);
  }
  return { covered, field, scatter, update };
}
