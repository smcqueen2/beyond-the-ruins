const stages = {
  "in-progress": { label: "Reconstruction in progress" },
  researching: { label: "Researching" },
  planned: { label: "Planned" },
  ready: { label: "Ready to explore", action: "Fly through in 3D" },
};

function setUpHeroVideo(video, button) {
  const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  const updateButton = () => {
    button.textContent = video.paused ? "Play video" : "Pause video";
  };
  const playVideo = () => {
    if (!video.hasAttribute("src")) video.src = video.dataset.src;
    video.play().catch(updateButton);
  };

  video.addEventListener("play", updateButton);
  video.addEventListener("pause", updateButton);
  video.addEventListener("error", () => {
    video.hidden = true;
    button.hidden = true;
  });
  button.addEventListener("click", () => {
    if (video.paused) playVideo();
    else video.pause();
  });
  motionPreference.addEventListener("change", event => {
    if (event.matches) video.pause();
  });

  button.hidden = false;
  if (!motionPreference.matches) playVideo();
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

function showPhoto(container, ruin, loading = "eager") {
  const showPlaceholder = () => {
    const placeholder = document.createElement("p");
    placeholder.className = "photo-placeholder";
    placeholder.textContent = `Photo unavailable for ${ruin.name}`;
    container.replaceChildren(placeholder);
  };

  if (!ruin.image) {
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
  const { ruins } = catalogue;
  const areas = [...new Set(ruins.map(ruin => ruin.area))].sort((a, b) => a.localeCompare(b));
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

  const cards = ruins.map(ruin => {
    const card = template.content.firstElementChild.cloneNode(true);
    card.querySelector(".ruin-card").href = `ruin.html?castle=${encodeURIComponent(ruin.id)}`;
    card.querySelector("h3").textContent = ruin.name;
    card.querySelector(".card-action span").textContent = "Discover the castle";
    if (areas.length > 1) {
      const cardArea = card.querySelector(".card-area");
      cardArea.textContent = ruin.area;
      cardArea.hidden = false;
    }

    showPhoto(card.querySelector(".ruin-media"), ruin, "lazy");
    showStatus(card.querySelector(".status"), ruin.status);
    return card;
  });
  grid.replaceChildren(...cards);

  const applyArea = () => {
    let count = 0;
    cards.forEach((card, index) => {
      card.hidden = filter.value !== "" && ruins[index].area !== filter.value;
      count += Number(!card.hidden);
    });
    return count;
  };

  applyArea();
  filter.addEventListener("change", () => {
    const count = applyArea();
    result.textContent = `${count} ${count === 1 ? "ruin" : "ruins"} shown`;
  });
  window.addEventListener("pageshow", applyArea);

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
  const label = link.querySelector("span");
  const original = label.textContent;
  let timer;
  function reset() {
    clearTimeout(timer);
    label.textContent = original;
    link.removeAttribute("aria-busy");
  }
  link.addEventListener("click", event => {
    if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    label.textContent = "Opening 3D view…";
    link.setAttribute("aria-busy", "true");
    clearTimeout(timer);
    timer = setTimeout(reset, 15000);
  });
  window.addEventListener("pageshow", reset);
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
  if (id === "ogmore") indicateDeparture(document.querySelector("#crossing a"));
  const visit = document.querySelector("#ruin-visit");
  visit.hidden = !ruin.visit;
  if (ruin.visit) visit.href = ruin.visit;
  if (ruin.status === "ready") {
    const viewer = document.querySelector("#ruin-viewer");
    viewer.href = ruin.destination;
    viewer.querySelector(".viewer-label").textContent = ruin.viewerAction || stages[ruin.status].action;
    viewer.hidden = false;
    indicateDeparture(viewer);
  }
  if (ruin.preview) {
    const preview = document.querySelector("#ruin-preview");
    preview.href = ruin.preview;
    preview.hidden = false;
    indicateDeparture(preview);
  }

  showStatus(document.querySelector("#ruin-status"), ruin.status);
  showPhoto(document.querySelector("#ruin-photo"), ruin);
  if (ruin.image) {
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
