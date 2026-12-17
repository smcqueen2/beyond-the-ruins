import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { architecture } from './architecture.js';
import { gate, gatePoint, height, landscape } from './site.js';

const canvas = document.querySelector('#scene');
const loading = document.querySelector('#loading');
const stage = document.querySelector('.stage');
const buttons = [...document.querySelectorAll('[data-view]')];
const caption = document.querySelector('#view-name');
const walk = document.querySelector('#walk');
const completion = document.querySelector('#completion');
const footings = document.querySelector('#footings');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function eye(x, z, overGround = 1.62) {
  const position = gatePoint(x, 0, z);
  position.y = Math.max(gate.threshold - 0.045, height(position.x, position.z)) + overGround;
  return position;
}

const views = {
  overview: [[41, 30, 52], [3, 2.1, 0]],
  gateway: [eye(-1.85, 10.8, 1.88), gatePoint(0, 2.75, 0.6)],
  ward: [eye(-3.3, -15), gatePoint(-2.5, 2.6, -0.5)],
  bluff: [[68, 20, 0], [14, 0, 0]],
};

function addSky(scene, map) {
  const material = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { sky: { value: map }, horizon: { value: scene.fog.color } },
    vertexShader: `
      varying vec3 vDirection;
      void main() {
        vDirection = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      uniform sampler2D sky;
      uniform vec3 horizon;
      varying vec3 vDirection;
      void main() {
        vec3 direction = normalize(vDirection);
        vec2 uv = vec2(atan(direction.z, direction.x) / 6.283185 + .18,
                       asin(direction.y) / 3.141593 + .5);
        vec3 clouds = texture2D(sky, uv).rgb;
        vec3 daylight = mix(vec3(.30, .45, .60), clouds * 1.23, .64);
        gl_FragColor = vec4(mix(horizon, daylight, smoothstep(.015, .44, direction.y)), 1.);
        #include <colorspace_fragment>
      }
    `,
  });
  const sky = new T.Mesh(new T.SphereGeometry(450, 32, 20), material);
  sky.renderOrder = -1;
  scene.add(sky);
  return sky;
}

async function mapsFor(renderer) {
  const loader = new T.TextureLoader();
  return Object.fromEntries(await Promise.all(Object.entries(ASSETS).map(async ([name, url]) => {
    const texture = await loader.loadAsync(url);
    if (name === 'sky') {
      texture.wrapS = T.RepeatWrapping;
    } else {
      texture.wrapS = texture.wrapT = T.RepeatWrapping;
      texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    }
    if (name !== 'rubbleNormal') texture.colorSpace = T.SRGBColorSpace;
    return [name, texture];
  })));
}

async function start() {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new T.Scene();
  const maps = await mapsFor(renderer);
  scene.fog = new T.FogExp2('#c1cec8', 0.0057);
  const sky = addSky(scene, maps.sky);
  scene.add(new T.HemisphereLight('#eaf3ff', '#82796b', 2.2));
  const sun = new T.DirectionalLight('#fff0d5', 2.1);
  sun.position.set(9, 34, 47);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -37, right: 37, top: 35, bottom: -35, near: 0.4, far: 126 });
  sun.shadow.normalBias = 0.048;
  sun.shadow.bias = -0.00022;
  sun.shadow.radius = 2.2;
  scene.add(sun);

  landscape(scene, maps);
  const layers = architecture(scene, maps);

  const camera = new T.PerspectiveCamera(47, 1, 0.08, 720);
  const controls = new OrbitControls(camera, canvas);
  controls.minDistance = 0.75;
  controls.maxDistance = 155;
  controls.maxPolarAngle = Math.PI * 0.55;
  controls.listenToKeyEvents(canvas);

  let animation = 0;
  let active = 'overview';
  let renderRequest = 0;
  function render() {
    renderRequest = 0;
    sky.position.copy(camera.position);
    renderer.render(scene, camera);
  }
  function requestRender() {
    if (!renderRequest) renderRequest = requestAnimationFrame(render);
  }
  function resize() {
    const { width, height: stageHeight } = stage.getBoundingClientRect();
    camera.aspect = width / stageHeight;
    camera.fov = camera.aspect < 1 ? 58 : 47;
    camera.updateProjectionMatrix();
    renderer.setSize(width, stageHeight, false);
    if (active === 'overview' || active === 'bluff') setView(active, false);
    requestRender();
  }

  function updateLayers() {
    layers.completion.visible = completion.checked;
    layers.footings.visible = footings.checked;
    renderer.shadowMap.needsUpdate = true;
    requestRender();
  }
  completion.addEventListener('change', updateLayers);
  footings.addEventListener('change', updateLayers);

  function select(view) {
    active = view;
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
    stopWalk();
    select(view);
    const [position, target] = views[view];
    camera.position.set(...position);
    controls.target.set(...target);
    if (camera.aspect < 1 && (view === 'overview' || view === 'bluff')) {
      const fit = 1 + Math.max(0, 1 - camera.aspect) * 1.35;
      camera.position.sub(controls.target).multiplyScalar(fit).add(controls.target);
    }
    controls.update();
    if (recordHash) history.replaceState(null, '', '#' + view);
    requestRender();
  }

  function startWalk() {
    if (animation) {
      setView('gateway');
      return;
    }
    const done = () => setView('ward');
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
      const z = T.MathUtils.lerp(8.2, -15, t);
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

  for (const button of buttons) {
    button.disabled = false;
    button.addEventListener('click', () => setView(button.dataset.view));
  }
  walk.disabled = completion.disabled = footings.disabled = false;
  walk.addEventListener('click', startWalk);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && animation) setView('gateway');
  });
  controls.addEventListener('change', requestRender);
  controls.addEventListener('start', () => { active = ''; });
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(stage);

  const initial = location.hash.slice(1);
  resize();
  setView(Object.hasOwn(views, initial) ? initial : 'overview', false);
  updateLayers();
  render();
  loading.hidden = true;
  document.body.dataset.ready = 'true';
}

start().catch(error => {
  console.error(error);
  loading.textContent = 'The reconstruction could not load. Open it in a browser with WebGL 2 enabled.';
});
