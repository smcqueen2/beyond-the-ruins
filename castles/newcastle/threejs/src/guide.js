import { gatePoint, point, towerPoint } from './site.js';
import layout from './Layout.json';
import { Vector3 } from 'three';
import { chapters } from './chapters.mjs';
import { chapterNarrator } from '../../../../scripts/narration/chapters.js';
import { tourActions } from '../../../../scripts/tour-actions.js';

const west = layout.plan.towers[1];
const [x, z] = point([716, 840]);
const [eastX, eastZ] = point([919, 755]);
const pins = {
  overview: [gatePoint(0, 4.1, 1.2), 'South gate beside the tower'],
  gateway: [gatePoint(0, 3.35, 1.18), 'Carved panels'],
  ward: [gatePoint(0, 3.3, -1.1), 'Plain courtyard arch'],
  'west-ward': [towerPoint(west, 4.4, 4.45, 0), 'Courtyard entrance'],
  west: [towerPoint(west, -4.45, 5.64, 0), 'West slit'],
  bluff: [new Vector3(eastX, .5, eastZ), 'East curtain'],
  foundations: [new Vector3(x, 1.1, z), 'Rounded foundations'],
};
const [intro, ...stops] = chapters;
function inline(part) {
  if (typeof part === 'string') return part;
  const link = document.createElement('a');
  link.href = part.href;
  link.textContent = part.text;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.title = 'Open source in a new tab';
  return link;
}
function paragraph(parts) {
  const p = document.createElement('p');
  p.append(...parts.map(inline));
  return p;
}

export function guide({ show, transition, stage, comparison }) {
  const get = id => document.getElementById(id);
  const panel = get('tour'), button = get('guide'), listen = get('listen'), marker = get('marker');
  const previous = get('previous'), next = get('next'), finish = get('finish');
  const projected = new Vector3();
  let index = -1, pin;
  const opening = get('opening'), expand = get('expand'), reader = get('reader');
  const { stop: silence } = chapterNarrator({
    buttons: [listen],
    chapter: () => index < 0 ? intro : stops[index],
    short: () => !reader.classList.contains('expanded'),
  });
  const bars = stops.map(() => get('bars').appendChild(document.createElement('i')));
  function reading(expanded) {
    reader.classList.toggle('expanded',expanded);
    expand.setAttribute('aria-expanded',String(expanded));
    expand.querySelector('span').textContent=expanded?'Collapse':'Expand';
    get('chapter').scrollTop=0;
  }
  expand.onclick=()=>reading(!reader.classList.contains('expanded'));
  marker.onclick=()=>{
    reading(true);
    get('chapter').focus({preventScroll:true});
    get('chapter').scrollTop=get('chapter').scrollHeight;
  };
  function select(i) {
    finish.close();
    index = i;
    get('count').textContent=i<0?'Introduction':
      'Stop '+String(i+1).padStart(2,'0')+' / '+String(stops.length).padStart(2,'0');
    bars.forEach((bar,j)=>bar.classList.toggle('current',i===j));
    reading(false);
    comparison.hide();
  }
  const book = get('book');
  book.hidden = location.protocol === 'file:';
  function evidence(chapter) {
    book.href = 'Guide.html#' + chapter.key;
    get('stop-evidence').open = false;
    get('interpretation').replaceChildren(...chapter.paragraphs.at(-2).map(inline));
    get('model-note').hidden = !chapter.evidence;
    get('model-note').textContent = chapter.evidence ?? '';
    get('references').replaceChildren(...chapter.sources.map(([name, href]) => inline({ text: name + ' ↗', href })));
  }
  opening.querySelector('h2').textContent = intro.title;
  opening.querySelector('.lead').replaceChildren(...intro.paragraphs[0].map(inline));
  get('welcome').replaceChildren(...intro.paragraphs[1].map(inline));
  get('survival').replaceChildren(...intro.paragraphs.slice(2).map(paragraph));
  for (const [n, chapter] of chapters.entries()) {
    const item = document.createElement('button');
    item.textContent = !n ? 'Introduction' : String(n).padStart(2, '0') + '   ' + chapter.title;
    item.onclick = () => {
      get('stops').close();
      if (!n) return get('replay').click();
      open(n - 1);
    };
    get('chapters').append(item);
  }
  function close() {
    silence();
    panel.hidden = marker.hidden = true;
    select(-1);
    evidence(intro);
    pin = null;
    button.title = 'Guided tour';
    button.setAttribute('aria-pressed', String(!opening.hidden));
  }
  function open(i) {
    silence();
    opening.hidden = true;
    const chapter = stops[i], view = chapter.key;
    panel.hidden = false;
    button.setAttribute('aria-pressed', 'true');
    button.title = 'Leave the guide and orbit this view';
    select(i);
    const parts = chapter.paragraphs;
    get('story-title').textContent = chapter.title;
    get('compare-note').hidden = !chapter.comparison;
    get('compare-today').textContent = chapter.comparison?.today ?? '';
    get('compare-castle').textContent = chapter.comparison?.castle ?? '';
    get('model-reading').hidden = !chapter.evidence;
    get('model-reading').textContent = chapter.evidence ?? '';
    get('lead').replaceChildren(...parts[0].map(inline));
    get('story').replaceChildren(...parts.slice(1, -2).map(paragraph));
    get('confidence').replaceChildren(...parts.at(-2).map(inline));
    get('field-note').replaceChildren(...parts.at(-1).map(inline));
    evidence(chapter);
    next.textContent = i === stops.length - 1 ? 'Finish' : 'Next stop';
    next.setAttribute('aria-haspopup', i === stops.length - 1 ? 'dialog' : 'false');
    get('sources').hidden = i !== stops.length - 1;
    show(view, 'tour-' + view, i === 0);
    const [anchor, label] = pins[view];
    pin = anchor;
    marker.setAttribute('aria-label', label);
    marker.hidden = false;
  }
  function travel(i) {
    silence();
    reading(false);
    comparison.hide();
    pin = null;
    marker.hidden = true;
    transition({
      from: stops[index]?.key ?? 'entrance', to: stops[i].key, title: stops[i].title, guided: true,
    }, () => {
      open(i);
      next.focus({ preventScroll: true });
    });
  }
  button.disabled = false;
  button.onclick = () => {
    if (!opening.hidden) return get('step').click();
    if (index === -1) open(0);
    else {
      const view = stops[index].key;
      close();
      show(view, view);
    }
  };
  previous.onclick = () => index === 0 ? get('replay').click() : travel(index - 1);
  finish.append(tourActions({
    explore: () => get('fly').click(),
    replay: () => get('replay').click()
  }));
  next.onclick = () => {
    if (index === stops.length - 1) {
      close();
      show('overview', 'overview');
      button.focus({ preventScroll: true });
      finish.showModal();
    } else travel(index + 1);
  };
  return {
    silence,
    close, begin: () => travel(0),
    route(hash) {
      const i = stops.findIndex(({key}) => 'tour-' + key === hash);
      if (i !== -1) open(i);
      return i !== -1;
    },
    hidePin() { pin = null; marker.hidden = true; },
    project(camera) {
      if (!pin) return;
      // A marker belongs to the original layer of its stop. Restore it if
      // the visitor returns to that layer without orbiting the camera.
      if (document.body.dataset.era !== (stops[index].key === 'foundations' ? 'ruin' : 'castle')) {
        marker.hidden = true;
        return;
      }
      projected.copy(pin).project(camera);
      const px = (projected.x + 1) * stage.clientWidth * .5;
      const py = (1 - projected.y) * stage.clientHeight * .5;
      marker.hidden = px < 72 || px > stage.clientWidth - 72 || py < 120 ||
        py > stage.clientHeight - 50 || Math.abs(projected.z) > 1;
      marker.style.left = px + 'px';
      marker.style.top = (py - 22) + 'px';
    },
  };
}
