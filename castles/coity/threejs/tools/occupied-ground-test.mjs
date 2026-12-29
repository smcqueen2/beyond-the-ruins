// Use Coity's actual survey, wind sprays, neighbouring tufts and Ogmore
// scatter. Skip atlas painting only. No renderer or generated site needed.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import { Scene, Texture } from "three";
import { occupiedGround } from "../src/occupied-ground.js";

globalThis.GROUND = await readFile(new URL("../assets/ground.bin",import.meta.url),"base64");
const hooks = registerHooks({
  resolve(name,context,next) {
    const result = next(name,name === "three" || name.startsWith("three/") ?
      {...context,parentURL:import.meta.url} : context);
    if (result.format === "json") result.importAttributes = { type:"json" };
    return result;
  }
});
const { landscape,surfaceHeight } = await import("../src/ground.js");
const { landscapeDetail, wornGround } = await import("../src/landscape-detail.js");
const { scenes } = await import("../../../../scripts/living/company.js");
hooks.deregister();
const brush = new Proxy({}, { get:() => () => brush });
globalThis.document = {createElement:() => ({getContext:() => brush})};
const plans = scenes("coity",surfaceHeight);
const maps = {soilAtlas:new Texture(),grain:new Texture(),wood:new Texture()};
const key = mesh => mesh.name === "Breeze along the path and wall foot";
function sample(compact,lite,beds) {
  const ground = landscape(), scene = new Scene();
  const {group} = landscapeDetail(maps,ground,compact,beds);
  wornGround(scene,ground,maps,compact,lite,beds);
  return { fields:group.children.filter(key), track:scene.children,
    shade:ground.geometry.attributes.color.array };
}

for (const [compact,lite] of [[false,false],[true,false],[true,true]]) {
  const beds = occupiedGround(plans);
  for (const plan of plans.filter(p => p.kind === "stable" || p.kind === "garden")) {
    const reach = plan.kind === "stable" ? 1.58 : .78;
    for (const u of [-1.17,1.17]) for (const v of [-reach,reach]) {
      const [x,n] = plan.at(u,v,0);
      assert(beds.covered(x,-n,0));
      const [a,b] = plan.at(u*1.3,v*1.3,0);
      assert(!beds.covered(a,-b,.12));
    }
  }
  const original = sample(compact,lite);
  const active = sample(compact,lite,beds);
  assert.deepEqual(active.shade,original.shade);
  assert.equal(active.fields.length,original.fields.length);
  assert.equal(active.track.length,original.track.length);
  for (const value of [true,false]) {
    beds.update(value);
    let sprays = 0;
    const blades = [], contacts = [];
    for (const [j,field] of active.fields.entries()) {
      const prior = original.fields[j];
      const expected = new Map();
      for (let i=0; i<prior.count; i++) {
        const m = prior.instanceMatrix.array, k = 16*i;
        const reach = .34*Math.max(Math.hypot(m[k],m[k+2]),Math.hypot(m[k+8],m[k+10]));
        if (value && beds.covered(m[k+12],m[k+14],reach)) sprays++;
        else expected.set(m[k+12]+"/"+m[k+14],i);
      }
      assert.equal(field.count,expected.size);
      for (let i=0; i<field.count; i++) {
        const m = field.instanceMatrix.array;
        const k = expected.get(m[16*i+12]+"/"+m[16*i+14]);
        assert.ok(k !== undefined);
        for (const attr of ["instanceMatrix","instanceColor"]) {
          const n = field[attr].itemSize;
          const a = field[attr].array, b = prior[attr].array;
          for (let j=0; j<n; j++) assert.equal(a[i*n+j],b[k*n+j]);
        }
      }
    }
    for (const [j,mesh] of active.track.entries()) {
      const g = mesh.geometry, base = original.track[j].geometry;
      const {position,stem,foot} = g.attributes;
      assert.deepEqual(position.array,base.attributes.position.array);
      assert.deepEqual(g.index.array.slice().sort(),base.index.array.slice().sort());
      const length = Math.min(g.drawRange.count,g.index.count);
      for (let i=0; i<g.index.count; i+=3) {
        const k = g.index.getX(i);
        if (i>=length) {
          if (stem) assert.equal(stem.getX(k),1);
          if (foot) assert.equal(Math.hypot(foot.getZ(k),foot.getW(k)),0);
          if ((i-length)%(stem ? 9 : 6) === 0) {
            const b = g.index.getX(i+(stem ? 1 : 2));
            const x = (position.getX(k)+position.getX(b))*.5;
            const z = (position.getZ(k)+position.getZ(b))*.5;
            assert(beds.covered(x,z,.19));
            (stem ? blades : contacts).push([x,z]);
          }
        } else if (value && stem?.getX(k)) {
          assert(!beds.covered(position.getX(k),position.getZ(k),0));
        }
      }
    }
    if (value) {
      assert.ok(sprays>0);
      // The generator lays three dry or six green blades at each root.
      let matched = 0;
      for (const [x,z] of contacts) {
        const count = blades.filter(([u,v]) => Math.hypot(u-x,v-z)<.00001).length;
        assert(count===3 || count===6);
        matched += count;
      }
      if (!lite) assert.equal(matched,blades.length);
      console.log({compact,lite,sprays,blades:blades.length,contacts:contacts.length});
    } else assert.equal(sprays+blades.length+contacts.length,0);
  }
}
