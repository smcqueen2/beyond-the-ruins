import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { architecture } from './architecture.js';
import { compactFacing, packFacingNormals } from './facing.js';
import daylight from './daylight.json';
import { installGateLight, readGateLight } from './gate-light.js';
import layout from './Layout.json';
import { gate, gatePoint, height, landscape, towerPoint } from './site.js';
import { flight } from './flight.js';
import { guide } from './guide.js';
import { panel, frameCamera } from './panel.js';
import { finish, track, surface } from './finish.js';
import { detail } from './detail.js';
import { hillside } from './hillside.js';
import { courtyard } from './courtyard.js';
import { attendant } from '../../../../scripts/wards/attendant.js';
import { walker } from './walker.js';
import { present } from './present.js';
import { restoration } from './restoration.js';
import { tourEra } from '../../../../scripts/tour-era.js';

const canvas = document.querySelector('#scene');
const journey = window.journey;
const lite = new URLSearchParams(location.search).get('lite') === '1';
const compact = lite || matchMedia('(pointer: coarse)').matches || navigator.deviceMemory <= 4;
const stage = document.querySelector('.stage');
const buttons = [...document.querySelectorAll('[data-view]')];
const caption = document.querySelector('#view-name');
const walk = document.querySelector('#walk');
const completion = document.querySelector('#completion');
const footings = document.querySelector('#footings');
const footingNote = document.querySelector('#footing-note');
const light = document.querySelector('#daylight');
const reflectedLight = document.querySelector('#reflected-light');
const lightNote = document.querySelector('#gateway-light-note');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const tourChapter = document.querySelector('#tour');
const opening = document.querySelector('#opening');
const step = document.querySelector('#step');

function eye(x, z, overGround = 1.62) {
  const position = gatePoint(x, 0, z);
  position.y = Math.max(gate.threshold - 0.045, height(position.x, position.z)) + overGround;
  return position;
}

const west = layout.plan.towers[1];
const approach = gatePoint(.35, 0, 14.4);
approach.y = height(approach.x, approach.z) + 1.7;
const views = {
  entrance: [approach, gatePoint(-1.48, 4.34, .9)],
  overview: [[41, 30, 52], [3, 2.1, 0]],
  south: [eye(-4.9, 24.8, 2.35), gatePoint(-3.68, 4.30, 1.6)],
  gateway: [eye(0.2, 10.1, 1.77), gatePoint(0, 2.55, 0.6)],
  west: [towerPoint(west, -22.25, 8.8, 9.4), towerPoint(west, 0.65, 5.47, 0.10)],
  'west-ward': [towerPoint(west, 18.9, 4.1, 2.0), towerPoint(west, 1.25, 5.1, -0.55)],
  ward: [eye(-3.3, -16.8), gatePoint(-2.5, 2.6, -0.5)],
  walker: [eye(-3.15, -14.1, 1.4), eye(-3.58, -10.4, 1)],
  north: [[8, 12.5, -49], [0.5, 2.2, -18.8]],
  bluff: [[61, 14, -15.5], [17, 0.1, -4.0]],
  foundations: [[-10, 30, 11], [11.5, -0.6, -1.1]],
};
const wideViews = new Map([['overview', 1.35], ['bluff', 1.35], ['south', 0.74], ['west', 1.0],
  ['west-ward', 0.72], ['north', 1.03], ['foundations', 0.79]]);

function addSky(scene, map) {
  const material = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { sky: { value: map }, horizon: { value: scene.fog.color }, cloud: { value: 0 },
      toSun: { value: new T.Vector3().fromArray(daylight.sun.position).normalize() } },
    vertexShader: `
      varying vec3 vDirection;
      void main() {
        vDirection = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      uniform sampler2D sky;
      uniform vec3 horizon, toSun;
      uniform float cloud;
      varying vec3 vDirection;
      void main() {
        vec3 direction = normalize(vDirection);
        // Register the panorama's brightest cloud with the raking key.
        // Keep the horizon level and both poles fixed.
        float angle = atan(direction.z, direction.x) - atan(toSun.z, toSun.x);
        float elevation = asin(clamp(direction.y, 0., 1.)) / 1.5707963;
        float bend = 1. + 3.72 * (1.-cloud) * pow(max(0., cos(angle)), 3.);
        vec2 uv = vec2(angle / 6.283185 + .608,
                       .5 + .5 * elevation * bend / (1. + (bend-1.) * elevation));
        vec2 dx = dFdx(uv);
        vec2 dy = dFdy(uv);
        // The azimuth wraps at the panorama seam. Use the short UV step for its mip level.
        dx.x -= round(dx.x);
        dy.x -= round(dy.x);
        vec3 clouds = textureGrad(sky, uv, dx, dy).rgb;
        float mu = max(0., dot(direction, toSun));
        vec3 daylight = vec3(.035, .104, .205) + clouds * vec3(1.21,1.25,1.36);
        daylight += vec3(1.,.78,.47) * (.23 * pow(mu, 8.) + .54 * pow(mu, 180.));
        daylight = mix(daylight, mix(vec3(.63, .71, .79), vec3(dot(clouds, vec3(.25, .56, .19))), .46), cloud);
        gl_FragColor = vec4(mix(horizon, daylight, smoothstep(-.02, .22, direction.y)), 1.);
        #include <colorspace_fragment>
      }
    `,
  });
  const sky = new T.Mesh(new T.SphereGeometry(450, 32, 20), material);
  // Draw the panorama through the remaining gaps after opaque geometry.
  sky.renderOrder = 5;
  scene.add(sky);
  return sky;
}

// Reuse the displayed stone image for the 512 px normal map. Wrapping
// central differences avoids a seam and keeps the offline file compact.
function relief(stone) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  context.drawImage(stone.image, 0, 0, size, size);
  const pixels = context.getImageData(0, 0, size, size);
  const gray = pixels.data.slice();
  const sample = (x,y) => gray[4*((y & 511)*size+(x & 511))];
  for (let y=0; y<size; y++) for (let x=0; x<size; x++) {
    const dx = (sample(x-1,y)-sample(x+1,y))*.009;
    const dy = (sample(x,y+1)-sample(x,y-1))*.009;
    const s = 127.5/Math.sqrt(dx*dx+dy*dy+1), i = (y*size+x)*4;
    pixels.data[i] = 127.5 + dx*s;
    pixels.data[i+1] = 127.5 + dy*s;
    pixels.data[i+2] = 127.5 + s;
  }
  context.putImageData(pixels,0,0);
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = stone.anisotropy;
  return map;
}

async function mapsFor(renderer) {
  const loader = new T.TextureLoader();
  const entries = Object.entries(ASSETS);
  let complete = 0;
  const maps = Object.fromEntries(await Promise.all(entries.map(async ([name, url]) => {
    const texture = await loader.loadAsync(url).catch(() => {
      throw new Error('Could not load the ' + name + ' texture.');
    });
    journey.progress(.17 + .19 * ++complete / entries.length, 'Loading stone, grass and sky');
    if (name === 'sky') {
      texture.wrapS = T.RepeatWrapping;
    } else {
      texture.wrapS = texture.wrapT = T.RepeatWrapping;
      texture.anisotropy = Math.min(compact ? 4 : 8, renderer.capabilities.getMaxAnisotropy());
    }
    if (!name.endsWith('Normal')) texture.colorSpace = T.SRGBColorSpace;
    return [name, texture];
  })));
  return maps;
}

async function start() {
  journey.progress(.12, 'Preparing the 3D view');
  await journey.paint();
  const context = canvas.getContext('webgl2', { antialias: !lite, alpha: true });
  if (!context) return journey.fail(new Error('WebGL 2 context unavailable.'), 'graphics');
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: !lite });
  let shaderError;
  renderer.debug.onShaderError = (gl, program) => {
    shaderError = new Error(gl.getProgramInfoLog(program) || 'WebGL shader could not link.');
  };
  renderer.localClippingEnabled = true;
  renderer.setPixelRatio(Math.min(devicePixelRatio, lite ? 1 : compact ? 1.5 : 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = T.ACESFilmicToneMapping;

  const scene = new T.Scene();
  let maps, bake;
  try {
    [maps, bake] = await Promise.all([mapsFor(renderer), readGateLight(GATE_BAKE)]);
  } catch (error) {
    return journey.fail(error, 'assets');
  }
  journey.progress(.39, 'Preparing Newcastle Hill');
  await journey.paint();
  maps.gateNormal = relief(maps.gateStone);
  scene.fog = new T.FogExp2('#cad9df', 0.0053);
  const sky = addSky(scene, maps.sky);
  const fill = new T.HemisphereLight();
  scene.add(fill);
  const sun = new T.DirectionalLight();
  sun.castShadow = true;
  const shadowSize = lite ? 768 : compact ? 1024 : stage.clientWidth >= 760 ? 3072 : 2048;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 0.4, far: 139 });
  sun.shadow.normalBias = 0.017;
  sun.shadow.bias = -0.00015;
  sun.shadow.radius = 2.3;
  scene.add(sun);

  const updateComparisonGround = landscape(scene, maps);
  journey.progress(.52, 'Building the towers and curtain walls');
  await journey.paint();
  compactFacing(compact);
  const layers = architecture(scene, maps);
  const today = present(scene, maps);
  const yard = courtyard(scene, maps);
  const post = gatePoint(1.06,0,-4.47);
  post.y = surface(post.x,post.z);
  yard.userData.contacts.push([post.x,post.z,.52,.61]);
  if (compact) packFacingNormals(scene);
  journey.progress(.73, 'Lighting the south gateway');
  await journey.paint();
  if (!CLAY_REVIEW) finish(scene, maps, today, layers, compact, yard.userData.contacts);
  const gateLight = installGateLight(scene, bake);
  if (!CLAY_REVIEW) detail(scene, maps.gateStone, compact);
  const verge = track(scene);
  if (!CLAY_REVIEW) hillside(scene, compact);
  let sentry;
  function showCourt(visible) {
    yard.visible = verge.visible = visible;
    if (CLAY_REVIEW) return;
    if (visible && !sentry) {
      sentry = attendant('newcastle', compact, () => {
        renderer.shadowMap.needsUpdate = true;
        requestRender();
      });
      sentry.group.position.copy(post);
      sentry.group.rotation.y = gate.angle-.28;
      scene.add(sentry.group);
      sentry.ready.then(() => {
        sentry.status = sentry.group.children.length ? 'ready' : 'failed';
        if (sentry.group.visible) document.body.dataset.attendant = sentry.status;
      });
    }
    if (sentry) sentry.group.visible = visible;
    document.body.dataset.attendant = visible ? sentry.status || 'loading' : 'off';
  }
  stage.dataset.gatewayTriangles = String(gateLight.triangles);
  if (CLAY_REVIEW) {
    const clay = new T.MeshStandardMaterial({ color: '#b7afa0', roughness: 0.93 });
    scene.traverse(object => {
      if (object.isMesh && object !== sky) object.material = clay;
    });
    reflectedLight.closest('.gateway-light').hidden = true;
  }

  const camera = new T.PerspectiveCamera(47, 1, 0.08, 720);
  const restore = restoration(scene, layers, today, reducedMotion, () => {
    const t = 1 - today.weathering.value;
    layers.strippedEast.visible = layers.exposedWest.visible = layers.footings.visible = t < .41;
    updateComparisonGround(layers.footings.visible);
    showCourt(t >= .41);
    renderer.shadowMap.needsUpdate = true;
    requestRender();
  });
  const comparison = tourEra(document.querySelector('#period'), (t, settled) => {
    if (settled) return showEra(t === 1);
    const first = document.body.dataset.era !== 'changing';
    restore.compare(t);
    if (first) {
      showWalker(false);
      updateGateLight();
    }
  });
  const controls = new OrbitControls(camera, canvas);
  controls.minDistance = 0.75;
  controls.maxDistance = 155;
  controls.maxPolarAngle = Math.PI * 0.55;
  controls.listenToKeyEvents(canvas);

  let animation = 0;
  let active = 'overview';
  let renderRequest = 0;
  let started = false;
  function render() {
    renderRequest = 0;
    sky.position.copy(camera.position);
    renderer.render(scene, camera);
    tour.project(camera);
  }
  function requestRender() {
    if (started && !renderRequest) renderRequest = requestAnimationFrame(render);
  }
  let lastWidth, lastHeight;
  function resize() {
    const { width, height: stageHeight } = stage.getBoundingClientRect();
    // The first ResizeObserver callback reports the initial size. Resetting
    // the drawing buffer then would wipe the first frame under the loader.
    if (width === lastWidth && stageHeight === lastHeight) return;
    lastWidth = width;
    lastHeight = stageHeight;
    camera.aspect = width / stageHeight;
    frameCamera(camera,stage,active);
    renderer.setSize(width, stageHeight, false);
    if (wideViews.has(active) || active === 'entrance') setView(active, false);
    requestRender();
  }

  const showWalker = walker(scene, requestRender, reducedMotion, (position, time) => {
    sentry?.update(time);
    if (active !== 'walker') return;
    const offset = position.clone().sub(controls.target);
    offset.y += 1;
    controls.target.add(offset);
    camera.position.add(offset);
  });
  function updateWalker() {
    showWalker(!CLAY_REVIEW && completion.checked && !footings.checked && ['ward','walker'].includes(active));
  }
  function updateLayers() {
    restore.set(completion.checked, completion.checked === footings.checked);
    layers.strippedEast.visible = !completion.checked;
    layers.exposedWest.visible = !completion.checked;
    layers.footings.visible = footings.checked;
    showCourt(completion.checked && !footings.checked);
    footingNote.hidden = !footings.checked || !opening.hidden;
    updateComparisonGround(footings.checked);
    updateWalker();
    updateGateLight();
    renderer.shadowMap.needsUpdate = true;
    requestRender();
  }
  function manualLayers() {
    leaveTour(true);
    updateLayers();
  }
  completion.addEventListener('change', manualLayers);
  footings.addEventListener('change', manualLayers);

  function updateGateLight() {
    const available = gateLight.triangles > 0;
    const compatible = !comparison.moving && gateLight.available(light.value) && completion.checked && !footings.checked;
    const active = available && compatible && reflectedLight.checked;
    reflectedLight.disabled = !available;
    gateLight.enable(active ? light.value : '');
    stage.dataset.gatewayLight = active ? 'baked' : 'live';
    lightNote.hidden = CLAY_REVIEW || (available && (compatible || !reflectedLight.checked));
    lightNote.textContent = lightNote.hidden ? '' :
      available ? 'Live light · active layers or preset' : 'Live light · bake unavailable';
    requestRender();
  }
  reflectedLight.addEventListener('change', updateGateLight);

  function updateDaylight() {
    const preset = daylight[light.value];
    fill.color.set(preset.sky);
    fill.groundColor.set(preset.ground);
    fill.intensity = preset.fill;
    sun.position.set(...preset.position);
    sun.color.set(preset.key);
    sun.intensity = preset.intensity;
    sky.material.uniforms.cloud.value = preset.cloud;
    renderer.toneMappingExposure = preset.exposure;
    updateGateLight();
    renderer.shadowMap.needsUpdate = true;
    requestRender();
  }
  light.addEventListener('change', updateDaylight);

  function select(view) {
    active = view;
    updateWalker();
    for (const button of buttons) {
      const selected = button.dataset.view === view;
      button.setAttribute('aria-pressed', String(selected));
      if (selected) caption.textContent = button.textContent;
    }
  }

  function stopWalk() {
    if (animation) cancelAnimationFrame(animation);
    animation = 0;
    controls.enabled = true;
    walk.textContent = 'Walk through the gate →';
    walk.setAttribute('aria-pressed', 'false');
  }

  function setView(view, recordHash = true) {
    stopFlight();
    stopWalk();
    const [position, target] = views[view];
    camera.position.set(...position);
    controls.target.set(...target);
    frameCamera(camera,stage,view);
    if (view === 'entrance') {
      if (camera.aspect < 1) controls.target.copy(gatePoint(-.55, 3.55, .9));
      controls.enabled = !step.disabled;
    }
    camera.updateProjectionMatrix();
    const aspect = camera.aspect * (stage.clientWidth<=760 && !tourChapter.hidden ? 1.64 : 1);
    if (aspect < 1 && wideViews.has(view)) {
      const fit = 1 + (1 - aspect) * wideViews.get(view);
      camera.position.sub(controls.target).multiplyScalar(fit).add(controls.target);
    }
    controls.update();
    select(view);
    if (recordHash) history.replaceState(null, '', '#' + view);
    requestRender();
  }

  function chooseView(view, recordHash = true) {
    const guided = !opening.hidden || !tourChapter.hidden;
    opening.hidden = true;
    tour.close();
    if (guided || view === 'walker') showEra(true);
    if (view === 'foundations' && !footings.checked) {
      footings.checked = true;
      updateLayers();
    }
    setView(view, recordHash);
  }

  function entrance() {
    opening.hidden = step.disabled = false;
    tour.close();
    stopFlight();
    showEra(false);
    comparison.show(true);
    setView('entrance', false);
    caption.textContent = 'South gateway';
  }

  function openHashView() {
    const view = location.hash.slice(1);
    if (['', 'entrance', 'ruins', 'tour-ruins'].includes(view)) return entrance();
    step.disabled = false;
    if (tour.route(view)) return;
    chooseView(Object.prototype.hasOwnProperty.call(views, view) ? view : 'overview', false);
  }

  function startWalk(done = () => setView('ward')) {
    stopFlight();
    showEra(true);
    if (animation) {
      tour.close();
      setView('gateway');
      return;
    }
    if (reducedMotion.matches) {
      done();
      return;
    }
    controls.enabled = false;
    select('');
    caption.textContent = 'Through the south gateway';
    walk.textContent = 'Stop walk';
    walk.setAttribute('aria-pressed', 'true');
    const startTime = performance.now();
    const [wardEye, wardTarget] = views.ward;
    const initialHeading = -gate.angle;
    const wardHeading = Math.atan2(wardTarget.x - wardEye.x, wardEye.z - wardTarget.z);
    function tick(now) {
      const progress = Math.min(1, (now - startTime) / 6200);
      const t = T.MathUtils.smoothstep(progress, 0, 1);
      const z = T.MathUtils.lerp(8.2, -16.8, t);
      const x = -3.3 * T.MathUtils.smoothstep(t, 0.56, 1);
      const turn = T.MathUtils.smoothstep(t, 0.63, 1);
      const heading = T.MathUtils.lerp(initialHeading, wardHeading, turn);
      const position = eye(x, z);
      camera.position.copy(position);
      const lookDistance = Math.hypot(wardTarget.x - wardEye.x, wardTarget.z - wardEye.z);
      camera.lookAt(position.x + Math.sin(heading) * lookDistance,
        position.y + T.MathUtils.lerp(0.1, wardTarget.y - wardEye.y, turn),
        position.z - Math.cos(heading) * lookDistance);
      requestRender();
      if (progress === 1) done();
      else animation = requestAnimationFrame(tick);
    }
    animation = requestAnimationFrame(tick);
  }

  function showEra(rebuild) {
    completion.checked = rebuild;
    footings.checked = !rebuild;
    if (!opening.hidden) step.textContent = rebuild ? 'Begin tour' : 'Step beyond the ruins';
    updateLayers();
  }
  function leaveTour(keepLayers = false) {
    const guided = !opening.hidden || !tourChapter.hidden;
    opening.hidden = true;
    tour.close();
    if (animation) setView('gateway');
    if (guided) {
      if (!keepLayers) showEra(true);
      if (active === 'entrance') select('');
      frameCamera(camera,stage,active);
      requestRender();
      history.replaceState(null, '', '#' + (active || 'overview'));
    }
  }
  panel();
  const tour = guide({
    stage,
    comparison,
    walk: startWalk,
    show(view, hash) {
      // The last chapter describes recorded remains from several periods.
      // It starts on the surveyed layer, just as it did before comparison.
      const ruins = !tourChapter.hidden && view === 'foundations';
      showEra(!ruins);
      if (!tourChapter.hidden) comparison.show(ruins);
      setView(view, false);
      history.replaceState(null, '', '#' + hash);
    },
  });
  const instructions = document.querySelector('#instructions');
  const orbitHint = instructions.textContent;
  const stopFlight = flight({
    camera, control: controls, canvas, height, request: requestRender,
    busy: () => !!animation || step.disabled || !!document.querySelector('dialog[open]'),
    mode(on) {
      if (on) {
        leaveTour();
        select('');
        frameCamera(camera,stage,'');
        requestRender();
      }
      caption.textContent = on ? 'Free flight' : 'Free orbit';
      instructions.textContent = on ? 'Drag to look · WASD to fly · Q / E for height · Esc to orbit' : orbitHint;
    },
  });
  step.onclick = () => {
    const restored = !comparison.ruin;
    tour.close();
    if (stage.getBoundingClientRect().top < 0) stage.scrollIntoView({ block: 'nearest' });
    function enter() {
      opening.hidden = true;
      step.disabled = false;
      tour.route('tour-overview');
      document.querySelector('#next').focus({ preventScroll: true });
    }
    if (restored) return enter();
    controls.enabled = false;
    step.disabled = true;
    showEra(false);
    restore.rebuild(enter);
  };
  document.querySelector('#replay').onclick = () => {
    history.replaceState(null, '', '#entrance');
    entrance();
    step.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  };
  for (const button of buttons) {
    button.disabled = false;
    button.addEventListener('click', () => {
      document.getElementById('stops').close();
      chooseView(button.dataset.view);
    });
  }
  walk.disabled = completion.disabled = footings.disabled = light.disabled = false;
  walk.addEventListener('click', () => {
    document.getElementById('stops').close();
    opening.hidden = true;
    tour.close();
    frameCamera(camera,stage,'');
    startWalk();
  });
  window.addEventListener('hashchange', openHashView);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && opening.hidden && !document.querySelector('dialog[open]')) leaveTour();
  });
  controls.addEventListener('change', requestRender);
  controls.addEventListener('start', () => { active = ''; tour.hidePin(); });
  resize();
  openHashView();
  updateDaylight();
  journey.progress(.86, 'Preparing the stonework');
  await journey.paint();
  if (renderer.extensions.has('KHR_parallel_shader_compile')) await renderer.compileAsync(scene, camera);
  await sentry?.ready;
  journey.progress(.96, 'Drawing the first view');
  await journey.paint();
  resize();
  // Leave a full paint opportunity for the composited canvas, including
  // the deep-linked camera and its layers, before uncovering the scene.
  render();
  await journey.paint();
  renderer.debug.onShaderError = null;
  if (shaderError) return journey.fail(shaderError, 'graphics');
  if (context.isContextLost() || !context.drawingBufferWidth || !context.drawingBufferHeight) {
    return journey.fail(new Error('WebGL drawing buffer unavailable.'), 'graphics');
  }
  if (!renderer.info.render.calls) throw new Error('The first scene did not render.');
  started = true;
  new ResizeObserver(resize).observe(stage);
  journey.ready();
  document.body.dataset.ready = 'true';
}

start().catch(error => {
  console.error(error);
  journey.fail(error, 'startup');
});
