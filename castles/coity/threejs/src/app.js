import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import plan from "./Layout.json";
import daylight from "./daylight.json";
import { castle } from "./architecture.js";
import { groundHeight, surfaceHeight, landscape } from "./ground.js";
import { landscapeDetail, workingMaterials } from "./landscape-detail.js";
import { coitySky } from "./sky.js";
import { gateStoneFinish } from "./facing.js";
import { compactFacing } from "../../../newcastle/threejs/src/facing.js";
import { contactPass, settleCorners } from "./finish.js";
import { finishes, jointWidth } from "./surfaces.js";
import { fittings } from "./fittings.js";
import { flight } from "../../../ogmore/threejs/src/flight.js";
import { guide } from "./tour.js";
import { restoration } from "./restoration.js";
import { ward } from "./ward.js";
import { attendant } from "../../../../scripts/wards/attendant.js";
import { bakedSiteMaterials, gateLightCoordinates, readGateLight } from "./gate-light.js";

// Keep the features discussed in the guide clear of the caption on tall screens.
// From the west, the long axis of both wards fits without retreating into fog.
const narrowTour = {
  overview: {eye:[-94, 17, 101], target:[-19, 2, 4], fov:80},
  west: {eye:[-58, 7.8, 1.72], target:[-37, 7.4, 4.85], fov:68},
  barn: {eye:[-2, 16, 10.5], target:[-17, -4, 4.3], fov:72},
  middle: {eye:[-3, 6.7, 3.2], target:[20, -1.5, 4.54], fov:69},
  keep: {eye:[8, 34, 17], target:[29.5, 7, 7], fov:68},
  vault: {target:[26.7, 5.6, .58], fov:74},
  "upper-vault": {target:[26.7, 5.6, .75], fov:74},
  "gate-reverse": {eye:[53.75,-2.69,4.01],target:[61.73,2.55,3.17],fov:62},
  portal: {eye:[72.22,10.65,5.32],target:[63.7,4.0,4.06],fov:60},
  inner: {eye:[23, 8, 37], target:[40, -20, 4], fov:73}
};
const views = {
  overview: { eye: [-46, -68, 53], target: [10, -5, 4], note: "The broad outer ward leads to the smaller, raised inner ward." },
  bank: { eye: [75.0, 13.8, 3.7], target: [57.0, 3.0, 5.8], note: "The ditch follows the modern surveyed landform. The timber crossing, worn ground and bank vegetation show one possible appearance." },
  west: { eye: [-54, 6.4, 3.5], target: [-31, 6.2, 4.7], ground: true, note: "The late medieval west gate opens into the outer ward." },
  middle: { eye: [1.9, 1.2, 4.6], target: [24.4, 2.0, 7.85], ground: true, note: "The measured passage runs north of the guardroom and meets the keep at an angle. The upper gatehouse is inferred." },
  keep: { eye: [4.9, 21.0, 13.1], target: [29.5, 6.3, 8.0], note: "The measured keep has thick battered walls and a projecting annexe. Its lost pre-Tudor skyline remains an interpretation." },
  vault: { eye: [26.77, 2.27, 1.70], target: [27.22, 7.16, 1.30], vault: 0, note: "Surviving piers and springers guide the vault. Individual rib stones give the undercroft its heavy, plain section." },
  "upper-vault": { eye: [26.77, 2.27, 1.76], target: [27.22, 7.16, 1.43], vault: 1, note: "The vault above the undercroft has narrower ribs with chamfered edges. The complete rib layout is inferred from the survey and springers." },
  inner: { eye: [36.4, 1.1, 19.3], target: [42, -25, 6.2], note: "The hall, kitchen, chapel and garderobe occupy the south side of the inner ward." },
  "hall-south": { eye: [52, -51.2, 12.7], target: [43.8, -29.6, 6.1], note: "The hall rises above the southern curtain beside the curved garderobe. The completed upper walls, roof and chimney are inferred." },
  barn: { eye: [-25.2, 9.5, 6.1], target: [-16.7, -7.1, 4.6], note: "The barn follows the recorded outer-ward footprint, bay divisions and porch. Its upper walls and roof are inferred." },
  carrier: { eye: [-21.32, 6.05, 1.57], ground:true, target: [-18.72, 2.16, .67], relative:true, note:"A delivery by the barn porch. The carrier, dress, basket and fruit are illustrative." },
  walker: { eye: [3.28, 4.1, 1.59], ground:true, target:[10,2.7,1.17], relative:true, note:"A figure crosses the outer ward. The route and clothing are illustrative." },
  northeast: { eye: [80, 15.5, 9.8], target: [61, 1.8, 8.0], note: "The two-centred arch, square recess, paired lights and corbels follow the surviving north-east gate. The crown and crossing are inferred." },
  portal: { eye: [70.8, 9.8, 5.1], target: [63.7, 4.0, 4.95], note: "A square recess frames the pointed outer arch. The dressed stones turn into the reveal, and the deck meets the working sill. The sill level and timberwork are inferred." },
  "gate-passage": { eye: [61.86, 2.56, 3.92], target: [57.60, -.14, 4.10], note: "The passage widens behind the outer arch and narrows again towards the inner ward. The raised portcullis and completed floor are inferred." },
  "gate-reverse": { eye: [54.565, -2.198, 4.637], target: [61.73, 2.55, 3.92], note: "The simpler ward-side arch looks back through the gate towards the churchyard. The complete vault and threshold remain working interpretations." },
  south: { eye: [12.5, -42.2, 10.6], target: [6.5, -15.8, 6.6], note: "The south gate passage is off centre in the former tower. The illustrated upper chamber and roof follow a published reconstruction." },
  chapel: { eye: [73.0, -31.0, 14.3], target: [56.1, -20.9, 8.30], note: "Two gable lines survive at the chapel’s east end. Compare the earlier and later lines with the chapel roof selector." },
};
// Share one eye and lens across the two eras. Keep the review camera intact.
const westEntrance = {eye:[-54,7.75,1.72], target:[-37,7.4,5.75], fov:55, ground:true};
const tourAngles = {
  west: westEntrance,
  barn: {eye:[-8.6,11.2,7.15],target:[-18,-6,4.65]},
  // Compare both vaults from the same corner, far enough back to see
  // the base of the pier and the curve of the ribs above it.
  vault: {eye:[26.67,1.18,1.49],target:[27.22,7.16,1.35],fov:55},
  "upper-vault": {eye:[26.67,1.18,1.66],target:[27.22,7.16,1.52],fov:55},
};

const viewer = document.querySelector("#coity");
const canvas = viewer.querySelector("canvas");
const picker = document.querySelector("#view");
const roofs = document.querySelector("#roofs");
const highlight = document.querySelector("#highlight");
const chapelRoof = document.querySelector("#chapel-roof");
const illumination = document.querySelector("#light");
const gateBounce = document.querySelector("#gate-bounce");
const gateLightState = document.querySelector("#gate-light-state");
const inspection = document.querySelector("#vault-inspection");
const wind = document.querySelector("#wind");
const household = document.querySelector("#household");
const activity = document.querySelector("#site-activity");
const confidenceKey = document.querySelector("#confidence-key");
const tour = document.querySelector("#tour");
const note = document.querySelector("#view-note");

function vector([e,n,h]) {
  return new THREE.Vector3(e, h, -n);
}

let stage = "Starting Coity";
function startupError(message,reason) {
  return Object.assign(new Error(message),{reason});
}

async function milestone(value,message) {
  stage = message;
  window.journey.progress(value,message);
  // Give the browser a paint between CPU-heavy geometry passes.
  await window.journey.paint();
}

function graphics(compact) {
  let detail;
  canvas.addEventListener("webglcontextcreationerror",e => { detail = e.statusMessage; });
  // Some mobile drivers can create a context only without multisampling.
  function request(options) {
    try { return canvas.getContext("webgl2",options); }
    catch (error) { detail = error.message; return null; }
  }
  const gl = (!compact && request({antialias:true,powerPreference:"high-performance"})) ||
    request({antialias:false});
  if (!gl || gl.isContextLost()) throw startupError(detail || "Could not create a WebGL 2 context","graphics");
  const renderer = new THREE.WebGLRenderer({canvas,context:gl});
  renderer.debug.onShaderError = (context,program,vertex,fragment) => {
    const log = [context.getProgramInfoLog(program),context.getShaderInfoLog(vertex),
      context.getShaderInfoLog(fragment)].filter(Boolean).join(" ");
    throw startupError("Coity shader failed to link. "+log,"graphics");
  };
  return renderer;
}

async function confirmFrame(renderer) {
  const gl = renderer.getContext();
  if (!renderer.info.render.calls || !gl.drawingBufferWidth || !gl.drawingBufferHeight || gl.isContextLost()) {
    throw startupError("No WebGL frame was drawn","graphics");
  }
  // Wait for the GPU to complete the first frame without blocking the page
  // or reading the canvas. A JS render call alone does not confirm success.
  const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
  if (!fence) throw startupError("WebGL could not queue the first frame","graphics");
  gl.flush();
  try {
    let state;
    do {
      await new Promise(requestAnimationFrame);
      state = gl.clientWaitSync(fence,0,0);
    } while (state === gl.TIMEOUT_EXPIRED && !gl.isContextLost());
    const error = gl.getError();
    if (state === gl.WAIT_FAILED || gl.isContextLost() || error !== gl.NO_ERROR) {
      throw startupError("WebGL frame failed (0x"+error.toString(16)+")","graphics");
    }
  } finally {
    gl.deleteSync(fence);
  }
}

async function start() {
  const params = new URLSearchParams(location.search);
  // A retry must still reduce GPU work on phones already using compact walls.
  const lite = params.get("lite") === "1";
  const compact = lite || navigator.userAgentData?.mobile ||
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || matchMedia("(pointer: coarse)").matches ||
    navigator.deviceMemory <= 4;
  document.body.dataset.quality = lite ? "lite" : compact ? "compact" : "full";
  await milestone(.12,"Preparing the 3D view");
  const renderer = graphics(compact);
  const stillRatio = Math.min(devicePixelRatio,lite ? .88 : compact ? 1.15 : 1.65);
  renderer.setPixelRatio(stillRatio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.26;
  renderer.shadowMap.enabled = !lite;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;

  await milestone(.22,"Loading stone, grass and sky");
  const loader = new THREE.TextureLoader();
  const gateLightRequest = lite ? null : readGateLight(loader, GATE_BAKE);
  const maxWidth = lite ? 512 : 1024;
  const maps = Object.fromEntries(await Promise.all(Object.entries(TEXTURES).map(async ([id, source]) => {
    if ((compact && id === "stoneNormal") || (lite && id === "mineral")) return [id,null];
    let texture;
    try {
      texture = await loader.loadAsync(source);
    } catch {
      throw startupError("Could not load Coity’s "+id+" texture","assets");
    }
    if (compact && texture.image.width > maxWidth) {
      const small = document.createElement("canvas");
      small.width = maxWidth;
      small.height = Math.round(texture.image.height*maxWidth/texture.image.width);
      const ctx = small.getContext("2d");
      if (ctx) {
        ctx.drawImage(texture.image,0,0,small.width,small.height);
        texture.image = small;
      }
    }
    if (id !== "stoneNormal") texture.colorSpace = THREE.SRGBColorSpace;
    if (id !== "sky") {
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.anisotropy = Math.min(compact ? 2 : 8,renderer.capabilities.getMaxAnisotropy());
    }
    return [id, texture];
  })));
  maps.stone.repeat.setScalar(1 / 3.2);
  maps.stoneNormal?.repeat.copy(maps.stone.repeat);
  maps.slate.repeat.set(.48, .49);
  maps.wood.repeat.set(.53, .53);

  const scene = new THREE.Scene();
  const skyDome = coitySky(maps.sky);
  scene.add(skyDome.dome);
  scene.fog = new THREE.FogExp2(0xaab6ad, .00245);
  const skyLight = new THREE.HemisphereLight(daylight.hemisphereSky, daylight.hemisphereGround, 1.82);
  scene.add(skyLight);
  const sun = new THREE.DirectionalLight();
  sun.target.position.set(...daylight.target);
  sun.shadow.mapSize.setScalar(compact ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -74, right: 74, top: 64, bottom: -64, near: 1, far: 190 });
  sun.shadow.normalBias = .055;
  sun.shadow.bias = -.00017;
  scene.add(sun, sun.target);

  const material = (colour, extra = {}) => {
    if (compact) delete extra.bumpMap;
    return new THREE.MeshStandardMaterial({ color: colour, roughness: .90, ...extra });
  };
  const stone = material(0xd2ccbf, { map: maps.stone, normalMap: maps.stoneNormal, normalScale: new THREE.Vector2(.65,.65) });
  const facing = material(0xb0a28e, { map: maps.grain, bumpMap: maps.grain, bumpScale: .030, vertexColors: true });
  const gateFinish = (colour, strength, extra) => {
    const base = material(colour,{map:maps.grain,bumpMap:maps.grain,bumpScale:.017,...extra});
    return lite ? base : gateStoneFinish(base,maps.grain,strength);
  };
  const vault = gateFinish(0x8a8071, .19, { side: THREE.DoubleSide, roughness: .96, bumpScale: .007 });
  const gateBake = await gateLightRequest;
  const gateCoordinates = gateLightCoordinates(gateBake);
  const palette = {
    stone,
    facing,
    vault,
    dressed: material(0x8c8474, { normalMap: maps.stoneNormal, normalScale: new THREE.Vector2(.22,.22) }),
    ribs: [0x9d917f, 0xa59885, 0x948a7a, 0x9c9384].map(colour =>
      material(colour, { map: maps.grain, bumpMap: maps.grain, bumpScale: .027 })),
    trim: material(0xd2c3aa, { map: maps.stone }),
    slate: material(0x929590, { map: maps.slate }),
    slateFace: material(0xe5e5dd, { map: maps.grain, bumpMap: maps.grain, bumpScale: .019, vertexColors: true }),
    ridge: material(0x77746a, { map: maps.grain }),
    wood: material(0x9e7c55, { map: maps.wood }),
    iron: material(0x443c33, { metalness: .43, roughness: .64 }),
    recess: material(0x211d18),
    gate: {
      mortar: gateFinish(0x958a7a, .29, { roughness: .98, bumpScale: .011 }),
      rubble: gateFinish(0xb7a892, .72, { vertexColors: true }),
      ashlar: [0x827c71, 0x928876, 0x9c9282, 0x8e8376].map(colour =>
        material(colour, { map: maps.grain, bumpMap: maps.grain, bumpScale: .008, roughness: .84 })),
      lining: [0x8c8173, 0x928777, 0x968b7b, 0x8b8579].map(colour =>
        gateFinish(colour, .42, { bumpScale: .011, roughness: .87 })),
      timber: [0x98816a, 0xa08a72, 0xa88f76].map(colour =>
        material(colour, { map: maps.wood, bumpMap: maps.wood, bumpScale: .007, roughness: .88 })),
      iron: material(0x524d46, { metalness: .48, roughness: .69 }),
    },
  };
  const finish = !lite && params.get("finish") !== "plain";
  const shelter = {value:1};
  compactFacing(compact);
  if (finish) finishes(palette, maps, compact, shelter);
  else if (compact) palette.gate.mortar.color.multiplyScalar(.73);
  await milestone(.42,"Building the walls and gatehouses");
  const layers = castle(palette, (group, source, geometry) => {
    gateCoordinates.attach(group, source, geometry);
    if (finish && source.material === palette.gate.rubble) jointWidth(geometry, compact);
  });
  if (finish) settleCorners(layers, palette.gate.rubble);
  if (finish) fittings(layers, palette, compact);
  const rebuild = restoration(scene,layers,palette,finish && (geometry => jointWidth(geometry,compact)));
  const store = new THREE.Group();
  store.name = "C12 · Interpreted supplies beside the barn";
  store.userData = { inferred: true, activity: true };
  store.visible = false;
  workingMaterials(store, palette);
  layers.set("C12", store);
  await milestone(.66,"Shaping the two wards");
  const ground = landscape(maps);
  const detail = landscapeDetail(maps,ground,compact);
  const mappedDaylight = gateCoordinates.ready() ? bakedSiteMaterials(layers, ground, gateBake) : new Map();
  await milestone(.80,"Setting the light and viewpoint");
  scene.add(ground, detail.group, ...layers.values());
  const [keepE, keepN] = plan.buildings.keep.center;
  const keepFloor = groundHeight(keepE, keepN) - .28;
  const inspectionLight = new THREE.PointLight(0xffecd6, 9.0, 6.8);
  const windowLights = [new THREE.PointLight(0xd6e8ff, 6.6, 7.1), new THREE.PointLight(0xffe4bd, 5.1, 7.0)];
  const apertureLights = [
    [[2.98, 1.02, -1.12], [-2.97, 1.15, 2.48]],
    [[.92, 2.02, -2.43], [-1.05, 2.52, 2.40]],
  ];
  const keepAngle = THREE.MathUtils.degToRad(plan.buildings.keep.angle);
  const keepRotation = new THREE.Matrix4().makeRotationY(keepAngle);
  const keepOrigin = vector([keepE, keepN, keepFloor]);
  scene.add(inspectionLight, ...windowLights);
  let activeVault;
  function updateVaultLighting() {
    const visible = activeVault !== undefined;
    inspection.disabled = !visible;
    windowLights.forEach(light => { light.visible = visible; });
    inspectionLight.visible = visible && inspection.checked;
    if (!visible) return;
    const floor = plan.buildings.keep.vaults[activeVault][0];
    apertureLights[activeVault].forEach(([x, y, z], i) => {
      windowLights[i].position.set(x, floor + y, z).applyMatrix4(keepRotation).add(keepOrigin);
    });
    inspectionLight.position.copy(vector([keepE + 1.8, keepN - 2, keepFloor + floor + 1.88]));
  }
  updateVaultLighting();

  const camera = new THREE.PerspectiveCamera(45, 1, .12, 1200);
  const controls = new OrbitControls(camera, canvas);
  controls.minDistance = .7;
  controls.maxDistance = 190;
  controls.maxPolarAngle = Math.PI * .49;

  const draw = compact ? () => renderer.render(scene,camera) : contactPass(renderer, scene, camera);
  const actors = ward(scene,camera,render);
  let sentry;
  let ready = false;
  function render() {
    if (!ready) return;
    const occupied = complete && !rebuilding && household.checked;
    actors(elapsed, occupied);
    if (occupied && !lite && !sentry) {
      document.body.dataset.attendant = "loading";
      sentry = attendant("coity", compact, () => {
        renderer.shadowMap.needsUpdate = true;
        render();
        document.body.dataset.attendant = "ready";
      });
      sentry.ready.then(() => {
        if (document.body.dataset.attendant === "loading") document.body.dataset.attendant = "failed";
      });
      sentry.group.position.set(-41.05,surfaceHeight(-41.05,5.52),-5.52);
      sentry.group.rotation.y = -1.92;
      scene.add(sentry.group);
    }
    if (sentry) {
      if (sentry.group.visible !== occupied) renderer.shadowMap.needsUpdate = true;
      sentry.group.visible = occupied;
      if (occupied) sentry.update(elapsed);
    }
    skyDome.dome.position.copy(camera.position);
    draw();
  }

  function resize() {
    const { clientWidth, clientHeight } = canvas;
    if (camera.aspect === clientWidth / clientHeight && canvas.width === Math.floor(clientWidth*renderer.getPixelRatio()) &&
        canvas.height === Math.floor(clientHeight*renderer.getPixelRatio())) return;
    renderer.setSize(clientWidth, clientHeight, false);
    const aspect = clientWidth / clientHeight;
    if (ready && document.body.classList.contains("guided") && (aspect < .85) !== (camera.aspect < .85)) {
      select(picker.value, false);
      return;
    }
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    render();
  }

  let playback = 0;
  let running = false;
  let travelRatio = stillRatio;
  let frameAt = 0;
  let frames = 0;
  let slowFrames = 0;
  const touchLayout = matchMedia("(max-width: 700px)");
  function scaleTravel(now) {
    const target = touchLayout.matches ? 45 : 29;
    if (frameAt && now - frameAt > target) slowFrames++;
    frameAt = now;
    if (++frames < 30) return;
    const floor = Math.min(stillRatio, .88);
    if (slowFrames > 12 && travelRatio > floor) {
      travelRatio = Math.max(floor, travelRatio * .84);
      renderer.setPixelRatio(travelRatio);
    }
    slowFrames = 0;
    frames = 0;
  }
  let breezeFrame = 0;
  let breezeStart;
  let elapsed = 0;
  function moveFoliage(now) {
    breezeStart ??= now;
    elapsed += Math.min(.1, (now-breezeStart) / 1000);
    breezeStart = now;
    detail.breeze.value = elapsed;
    if (!running && !rebuilding && document.body.dataset.era !== "comparing") render();
    breezeFrame = requestAnimationFrame(moveFoliage);
  }
  wind.addEventListener("change", () => {
    cancelAnimationFrame(breezeFrame);
    breezeStart = undefined;
    if (wind.checked) breezeFrame = requestAnimationFrame(moveFoliage);
    render();
  });
  function stopTour() {
    if (!running) return;
    running = false;
    document.querySelector("#fly").disabled = false;
    cancelAnimationFrame(playback);
    if (travelRatio !== stillRatio) renderer.setPixelRatio(stillRatio);
    travelRatio = stillRatio;
    frames = slowFrames = frameAt = 0;
    // Sync orbit with the view reached during playback.
    controls.target.copy(camera.position).addScaledVector(camera.getWorldDirection(new THREE.Vector3()), 6);
    tour.textContent = "Play west approach";
    controls.enabled = true;
    controls.update();
  }

  function select(id, updateHash = true) {
    stopTour();
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    const guided = document.body.classList.contains("guided");
    const narrow = guided && camera.aspect < .85;
    const view = guided ? {...views[id], ...tourAngles[id], ...(narrow && narrowTour[id])} : views[id];
    camera.fov = view.fov ?? (guided && !view.relative && view.vault === undefined ? 54 : 45);
    camera.updateProjectionMatrix();
    picker.value = id;
    note.textContent = view.note;
    const vaultLevel = plan.buildings.keep.vaults[view.vault]?.[0];
    activeVault = view.vault;
    updateVaultLighting();
    camera.position.copy(vector(view.eye));
    if (view.ground) camera.position.y += groundHeight(view.eye[0], view.eye[1]);
    controls.target.copy(vector(view.target));
    if (view.relative) controls.target.y += surfaceHeight(view.target[0],view.target[1]);
    if (vaultLevel !== undefined) {
      camera.position.y += keepFloor + vaultLevel;
      controls.target.y += keepFloor + vaultLevel;
    }
    // Back the overview away a little so the whole enclosure fits on a narrow screen.
    if (id === "overview" && !narrow && camera.aspect < 1.58) {
      camera.position.sub(controls.target).multiplyScalar(1.58 / camera.aspect).add(controls.target);
    }
    if (!controls.update()) render();
    if (updateHash) history.replaceState(null, "", "#" + id);
  }

  const legLengths = [0];
  for (let i = 1; i < plan.approach.length; i++) {
    const a = plan.approach[i - 1];
    const b = plan.approach[i];
    legLengths.push(legLengths.at(-1) + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const routeLength = legLengths.at(-1);

  function routePoint(distance) {
    const next = legLengths.findIndex((length, i) => i > 0 && length >= distance);
    const i = next < 0 ? legLengths.length - 1 : next;
    const part = THREE.MathUtils.clamp((distance - legLengths[i - 1]) / (legLengths[i] - legLengths[i - 1]), 0, 1);
    return plan.approach[i - 1].map((x, axis) => THREE.MathUtils.lerp(x, plan.approach[i][axis], part));
  }

  function playTour() {
    if (running) {
      stopTour();
      note.textContent = "The west approach is paused. Choose a viewpoint or drag to inspect the model.";
      return;
    }
    guidebook.suspend();
    leaveFlight();
    running = true;
    document.querySelector("#fly").disabled = true;
    controls.enabled = false;
    activeVault = undefined;
    updateVaultLighting();
    picker.value = "";
    tour.textContent = "Stop west approach";
    note.textContent = "Enter from the west, cross the outer ward and pass through the middle gate.";
    const started = performance.now();
    function step(now) {
      const progress = THREE.MathUtils.clamp((now - started) / 22000, 0, 1);
      const distance = routeLength * progress;
      const [x,n] = routePoint(distance);
      const [aheadX,aheadN] = routePoint(distance + 5.2);
      const rise = 4.8 * THREE.MathUtils.smoothstep(distance / routeLength, .87, 1);
      const h = Math.max(surfaceHeight(x,n), surfaceHeight(x+.35,n)) + 1.65 + rise;
      camera.position.set(x, h, -n);
      camera.lookAt(aheadX + (progress > .94 ? (progress-.94)*40 : 0), h + .26, -aheadN - .1);
      render();
      scaleTravel(now);
      if (progress < 1) playback = requestAnimationFrame(step);
      else {
        stopTour();
        note.textContent = "Inside the inner ward. Drag to look around or choose another viewpoint.";
      }
    }
    playback = requestAnimationFrame(step);
  }

  controls.addEventListener("change", render);
  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener("resize",resize);
  const originalMaterials = new Map();
  const highlightedMaterials = new Map();
  for (const layer of layers.values()) {
    if (!layer.userData.inferred) continue;
    for (const mesh of layer.children) {
      const original = mesh.material;
      originalMaterials.set(mesh, original);
      if (!highlightedMaterials.has(original)) {
        const marked = original.clone();
        marked.color.set(0xd39050);
        marked.emissive.set(0x562704);
        marked.emissiveIntensity = .35;
        highlightedMaterials.set(original, marked);
      }
    }
  }
  const gateLightAvailable = mappedDaylight.size > 0;
  gateBounce.disabled = !gateLightAvailable;
  gateBounce.title = gateLightAvailable ? "Use the compatible Cycles daylight bake" :
    "Live lighting is available in this copy of the viewer.";
  gateBounce.checked &&= gateLightAvailable;
  let complete = true, rebuilding = 0;
  function updateGateLighting() {
    const active = complete && !rebuilding && gateLightAvailable && gateBounce.checked && illumination.value === daylightPreset &&
      roofs.checked && chapelRoof.value === "later" && !highlight.checked && !activity.checked;
    for (const [mesh, { original, baked }] of mappedDaylight) {
      mesh.material = active ? baked : highlight.checked && originalMaterials.has(mesh)
        ? highlightedMaterials.get(original) : original;
    }
    gateLightState.hidden = !gateBounce.checked;
    gateLightState.textContent = active ? "Baked daylight active." :
      "Live lighting active. The bake uses Daylight with the standard scene and roofs.";
    gateLightState.dataset.mode = active ? "baked" : "live";
  }
  function updateEvidence() {
    for (const layer of layers.values()) {
      const { roof, variant, activity: supplies } = layer.userData;
      if (!layer.userData.inferred) continue;
      layer.visible = complete && (!roof || (roofs.checked && (!variant || variant === chapelRoof.value))) &&
        (!supplies || activity.checked);
    }
    for (const [mesh, original] of originalMaterials) {
      mesh.material = highlight.checked ? highlightedMaterials.get(original) : original;
    }
    chapelRoof.disabled = !roofs.checked;
    confidenceKey.hidden = !highlight.checked;
    updateGateLighting();
    renderer.shadowMap.needsUpdate = true;
    render();
  }
  const daylightPreset = "daylight";
  const lightPresets = {
    [daylightPreset]: daylight,
    raking: { position: [-20,34,-118], sun: 2.58, ambient: 1.58, colour: 0xffe3bf, sky: .82 },
    diffuse: { position: [-60,76,45], sun: .28, ambient: 2.67, colour: 0xebf0ff, sky: .82 },
  };
  function updateLighting() {
    const { position, sun: direct, ambient, colour, sky } = lightPresets[illumination.value];
    sun.position.set(...position);
    sun.intensity = direct;
    sun.color.setHex(colour);
    sun.castShadow = !lite && illumination.value !== "diffuse";
    skyLight.intensity = ambient;
    skyDome.uniforms.sunDirection.value.copy(sun.position).sub(sun.target.position).normalize();
    skyDome.uniforms.overcast.value = illumination.value === "diffuse" ? 1 : 0;
    skyDome.uniforms.brightness.value = sky;
    scene.fog.color.setHex(illumination.value === "diffuse" ? 0xb4bfbe : 0xaebbb8);
    scene.fog.density = illumination.value === "diffuse" ? .0035 : .00225;
    // Keep the clipped materials in place while relighting the ruins.
    if (complete) updateGateLighting();
    renderer.shadowMap.needsUpdate = true;
    render();
  }
  for (const control of [roofs, chapelRoof, highlight, activity]) control.addEventListener("change", updateEvidence);
  illumination.addEventListener("change", updateLighting);
  household.addEventListener("change",render);
  gateBounce.addEventListener("change", () => {
    updateGateLighting();
    render();
  });
  inspection.addEventListener("change", () => {
    updateVaultLighting();
    render();
  });

  const timeline = document.querySelector("#timeline"), year = document.querySelector("#year");
  const present = new Date().getFullYear(), target = 1500;
  function paint(value, era) {
    rebuild.progress.value = value;
    shelter.value = value;
    document.body.dataset.era = era;
    timeline.style.setProperty("--turn", -4*value+"turn");
    year.textContent = era === "ruin" ? "Present day" : era === "castle" ? "c. "+target :
      String(Math.round(present+(target-present)*value));
    renderer.shadowMap.needsUpdate = true;
  }
  // The compact path renders directly to the canvas. Let parallel-capable
  // drivers prepare one daylight material per reveal frame so switching
  // from the live ruin to the baked castle does not block on every shader
  // at once. The temporary meshes reuse existing buffers and are never drawn.
  let daylightQueued = false;
  function daylightQueue() {
    if (!compact || lite || daylightQueued || !gateLightAvailable || !gateBounce.checked ||
        illumination.value !== daylightPreset || !renderer.extensions.has("KHR_parallel_shader_compile")) return [];
    const unique = new Map();
    for (const [mesh,{original,baked}] of mappedDaylight) {
      const key = original.id + "|" + baked.customProgramCacheKey();
      if (!unique.has(key)) unique.set(key, new THREE.Mesh(mesh.geometry, baked));
    }
    daylightQueued = true;
    return Array.from(unique.values());
  }
  function restore(ruin, done) {
    const animate = done && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (animate) {
      if (rebuilding) return;
      const pending = daylightQueue();
      rebuild.start();
      controls.enabled = false;
      let start;
      function step(now) {
        start ??= now;
        const t = THREE.MathUtils.smoothstep((now-start)/4200,0,1);
        if (t >= 1) {
          done(); // The first stop restores the normal materials and lighting.
          return;
        }
        if (pending.length) renderer.compile(pending.pop(),camera,scene);
        paint(t,"building");
        render();
        rebuilding = requestAnimationFrame(step);
      }
      paint(0,"building");
      rebuilding = requestAnimationFrame(step);
      return;
    }
    if (!ruin && complete && document.body.dataset.era === "castle") {
      done?.();
      return;
    }
    cancelAnimationFrame(rebuilding);
    controls.enabled = !document.body.classList.contains("flying");
    rebuilding = 0;
    rebuild.reset();
    complete = !ruin;
    paint(ruin ? 0 : 1,ruin ? "ruin" : "castle");
    // Restore the user's settings on the medieval side. While the view is
    // changing, use the live sun for both the ruin and the rising masonry.
    const wasReady = ready;
    ready = false;
    updateEvidence();
    if (ruin) {
      for (const [mesh,original] of originalMaterials) mesh.material = original;
      rebuild.show(chapelRoof.value,roofs.checked);
    }
    ready = wasReady;
    done?.();
  }
  function compare(value, settled) {
    // Prepare the live-light materials just once, including on reversals.
    // No viewpoint change, so an adjusted orbit survives both transitions.
    if (settled) restore(value === 0);
    else {
      if (complete) restore(true);
      if (document.body.dataset.era !== "comparing") rebuild.start();
      paint(value,"comparing");
    }
    render();
  }
  const leaveFlight = flight({
    camera, control:controls, canvas, height:surfaceHeight, floor:-10,
    resize:() => {}, request:render,
    busy:() => running || !!rebuilding || !!document.querySelector("dialog[open]"),
    mode:on => {
      if (on) { guidebook.suspend(); render(); }
      document.querySelector("#fly span").textContent = on ? "Exit flight" : "Free flight";
    },
    resume:() => guidebook.resume()
  });
  const guidebook = guide({ select, restore, compare, leaveFlight, views });
  tour.addEventListener("click", playTour);
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && running) playTour();
  });

  updateLighting();
  updateEvidence();
  guidebook.open();
  resize();
  await milestone(.91,"Drawing the first view");
  ready = true;
  render();
  await confirmFrame(renderer);
  viewer.querySelector("fieldset").disabled = false;
  viewer.querySelector("#status").hidden = true;
  viewer.removeAttribute("inert");
  window.journey.ready();
  if (!lite && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    wind.checked = true;
    breezeFrame = requestAnimationFrame(moveFoliage);
  }
}

start().catch(error => {
  console.error("Coity failed during "+stage,error);
  window.journey.fail(new Error(stage+" — "+error.message),error.reason || "startup");
});
