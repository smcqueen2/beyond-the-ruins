(() => {
  const root = document.documentElement;
  const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
  const storageKey = "beyond-the-ruins-theme";
  let preference;

  try {
    const saved = localStorage.getItem(storageKey);
    if (saved === "dark" || saved === "light") preference = saved;
  } catch {
    // Theme selection remains available when storage is blocked.
  }

  const getTheme = () => preference ?? (systemTheme.matches ? "dark" : "light");
  root.dataset.theme = getTheme();

  document.addEventListener("DOMContentLoaded", () => {
    const toggle = document.querySelector(".theme-toggle");
    const label = toggle.querySelector(".theme-toggle-label");

    const applyTheme = () => {
      const theme = getTheme();
      const next = theme === "dark" ? "Light" : "Dark";
      root.dataset.theme = theme;
      label.textContent = next;
      toggle.setAttribute("aria-label", `Switch to ${next.toLowerCase()} theme`);
    };

    toggle.addEventListener("click", () => {
      preference = getTheme() === "dark" ? "light" : "dark";
      applyTheme();
      try {
        localStorage.setItem(storageKey, preference);
      } catch {
        // The selected theme still applies to the current page.
      }
    });

    systemTheme.addEventListener("change", applyTheme);
    applyTheme();
    toggle.hidden = false;
  }, { once: true });
})();
