import { gatePoint, point, towerPoint } from './site.js';
import layout from './Layout.json';
import { Vector3 } from 'three';

const west = layout.plan.towers[1];
const [x, z] = point([716, 840]);
const [eastX, eastZ] = point([919, 755]);
const schedule = ['Cadw · GM063', 'https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=4354'];
const listing = ['Cadw · listing 11313', 'https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=11313'];
const survey = ['West tower plan · drawing g', 'https://medievalheritage.eu/en/main-page/heritage/wales/bridgend-newcastle-castle/'];
const stops = [
  ['overview', 'Watching the Ogmore crossing',
    'From this bluff the castle guarded a crossing of the River Ogmore. Trace the hilltop wall. Short straight stretches turn around the summit, with two square towers pushing out beyond them.',
    gatePoint(0, 4.1, 1.2), 'South gate beside the tower',
    'A castle was recorded by 1106. Its exact site is uncertain. Cadw suggests the stone rebuilding began in the 1180s, when Henry II held Newcastle.', schedule],
  ['gateway', 'Two arches, one entrance',
    'Follow the pale Sutton stone up the shafts and round the arch. A second, flatter arch spans the doorway. Small carved panels run across its head and down both sides.',
    gatePoint(0, 3.35, 1.18), 'Carved panels',
    'The outer and inner arches survive. Cadw dates the gateway to about 1175–80. The approach slope is our interpretation. The steps at the site today are modern.', listing, schedule],
  ['ward', 'The other face of the gate',
    'Look back across the courtyard. The panels have vanished. Anyone approaching Newcastle saw the carving, while those already inside saw a plain arch. Beside it stands the south tower.',
    gatePoint(0, 3.3, -1.1), 'Plain courtyard arch',
    'Parts of the south tower still rise three storeys. Its Tudor windows and fireplaces belong to a later conversion. We leave them out of this medieval view.', schedule],
  ['west-ward', 'A doorway into the west tower',
    'See how the foot of the west tower spreads out on either side of the doorway. From this courtyard you could step straight into a chamber about five metres across.',
    towerPoint(west, 4.4, 4.45, 0), 'Courtyard entrance',
    'Only the ground floor survives. We estimated the room size from the published plan. Switch to the ruins to see how little of the doorway remains.', survey, schedule],
  ['west', 'A slit in the stone',
    'Outside, a single slit pierces the west wall. Imagine looking out through it. The sides flare towards you, giving you room to move behind a very narrow opening.',
    towerPoint(west, -4.45, 5.64, 0), 'West slit',
    'The plan shows the widening opening. Here the model spans about 24 cm outside and 1.23 m inside. Its sill and head heights are estimates.', survey],
  ['bluff', 'Where the facing fell away',
    'Here the builders could run one long wall along the steep eastern slope. Switch to the ruins and watch the smooth outer courses disappear. The rough stone core shows where the facing has been lost.',
    new Vector3(eastX, .5, eastZ), 'East curtain',
    'Cadw records the loss of the facing along this entire wall. The sloping base follows the hill. Its restored surface and the height of the parapet are interpretations.', schedule],
  ['foundations', 'Several centuries in one courtyard',
    'Follow the rounded corner in the south-east. Could this have been an early keep? The smaller building further north along the same wall may be later still, from the early thirteenth century.',
    new Vector3(x, 1.1, z), 'Rounded foundations',
    'The schedule suggests a possible keep here. The listing places keep remains to the west. We show the recorded outlines and leave the question open.', schedule, listing],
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
    const [view, title, story, anchor, label, evidence, ...references] = stops[i];
    panel.hidden = false;
    button.setAttribute('aria-pressed', 'true');
    button.textContent = 'End tour';
    get('count').textContent = 'Stop ' + (i + 1) + ' of ' + stops.length;
    get('story-title').textContent = title;
    get('story').textContent = story;
    get('stop-evidence').open = false;
    get('interpretation').textContent = evidence;
    get('references').replaceChildren(...references.map(([name, url]) => {
      const link = document.createElement('a');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener';
      link.textContent = name + ' ↗';
      return link;
    }));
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
