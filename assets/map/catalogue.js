import { L, Supercluster } from "./vendor.js";
import { addGeography } from "./geography.js?v=world1";

const pin = symbol => `<svg viewBox="0 0 40 48" aria-hidden="true">
  <path class="drop" d="M20 46C16 39 2 30 2 19a18 18 0 1 1 36 0c0 11-14 20-18 27Z"/>
  ${symbol}
</svg>`;
const castle = pin('<path fill="currentColor" d="M10 11h3v3h2v-3h3v6h4v-6h3v3h2v-3h3v8l-1 1v7h-6v-4a3 3 0 0 0-6 0v4h-6v-7l-1-1Z"/>');
const site = pin('<circle cx="20" cy="19" r="7" stroke="currentColor" stroke-width="4" fill="none"/>');

function styles(name) {
  return new Promise((resolve, reject) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.onload = resolve;
    link.onerror = reject;
    link.href = new URL(name, import.meta.url);
    document.head.append(link);
  });
}

export async function createMap(panel, createCard) {
  await Promise.all([styles("vendor.css"), styles("catalogue.css?v=world1")]);
  const canvas = panel.querySelector("#map-canvas");
  const plus = panel.querySelector("#map-plus");
  const minus = panel.querySelector("#map-minus");
  const motion = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const map = L.map(canvas, {
    attributionControl: false, zoomControl: false, scrollWheelZoom: false,
    zoomSnap: 0.1, minZoom: 0, maxZoom: 16, maxBounds: [[-85.051129, -180], [85.051129, 180]],
    zoomAnimation: motion, fadeAnimation: motion, inertia: motion, trackResize: false,
  });
  const markers = new Map();
  let index, bounds, area, regional;
  let atOverview = true;
  let selected;

  function fit() {
    map.closePopup();
    map.fitBounds(bounds, {
      maxZoom: 13, animate: false,
      paddingTopLeft: regional ? [20, 35] : [85, 58],
      paddingBottomRight: regional ? [20, 25] : [36, 40],
    });
    atOverview = true;
  }

  function preview(marker, content) {
    map.closePopup();
    selected = marker.getElement();
    selected.classList.add("selected");
    const width = Math.min(284, map.getSize().x - 30);
    const popup = L.popup({
      className: "map-preview", minWidth: width, maxWidth: width,
      maxHeight: map.getSize().y - 90, offset: [0, -39], autoPanPadding: [12, 12],
      autoPanPaddingTopLeft: [map.getSize().x > 400 ? 72 : 12, 12],
    }).setLatLng(marker.getLatLng()).setContent(content).openOn(map);
    popup.getElement().querySelector("a").focus({ preventScroll: true });
  }

  function openCluster(marker, id) {
    const zoom = index.getClusterExpansionZoom(id);
    if (zoom > map.getMaxZoom() && map.getZoom() === map.getMaxZoom()) {
      // Even two monuments with identical coordinates remain selectable.
      const choices = document.createElement("div");
      choices.className = "map-choices";
      for (const point of index.getLeaves(id, Infinity)) {
        choices.append(createCard(point.properties.ruin));
      }
      preview(marker, choices);
      return;
    }
    map.closePopup();
    canvas.focus({ preventScroll: true });
    map.setView(marker.getLatLng(), Math.min(zoom, map.getMaxZoom()), { animate: motion });
  }

  function addMarker(point) {
    const { cluster, cluster_id, point_count, ruin } = point.properties;
    const [lng, lat] = point.geometry.coordinates;
    const title = cluster ? `Zoom to ${point_count} sites` : ruin.name + (ruin.approximate ? " (approximate)" : "");
    const icon = L.divIcon({
      className: cluster ? "ruin-cluster" : "ruin-pin",
      html: cluster ? `<span>${point_count}</span>` : ruin.community ? site : castle,
      iconSize: [44, 46], iconAnchor: cluster ? [22, 23] : [22, 45],
    });
    const marker = L.marker([lat, lng], { icon, title, riseOnHover: true }).addTo(map);
    const element = marker.getElement();
    element.setAttribute("aria-label", title);
    if (cluster) element.dataset.count = point_count;
    else {
      element.dataset.ruin = ruin.id;
      if (ruin.approximate) element.classList.add("approximate");
    }
    const activate = () => cluster ? openCluster(marker, cluster_id) : preview(marker, createCard(ruin));
    marker.on("click", activate);
    // A fast pair of taps on a group then a pin mustn't zoom the map again.
    marker.on("dblclick", L.DomEvent.stopPropagation);
    element.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        activate();
      }
    });
    return marker;
  }

  function refresh() {
    const box = map.getBounds();
    // Supercluster rounds down to an integer zoom. Split a little earlier
    // on fractional fits so neighbouring pins can use the available space.
    const points = index.getClusters([box.getWest(), box.getSouth(), box.getEast(), box.getNorth()], map.getZoom() + 0.2);
    const visible = new Set();
    for (const point of points) {
      const key = point.properties.cluster_id ?? point.properties.ruin.id;
      visible.add(key);
      if (!markers.has(key)) markers.set(key, addMarker(point));
    }
    for (const [key, marker] of markers) {
      if (!visible.has(key)) {
        marker.remove();
        markers.delete(key);
      }
    }
    plus.disabled = map.getZoom() >= map.getMaxZoom();
    minus.disabled = map.getZoom() <= map.getMinZoom();
  }

  map.on("movestart", () => { atOverview = false; });
  map.on("moveend", refresh);
  map.on("zoomstart", () => map.closePopup());
  map.on("popupopen", () => panel.classList.add("preview-open"));
  map.on("popupclose", () => {
    panel.classList.remove("preview-open");
    selected?.classList.remove("selected");
    if (selected?.isConnected) selected.focus({ preventScroll: true });
    selected = null;
  });
  canvas.addEventListener("keydown", event => {
    if (event.key === "Escape") map.closePopup();
  });
  canvas.addEventListener("focusin", () => map.scrollWheelZoom.enable());
  canvas.addEventListener("focusout", event => {
    if (!canvas.contains(event.relatedTarget)) map.scrollWheelZoom.disable();
  });
  plus.addEventListener("click", () => map.zoomIn());
  minus.addEventListener("click", () => map.zoomOut());
  panel.querySelector("#map-reset").addEventListener("click", fit);

  function resize() {
    if (panel.hidden || !index) return;
    if (canvas.clientWidth === map.getSize().x && canvas.clientHeight === map.getSize().y) return;
    map.closePopup();
    const refit = atOverview;
    map.invalidateSize({ animate: false });
    if (refit) fit();
  }
  new ResizeObserver(resize).observe(canvas);

  return {
    show(ruins, filter, overview) {
      if (area === filter) return resize();
      if (index) map.invalidateSize({ animate: false });
      const first = !index;
      area = filter;
      for (const marker of markers.values()) marker.remove();
      markers.clear();
      index = new Supercluster({ extent: 256, radius: 53, maxZoom: map.getMaxZoom() });
      index.load(ruins.map(ruin => ({
        type: "Feature", properties: { ruin },
        geometry: { type: "Point", coordinates: [ruin.location.lng, ruin.location.lat] },
      })));
      bounds = L.latLngBounds(ruins.map(ruin => ruin.location));
      regional = !filter && overview && L.latLngBounds(overview).contains(bounds);
      if (regional) bounds.extend(overview);
      fit();
      if (first) addGeography(map, panel.querySelector(".map-message"));
    },
  };
}
