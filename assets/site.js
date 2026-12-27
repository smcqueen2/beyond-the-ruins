const stages = {
  "in-progress": { label: "Reconstruction in progress" },
  researching: { label: "Researching" },
  planned: { label: "Planned" },
  ready: { label: "Ready to explore", action: "Fly through in 3D" },
};

/**
 * Load the decorative film only when visible, respecting explicit playback choices.
 * @param {HTMLVideoElement} video Muted, inline video with data-src and a poster.
 * @param {HTMLButtonElement} button Existing play/pause control.
 */
function setUpHeroVideo(video, button) {
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let wantsPlayback = !motion.matches && !navigator.connection?.saveData;
  let visible = false;
  let timer;

  // Match the edit in tools/homepage.mjs. Keep one stable destination for
  // keyboard and pointer users even as the name beside the controls changes.
  const credits = button.parentElement.querySelector("a");
  credits.href = "about.html#film";
  const updateCaption = () => {
    const t = video.hidden ? 0 : video.currentTime;
    const place = t < 16.5 || t >= 31.5 ? "Ogmore" :
      t < 22.5 ? "Harlech" : t < 26.5 ? "Raglan" : "Criccieth";
    const label = place + " Castle · film credits";
    if (credits.textContent !== label) credits.textContent = label;
  };
  updateCaption();
  video.addEventListener("timeupdate", updateCaption);
  video.addEventListener("emptied", updateCaption);

  const updateButton = () => {
    button.textContent = video.paused ? "Play video" : "Pause video";
  };

  const play = () => {
    if (!visible || document.hidden || !wantsPlayback || video.hidden) return;
    // An observer entry can predate the browser restoring a deep link.
    const rect = video.getBoundingClientRect();
    if (rect.bottom <= 0 || rect.top >= innerHeight) return;
    if (!video.hasAttribute("src")) {
      const mobile = window.matchMedia("(max-width: 44rem)").matches;
      video.src = mobile ? video.dataset.mobileSrc : video.dataset.src;
    }
    video.play().catch(updateButton);
  };

  const stop = () => {
    window.clearTimeout(timer);
    video.pause();
    // Pausing alone can leave the browser filling its buffer off screen.
    // Retain a completed loop, but release an incomplete one.
    const { buffered, duration } = video;
    const complete = buffered.length === 1 && buffered.start(0) < 0.1
      && buffered.end(0) >= duration - 0.1;
    if (!complete && video.hasAttribute("src")) {
      video.removeAttribute("src");
      video.load();
    }
    updateButton();
  };

  const sync = () => {
    window.clearTimeout(timer);
    if (!visible || document.hidden || !wantsPlayback) {
      stop();
    } else if (video.paused) {
      // Avoid starting a download during a quick scroll past the hero.
      timer = window.setTimeout(play, 300);
    }
  };

  video.addEventListener("play", updateButton);
  video.addEventListener("pause", updateButton);
  video.addEventListener("error", () => {
    if (!video.hasAttribute("src")) return;
    video.hidden = true;
    updateCaption();
    button.hidden = true;
  });

  button.addEventListener("click", () => {
    wantsPlayback = video.paused;
    if (!wantsPlayback) {
      video.pause();
      return;
    }
    if (!visible) video.scrollIntoView({ block: "center", behavior: "instant" });
    const bounds = video.getBoundingClientRect();
    visible = bounds.bottom > 0 && bounds.top < window.innerHeight;
    play();
  });

  motion.addEventListener("change", () => {
    if (motion.matches) {
      wantsPlayback = false;
      stop();
    }
  });
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("pagehide", stop);
  button.hidden = false;

  // Browsers without the observer retain the manual play button.
  if (!("IntersectionObserver" in window)) return;
  const observer = new IntersectionObserver((entries) => {
    const latest = entries[entries.length - 1];
    visible = latest.isIntersecting && latest.intersectionRatio >= 0.25;
    sync();
  }, { threshold: 0.25 });

  // Wait for the browser to position deep links and restore history scroll.
  const observe = () => {
    visible = false;
    observer.disconnect();
    observer.observe(video);
  };
  window.addEventListener("pageshow", observe);
  if (document.readyState === "complete") observe();
}

function showStatus(container, stage) {
  container.textContent = stages[stage].label;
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
    placeholder.textContent = `Photo unavailable for ${ruin.name}`;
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
  credit.append(source, ` · ${photo.author} · `, license, " (resized and displayed cropped)");
  return credit;
}

function showCatalogue(grid) {
  // Keep the editorial order within each group, including when filtering by area.
  const priority = ruin => {
    if (ruin.id === "ogmore") return -1;
    if (ruin.status === "ready") return 0;
    return ruin.preview ? 1 : 2;
  };
  const ruins = [...catalogue.ruins].sort((a, b) => priority(a) - priority(b));
  const areas = [...new Set(ruins.map(ruin => ruin.area))]
    .sort((a, b) => a.localeCompare(b, "en-GB"));
  const areaLabel = document.querySelector("#collection-area");
  const filter = document.querySelector("#area");
  const result = document.querySelector("#filter-result");
  const template = document.querySelector("#ruin-card");


  if (areas.length === 1) {
    areaLabel.textContent = areas[0];
    areaLabel.hidden = false;
  }

  if (areas.length > 1) {
    for (const area of areas) {
      filter.add(new Option(area, area));
    }
    document.querySelector("#area-filter").hidden = false;
  }

  function createCard(ruin) {
    const card = template.content.firstElementChild.cloneNode(true);
    const link = card.querySelector(".ruin-card");
    link.href = `ruin.html?castle=${encodeURIComponent(ruin.id)}`;
    link.setAttribute("aria-label", ruin.name);
    link.querySelector("h3").textContent = ruin.name;
    if (areas.length > 1) {
      const cardArea = card.querySelector(".card-area");
      cardArea.textContent = ruin.area;
      cardArea.hidden = false;
    }

    showPhoto(card.querySelector(".ruin-media"), ruin, "lazy");
    const status = card.querySelector(".status");
    if (ruin.status === "ready") {
      status.textContent = "3D tour and illustrated guide available";
    } else if (ruin.preview) {
      status.textContent = "3D preview available";
    } else if (ruin.status === "researching") {
      showStatus(status, ruin.status);
    } else {
      status.textContent = hasPhoto(ruin.image) ? "History and photograph" : "History";
    }
    return card;
  }

  const cards = ruins.map(createCard);
  grid.replaceChildren(...cards);
  const panel = document.querySelector("#ruin-map");
  const listButton = document.querySelector("#view-list");
  const mapButton = document.querySelector("#view-map");
  const params = new URLSearchParams(location.search);
  // Preserve shared links from before the Bridgend label was shortened.
  const requestedArea = params.get("area");
  const area = requestedArea === "Bridgend area, South Wales" ? "Bridgend" : requestedArea;
  if (areas.includes(area)) filter.value = area;
  let mapping = params.get("view") === "map";
  let map;
  let pending;

  function render() {
    const matches = ruins.filter((ruin, i) => {
      cards[i].hidden = Boolean(filter.value && filter.value !== ruin.area);
      return !cards[i].hidden;
    });
    grid.hidden = mapping;
    panel.hidden = !mapping;
    listButton.setAttribute("aria-pressed", String(!mapping));
    mapButton.setAttribute("aria-pressed", String(mapping));
    result.textContent = `${matches.length} ${matches.length === 1 ? "ruin" : "ruins"} shown in ${mapping ? "map" : "list"} view`;
    if (!mapping) return;
    if (map) {
      map.show(matches, filter.value, catalogue.overview);
    } else if (!pending) {
      pending = import("./map/catalogue.js").then(async module => {
        map = await module.createMap(panel, ruin => createCard(ruin).firstElementChild);
        render();
      }).catch(() => {
        panel.querySelector(".map-message").textContent = "The map couldn’t load. Switch to List to see the ruins.";
      });
    }
  }

  function update(showMap) {
    const switched = mapping !== showMap;
    mapping = showMap;
    const url = new URL(location.href);
    if (mapping) url.searchParams.set("view", "map");
    else url.searchParams.delete("view");
    if (filter.value) url.searchParams.set("area", filter.value);
    else url.searchParams.delete("area");
    url.hash = "explore";
    history.replaceState(history.state, "", url);
    render();
    if (switched) {
      document.querySelector("#explore").scrollIntoView({ block: "start" });
      if (mapping) panel.querySelector(".map-frame").scrollIntoView({ block: "nearest" });
    }
  }

  render();
  listButton.addEventListener("click", () => update(false));
  mapButton.addEventListener("click", () => update(true));
  filter.addEventListener("change", () => update(mapping));
  window.addEventListener("pageshow", render);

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

function showDetail(detail) {
  const id = new URLSearchParams(window.location.search).get("castle");
  const ruin = catalogue.ruins.find(entry => entry.id === id);

  if (!ruin) {
    document.querySelector("#missing-ruin").hidden = false;
    return;
  }

  document.title = `${ruin.name} | Beyond the Ruins`;
  document.querySelector("#ruin-name").textContent = ruin.name;
  document.querySelector("#ruin-area").textContent = ruin.area;
  document.querySelector("#ruin-summary").textContent = ruin.summary;
  document.querySelector("#crossing").hidden = id !== "ogmore";
  const visit = document.querySelector("#ruin-visit");
  visit.hidden = !ruin.visit;
  if (ruin.visit) visit.href = ruin.visit;
  if (ruin.status === "ready") {
    const viewer = document.querySelector("#ruin-viewer");
    viewer.href = ruin.destination;
    viewer.querySelector(".viewer-label").textContent = ruin.viewerAction || stages[ruin.status].action;
    viewer.hidden = false;
    indicateDeparture(viewer);
    const guide = document.createElement("a");
    guide.href = new URL("Guide.html", viewer.href);
    guide.className = "button";
    guide.textContent = "Read the illustrated guide";
    viewer.before(guide);
  }
  if (ruin.preview) {
    const preview = document.querySelector("#ruin-preview");
    if (ruin.status !== "ready") {
      const tour = document.createElement("a");
      const route = ruin.preview.endsWith("/Explore.html") ? "?tour=1" : "#entrance";
      tour.href = ruin.preview + route;
      tour.className = "button";
      tour.id = "guided-preview";
      tour.innerHTML = '<span>Take the 3D tour</span> <span aria-hidden="true">→</span>';
      preview.before(tour);
      indicateDeparture(tour);
    }
    preview.classList.remove("button");
    preview.querySelector("span").textContent = "Explore freely";
    preview.href = ruin.preview + (ruin.preview.endsWith("/Explore.html") ? "?explore=1" : "#overview");
    preview.hidden = false;
    indicateDeparture(preview);
  }

  showStatus(document.querySelector("#ruin-status"), ruin.status);
  showPhoto(document.querySelector("#ruin-photo"), ruin);
  if (hasPhoto(ruin.image)) {
    const credit = document.querySelector("#ruin-credit");
    credit.append(photoCredit(ruin.image));
    credit.hidden = false;
  }
  if (ruin.status === "ready" || ruin.preview) {
    document.querySelector("#credits").hidden = false;
    document.querySelector("#three-license").href = new URL("THREE-LICENSE.txt", document.querySelector(ruin.preview ? "#ruin-preview" : "#ruin-viewer").href);
    document.querySelector("#film").hidden = id !== "ogmore";
  }
  detail.hidden = false;
  showConfidence(ruin);
  if (["#historical-confidence", "#credits"].includes(location.hash)) document.querySelector(location.hash).scrollIntoView();
}

const heroVideo = document.querySelector("#hero-video");
if (heroVideo) setUpHeroVideo(heroVideo, document.querySelector(".hero-video-control"));

const grid = document.querySelector("#ruin-grid");
if (grid) showCatalogue(grid);

const detail = document.querySelector("#ruin-detail");
if (detail) showDetail(detail);
