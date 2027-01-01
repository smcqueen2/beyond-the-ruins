// Cloudflare Web Analytics, manual installation only. This is the public site
// token from the snippet, never an API key. An empty value disables collection.
(() => {
  const token = "e28bd90084174f8ea72f028917b35f04";
  const key = "btr.analytics.v1";
  const settings = document.getElementById("analytics");
  const configured = location.origin === "https://beyond-the-ruins.pages.dev" &&
    window.top === window && /^[0-9a-f]{32}$/.test(token);
  const privateSignal = navigator.globalPrivacyControl === true ||
    navigator.doNotTrack === "1" || window.doNotTrack === "1";

  function choice() {
    if (!configured || privateSignal) return "no";
    try {
      return localStorage.getItem(key);
    } catch { return "no"; }
  }

  // Never measure the settings page, even when someone changes their mind.
  if (settings) {
    const box = settings.querySelector("#allow-analytics");
    const status = settings.querySelector('[role="status"]');
    function sync() {
      box.checked = false;
      box.parentElement.hidden = true;
      if (!configured) {
        status.textContent = "Analytics are unavailable on this version of the site.";
        return;
      }
      try {
        box.checked = localStorage.getItem(key) === "yes";
        box.parentElement.hidden = privateSignal && !box.checked;
        status.textContent = privateSignal
          ? "Your browser’s privacy signal keeps analytics off."
          : box.checked ? "Analytics will be on from your next page." : "Analytics are off.";
      } catch {
        status.textContent = "Analytics are off. This browser blocks saved preferences.";
      }
    }
    box.addEventListener("change", () => {
      try {
        localStorage.setItem(key, box.checked && !privateSignal ? "yes" : "no");
        sync();
      } catch {
        sync();
        status.textContent = "Your change could not be saved. Check your browser’s storage settings.";
      }
    });
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener("pageshow", sync);
    return;
  }

  const saved = choice();
  if (saved === "yes") start();
  else if (saved === null && typeof HTMLDialogElement !== "undefined") {
    // The shared stylesheet is only needed on a first visit. If it fails,
    // leave the page usable and analytics off.
    const style = document.createElement("link");
    style.rel = "stylesheet";
    style.href = "/assets/analytics.css";
    style.onload = ask;
    document.head.append(style);
  }

  function ask() {
    if (choice() !== null) return;
    const dialog = document.createElement("dialog");
    if (!dialog.showModal) return;
    dialog.id = "analytics-dialog";
    dialog.setAttribute("aria-labelledby", "analytics-question");
    dialog.setAttribute("aria-describedby", "analytics-reason analytics-privacy");
    dialog.innerHTML = `
      <div class="analytics-brand"><img src="/assets/gate.png" width="26" height="26" alt="">Beyond the Ruins</div>
      <h2 id="analytics-question" tabindex="-1" autofocus>May we count your visit?</h2>
      <p id="analytics-reason">Cloudflare Web Analytics helps us see which castles people explore and how quickly pages load.</p>
      <p id="analytics-privacy">No tracking cookies. We never sell your data or use it for advertising.</p>
      <details>
        <summary>What information is shared?</summary>
        <p>Cloudflare receives your IP address when it handles the request. Reports include page views, referring pages, country, device and browser type, and load times. Cloudflare may combine performance statistics across sites.</p>
        <a href="/credits#analytics" target="_blank" rel="noopener noreferrer">Analytics settings (opens in a new tab)</a>
      </details>
      <div class="analytics-actions">
        <button type="button" value="yes">Allow analytics</button>
        <button type="button" value="no">No thanks</button>
      </div>
      <p class="analytics-note">You can change your choice in Analytics settings.</p>`;

    function dismiss() {
      window.removeEventListener("storage", sync);
      window.removeEventListener("pageshow", sync);
      dialog.close();
      dialog.remove();
    }
    function sync() {
      // A choice made elsewhere dismisses this prompt without measuring this tab.
      if (choice() !== null) dismiss();
    }
    function choose(value) {
      dismiss();
      try {
        localStorage.setItem(key, value);
      } catch { return; }
      if (value === "yes" && choice() === "yes") start();
    }
    for (const button of dialog.querySelectorAll("button")) {
      button.addEventListener("click", () => choose(button.value));
    }
    dialog.addEventListener("cancel", event => {
      event.preventDefault();
      choose("no");
    });
    // Don't pass the visitor's gestures to keyboard and pointer controls in a tour.
    for (const type of ["keydown", "keyup", "pointerdown", "pointerup", "click"]) {
      dialog.addEventListener(type, event => event.stopPropagation());
    }
    window.addEventListener("storage", sync);
    window.addEventListener("pageshow", sync);
    document.body.append(dialog);
    dialog.showModal();
  }

  // Removing an already executed script would leave its page-exit callbacks
  // active. Restore the original network policy on withdrawal in another tab,
  // including a page restored from the back/forward cache. Never reload a tour.
  function stopIfWithdrawn() {
    if (choice() === "yes") return;
    const policy = document.createElement("meta");
    policy.httpEquiv = "Content-Security-Policy";
    policy.content = "connect-src 'self' blob: data: https://tiles.versatiles.org";
    document.head.append(policy);
    window.removeEventListener("storage", stopIfWithdrawn);
    window.removeEventListener("pageshow", stopIfWithdrawn);
  }
  function start() {
    window.addEventListener("storage", stopIfWithdrawn);
    window.addEventListener("pageshow", stopIfWithdrawn);
    const script = document.createElement("script");
    script.type = "module";
    script.async = true;
    script.src = "https://static.cloudflareinsights.com/beacon.min.js";
    script.dataset.cfBeacon = JSON.stringify({ token, spa: false });
    document.head.append(script);
  }
})();
