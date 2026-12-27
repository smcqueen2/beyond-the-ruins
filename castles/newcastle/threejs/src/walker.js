import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { fitResident } from '../../../ogmore/threejs/src/residents.js';
import { hinge } from '../../../ogmore/threejs/src/joints.js';
import { cue } from '../../../ogmore/threejs/src/gestures.js';
import motion from '../../../ogmore/threejs/src/household-motion.json';
import { gatePoint } from './site.js';
import { surface } from './finish.js';

const v = (x,y,z) => new T.Vector3(x,y,z);
const up = v(0,1,0);
const smooth = x => T.MathUtils.smoothstep(x,0,1);
const lerp = T.MathUtils.lerp;
const start = gatePoint(-5.45, 0, -14.2), end = gatePoint(-1.7, 0, -6.6);
const direction = end.clone().sub(start);
const heading = Math.atan2(direction.x, direction.z);
const gaitLength = direction.length() / 8;

function sample(curve, f) {
  const u = f*(curve.length - 1), i = Math.floor(u);
  return .001*lerp(curve[i], curve[i+1] ?? curve[i], u-i);
}

// Eight complete strides each way. Accelerate over the first and last
// half second, step through a turn at the ends and keep stance feet planted.
function route(t) {
  const u = (t+25.4)%25.4, back = u >= 12.7, phase = u%12.7;
  const ramp = p => p < .5 ? p*p : p-.25;
  const distance = phase < 4.5 ? ramp(phase) : 8.5-ramp(Math.max(0,9-phase));
  const cycle = distance * 8/8.5;
  const pivot = T.MathUtils.clamp((phase-9.65)/2.32,0,1);
  const angle = heading + Math.PI*(Number(back) + smooth(pivot));
  const half = x => .5*x*(3+x*(16-48*x));
  const beat = cycle < .25 ? half(cycle) : cycle > 7.75 ? 8.5-half(8-cycle) : cycle+.25;
  const weight = smooth(Math.min(cycle,8-cycle)/.44);
  const stride = weight*Math.sin(beat*2*Math.PI);
  return {angle, spin:6*Math.PI*pivot*(1-pivot)/2.32, stride, beat, pivot,
    weight, cycle, f:back ? 1-cycle/8 : cycle/8};
}

function pose(root, rig, time, contact) {
  const {angle,stride,beat,pivot,weight,cycle,f} = route(time);
  root.position.lerpVectors(start,end,f);
  root.position.y = surface(root.position.x,root.position.z);
  root.rotation.y = angle;
  root.updateMatrix();
  const gait = key => sample(motion.gait[key], beat%1)*weight;
  const sway = -.026*stride-.035*gait('shift'), twist = 1.15*gait('yaw');
  const lean = .03 + .035*weight, roll = -gait('roll');
  const turn = .18*Math.sin(.75*time) + .43*Math.sin(pivot*Math.PI);
  const nod = .11*cue(time%25.4,18.55,19.4,19.8,20.56);
  let lift = .008*weight+.049*gait('height')+.005*Math.sin(time*1.82);
  const feet = [-1,1].map(sign => {
    const offset = sign>0 ? .5 : 0, step = Math.floor(beat+offset), p = beat+offset-step;
    const landing = lerp(Math.max(0,step-offset),Math.min(8,step+1-offset),smooth(2*p-1));
    let yaw = 0, raise = 0;
    if (pivot > 0 && pivot < 1) {
      for (let i=sign>0 ? 0 : 1; i<7; i+=2) {
        const q = T.MathUtils.clamp(7*pivot-i,0,1);
        yaw = lerp(yaw,i>=5 ? Math.PI : Math.PI*smooth((i+1.5)/7),smooth(q));
        raise += .055*Math.sin(Math.PI*q)**2;
      }
      yaw -= Math.PI*smooth(pivot);
    }
    const ankle = v(sign*.097,0,(landing-cycle)*gaitLength).applyAxisAngle(up,yaw);
    const world = ankle.clone().applyMatrix4(root.matrix);
    const c = Math.cos(angle+yaw), s = Math.sin(angle+yaw);
    const at = (x,z) => surface(world.x+x*c+z*s, world.z-x*s+z*c);
    const slope = {pitch:Math.atan2(at(0,-.08)-at(0,.18),.26), bank:Math.atan2(at(.06,0)-at(-.06,0),.12)};
    ankle.y = .083 + at(0,0)-root.position.y + raise + .09*weight*sample(motion.clearance,p);
    const hip = v(sign*.097+sway,.84,0);
    const limit = Math.sqrt(Math.max(0,.77**2-(ankle.x-hip.x)**2-ankle.z**2));
    lift = Math.min(lift,ankle.y+limit-hip.y);
    return {sign,hip,ankle,yaw,slope,arc:.17*weight*sample(motion.swing,p)};
  });
  rig.drape(time, delay => route(time-delay));
  rig.body(lift,lean,turn,0,0,time,twist,nod,0,sway,0,0,roll);
  const torso = new T.Euler(lean,twist,roll+.49*sway);
  for (const {sign,hip,ankle,yaw,slope,arc} of feet) {
    hip.y += lift;
    const knee = hinge(hip,ankle,.40,.375,v(sign*.05,0,1));
    const shoulder = v(sign*.198,.375,0).applyEuler(torso).add(v(sway,1.015+lift,0));
    const hand = v(sign*.285+sway,.798+lift+arc*arc,.072+arc);
    const touch = sign>0 ? cue(time%25.4,18.47,19.34,19.88,20.88) : 0;
    if (touch) {
      const cap = v(.128,.214,.156).applyEuler(new T.Euler(lean*.56+nod,turn,roll*.36))
        .add(v(0,.495,0).applyEuler(torso)).add(v(sway,1.015+lift,0));
      hand.lerp(cap,touch);
      hand.x += .093*Math.sin(touch*Math.PI);
      hand.z += .287*Math.sin(touch*Math.PI);
    }
    const elbow = hinge(shoulder,hand,.30,.338,v(sign*.19+.64*touch,-.15-.47*touch,-1+1.38*touch));
    rig.side(sign,hip,knee,ankle,shoulder,elbow,hand,yaw,arc,lift,0,slope);
    const sole = contact[sign > 0 ? 1 : 0];
    sole.rotation.set(slope.pitch,yaw,slope.bank,'YXZ');
    sole.position.copy(ankle);
    sole.translateZ(.052);
    const p = sole.position.clone().applyMatrix4(root.matrix);
    const ground = surface(p.x,p.z)-root.position.y;
    sole.material.uniforms.opacity.value = Math.max(0,.72-6.6*(sole.position.y-ground-.083));
    sole.position.y = ground+.002;
  }
}

export function walker(scene, request, reduced, follow) {
  const toggle = document.querySelector('#motion'), label = document.querySelector('#resident');
  const contact = [-1,1].map(() => new T.Mesh(
    new T.PlaneGeometry(.78,.86).rotateX(-Math.PI/2),
    new T.ShaderMaterial({
      transparent:true, depthWrite:false, uniforms:{opacity:{value:0}},
      vertexShader:'varying vec2 p;void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 p;uniform float opacity;void main(){float d=length(p*vec2(1.9,1.23));gl_FragColor=vec4(.012,.008,.006,.19*(1.-smoothstep(.1,.5,length(p)))+opacity*(1.-smoothstep(.12,.37,d))); }',
    })));
  let visible = false, root, rig, loading, frame, previous, time = 17.2, playing = !reduced.matches;
  function render(now) {
    frame = 0;
    if (!visible || !root || document.hidden) return;
    if (playing && previous) time += Math.min(.1,(now-previous)*.001);
    previous = now;
    pose(root,rig,time,contact);
    follow(root.position,time);
    request();
    if (playing) frame = requestAnimationFrame(render);
  }
  function refresh() {
    cancelAnimationFrame(frame);
    previous = 0;
    label.hidden = !visible;
    toggle.hidden = !visible || !root;
    toggle.textContent = playing ? 'Pause motion' : 'Play motion';
    toggle.title = toggle.textContent;
    if (root) root.visible = visible;
    document.body.dataset.walker = !visible ? 'off' : root ? (playing ? 'moving' : 'paused') : 'loading';
    render(performance.now());
    request();
  }
  toggle.onclick = () => { playing = !playing; refresh(); };
  reduced.addEventListener('change', () => { playing = !reduced.matches; refresh(); });
  document.addEventListener('visibilitychange', refresh);
  return show => {
    visible = show;
    if (show && !loading) {
      label.textContent = 'Loading the ward walker…';
      loading = new GLTFLoader().loadAsync(window.RESIDENTS.walker).then(model => {
        root = model.scene;
        // The two 48-point rings in the tunic are capped separately.
        // Open the hidden discs and sew the trim to the wool before
        // draping. The colours stay split across the shared seam.
        const g = root.getObjectByName('Garment').geometry;
        const {position:p, normal:n} = g.attributes;
        const seam = [], ease = T.MathUtils.smoothstep;
        g.setIndex(Array.from(g.index.array).filter((_, k, faces) => {
          const i = faces[k-k%3], y = p.getY(i);
          return y < .54 || y > .59 || Math.abs(n.getY(i)) < .99;
        }));
        for (let i=0; i<p.count; i++) {
          const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
          if (y > .566 && y < .59 && Math.abs(n.getY(i)) < .99) {
            const j = Math.round(24/Math.PI*Math.atan2(.875*x,z));
            const pair = seam[j] ??= i;
            for (const a of [p,g.attributes.skinIndex,g.attributes.skinWeight]) a.copyAt(i,a,pair);
          }
          // Tuck the hose inside the cuff, narrow the heel and lift
          // the toe. Keep the authored sole contact and ankle weights.
          if (y > .2) continue;
          const side = Math.sign(x), heel = .108*side;
          const tip = ease(z,.06,.18), hose = y>.104 && y<.12;
          const width = hose ? .59 : y>.11 ? .86 : .8+.17*ease(z,-.04,.09);
          p.setXYZ(i, heel+(x-heel)*width-.009*side*tip,
            y+.008*tip-(y>.04 && y<.1 ? .021*ease(z,.01,.132) : 0),
            z*(hose ? .59 : y<.1 && z>0 ? 1.14 : .88));
        }
        g.computeVertexNormals();
        rig = fitResident(root, 'walker');
        root.traverse(mesh => {
          if (!mesh.isMesh) return;
          mesh.receiveShadow = true;
          if (mesh.name === 'Garment') {
            // The walker carries rest coordinates and the original surface
            // tags. Keep the wool, leather and brass in the same draw.
            const m = mesh.material;
            m.side = T.DoubleSide;
            m.metalness = 0;
            m.roughness = .94;
            m.onBeforeCompile = shader => {
              shader.vertexShader = 'attribute vec3 cutPattern;attribute float _surface;varying vec4 cut;\n' +
                shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ncut=vec4(cutPattern,_surface);');
              shader.fragmentShader = 'varying vec4 cut;\n' +
                shader.fragmentShader.replace('#include <color_fragment>', `
#include <color_fragment>
vec2 t=vec2(cut.x+cut.z*.6,cut.y)*794.;
vec2 w=sin(t)*(1.-smoothstep(vec2(.6),vec2(3.),fwidth(t)));
vec3 n=normalize(vNormal);
float edge=max(0.,1.-abs(dot(n,normalize(vViewPosition))));
float hide=float(abs(cut.w-2.)<.5),brass=float(abs(cut.w-3.)<.5);
diffuseColor.rgb*=1.+(.054*(w.x+w.y)+.21*edge*edge)*float(cut.w<1.5);
diffuseColor.rgb*=1.+hide*(.24+.57*edge);
diffuseColor.rgb+=hide*vec3(.034,.028,.02)*pow(edge,3.);
if(!gl_FrontFacing)diffuseColor.rgb*=.3;
diffuseColor.rgb*=1.+brass*(.27+2.63*pow(abs(dot(n,vec3(.2,.8,.56))),8.)+.82*edge);
`).replace('#include <roughnessmap_fragment>', `
#include <roughnessmap_fragment>
roughnessFactor-=.16*hide+.52*brass;
`);
            };
          }
        });
        root.add(...contact);
        scene.add(root);
        label.textContent = 'Imagined resident';
        refresh();
      }).catch(error => {
        console.warn('Ward walker unavailable', error);
        label.textContent = 'Resident unavailable · the castle is still interactive';
        document.body.dataset.walker = 'unavailable';
      });
    }
    refresh();
  };
}
