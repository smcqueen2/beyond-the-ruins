import { route } from "./route.js";
import { stops } from "./stories.js";

// A guide move owns the camera until arrival. Speed affects the remaining
// time only. Keep the current stop and hash until the next view is ready.
export function passages({begin,frame,end}) {
  const panel = document.querySelector("#passage");
  const skip = document.querySelector("#skipWalk");
  const progress = document.querySelector("#distance");
  const rates = [...panel.querySelectorAll("[data-speed]")];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let motion, job, previous, elapsed, speed = 1;

  function cancel() {
    if (!motion) return;
    cancelAnimationFrame(job);
    motion = null;
    panel.hidden = true;
    delete document.body.dataset.walking;
    end();
  }
  function arrive() {
    if (!motion) return;
    const {finish} = motion;
    cancel();
    finish();
    document.querySelector("#later").focus({preventScroll:true});
  }
  function speedTo(value) {
    speed = value;
    for (const b of rates) b.setAttribute("aria-pressed", String(+b.dataset.speed === speed));
  }
  function tick(now) {
    if (!motion || document.hidden) return;
    if (previous != null) elapsed += Math.min(100,Math.max(0,now-previous))*.001*speed;
    previous = now;
    const aspect = innerWidth/innerHeight;
    if (motion.aspect !== aspect) {
      motion.aspect = aspect;
      motion.shot = route(motion.from,motion.to,aspect);
    }
    if (elapsed >= motion.shot.seconds) return arrive();
    progress.value = elapsed;
    frame(motion.shot.sample(elapsed/motion.shot.seconds),now);
    job = requestAnimationFrame(tick);
  }

  for (const b of rates) b.onclick = () => speedTo(+b.dataset.speed);
  skip.onclick = arrive;
  reduced.addEventListener("change",() => { if (reduced.matches) arrive(); });
  document.addEventListener("visibilitychange",() => {
    if (!motion) return;
    cancelAnimationFrame(job);
    previous = null;
    if (!document.hidden) job = requestAnimationFrame(tick);
  });
  return {
    get active() { return !!motion; },
    cancel,
    key(event) {
      if (["Escape","ArrowLeft","ArrowRight"].includes(event.key)) { event.preventDefault(); arrive(); }
      if (["1","2","4"].includes(event.key)) speedTo(+event.key);
    },
    play(from,to,finish) {
      if (motion) return;
      const aspect = innerWidth/innerHeight;
      const shot = !reduced.matches && route(from,to,aspect);
      if (!shot) return finish();
      motion = {from,to,aspect,shot,finish};
      previous = null;
      elapsed = progress.value = 0;
      progress.max = shot.seconds;
      document.body.dataset.walking = stops[to].key;
      document.querySelector("#destination").textContent = stops[to].title;
      speedTo(speed);
      panel.hidden = false;
      skip.focus({preventScroll:true});
      begin();
      job = requestAnimationFrame(tick);
    }
  };
}
