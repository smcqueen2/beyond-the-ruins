// Only validated chapter identifiers travel from a hosted viewer back to the
// catalogue. No URL, query string, playback preference or location is saved.
const tourMemory = (() => {
  const prefix = "btr.visit.";
  const optOut = "btr.forgetTours";
  function read(id) {
    try {
      const visit = JSON.parse(localStorage.getItem(prefix + id));
      if (Number.isFinite(visit?.time) && typeof visit.stop === "string") return visit;
    } catch { /* A blocked store or invalid record must not prevent a visit. */ }
  }

  const preferences = document.querySelector("#visit-preferences");
  if (preferences) {
    const remember = preferences.querySelector("#remember-visits");
    const status = preferences.querySelector('[role="status"]');
    function syncPreference() {
      try {
        remember.checked = !localStorage.getItem(optOut);
        preferences.hidden = false;
      } catch { preferences.hidden = true; }
    }
    function clearVisits() {
      try {
        for (const key of Object.keys(localStorage)) {
          if (key.startsWith(prefix)) localStorage.removeItem(key);
        }
        syncPreference();
        status.textContent = remember.checked ? "Saved visits cleared." : "Visits cleared. Saving is off.";
      } catch { status.textContent = "This browser has blocked storage."; }
    }
    syncPreference();
    window.addEventListener("storage", syncPreference);
    window.addEventListener("pageshow", syncPreference);
    remember.addEventListener("change", () => {
      try {
        if (remember.checked) {
          localStorage.removeItem(optOut);
          status.textContent = "Saving is on.";
        } else {
          localStorage.setItem(optOut, "1");
          clearVisits();
        }
      } catch {
        syncPreference();
        status.textContent = "This browser has blocked storage.";
      }
    });
    preferences.querySelector("#clear-visits").addEventListener("click", clearVisits);
  }

  const info = document.currentScript.dataset;
  if (info.castle) {
    const keys = info.stops.split(" ");
    const id = info.castle;
    const params = new URLSearchParams(location.search);
    let exploring = ["fly", "explore", "section"].some(key => params.get(key) === "1");
    // Free exploration starts by positioning a camera at a named stop.
    // Leave an earlier bookmark intact until the visitor joins the guide.
    document.addEventListener("click", event => {
      if (event.isTrusted && event.target.closest("#guide, #resume, #tour")) {
        exploring = false;
        queueMicrotask(record);
      }
    }, true);
    let previous;
    function record() {
      const actions = document.querySelector(
        "dialog[open] #endTour:not([hidden]) :is(.tour-actions,#tour-actions), dialog#finish[open] #tour-actions"
      );
      if (actions && info.next && !actions.parentElement.querySelector(".nearby-tour")) {
        const link = document.createElement("a");
        link.className = "nearby-tour";
        link.href = info.next;
        link.textContent = "Explore nearby · " + info.name + " →";
        link.style.cssText = "display:block;padding:12px 0;text-align:center;color:inherit;font:inherit";
        actions.after(link);
      }
      const hash = location.hash.slice(1);
      const stop = !exploring && keys.includes(hash) ? hash : "";
      // Closing the final dialog leaves the same chapter selected. Only a
      // different tour stop (including a replay) should start another visit.
      const position = exploring ? "free" : hash;
      if (!actions && previous === position) return;
      previous = position;
      try {
        if (localStorage.getItem(optOut)) return;
        const last = read(id);
        if (!actions && !stop && last) return;
        localStorage.setItem(prefix + id, JSON.stringify({
          stop: actions ? "" : stop, done: !!actions, time: Date.now()
        }));
      } catch { /* The entire tour works without saved visits. */ }
    }
    // The viewers bookmark chapters with replaceState, which does not fire
    // hashchange. Observe their chapter and dialog controls, never the canvas.
    const observer = new MutationObserver(record);
    observer.observe(document.body, {subtree: true, attributes: true,
      attributeFilter: ["data-view", "data-stop", "aria-current", "open"]});
    const count = document.querySelector("#count");
    if (count) observer.observe(count, {childList: true});
    const end = document.querySelector("#endTour");
    if (end) observer.observe(end, {attributes: true, attributeFilter: ["hidden"]});
    document.addEventListener("visibilitychange", record);
    window.addEventListener("pagehide", record);
    record();
  }
  return { read };
})();
