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

  function allowed() {
    try {
      return configured && !privateSignal && localStorage.getItem(key) === "yes";
    } catch { return false; }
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
        if (box.checked && !privateSignal) localStorage.setItem(key, "yes");
        else localStorage.removeItem(key);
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

  if (!allowed()) return;
  // Removing an already executed script would leave its page-exit callbacks
  // active. Restore the original network policy on withdrawal in another tab,
  // including a page restored from the back/forward cache. Never reload a tour.
  function stopIfWithdrawn() {
    if (allowed()) return;
    const policy = document.createElement("meta");
    policy.httpEquiv = "Content-Security-Policy";
    policy.content = "connect-src 'self' blob: data: https://tiles.versatiles.org";
    document.head.append(policy);
    window.removeEventListener("storage", stopIfWithdrawn);
    window.removeEventListener("pageshow", stopIfWithdrawn);
  }
  window.addEventListener("storage", stopIfWithdrawn);
  window.addEventListener("pageshow", stopIfWithdrawn);
  const script = document.createElement("script");
  script.type = "module";
  script.async = true;
  script.src = "https://static.cloudflareinsights.com/beacon.min.js";
  script.dataset.cfBeacon = JSON.stringify({ token, spa: false });
  document.head.append(script);
})();
