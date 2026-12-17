// Bundled only into the local review build.
import * as THREE from "three";

export function reviewControls({
  camera, controls, renderer, scene, seekApproach, select, render, groundHeight, plan,
  roof, chapel, highlight, light, updateEvidence, updateLighting, breeze,
}) {
  const viewState = () => ({
    eye: camera.position.toArray(),
    target: controls.target.toArray(),
    fovDegrees: camera.fov,
    near: camera.near,
    far: camera.far,
    exposure: renderer.toneMappingExposure,
    canvas: [renderer.domElement.width, renderer.domElement.height],
    light: light.value,
    showRoofs: roof.checked,
    chapelGable: chapel.value,
    highlightInferred: highlight.checked,
    bakedDaylight: document.querySelector("#gate-bounce")?.checked ?? false,
    barnSupplies: document.querySelector("#site-activity")?.checked ?? false,
  });

  const clay = new THREE.MeshStandardMaterial({ color: 0xc6c3bd, roughness: .86 });
  const originals = new Map();
  function plainGeometry(enabled) {
    for (const [mesh, material] of originals) mesh.material = material;
    originals.clear();
    if (!enabled) return;
    scene.traverse(mesh => {
      if (!mesh.isMesh) return;
      originals.set(mesh, mesh.material);
      mesh.material = clay;
    });
    render();
  }

  function apply(view, {
    lighting = "daylight", gable = "later", inferred = false, geometry = false, inspection = false, baked, supplies = false,
  } = {}) {
    plainGeometry(false);
    select(view === "gate-reverse" ? "portal" : view, false);
    if (view === "gate-reverse") {
      const { center: [e,n], outward: [east,north] } = plan.gates.northeast;
      const length = Math.hypot(east, north);
      const x = e - 7.6 * east / length;
      const y = n - 7.6 * north / length;
      camera.position.set(x, groundHeight(x, y) + 1.65, -y);
      controls.target.set(e + east, groundHeight(e, n) + 1.48, -(n + north));
      controls.update();
    }
    light.value = lighting;
    roof.checked = true;
    chapel.value = gable;
    highlight.checked = inferred;
    const atlas = document.querySelector("#gate-bounce");
    if (atlas && baked !== undefined) atlas.checked = baked;
    const barnSupplies = document.querySelector("#site-activity");
    if (barnSupplies) barnSupplies.checked = supplies;
    if (breeze) breeze.value = 0;
    const vaultInspection = document.querySelector("#vault-inspection");
    if (vaultInspection) {
      vaultInspection.checked = inspection;
      vaultInspection.dispatchEvent(new Event("change"));
    }
    updateEvidence();
    updateLighting();
    plainGeometry(geometry);
    return viewState();
  }

  function motion(id) {
    if (id === "wind-locked" || id === "wind-traverse") {
      const eye = camera.position.clone();
      const target = controls.target.clone();
      const right = new THREE.Vector3().crossVectors(target.clone().sub(eye), camera.up).normalize();
      return {
        durationMs: 4000,
        seek(progress) {
          breeze.value = progress * 4;
          if (id === "wind-locked") return;
          const shift = (progress - .5) * 1.7;
          camera.position.copy(eye).addScaledVector(right, shift);
          camera.lookAt(target.clone().addScaledVector(right, shift));
        },
      };
    }
    if (id === "west-approach") {
      return {
        durationMs: 22000,
        seek(progress) {
          seekApproach(progress);
        },
      };
    }
    if (id === "portal-walk") {
      const gate = plan.gates.northeast;
      const [east, north] = gate.center;
      const [dx, dy] = gate.outward;
      const scale = Math.hypot(dx, dy);
      const datum = groundHeight(east, north) - .10;
      const end = gate.depth / 2 - .16 + 7.65;
      const rise = groundHeight(east + end * dx / scale, north + end * dy / scale) - datum - .075;
      const point = (z, eye) => new THREE.Vector3(east + z * dx / scale, eye, -(north + z * dy / scale));
      return {
        durationMs: 6500,
        seek(progress) {
          const z = THREE.MathUtils.lerp(8.60, -4.88, progress);
          const deckRise = rise * Math.max(0, (z - gate.depth / 2 - 2.85) / (end - gate.depth / 2 - 2.85));
          const eye = datum + 1.68 + deckRise;
          camera.position.copy(point(z, eye));
          camera.lookAt(point(z - 4.2, eye + .14));
        },
      };
    }
    if (id !== "portal-traverse") throw new Error("Unknown capture motion " + id);
    const eye = camera.position.clone();
    const target = controls.target.clone();
    const view = target.clone().sub(eye);
    const right = new THREE.Vector3().crossVectors(view, camera.up).normalize();
    return {
      durationMs: 3000,
      seek(progress) {
        const metres = (progress - .5) * 1.50;
        camera.position.copy(eye).addScaledVector(right, metres);
        camera.lookAt(target.clone().addScaledVector(right, metres));
      },
    };
  }

  let selectedMotion;
  globalThis.coityReview = {
    apply,
    prepare(id, lighting = "daylight") {
      const view = id.startsWith("wind-") ? "bank" : id === "west-approach" ? "west" : "portal";
      apply(view, { lighting, baked: breeze ? true : undefined });
      selectedMotion = motion(id);
      return { ...viewState(), durationMs: selectedMotion.durationMs };
    },
    frame(progress) {
      selectedMotion.seek(progress);
      render();
      return renderer.domElement.toDataURL("image/jpeg", .91).split(",")[1];
    },
    async measure(id) {
      this.prepare(id);
      selectedMotion.seek(0);
      render();
      await new Promise(resolve => setTimeout(resolve, 550));
      const timestamps = [];
      const calls = [];
      const durationMs = selectedMotion.durationMs;
      await new Promise(resolve => {
        let start;
        const frame = now => {
          start ??= now;
          const progress = Math.min(1, (now - start) / durationMs);
          selectedMotion.seek(progress);
          render();
          timestamps.push(now - start);
          calls.push(renderer.info.render.calls);
          if (progress < 1) requestAnimationFrame(frame);
          else resolve();
        };
        requestAnimationFrame(frame);
      });
      return { durationMs, timestamps, calls };
    },
  };
}
