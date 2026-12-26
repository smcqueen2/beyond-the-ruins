import { gatePoint, point, towerPoint } from './site.js';
import layout from './Layout.json';
import { Vector3 } from 'three';

const west = layout.plan.towers[1];
const [x, z] = point([716, 840]);
const stops = [
  ['overview', 'A hill above the Ogmore',
    'Follow the bends in the wall around the hilltop. Two square towers project beyond it. The stone castle took shape late in the twelfth century. Its exact completion date is uncertain.',
    gatePoint(0, 4.1, 1.2), 'Look for the gateway beside the south tower.'],
  ['gateway', 'Two arches, one entrance',
    'A round arch of pale Sutton stone frames a much flatter opening. Look for the carved panels in the space between them. We have left the passage clear because the medieval door is uncertain.',
    gatePoint(0, 3.35, 1.18), 'The carved stonework sits above the inner arch.'],
  ['ward', 'The other face of the gate',
    'Look back towards the entrance. From here the arch is plain. Imagine the impression the builders wanted to make on a visitor still outside.',
    gatePoint(0, 3.3, -1.1), 'Compare this plain arch with the entrance outside.'],
  ['west-ward', 'A doorway into the west tower',
    'The doorway opens towards the courtyard. Only the lower part of this tower survives. The higher walls and the shape of the parapet are suggestions.',
    towerPoint(west, 4.4, 4.45, 0), 'The doorway gives the tower a human scale.'],
  ['west', 'A slit in the stone',
    'Find the narrow slit above the sloping base. Inside the wall the opening spreads out like a fan. Only a thin vertical gap shows on this outer face.',
    towerPoint(west, -4.45, 5.64, 0), 'The slit opens wider on the inside.'],
  ['bluff', 'A wall on a slope',
    'The ground falls steeply away on the east. Compare the restored stone facing with the rough core that survives. The height of the lost wall here is an estimate.'],
  ['foundations', 'Several centuries in one courtyard',
    'The low walls belong to several phases. Follow the rounded corner in the south-east. It may have belonged to an earlier keep, but the remains leave that question open.',
    new Vector3(x, 1.1, z), 'Follow the curve of the south-east foundations.'],
];

export function guide({ show, walk, stage }) {
  const get = id => document.getElementById(id);
  const panel = get('tour'), button = get('guide'), listen = get('listen'), marker = get('marker');
  const previous = get('previous'), next = get('next');
  const voice = window.speechSynthesis;
  const projected = new Vector3();
  let index = -1, speech, pin;
  function silence() {
    if (!speech) return;
    speech = null;
    voice.cancel();
    listen.setAttribute('aria-pressed', 'false');
    listen.textContent = 'Listen';
  }
  listen.hidden = !voice || !window.SpeechSynthesisUtterance;
  listen.onclick = () => {
    if (speech) return silence();
    const line = new SpeechSynthesisUtterance(stops[index][1] + '. ' + stops[index][2]);
    line.lang = 'en-GB';
    speech = line;
    line.onend = line.onerror = () => { if (speech === line) silence(); };
    listen.setAttribute('aria-pressed', 'true');
    listen.textContent = 'Stop voice';
    voice.speak(line);
  };
  window.addEventListener('pagehide', silence);
  function close() {
    silence();
    panel.hidden = marker.hidden = true;
    index = -1;
    pin = null;
    button.textContent = 'Guided tour';
    button.setAttribute('aria-pressed', 'false');
  }
  function open(i, fromGate = false) {
    silence();
    index = i;
    const [view, title, story, anchor, label] = stops[i];
    panel.hidden = false;
    button.setAttribute('aria-pressed', 'true');
    button.textContent = 'End tour';
    get('count').textContent = 'Stop ' + (i + 1) + ' of ' + stops.length;
    get('story-title').textContent = title;
    get('story').textContent = story;
    previous.disabled = !i;
    next.textContent = i === stops.length - 1 ? 'Finish' : view === 'gateway' ? 'Walk in →' : 'Next →';
    get('sources').hidden = i !== stops.length - 1;
    marker.hidden = true;
    pin = null;
    const arrive = () => {
      show(view, 'tour-' + view);
      pin = anchor;
      if (pin) {
        marker.textContent = label;
        marker.hidden = false;
      }
    };
    if (fromGate) walk(arrive);
    else arrive();
  }
  button.disabled = false;
  button.onclick = () => {
    if (index === -1) open(0);
    else {
      const [view] = stops[index];
      close();
      show(view, view);
    }
  };
  previous.onclick = () => open(index - 1);
  next.onclick = () => {
    if (index === stops.length - 1) {
      close();
      show('overview', 'overview');
      button.focus({ preventScroll: true });
    } else open(index + 1, stops[index][0] === 'gateway');
  };
  return {
    close,
    route(hash) {
      const i = stops.findIndex(([view]) => 'tour-' + view === hash);
      if (i !== -1) open(i);
      return i !== -1;
    },
    hidePin() { pin = null; marker.hidden = true; },
    project(camera) {
      if (!pin) return;
      projected.copy(pin).project(camera);
      const px = (projected.x + 1) * stage.clientWidth * .5;
      const py = (1 - projected.y) * stage.clientHeight * .5;
      marker.hidden = px < 72 || px > stage.clientWidth - 72 || py < 120 ||
        py > stage.clientHeight - 50 || Math.abs(projected.z) > 1;
      marker.style.left = px + 'px';
      marker.style.top = py + 'px';
    },
  };
}
