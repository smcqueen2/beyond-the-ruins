const stages = {
  "in-progress": { label: "Reconstruction in progress" },
  researching: { label: "Researching" },
  planned: { label: "Planned" },
  ready: { label: "Ready to explore", action: "Fly through in 3D" },
};

// Keep the source unset until the banner is visible, including on a direct
// visit to #explore. Pausing retains the playhead for the return journey.
function setUpHeroVideo(video) {
  let active = false;
  const control = document.querySelector("#film-control");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const data = matchMedia("(prefers-reduced-data: reduce)");
  const connection = navigator.connection;
  let saving = Boolean(connection?.saveData);
  let requested = !(motion.matches || data.matches || saving);

  function updateControl() {
    control.textContent = requested ? "Pause film" : "Play film";
    control.toggleAttribute("data-playing", requested);
  }
  control.hidden = false;
  updateControl();
  control.addEventListener("click", () => {
    requested = !requested;
    updateControl();
    sync();
  });
  function pauseFilm() {
    requested = false;
    updateControl();
    sync();
  }
  for (const media of [motion, data]) {
    media.addEventListener?.("change", () => { if (media.matches) pauseFilm(); });
  }
  // Unrelated changes to the estimated connection speed must not override Play.
  connection?.addEventListener?.("change", () => {
    if (!saving && connection.saveData) pauseFilm();
    saving = Boolean(connection.saveData);
  });

  function sync() {
    const rect = video.getBoundingClientRect();
    if (!requested || !active || document.hidden || rect.bottom <= 0 || rect.top >= innerHeight) {
      video.pause();
      return;
    }
    if (!video.paused || video.hidden) return;
    if (!video.hasAttribute("src")) {
      const mobile = window.matchMedia("(max-width: 44rem)").matches;
      video.src = mobile ? video.dataset.mobileSrc : video.dataset.src;
    }
    video.play().catch(error => {
      // Keep explicit playback available when the browser blocks autoplay.
      if (error.name === "NotAllowedError") {
        requested = false;
        updateControl();
      } else if (error.name !== "AbortError") {
        control.hidden = video.hidden = true;
      }
    });
  }

  video.addEventListener("error", () => { control.hidden = video.hidden = true; });
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("pagehide", () => {
    active = false;
    video.pause();
  });

  // A small positive threshold distinguishes a visible sliver from a
  // zero-area intersection at the edge of the viewport.
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(sync, { threshold: 0.0001 }).observe(video);
  } else {
    window.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
  }

  // Allow fragment navigation and history restoration to position the page.
  function start() {
    active = true;
    requestAnimationFrame(sync);
  }
  window.addEventListener("pageshow", start);
  if (document.readyState === "complete") start();
}

function showStatus(container, stage) {
  container.textContent = stages[stage]?.label || "Historical record";
  container.dataset.stage = stage;
  if (stage === "in-progress") {
    const hammer = new Image(17, 17);
    hammer.src = "assets/hammer.png";
    hammer.alt = "";
    container.prepend(hammer);
  }
}

/** Only display photographs that can be credited on the detail page. */
function hasPhoto(image) {
  return Boolean(image?.path && image.alt && image.title && image.author
    && image.source && image.license?.url && image.license.label);
}

function showPhoto(container, ruin, loading = "eager") {
  const showPlaceholder = () => {
    const placeholder = document.createElement("p");
    placeholder.className = "photo-placeholder";
    if (!ruin.image && ruin.period) {
      const period = document.createElement("span");
      period.textContent = ruin.period;
      placeholder.append("Historical record", period);
    } else {
      placeholder.textContent = `Photo unavailable for ${ruin.name}`;
    }
    container.replaceChildren(placeholder);
  };

  if (!hasPhoto(ruin.image)) {
    showPlaceholder();
    return;
  }

  const photo = new Image();
  photo.alt = ruin.image.alt;
  photo.decoding = "async";
  photo.loading = loading;
  photo.addEventListener("error", showPlaceholder, { once: true });
  photo.src = ruin.image.path;
  container.replaceChildren(photo);
}

function photoCredit(photo) {
  const source = document.createElement("a");
  source.href = photo.source;
  source.textContent = photo.title;
  const license = document.createElement("a");
  license.href = photo.license.url;
  license.textContent = photo.license.label;
  const credit = document.createDocumentFragment();
  credit.append(source, ` · ${photo.author} · `, license, photo.changes
    ? ` · ${photo.changes} (shown cropped)` : " (resized and displayed cropped)");
  return credit;
}

// Match accents and punctuation variants while keeping the displayed local spelling.
function searchText(value) {
  return value.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function locationLabel(ruin) {
  if (!ruin.location) return "Location withheld or unknown";
  return ruin.approximate ? "Approximate location" : "";
}

function showCatalogue(grid) {
  const { ruins, origins = {}, featuredId } = catalogue;
  const names = new Intl.Collator("en-GB", { numeric: true });
  const params = new URLSearchParams(location.search);
  // Preserve shared links from before the Bridgend label was shortened.
  if (params.get("area") === "Bridgend area, South Wales") params.set("area", "Bridgend");
  const search = document.querySelector("#q");
  search.value = (params.get("q") || "").slice(0, search.maxLength);
  const area = document.querySelector("#area");
  const sort = document.querySelector("#sort");
  const clear = document.querySelector("#clear-filters");
  const result = document.querySelector("#filter-result");
  const template = document.querySelector("#ruin-card");
  const areas = [...new Set(ruins.map(ruin => ruin.area).filter(Boolean))].sort(names.compare);
  for (const value of areas) area.add(new Option(value, value));
  for (const control of [area, sort]) {
    const value = params.get(control.id);
    if ([...control.options].some(option => option.value === value)) control.value = value;
  }
  document.querySelector(".catalogue-filters").hidden = false;

  function createCard(ruin) {
    const card = template.content.firstElementChild.cloneNode(true);
    const link = card.querySelector(".ruin-card");
    link.href = ruin.page || `ruin.html?site=${encodeURIComponent(ruin.id)}`;
    link.querySelector("h3").textContent = ruin.name;
    if (ruin.language) link.querySelector("h3").lang = ruin.language;
    const cardArea = link.querySelector(".card-area");
    cardArea.textContent = [ruin.area, ruin.community && ruin.country, locationLabel(ruin)].filter(Boolean).join(" · ");
    cardArea.hidden = false;
    if (!ruin.community) link.querySelector(".card-action span").textContent = "Discover the castle";
    showPhoto(card.querySelector(".ruin-media"), ruin, "lazy");
    const status = card.querySelector(".status");
    if (ruin.community) {
      status.textContent = [
        ruin.type, ruin.guide && "Guide", ruin.destination ? "3D tour" : ruin.preview && "3D preview",
      ].filter(Boolean).join(" · ");
    } else if (ruin.status === "ready") {
      status.textContent = "3D tour and illustrated guide available";
    } else if (ruin.preview) {
      status.textContent = "3D preview available";
    } else if (ruin.status === "researching") {
      showStatus(status, ruin.status);
    } else {
      status.textContent = hasPhoto(ruin.image) ? "History and photograph" : "History";
    }
    if (ruin.tour) {
      status.textContent = `3D tour · About ${ruin.tour.minutes} min · Guide`;
      link.dataset.visit = ruin.id;
      labelVisit(link);
    }
    return card;
  }

  const entries = ruins.map(ruin => {
    const card = createCard(ruin);
    const featured = ruin.id === featuredId;
    if (featured) {
      const link = card.querySelector(".ruin-card");
      const label = document.createElement("span");
      label.className = "featured-label";
      label.textContent = "Featured";
      link.classList.add("featured");
      link.prepend(label);
    }
    const origin = origins[ruin.id];
    const date = document.createElement("span");
    date.textContent = (origin?.label || "Date unknown") + " · ";
    card.querySelector(".card-area").prepend(date);
    const searchable = searchText([
      ruin.name, ...(ruin.aliases || []), ruin.country, ruin.area, ruin.type, ruin.period,
    ].join(" "));
    return { ruin, card, featured, date, year: origin?.sortYear, searchable };
  });

  function orderCards() {
    const byAge = sort.value === "oldest" || sort.value === "newest";
    // Sort a copy so the map keeps its own marker order and current bounds.
    const ordered = [...entries].sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      if (byAge) {
        if (a.year == null && b.year != null) return 1;
        if (b.year == null && a.year != null) return -1;
        if (a.year !== b.year) return sort.value === "oldest" ? a.year - b.year : b.year - a.year;
      }
      const byName = names.compare(a.ruin.name, b.ruin.name);
      return sort.value === "name-desc" ? -byName : byName;
    });
    for (const entry of ordered) entry.date.hidden = !byAge;
    grid.replaceChildren(...ordered.map(entry => entry.card));
    grid.dataset.sort = sort.value;
  }

  const panel = document.querySelector("#ruin-map");
  const listButton = document.querySelector("#view-list");
  const mapButton = document.querySelector("#view-map");
  let mapping = params.get("view") === "map";
  let map;
  let pending;

  function render() {
    if (grid.dataset.sort !== sort.value) orderCards();
    const words = searchText(search.value).split(" ").filter(Boolean);
    clear.hidden = !search.value && !area.value;
    const matches = [];
    for (const { ruin, card, searchable } of entries) {
      card.hidden = (area.value && ruin.area !== area.value) || !words.every(word => searchable.includes(word));
      if (!card.hidden) matches.push(ruin);
    }
    const mapped = matches.filter(ruin => ruin.location);
    grid.hidden = mapping && mapped.length > 0;
    panel.hidden = !mapping || !mapped.length;
    sort.parentElement.hidden = !panel.hidden;
    listButton.setAttribute("aria-pressed", String(!mapping));
    mapButton.setAttribute("aria-pressed", String(mapping));
    result.textContent = `${matches.length} ${matches.length === 1 ? "site" : "sites"}`;
    if (mapping && mapped.length < matches.length) {
      result.textContent += mapped.length ? ` · ${mapped.length} mapped. Switch to List for all results.`
        : " · No public map locations. Showing the list.";
    }
    document.querySelector("#empty-results").hidden = matches.length > 0;
    if (panel.hidden) return;
    if (map) {
      map.show(mapped, clear.hidden ? "" : mapped.map(ruin => ruin.id).join(","), catalogue.overview);
    } else if (!pending) {
      pending = import("./map/catalogue.js?v=world1").then(async module => {
        map = await module.createMap(panel, ruin => createCard(ruin).firstElementChild);
        render();
      }).catch(() => {
        panel.querySelector(".map-message").textContent = "The map couldn’t load. Switch to List to see the sites.";
      });
    }
  }

  function update(showMap) {
    const switched = mapping !== showMap;
    mapping = showMap;
    const url = new URL(location.href);
    if (mapping) url.searchParams.set("view", "map");
    else url.searchParams.delete("view");
    for (const key of ["country", "type", "period"]) url.searchParams.delete(key);
    for (const control of [search, area, sort]) {
      if (control.value) url.searchParams.set(control.id, control.value);
      else url.searchParams.delete(control.id);
    }
    url.hash = "explore";
    history.replaceState(history.state, "", url);
    render();
    if (switched) {
      document.querySelector("#explore").scrollIntoView({ block: "start" });
      if (!panel.hidden) panel.querySelector(".map-frame").scrollIntoView({ block: "nearest" });
    }
  }

  render();
  listButton.addEventListener("click", () => update(false));
  mapButton.addEventListener("click", () => update(true));
  for (const control of [area, sort]) control.addEventListener("change", () => update(mapping));
  let typing;
  search.addEventListener("input", () => {
    clearTimeout(typing);
    typing = setTimeout(() => update(mapping), 220);
  });
  clear.addEventListener("click", () => {
    search.value = "";
    area.value = "";
    update(mapping);
    search.focus({ preventScroll: true });
  });
  window.addEventListener("pageshow", render);
  function refreshVisits() {
    for (const card of document.querySelectorAll("[data-visit]")) labelVisit(card);
    const recent = document.querySelector("#continue-tour");
    const last = ruins.map(ruin => ({ruin, visit: savedVisit(ruin.id)}))
      .filter(({ruin,visit}) => resumeURL(ruin,visit))
      .sort((a, b) => b.visit.time - a.visit.time)[0];
    recent.hidden = !last;
    recent.replaceChildren();
    if (last) {
      const link = document.createElement("a");
      link.href = resumeURL(last.ruin, last.visit);
      link.textContent = `Continue ${last.ruin.name} →`;
      recent.append("Last tour · ", link);
    }
  }
  refreshVisits();
  window.addEventListener("pageshow", refreshVisits);
  window.addEventListener("storage", refreshVisits);
}

function savedVisit(id) {
  if (typeof tourMemory === "undefined") return;
  const visit = tourMemory.read(id);
  if (visit?.stop && !catalogue.ruins.find(ruin => ruin.id === id)?.tour?.stops.includes(visit.stop)) return;
  return visit;
}

function labelVisit(link) {
  const visit = savedVisit(link.dataset.visit);
  const badge = link.querySelector(".visit-label") || document.createElement("span");
  if (!visit) return badge.remove();
  badge.className = "visit-label";
  badge.textContent = visit.done ? "Tour complete" : visit.stop ? "In progress" : "Visited";
  if (!badge.parentElement) link.querySelector(".ruin-media").append(badge);
}

function resumeURL(ruin, visit) {
  if (!ruin.tour) return;
  const stop = visit?.stop;
  if (!stop) return;
  const url = new URL((document.body.dataset.root || "") + ruin.destination, location.href);
  url.hash = stop;
  return url.href;
}

function enhanceDetail(ruin) {
  if (!ruin?.tour) return;
  const status = document.querySelector("#ruin-status");
  const viewer = document.querySelector("#ruin-viewer");
  const resume = document.createElement("a");
  resume.id = "resume-tour";
  resume.className = "ruin-action primary";
  resume.textContent = "Resume tour";
  viewer.before(resume);
  indicateDeparture(resume);
  function refresh() {
    const visit = savedVisit(ruin.id);
    const url = resumeURL(ruin,visit);
    status.textContent = (visit?.done ? "Tour complete" : url ? "In progress" : "Guided tour")
      + ` · About ${ruin.tour.minutes} min of narration`;
    resume.hidden = !url;
    if (url) resume.href = url;
    viewer.classList.toggle("primary", !url);
    viewer.classList.toggle("restart", !!url);
    viewer.querySelector(".viewer-label").textContent = url ? "Start from the beginning" : "Take the 3D tour";
  }
  refresh();
  window.addEventListener("pageshow", refresh);
  window.addEventListener("storage", refresh);
  const next = catalogue.ruins.find(item => item.id === ruin.tour.nearby);
  if (next) {
    const link = document.createElement("a");
    link.href = (document.body.dataset.root || "") + next.page;
    link.textContent = next.name + " →";
    const suggestion = document.createElement("p");
    suggestion.className = "next-castle";
    suggestion.append("Explore nearby · ", link);
    document.querySelector("#ruin-detail").after(suggestion);
  }
}

function showConfidence(ruin) {
  const legend = document.querySelector("#confidence-legend");
  for (const [level, { label, description }] of Object.entries(confidenceLevels)) {
    const entry = document.createElement("div");
    const term = document.createElement("dt");
    term.className = "confidence-level";
    term.dataset.level = level;
    term.textContent = label;
    const definition = document.createElement("dd");
    definition.textContent = description;
    entry.append(term, definition);
    legend.append(entry);
  }

  const notes = document.querySelector("#confidence-notes");
  const template = document.querySelector("#confidence-note");
  for (const { feature, level, basis, sources } of ruin.confidence) {
    const note = template.content.firstElementChild.cloneNode(true);
    note.querySelector(".confidence-feature").textContent = feature;
    const badge = note.querySelector(".confidence-level");
    badge.dataset.level = level;
    badge.textContent = confidenceLevels[level].label;
    note.querySelector(".confidence-basis p").textContent = basis;
    const sourceList = note.querySelector(".confidence-sources");
    sourceList.hidden = sources.length === 0;
    for (const source of sources) {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = source.url;
      link.textContent = source.label;
      item.append(link);
      sourceList.append(item);
    }
    notes.append(note);
  }
  document.querySelector("#historical-confidence").hidden = false;
}

// Give the visitor feedback during the gap before the new page can paint.
// Leave modified clicks, keyboard shortcuts and the browser's Back cache alone.
function indicateDeparture(link) {
  const label = link.querySelector("span") || link;
  const original = label.textContent;
  let timer;
  function reset() {
    clearTimeout(timer);
    window.removeEventListener("pageshow", reset);
    label.textContent = original;
    link.removeAttribute("aria-busy");
  }
  link.addEventListener("click", event => {
    if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    label.textContent = "Opening 3D view…";
    link.setAttribute("aria-busy", "true");
    clearTimeout(timer);
    timer = setTimeout(reset, 15000);
    window.addEventListener("pageshow", reset, { once: true });
  });
}

function showBackground(ruin) {
  const significance = document.querySelector("#ruin-significance");
  if (ruin.significance) {
    significance.textContent = ruin.significance;
    significance.hidden = false;
  }
  const facts = document.querySelector(".site-facts");
  for (const [label, value] of [
    ["Also known as", ruin.aliases?.join(", ")],
    ["Building", ruin.type], ["Period", ruin.period], ["Phases", ruin.phases?.join(" · ")], ["Use", ruin.purpose],
    ["Condition", ruin.condition], ["Map", locationLabel(ruin)],
    ["Contributors", ruin.contributors?.join(", ")],
  ]) {
    if (!value) continue;
    const term = document.createElement("dt");
    term.textContent = label;
    const description = document.createElement("dd");
    description.textContent = value;
    facts.append(term, description);
  }
  facts.hidden = !facts.childElementCount;
}

function showResearch(ruin) {
  const repo = "https://github.com/smcqueen2/beyond-the-ruins";
  const issue = new URL(repo + "/issues/new");
  issue.searchParams.set("template", "correction.yml");
  issue.searchParams.set("title", "[Correction] " + ruin.name);
  issue.searchParams.set("site", ruin.name + " (" + ruin.id + ")");
  document.querySelector("#suggest-correction").href = issue.href;
  const research = ruin.community ? `sites/${ruin.id}` : `castles/${ruin.id}/evidence`;
  document.querySelector("#site-research").href = repo + "/tree/main/" + research;
  document.querySelector("#improve").hidden = false;
}

function showDetail(detail) {
  const params = new URLSearchParams(window.location.search);
  const id = params.get("site") || params.get("castle");
  const ruin = catalogue.ruins.find(entry => entry.id === id);

  if (!ruin) {
    document.querySelector("#missing-ruin").hidden = false;
    return;
  }

  document.title = `${ruin.name} | Beyond the Ruins`;
  if (ruin.page) {
    const canonical = document.createElement("link");
    canonical.rel = "canonical";
    canonical.href = "https://beyond-the-ruins.pages.dev/" + ruin.page;
    document.head.append(canonical);
  }
  document.querySelector("#ruin-name").textContent = ruin.name;
  document.querySelector("#ruin-area").textContent = ruin.community
    ? [ruin.area, ruin.country].filter(Boolean).join(" · ") : ruin.area;
  document.querySelector("#ruin-summary").textContent = ruin.summary;
  document.querySelector("#crossing").hidden = id !== "ogmore";
  const visit = document.querySelector("#ruin-visit");
  visit.hidden = !ruin.visit;
  if (ruin.visit) visit.href = ruin.visit;
  const viewer = document.querySelector("#ruin-viewer");
  const guidedModel = ruin.community && ruin.guide && ruin.preview;
  if (guidedModel || (ruin.destination && (ruin.community || ruin.status === "ready"))) {
    viewer.href = guidedModel ? ruin.preview : ruin.destination;
    viewer.querySelector(".viewer-label").textContent = guidedModel
      ? (ruin.destination ? "Take the 3D tour" : "Preview the 3D tour") : ruin.viewerAction ||
      (ruin.community ? "Explore in 3D" : stages[ruin.status].action);
    viewer.hidden = false;
    indicateDeparture(viewer);
  }
  if (ruin.guide || (!ruin.community && ruin.status === "ready")) {
    const guide = document.querySelector("#ruin-guide");
    guide.href = ruin.guide || new URL("Guide.html", viewer.href);
    guide.append(ruin.community ? "Read the guide" : "Illustrated guide");
    guide.hidden = false;
  }
  if (guidedModel) {
    const preview = document.querySelector("#ruin-preview");
    preview.href = ruin.preview + "?explore=1";
    preview.querySelector("span").textContent = "Explore freely";
    preview.hidden = false;
    indicateDeparture(preview);
  } else if (ruin.community && ruin.preview && ruin.preview !== ruin.destination) {
    const preview = document.querySelector("#ruin-preview");
    preview.href = ruin.preview;
    preview.hidden = false;
    indicateDeparture(preview);
  } else if (!ruin.community && ruin.preview) {
    const preview = document.querySelector("#ruin-preview");
    if (ruin.status !== "ready") {
      const tour = viewer.cloneNode(true);
      const route = ruin.preview.endsWith("/Explore.html") ? "?tour=1" : "#entrance";
      tour.href = ruin.preview + route;
      tour.id = "guided-preview";
      tour.querySelector(".viewer-label").textContent = "Take the 3D tour";
      tour.hidden = false;
      viewer.after(tour);
      indicateDeparture(tour);
    }
    preview.querySelector("span").textContent = "Explore freely";
    preview.href = ruin.preview + (ruin.preview.endsWith("/Explore.html") ? "?explore=1" : "#overview");
    preview.hidden = false;
    indicateDeparture(preview);
  }

  detail.querySelector(".ruin-action:not([hidden])")?.classList.add("primary");

  showStatus(document.querySelector("#ruin-status"), ruin.status);
  showPhoto(document.querySelector("#ruin-photo"), ruin);
  if (hasPhoto(ruin.image)) {
    const credit = document.querySelector("#ruin-credit");
    credit.append(photoCredit(ruin.image));
    credit.hidden = false;
  }
  if (!ruin.community && (ruin.status === "ready" || ruin.preview)) {
    document.querySelector("#credits").hidden = false;
    document.querySelector("#three-license").href = new URL("THREE-LICENSE.txt", document.querySelector(ruin.preview ? "#ruin-preview" : "#ruin-viewer").href);
    document.querySelector("#ogmore-data").hidden = id !== "ogmore";
  }
  showConfidence(ruin);
  showBackground(ruin);
  if (ruin.community) {
    if (ruin.language) {
      for (const element of document.querySelectorAll("#ruin-name, #ruin-summary, #ruin-significance, .site-facts dd, #confidence-notes .confidence-feature, .confidence-basis")) {
        element.lang = ruin.language;
      }
    }
    if (!hasPhoto(ruin.image)) {
      detail.querySelector("figure").hidden = true;
      detail.classList.add("text-only");
    }
  }
  detail.hidden = false;
  showResearch(ruin);
  enhanceDetail(ruin);
  if (["#historical-confidence", "#credits"].includes(location.hash)) document.querySelector(location.hash).scrollIntoView();
}

const heroVideo = document.querySelector("#hero-video");
if (heroVideo) {
  setUpHeroVideo(heroVideo);
  const tour = document.querySelector("#hero-tour");
  if (tour) indicateDeparture(tour);
}

const grid = document.querySelector("#ruin-grid");
if (grid) showCatalogue(grid);

const detail = document.querySelector("#ruin-detail");
if (detail && document.body.dataset.site) {
  for (const link of detail.querySelectorAll("#ruin-viewer:not([hidden]), #ruin-preview:not([hidden])")) {
    indicateDeparture(link);
  }
  enhanceDetail(catalogue.ruins.find(item => item.id === document.body.dataset.site));
} else if (detail) showDetail(detail);
