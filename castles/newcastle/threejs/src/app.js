import {scenes,delivery,viewpoints,settlement} from '../../../../scripts/living/company.js'
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { architecture } from './architecture.js';
import { compactFacing, packFacingNormals } from './facing.js';
import daylight from './daylight.json';
import { cloudDrift, driftRay } from '../../../../scripts/cloud-drift.mjs';
import { installGateLight, readGateLight } from './gate-light.js';
import { gate, height, landscape } from './site.js';
import { lens, post, viewpoint, views, wideViews } from './routes.js';
import { passage } from './passage.js';
import { flight } from '../../../ogmore/threejs/src/flight.js';
import { guide } from './guide.js';
import { panel, applyLens } from './panel.js';
import { finish, surface, track } from './finish.js';
import { relief } from './limestone.js';
import { detail } from './detail.js';
import { hillside } from './hillside.js';
import { courtyard } from './courtyard.js';
import { attendant } from '../../../../scripts/wards/attendant.js';
import { tex, steelLight } from '../../../ogmore/threejs/src/resident-materials.js';
import { residentLight } from '../../../coity/threejs/src/resident-light.js';
import { fitSentry } from './sentry.js';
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


function addSky(scene, map) {
  const material = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { sky: { value: map }, horizon: { value: scene.fog.color }, cloud: { value: 0 },
      cloudDrift: cloudDrift(),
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
      ${driftRay}
      varying vec3 vDirection;
      void main() {
        vec3 direction = normalize(vDirection);
        // Register the panorama's brightest cloud with the raking key.
        // Keep the horizon level and both poles fixed.
        vec3 sampleDir = cloudRay(direction, toSun);
        float angle = atan(sampleDir.z, sampleDir.x) - atan(toSun.z, toSun.x);
        float elevation = asin(clamp(sampleDir.y, 0., 1.)) / 1.5707963;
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
    if (!name.endsWith('Normal') && name !== 'soilAtlas') texture.colorSpace = T.SRGBColorSpace;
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
  const stillRatio = Math.min(devicePixelRatio, lite ? 1 : compact ? 1.5 : 1.75);
  renderer.setPixelRatio(stillRatio);
  const adapter = context.getExtension('WEBGL_debug_renderer_info');
  const modest = /Intel.*HD Graphics [45]\d{3}|SwiftShader|llvmpipe/i.test(
    context.getParameter(adapter?.UNMASKED_RENDERER_WEBGL || context.RENDERER));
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
  tex['ward-steel'] = maps.steel;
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
  yard.userData.contacts.push([post.x,post.z,.52,.61]);
  if (compact) packFacingNormals(scene);
  journey.progress(.73, 'Lighting the south gateway');
  await journey.paint();
  if (!CLAY_REVIEW) finish(scene, maps, today, layers, compact, yard.userData.contacts, lite, yard);
  const gateLight = installGateLight(scene, bake);
  if (!CLAY_REVIEW) detail(scene, maps.gateStone, compact);
  const verge = track(scene);
  if (!CLAY_REVIEW) hillside(scene, compact);
  const camera = new T.PerspectiveCamera(47, 1, 0.08, 720);
  // Only the two dressed figures enter the close shadow pass. The wider
  // castle lighting stays cached while the resident crosses the ward.
  const household = new T.Scene(), actors = new Map();
  scene.add(household);
  const cast = compact || CLAY_REVIEW ? null : residentLight(household, camera, {
    renderer, sun, ground: scene.getObjectByName('2022 LiDAR terrain with illustrative approach'), gravel: verge,
  });
  const life = scenes('newcastle',(x,n) => surface(x,-n));
  const porter = delivery(life);
  const inhabited = new URLSearchParams(location.search).get('life') !== 'off';
  const daily = settlement(T,scene,life,{tex:{...tex,'medieval_wood-Diffuse':maps.bark},
    urls:window.RESIDENTS,lite,compact,redraw:requestRender});
  const position = ([x,n,h]) => [x,h,-n];
  for (const {key,label,eye,look,note} of viewpoints(life)) {
    views[key] = [position(eye),position(look)];
    wideViews.set(key,key === porter.key ? 0 : 1.02);
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.view = key;
    button.textContent = label;
    button.title = note;
    button.disabled = true;
    buttons.at(-1).after(button);
    buttons.push(button);
  }
  let sentry, actorTime = 0;
  function register(model) {
    household.add(model);
    actors.set(model, {model});
    if (cast) model.traverse(mesh => { if (mesh.isMesh && mesh.material.isMeshStandardMaterial) cast.add(mesh); });
    requestRender();
  }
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
      sentry.ready.then(() => {
        fitSentry(sentry.group);
        if (sentry.group.children.length) register(sentry.group);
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
  }, { after: document.querySelector('#story-title'), entry: TOUR_HOUSEHOLD, pause: () => tour.silence() });
  const controls = new OrbitControls(camera, canvas);
  controls.minDistance = 0.75;
  controls.maxDistance = 155;
  controls.maxPolarAngle = Math.PI * 0.55;
  controls.listenToKeyEvents(canvas);

  const travel = passage({ stage, camera, controls, reducedMotion, render: requestRender,
    changeEra(move, elapsed, seconds) {
      // The final chapter starts on the surveyed remains. Bring that layer
      // in as we approach. Coming back, raise the walls as we pull away.
      const u = move.to === 'foundations' ? 1 - Math.min(1, (seconds - elapsed) / 2) : Math.min(1, elapsed / 2);
      const target = move.to === 'foundations' ? 0 : 1;
      const rebuilt = T.MathUtils.lerp(move.startLayer, target, T.MathUtils.smoothstep(u, 0, 1));
      if (Math.abs(rebuilt - (1 - today.weathering.value)) < 1e-6) return;
      if (u === 1) showEra(!!target);
      else {
        if (document.body.dataset.era !== 'changing') gateLight.enable('');
        restore.compare(rebuilt);
      }
    },
  });
  let active = 'overview';
  let renderRequest = 0;
  let started = false;
  function render() {
    renderRequest = 0;
    // As at Ogmore, bound the work on older integrated graphics during
    // travel. Arrival and skip restore every pixel before the next draw.
    const ratio = modest && travel.active ? Math.min(stillRatio,1024/lastWidth,810/lastHeight) : stillRatio;
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
    const occupied = !CLAY_REVIEW && completion.checked && !footings.checked && !comparison.moving && today.weathering.value < .001;
    const carrying = active === porter.key && occupied && !travel.active;
    const near = carrying ? .29 : .08;
    if (camera.near !== near) {
      camera.near = near;
      camera.updateProjectionMatrix();
    }
    if (carrying) {
      const {eye,look} = porter.carry(actorTime);
      camera.position.set(...position(eye));
      controls.target.set(...position(look));
      camera.lookAt(controls.target);
    }
    daily(camera,actorTime,occupied);
    sky.position.copy(camera.position);
    sky.material.uniforms.cloudDrift.at(actorTime);
    if (cast) {
      camera.updateMatrixWorld();
      cast.update(actors, actorTime);
    }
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
    renderer.setSize(width, stageHeight, false);
    if (travel.active) travel.resize();
    else if (wideViews.has(active) || active === 'entrance') setView(active, false);
    else frameCamera(active);
    requestRender();
  }

  const showWalker = walker(register, requestRender, reducedMotion, (position, time) => {
    actorTime = time;
    sentry?.update(time);
    if (active !== 'walker' || !position) return;
    const offset = position.clone().sub(controls.target);
    offset.y += 1;
    controls.target.add(offset);
    camera.position.add(offset);
  });
  function updateWalker() {
    const restored = !CLAY_REVIEW && completion.checked && !footings.checked;
    // The walker has a short route of its own. The wider household
    // should still move when a visitor leaves that route for free flight.
    // The carrier's point of view still needs the walker's clock when
    // the new household is hidden. It starts part way along the route.
    const ambient = (inhabited || active === porter.key) && restored && active !== 'entrance';
    showWalker(restored && ['ward','walker','attendant'].includes(active), ambient);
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
    steelLight.value = light.value === 'overcast' ? 3 : 1;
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

  function frameCamera(view) {
    applyLens(camera, stage, lens(view, stage.clientWidth, stage.clientHeight, view === 'entrance' || !tourChapter.hidden));
  }

  function setView(view, recordHash = true) {
    stopFlight();
    travel.cancel();
    const mark = viewpoint(view, stage.clientWidth, stage.clientHeight, view === 'entrance' || !tourChapter.hidden);
    camera.position.copy(mark.position);
    controls.target.copy(mark.target);
    applyLens(camera, stage, mark);
    controls.enabled = !step.disabled;
    controls.update();
    select(view);
    if (started && (!opening.hidden || !tourChapter.hidden)) daily.startTour();
    if (recordHash) history.replaceState(null, '', '#' + view);
    requestRender();
  }

  function chooseView(view, recordHash = true) {
    const guided = !opening.hidden || !tourChapter.hidden;
    opening.hidden = true;
    tour.close();
    if (guided || view.startsWith('daily-') || view === 'walker' || view === 'attendant') showEra(true);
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

  function transition(move, done) {
    stopFlight();
    select('');
    document.getElementById('layers').open = false;
    travel.play({ ...move, startLayer: 1 - today.weathering.value }, done);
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
    travel.cancel();
    if (guided) {
      if (!keepLayers) showEra(true);
      if (active === 'entrance') select('');
      frameCamera(active);
      requestRender();
      history.replaceState(null, '', '#' + (active || 'overview'));
    }
  }
  panel();
  const tour = guide({
    stage,
    comparison,
    transition,
    show(view, hash, first) {
      // The last chapter describes recorded remains from several periods.
      // It starts on the surveyed layer, just as it did before comparison.
      const ruins = !tourChapter.hidden && view === 'foundations';
      showEra(!ruins);
      if (!tourChapter.hidden) comparison.show(ruins, undefined, first);
      setView(view, false);
      history.replaceState(null, '', '#' + hash);
    },
  });
  const instructions = document.querySelector('#instructions');
  const orbitHint = instructions.textContent;
  document.querySelector('#fly').disabled = false;
  const stopFlight = flight({
    camera, control: controls, canvas, request: requestRender,
    // The shared controller samples east/north. Newcastle uses world X/Z.
    height: (east, north) => height(east, -north), floor: -Infinity,
    busy: () => travel.active || step.disabled || !!document.querySelector('dialog[open]'),
    mode(on) {
      if (on) {
        if (active === porter.key) active = '';
        canvas.focus({ preventScroll: true });
        leaveTour();
        select('');
        frameCamera('');
        requestRender();
      }
      caption.textContent = on ? 'Free flight' : 'Free orbit';
      const hint = matchMedia('(pointer: coarse)').matches
        ? 'Drag to look · Spread to fly forward · Pinch to fly back'
        : 'Drag to look · WASD to fly · Q / E for height · Esc to orbit';
      instructions.textContent = on ? hint : orbitHint;
    },
  });
  step.onclick = () => {
    const restored = !comparison.ruin;
    tour.close();
    if (stage.getBoundingClientRect().top < 0) stage.scrollIntoView({ block: 'nearest' });
    function enter() {
      opening.hidden = true;
      step.disabled = false;
      tour.begin();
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
    showEra(true);
    setView('gateway', false);
    transition({ from: 'gateway', to: 'ward', title: 'Inside the ward', guided: false }, () => {
      setView('ward');
      document.getElementById('all').focus({ preventScroll: true });
    });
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
  if (!opening.hidden || !tourChapter.hidden) daily.startTour();
}

start().catch(error => {
  console.error(error);
  journey.fail(error, 'startup');
});
