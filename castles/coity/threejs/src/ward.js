import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { household, delivery } from "../../../ogmore/threejs/src/household.js";
import { fitCarrier } from "../../../ogmore/threejs/src/carrier.js";
import { fitResident } from "../../../ogmore/threejs/src/residents.js";
import { residentLook } from "../../../ogmore/threejs/src/resident-look.mjs";
import { skin, dress } from "../../../ogmore/threejs/src/resident-materials.js";
import { standIns } from "../../../ogmore/threejs/src/stand-ins.js";
import { attendant } from "../../../../scripts/wards/attendant.js";
import { contacts } from "../../../../scripts/wards/footing.js";
import { surfaceHeight } from "./ground.js";
import { crossing, post as gatePost } from "./views.js";
import { residentLight } from "./resident-light.js";

// An illustrative delivery just clear of the porch, and a short walk down
// the outer ward. Both performances query the same triangles as the camera.
export function ward(scene, camera, refresh, lights) {
  const { renderer, compact, mode } = lights;
  // A nested scene lets the sun pass visit just the residents.
  const stage = new T.Scene();
  stage.name = "Outer ward household";
  stage.visible = false;
  const { perform } = household(stage,[]);
  const doubles = standIns(stage,["walker","carrier"]);
  const resolve = doubles.replace(place);
  scene.add(stage);
  Object.assign(delivery, { x:-18.72, y:2.16, a:-2.54 });
  const route = { walker:crossing, delivery:true };
  const contact = mode === "lite" ? null : contacts(stage,surfaceHeight);
  const cast = contact && !compact ? residentLight(stage,camera,lights) : null;
  const actors = new Map(), loader = new GLTFLoader();
  stage.children.forEach(m => m.castShadow = false);
  const state = document.body.dataset;
  const clip = new T.Frustum(), matrix = new T.Matrix4(), bound = new T.Sphere();
  const shade = new T.ShaderMaterial({
    transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-1,
    vertexShader:`varying vec2 p;
      void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;
      void main(){gl_FragColor=vec4(.026,.02,.017,.56*(1.-smoothstep(.05,.50,length(p))));
      #include <colorspace_fragment>
      }`
  });
  function shadow() {
    const mesh = new T.Mesh(new T.PlaneGeometry(1.08,.78,5,4),shade);
    mesh.geometry.rotateX(-Math.PI/2);
    mesh.frustumCulled = false;
    stage.add(mesh);
    return mesh;
  }
  for (const id of ["carrier","walker"]) {
    state[id] = "lite";
    actors.set(id,{ id, shadow:shadow() });
  }
  async function load(actor) {
    const {id} = actor;
    state[id] = "loading";
    try {
      const {scene:model} = await loader.loadAsync(window.RESIDENTS[id]);
      actor.pose = fitResident(model,id,residentLook);
      if (id === "carrier") fitCarrier(model,actor.pose);
      contact.fit(model,actor.pose);
      model.traverse(m => {
        if (!m.isMesh) return;
        // Apply the depth projection last so it wraps the same skin,
        // woven wool, leather and wicker shaders as the other households.
        if (m.name === "Face") skin(m,false,residentLook);
        else dress(m,residentLook);
        cast?.add(m);
        m.receiveShadow = true;
        m.castShadow = false;
      });
      actor.model = model;
      model.visible = false;
      stage.add(model);
      state[id] = "ready";
      refresh();
    } catch (error) {
      state[id] = "failed";
      console.warn("Using the lightweight "+id,error);
    }
  }
  function place(id,root) {
    const actor = actors.get(id);
    const {x,z} = root.position;
    const p = actor.shadow.geometry.attributes.position;
    for (let i=0; i<p.count; i++) p.setY(i,surfaceHeight(x+p.getX(i),-z-p.getZ(i))+.009);
    p.needsUpdate = true;
    actor.shadow.position.set(x,0,z);
    bound.center.copy(root.position);
    bound.center.y += .91;
    bound.radius = 1.19;
    const near = mode === "full" || (camera.position.distanceTo(bound.center)<24 && clip.intersectsSphere(bound));
    if (near && mode !== "lite" && state[id] === "lite") load(actor);
    if (!actor.model) return;
    actor.model.visible = near;
    state[id] = near ? "full" : "ready";
    if (!near) return;
    actor.model.position.copy(root.position);
    actor.model.quaternion.copy(root.quaternion);
    actor.model.scale.copy(root.scale);
    // The sole coordinates are in the rig's local frame, before the main draw.
    actor.model.updateMatrix();
    return actor.pose;
  }
  let sentry;
  const sentryMeshes = [];
  function post() {
    state.attendant = "loading";
    sentry = attendant("coity", compact, () => {
      sentry.group.traverse(mesh => {
        if (!cast || !mesh.isMesh || !mesh.material.isMeshStandardMaterial) return;
        cast.add(mesh);
        sentryMeshes.push(mesh);
      });
      actors.set("attendant",{ model:sentry.group });
      renderer.shadowMap.needsUpdate = true;
      state.attendant = "ready";
      refresh();
    });
    sentry.ready.then(() => {
      if (state.attendant === "loading") {
        state.attendant = "failed";
        refresh();
      }
    });
    sentry.group.position.set(gatePost[0],surfaceHeight(...gatePost),-gatePost[1]);
    sentry.group.rotation.y = -1.92;
    stage.add(sentry.group);
  }
  const centre = new T.Vector3();
  return (time, visible, portrait) => {
    if (sentry && stage.visible !== visible) renderer.shadowMap.needsUpdate = true;
    stage.visible = visible;
    if (!visible) {
      cast?.update(null,time);
      return 0;
    }
    if (!sentry && mode !== "lite") post();
    sentry?.update(time);
    // Near the gate the moving portrait shadow replaces the cached one.
    // Leave the coarse silhouette in place for the distant approach.
    if (sentryMeshes.length) {
      const distant = camera.position.distanceTo(sentry.group.position) >= 9;
      if (sentryMeshes[0].castShadow !== distant) {
        for (const m of sentryMeshes) m.castShadow = distant;
        renderer.shadowMap.needsUpdate = true;
      }
    }
    camera.updateMatrixWorld();
    clip.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    contact?.start(camera);
    doubles.begin();
    perform(time,route,resolve);
    doubles.finish();
    const carrier = actors.get("carrier");
    if (carrier.model?.visible) contact.basket(carrier.model,carrier.pose);
    contact?.finish();
    cast?.update(actors,time);
    // Follow the actual walker along the route, independent of the orbit
    // target. Keep manual inspection sharp if the figure has left frame.
    const subject = actors.get(portrait)?.model;
    if (!subject?.visible) return 0;
    centre.copy(subject.position);
    centre.y += .95;
    if (!clip.containsPoint(centre)) return 0;
    return -centre.applyMatrix4(camera.matrixWorldInverse).z;
  };
}
