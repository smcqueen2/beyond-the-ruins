import { route } from './routes.js';
import { applyLens } from './panel.js';

export function passage({ stage, camera, controls, reducedMotion, render, changeEra }) {
  const bar = document.getElementById('passage');
  const skip = document.getElementById('skipWalk');
  const meter = document.getElementById('distance');
  const buttons = [...bar.querySelectorAll('[data-speed]')];
  const remaining = document.getElementById('remaining');
  let shot, finish, path, previous, job, elapsed, speed = 1;

  function setSpeed(rate) {
    speed = rate;
    for (const b of buttons) b.setAttribute('aria-pressed', String(+b.dataset.speed === speed));
    if (shot) remaining.textContent = Math.ceil((shot.seconds - elapsed) / speed) + 's';
  }
  for (const b of buttons) b.onclick = () => setSpeed(+b.dataset.speed);

  function cancel() {
    if (!shot) return;
    cancelAnimationFrame(job);
    shot = finish = path = previous = null;
    bar.hidden = true;
    delete document.body.dataset.travelling;
    controls.enabled = true;
  }
  function arrive() {
    if (!shot) return;
    const done = finish;
    cancel();
    done();
  }
  skip.onclick = arrive;
  function tick(now) {
    if (!shot || document.hidden) return;
    if (previous != null) elapsed += Math.min(100, Math.max(0, now - previous)) * .001 * speed;
    previous = now;
    if (elapsed >= shot.seconds) return arrive();
    const view = shot.sample(elapsed);
    camera.position.copy(view.position);
    controls.target.copy(view.target);
    camera.lookAt(view.target);
    applyLens(camera, stage, view);
    meter.value = elapsed;
    const left = Math.ceil((shot.seconds - elapsed) / speed) + 's';
    if (remaining.textContent !== left) remaining.textContent = left;
    changeEra(path, elapsed, shot.seconds);
    render();
    job = requestAnimationFrame(tick);
  }
  function resize() {
    if (path) shot = route(path.from, path.to, stage.clientWidth, stage.clientHeight, path.guided);
  }
  document.addEventListener('visibilitychange', () => {
    if (!shot) return;
    previous = null;
    cancelAnimationFrame(job);
    if (!document.hidden) job = requestAnimationFrame(tick);
  });
  reducedMotion.addEventListener('change', () => { if (reducedMotion.matches) arrive(); });
  window.addEventListener('keydown', event => {
    if (!shot || event.ctrlKey || event.altKey || event.metaKey) return;
    event.stopImmediatePropagation();
    if (event.repeat) return;
    if (['Escape', 'ArrowRight', 'ArrowLeft'].includes(event.key)) {
      event.preventDefault();
      arrive();
    } else if (['1', '2', '4'].includes(event.key)) setSpeed(+event.key);
  }, true);

  return {
    cancel, resize,
    get active() { return !!shot; },
    play(move, done) {
      cancel();
      if (reducedMotion.matches) return done();
      path = move;
      resize();
      if (!shot) { path = null; return done(); }
      controls.enabled = false;
      finish = done;
      elapsed = 0;
      meter.max = shot.seconds;
      meter.value = 0;
      setSpeed(speed);
      document.body.classList.remove('quiet');
      document.body.dataset.travelling = move.to;
      document.getElementById('destination').textContent = move.title;
      bar.hidden = false;
      skip.focus({ preventScroll: true });
      job = requestAnimationFrame(tick);
    },
  };
}
