import { Plane, Vector3 } from 'three';

// Keep the surveyed portal in place. Exchange the later tower and access
// details for medieval fabric at the same world height in colour and shadow.
function clip(group, up = false) {
  const plane = new Plane(new Vector3(0, up ? 1 : -1, 0));
  const copies = new Map();
  function clipped(source) {
    if (!copies.has(source)) {
      // Do not clip neighbouring walls that share the same stone material.
      const material = source.clone();
      material.onBeforeCompile = source.onBeforeCompile;
      material.customProgramCacheKey = source.customProgramCacheKey.bind(source);
      material.clippingPlanes = [plane];
      material.clipShadows = true;
      copies.set(source, material);
    }
    return copies.get(source);
  }
  group.traverse(mesh => {
    if (!mesh.isMesh) return;
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(clipped) : clipped(mesh.material);
  });
  return plane;
}

export function restoration(scene, layers, today, reduced, refresh) {
  const tower = clip(scene.getObjectByName('South tower survey envelope'));
  const build = clip(layers.completion);
  const buildings = clip(scene.getObjectByName('Interpreted courtyard buildings'));
  const broken = clip(today.ruins, true);
  const timeline = document.getElementById('timeline'), year = document.getElementById('year');
  const present = new Date().getFullYear();
  let job;

  function paint(t, era) {
    // Reach the highest merlon just before the clock stops.
    const line = t * 13.35;
    build.constant = line;
    // The modern traces give way to the yard at t = .41. Start at the
    // stone beds there, so the roofs rise into view with the curtain.
    buildings.constant = (t - .41) * 15 - 1.1;
    tower.constant = Math.max(today.join, line);
    broken.constant = -tower.constant;
    const remove = Math.min(1, 4 * t);
    today.weathering.value = 1 - t;
    today.stairs.position.y = -.48 * remove;
    today.leaves.forEach((leaf, i) => { leaf.position.x = (i ? 1 : -1) * (.98 + .38 * remove); });
    today.access.visible = remove < 1;
    today.ruins.visible = line < 7.8;
    layers.completion.visible = t > 0;
    if (document.body.dataset.era !== era) document.body.dataset.era = era;
    timeline.style.setProperty('--turn', (-t * 4) + 'turn');
    year.textContent = era === 'building' || era === 'changing' ? String(Math.round(present + (1190 - present) * t)) :
      era === 'castle' ? 'c. 1190' : era === 'ruin' ? 'Present day' : 'Comparison';
  }

  function set(rebuilt, comparison) {
    cancelAnimationFrame(job);
    job = 0;
    paint(+rebuilt, comparison ? 'comparison' : rebuilt ? 'castle' : 'ruin');
  }

  function rebuild(done) {
    if (job) return;
    if (reduced.matches) return done();
    const start = performance.now();
    function move(now) {
      const t = Math.max(0, Math.min(1, (now - start) / 4200));
      if (reduced.matches) return done();
      paint(t * t * (3 - 2 * t), 'building');
      refresh();
      // Render the full-height gate before the guide changes viewpoint.
      job = requestAnimationFrame(t === 1 ? done : move);
    }
    move(start);
  }
  function compare(t) {
    paint(t, 'changing');
    refresh();
  }
  return { set, rebuild, compare };
}
