import {scenes,delivery,viewpoints,settlement,riding} from '../../../../scripts/living/company.js'
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import plan from "./Layout.json";
import daylight from "./daylight.json";
import { castle } from "./architecture.js";
import { groundHeight, surfaceHeight, landscape } from "./ground.js";
import { landscapeDetail, workingMaterials, wornGround } from "./landscape-detail.js";
import { occupiedGround } from "./occupied-ground.js";
import { coitySky } from "./sky.js";
import { windowGlass } from "./glazing.js";
import { gateStoneFinish } from "./facing.js";
import { compactFacing } from "../../../newcastle/threejs/src/facing.js";
import { contactPass, settleCorners } from "./finish.js";
import { finishes, jointWidth, cutEdges, crossingGrain, slatePitch } from "./surfaces.js";
import { fittings, fittingUV } from "./fittings.js";
import { flight } from "../../../ogmore/threejs/src/flight.js";
import { guide } from "./tour.js";
import { restoration } from "./restoration.js";
import { ward } from "./ward.js";
import { tex, steelLight } from "../../../ogmore/threejs/src/resident-materials.js";
import { bakedSiteMaterials, gateLightCoordinates, readGateLight } from "./gate-light.js";

import { views, viewpoint, vector, maxPolarAngle, walkerOffset, westFrame } from "./views.js";
import { passages } from "./passage.js";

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
  const residents = lite ? "lite" : params.get("residents");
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
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  await milestone(.22,"Loading stone, grass and sky");
  const loader = new THREE.TextureLoader();
  const gateLightRequest = lite ? null : readGateLight(loader, GATE_BAKE);
  const maxWidth = lite ? 512 : 1024;
  const maps = Object.fromEntries(await Promise.all(Object.entries(TEXTURES).map(async ([id, source]) => {
    if ((compact && id === "stoneNormal") || (lite && id === "mineral") ||
        (residents === "lite" && id === "ward-steel")) return [id,null];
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
    if (id !== "stoneNormal" && id !== "soilAtlas") texture.colorSpace = THREE.SRGBColorSpace;
    if (id !== "sky") {
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.anisotropy = Math.min(compact ? 2 : 8,renderer.capabilities.getMaxAnisotropy());
    }
    return [id, texture];
  })));
  tex["ward-steel"] = maps["ward-steel"];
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
  const glass = windowGlass(skyDome.uniforms);
  const layers = castle({ ...palette, glaze: glass.glaze }, (group, source, geometry) => {
    gateCoordinates.attach(group, source, geometry);
    if (finish && source.material === palette.slateFace) slatePitch(geometry);
    if (finish && source.material === palette.gate.rubble) jointWidth(geometry, compact);
    if (finish && (palette.gate.ashlar.includes(source.material) || palette.gate.lining.includes(source.material))) {
      cutEdges(source,geometry);
    }
    if (finish && group.name.startsWith("C05-crossing") && palette.gate.timber.includes(source.material)) {
      crossingGrain(source,geometry,maps.wood.repeat);
    }
    if (finish && (group.name.startsWith("C04-fittings") || group.name.startsWith("C05-fittings"))) {
      fittingUV(palette,source,geometry);
    }
  });
  if (finish) settleCorners(layers, palette.gate.rubble);
  if (finish) fittings(layers, palette, compact, maps, steelLight);
  const rebuild = restoration(scene,layers,palette,finish && (geometry => jointWidth(geometry,compact)));
  const store = new THREE.Group();
  store.name = "C12 · Interpreted supplies beside the barn";
  store.userData = { inferred: true, activity: true };
  store.visible = false;
  workingMaterials(store, palette);
  layers.set("C12", store);
  await milestone(.66,"Shaping the two wards");
  const ground = landscape(maps);
  const life = scenes('coity', surfaceHeight);
  const beds = params.get("life") === "off" ? null : occupiedGround(life);
  const detail = landscapeDetail(maps,ground,compact,beds);
  wornGround(scene,ground,maps,compact,lite,beds);
  const mappedDaylight = gateCoordinates.ready() ? bakedSiteMaterials(layers, ground, gateBake) : new Map();
  layers.set("window-glass", glass.layer());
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
  controls.maxPolarAngle = maxPolarAngle;

  const draw = compact ? () => renderer.render(scene,camera) : contactPass(renderer, scene, camera);
  const actors = ward(scene,camera,render,{ renderer,sun,ground,gravel:detail.gravel,compact,mode:residents });
  const porter = delivery(life);
  const daily = settlement(THREE,scene,life,{tex:{...tex,'medieval_wood-Diffuse':maps.wood},
    urls:window.RESIDENTS,lite,compact,redraw:render});
  const dailyViews = document.createElement('optgroup');
  dailyViews.label = 'Daily life';
  const dailyStops = viewpoints(life);
  const exchange = dailyStops.find(v => v.key === "daily-exchange");
  for (const {key,label,eye,look,note} of dailyStops) {
    views[key] = {eye,target:look,note,fov:key === porter.key ? 90 : 50};
    dailyViews.append(new Option(label,key));
  }
  const ride = riding('coity',surfaceHeight);
  views['daily-ride'] = {eye:ride.eye,target:ride.look(0),fov:59,note:ride.note};
  dailyViews.append(new Option(ride.label,"daily-ride"));
  views[ride.seat.key] = {eye:ride.seat.eye,target:ride.seat.look,fov:91,note:ride.seat.note};
  dailyViews.append(new Option(ride.seat.label,ride.seat.key));
  picker.append(dailyViews);
  const previousWalk = new THREE.Vector3(), walk = new THREE.Vector3();
  let following = false;
  const postView = picker.querySelector('[value="attendant"]');
  postView.disabled = residents === "lite";
  let ready = false;
  function render() {
    if (!ready) return;
    const occupied = complete && !rebuilding && household.checked;
    const portrait = !travel.active && !document.body.classList.contains("flying") && picker.value;
    if (following && occupied && portrait === "walker") {
      walkerOffset(elapsed,walk);
      camera.position.sub(previousWalk).add(walk);
      controls.target.sub(previousWalk).add(walk);
      previousWalk.copy(walk);
    }
    if (following && occupied && portrait === "daily-ride") {
      controls.target.copy(vector(ride.look(elapsed)));
      camera.lookAt(controls.target);
    }
    if (following && occupied && portrait === exchange.key) {
      const {eye,look} = exchange.track(elapsed);
      camera.position.copy(vector(eye));
      controls.target.copy(vector(look));
      camera.lookAt(controls.target);
    }
    const aboard = following && occupied && portrait === ride.seat.key;
    const carrying = following && occupied && portrait === porter.key;
    const near = carrying ? .29 : aboard ? .36 : .12;
    if (camera.near !== near) {
      camera.near = near;
      camera.updateProjectionMatrix();
    }
    if (aboard || carrying) {
      const {eye,look} = (carrying ? porter.carry : ride.aboard)(elapsed);
      camera.position.copy(vector(eye));
      controls.target.copy(vector(look));
      camera.lookAt(controls.target);
    }
    beds?.update(occupied);
    daily(camera,elapsed,occupied);
    const focus = actors(elapsed, occupied, portrait);
    if (!postView.disabled && document.body.dataset.attendant === "failed") {
      postView.disabled = true;
      if (picker.value === "attendant") note.textContent = "The attendant could not load. Choose another viewpoint to continue.";
    }
    skyDome.dome.position.copy(camera.position);
    draw(focus);
  }

  function offsetLens(shift) {
    if (shift) {
      const {clientWidth:w,clientHeight:h} = canvas;
      camera.setViewOffset(w,h,0,h*shift,w,h);
    } else if (camera.view?.enabled) camera.clearViewOffset();
    else camera.updateProjectionMatrix();
  }
  function releaseGuideLens() {
    if (!camera.view?.enabled) return;
    // With the portrait guide gone, return to the original west approach.
    camera.fov = 64;
    camera.clearViewOffset();
  }
  function resize() {
    const { clientWidth, clientHeight } = canvas;
    if (camera.aspect === clientWidth / clientHeight && canvas.width === Math.floor(clientWidth*renderer.getPixelRatio()) &&
        canvas.height === Math.floor(clientHeight*renderer.getPixelRatio())) return;
    renderer.setSize(clientWidth, clientHeight, false);
    const aspect = clientWidth / clientHeight;
    if (ready && !travel.active && document.body.classList.contains("guided") && (aspect < .85) !== (camera.aspect < .85)) {
      select(picker.value, false);
      return;
    }
    camera.aspect = aspect;
    if (ready && !travel.active && document.body.classList.contains("guided") && picker.value === "west" && aspect < .85) {
      const frame = westFrame(clientHeight);
      camera.fov = frame.fov;
      offsetLens(frame.shift);
    } else camera.updateProjectionMatrix();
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
  let motionChosen = false;
  let breezeStart;
  let elapsed = 0;
  function moveFoliage(now) {
    breezeStart ??= now;
    elapsed += Math.min(.1, (now-breezeStart) / 1000);
    breezeStart = now;
    detail.breeze.value = elapsed;
    if (!running && !travel.active && !rebuilding && document.body.dataset.era !== "comparing") render();
    breezeFrame = requestAnimationFrame(moveFoliage);
  }
  wind.addEventListener("change", () => {
    motionChosen = true;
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
    if (postView.disabled && id === "attendant") id = "west";
    following = id === porter.key || id === exchange.key || id === "walker" || id === "daily-ride" || id === ride.seat.key;
    previousWalk.setScalar(0);
    stopTour();
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    const guided = document.body.classList.contains("guided");
    const mark = viewpoint(id, camera.aspect, guided);
    // Keep both the horse's muzzle and the onion plait in the inset
    // canvas. Its aspect changes with the space below the controls.
    camera.fov = id === "daily-carter" ?
      Math.max(mark.fov, THREE.MathUtils.radToDeg(2 * Math.atan(.656 / camera.aspect))) :
      id === porter.key && camera.aspect < 1 ?
        Math.max(94, THREE.MathUtils.radToDeg(2 * Math.atan(.64 / camera.aspect))) :
      id === ride.seat.key && camera.aspect < 1 ? 94 :
      id.startsWith('daily-') && camera.aspect < 1 ? Math.min(90,mark.fov/camera.aspect) : mark.fov;
    offsetLens(mark.shift);
    picker.value = id;
    note.textContent = views[id].note;
    activeVault = mark.vault;
    updateVaultLighting();
    camera.position.copy(mark.eye);
    controls.target.copy(mark.target);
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
    releaseGuideLens();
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

  controls.addEventListener("start", () => { if (picker.value === porter.key || picker.value === exchange.key || picker.value === "daily-ride" || picker.value === ride.seat.key) following = false; });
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
        // Three.js clones omit onBeforeCompile. Decode the packed
        // board UVs for the ochre view too. The iron's mineral map
        // stores normal data, not a colour to multiply into the tint.
        if (finish && original.map===maps.wood) {
          marked.onBeforeCompile=original.onBeforeCompile;
          marked.customProgramCacheKey=original.customProgramCacheKey;
        }
        if (finish && original.map===maps.mineral) marked.map=null;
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
    // Match Coity's high daylight, low warm sun and diffuse fill to the
    // closest lighting rows of the shared reflection probe.
    steelLight.value = { daylight:2, raking:0, diffuse:3 }[illumination.value];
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
  const travel = passages({
    begin() {
      controls.enabled = false;
      document.querySelector("#fly").disabled = true;
    },
    frame(mark, now) {
      if (activeVault !== mark.vault) {
        activeVault = mark.vault;
        updateVaultLighting();
      }
      camera.position.copy(mark.eye);
      controls.target.copy(mark.target);
      camera.lookAt(controls.target);
      camera.fov = mark.fov;
      offsetLens(mark.shift);
      canvas.style.opacity = mark.opacity;
      scaleTravel(now);
      render();
    },
    end() {
      canvas.style.removeProperty("opacity");
      if (travelRatio !== stillRatio) renderer.setPixelRatio(stillRatio);
      travelRatio = stillRatio;
      frames = slowFrames = frameAt = 0;
      controls.enabled = true;
      document.querySelector("#fly").disabled = false;
    }
  });
  if (matchMedia("(pointer: coarse)").matches) {
    document.querySelector("#pad p").textContent = "Drag to look · Spread to fly forward · Pinch to fly back";
  }
  const leaveFlight = flight({
    camera, control:controls, canvas, height:surfaceHeight, floor:-10,
    resize:() => {}, request:render,
    busy:() => running || travel.active || !!rebuilding || !!document.querySelector("dialog[open]"),
    mode:on => {
      if (on) { following = false; guidebook.suspend(); releaseGuideLens(); render(); }
      document.querySelector("#fly span").textContent = on ? "Exit flight" : "Free flight";
    },
    resume:() => guidebook.resume()
  });
  function startMotion() {
    if (motionChosen || wind.checked || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    wind.checked = true;
    breezeFrame = requestAnimationFrame(moveFoliage);
  }
  function onTour() {
    if (!ready) return;
    daily.startTour();
    startMotion();
  }
  const guidebook = guide({ select, restore, compare, leaveFlight, views, travel, onTour });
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
  if (document.body.classList.contains("guided")) onTour();
  else if (!lite) startMotion();
}

start().catch(error => {
  console.error("Coity failed during "+stage,error);
  window.journey.fail(new Error(stage+" — "+error.message),error.reason || "startup");
});
