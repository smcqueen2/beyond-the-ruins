import { L, Pbf, VectorTile } from "./vendor.js";

// Worldwide Shortbread tiles. Each covers two 256px Leaflet tiles per axis.
const provider = "https://tiles.versatiles.org/tiles/osm-vector/{z}/{x}/{y}";
const reliefBounds = [[49.83798245308484, -8.4375], [54.977613670696265, 1.40625]];
const tileSize = 512;
const light = {
  land: "#e9ead3", park: "#d0dfbd", trees: "#c1d5ae", town: "#dedac6",
  water: "#aad5d9", coast: "#74afb3", border: "#98886b", road: "#cabe9e",
};
const dark = {
  land: "#354d40", park: "#426047", trees: "#46674c", town: "#4d5547",
  water: "#183340", coast: "#57858a", border: "#bbad85", road: "#657161",
};

function paintTile(canvas, layers, coords) {
  const palette = document.documentElement.dataset.theme === "dark" ? dark : light;
  const ctx = canvas.getContext("2d");
  const z = coords.z;
  ctx.resetTransform();
  ctx.fillStyle = palette.land;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  function draw(name, keep, fill, stroke, width = 1, dash = []) {
    const layer = layers[name];
    if (!layer) return;
    const scale = canvas.width / layer.extent;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    const unit = layer.extent / tileSize;
    ctx.setLineDash(dash.map(length => length * unit));
    ctx.lineWidth = width * unit;
    ctx.fillStyle = fill || "transparent";
    ctx.strokeStyle = stroke || "transparent";
    for (let i = 0; i < layer.length; i++) {
      const feature = layer.feature(i);
      if (!keep(feature.properties)) continue;
      ctx.beginPath();
      for (const line of feature.loadGeometry()) {
        ctx.moveTo(line[0].x, line[0].y);
        for (let j = 1; j < line.length; j++) ctx.lineTo(line[j].x, line[j].y);
      }
      if (fill) ctx.fill("evenodd");
      if (stroke) ctx.stroke();
    }
  }

  draw("land", p => ["meadow", "heath", "park", "grassland"].includes(p.kind), palette.park);
  draw("land", p => p.kind === "forest", palette.trees);
  if (z >= 10) draw("land", p => p.kind === "residential", palette.town);
  if (z >= 9) {
    const roads = ["motorway", "trunk", "primary"];
    if (z >= 11) roads.push("secondary", "tertiary");
    if (z >= 14) roads.push("unclassified", "residential");
    draw("streets", p => roads.includes(p.kind), null, palette.road, z >= 13 ? 2 : 1);
  }
  draw("water_lines", p => p.kind === "river", null, palette.coast, z >= 11 ? 1.6 : 0.85);
  draw("water_polygons", () => true, palette.water, palette.coast, 0.65);
  draw("ocean", () => true, palette.water, palette.coast, 0.9);
  draw("boundaries", p => p.admin_level <= 4 && !p.maritime, null, palette.border, 1.2, [5, 4]);

  // Position labels separately so names never cross a tile edge or a castle pin.
  const places = [];
  const layer = layers.place_labels;
  for (let i = 0; i < (layer?.length || 0); i++) {
    const feature = layer.feature(i);
    const p = feature.properties;
    const kind = ["capital", "state_capital"].includes(p.kind) ? "city" : p.kind;
    const min = { country: 1, city: 5, town: 8, village: 11, hamlet: 13 }[kind];
    if (!min || z < min || (kind === "country" && z >= 7)) continue;
    const point = feature.loadGeometry()[0][0];
    const position = L.point(coords.x + point.x / layer.extent, coords.y + point.y / layer.extent);
    places.push({
      at: L.CRS.EPSG3857.pointToLatLng(position.multiplyBy(tileSize), z),
      name: p.name_en || p.name, kind, rank: kind === "country" ? 0 : 1 / (p.population || 1),
    });
  }
  return places;
}

// Pause the whole map on rate limiting. Do not retry or switch providers.
let pauseUntil = 0;
function pauseTiles(header) {
  const now = Date.now();
  const until = /^\d+$/.test(header) ? now + Number(header) * 1000 : Date.parse(header);
  pauseUntil = Math.max(pauseUntil, Number.isFinite(until) && until > now ? until : now + 60000);
}

const Geography = L.GridLayer.extend({
  createTile(coords, done) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = tileSize * Math.min(2, devicePixelRatio);
    canvas.zoom = coords.z;
    if (Date.now() < pauseUntil) {
      canvas.cancel = () => {};
      queueMicrotask(() => {
        if (canvas.isConnected) done(new Error("Map tile requests paused"), canvas);
      });
      return canvas;
    }
    const request = new AbortController();
    const timer = setTimeout(() => request.abort(), 15000);
    canvas.cancel = () => {
      clearTimeout(timer);
      request.abort();
    };
    const url = L.Util.template(this.options.url, { ...coords, z: coords.z - 1 });
    fetch(url, { signal: request.signal }).then(async response => {
      if (response.status === 429) pauseTiles(response.headers.get("Retry-After"));
      if (!response.ok) throw new Error("Map tile unavailable");
      const { layers } = new VectorTile(new Pbf(await response.arrayBuffer()));
      canvas.repaint = () => paintTile(canvas, layers, coords);
      canvas.places = canvas.repaint();
      done(null, canvas);
    }).catch(error => {
      if (canvas.isConnected) done(error, canvas);
    }).finally(() => clearTimeout(timer));
    return canvas;
  },
});

// A few regional names help orient visitors even where the world tiles
// omit constituent countries and smaller bodies of water at this scale.
const regionalLabels = [
  { name: "Wales", at: [52.23, -3.63], kind: "country" },
  { name: "Cardigan Bay", at: [52.44, -4.78], kind: "sea" },
  { name: "Irish Sea", at: [53.12, -5.5], kind: "sea" },
  { name: "Bristol Channel", at: [51.32, -4.25], kind: "sea" },
];

function labelPlaces(map, layer, labels) {
  const z = map.getZoom();
  const size = map.getSize();
  const places = [];
  const tileZoom = Math.min(15, Math.max(1, Math.round(z)));
  for (const tile of layer.getContainer().querySelectorAll("canvas.leaflet-tile-loaded")) {
    if (tile.zoom === tileZoom) places.push(...tile.places);
  }
  places.sort((a, b) => a.rank - b.rank);
  if (z >= 6.5 && z < 10) places.unshift(...regionalLabels);
  const bounds = map.getContainer().getBoundingClientRect();
  if (z >= 9) {
    // The open card already names its pin and can cover part of a label above it.
    for (const pin of map.getContainer().querySelectorAll(".ruin-pin:not(.selected)")) {
      const rect = pin.getBoundingClientRect();
      const center = [rect.left - bounds.left + rect.width / 2, rect.bottom - bounds.top + 16];
      places.unshift({ name: pin.title, at: map.containerPointToLatLng(center), kind: "castle" });
    }
  }
  const taken = [...map.getContainer().parentNode.querySelectorAll(".leaflet-marker-pane .leaflet-marker-icon, .map-tools")]
    .map(el => {
      const r = el.getBoundingClientRect();
      return [r.left - bounds.left, r.top - bounds.top, r.right - bounds.left, r.bottom - bounds.top];
    });
  const ctx = document.createElement("canvas").getContext("2d");
  ctx.font = "bold 14px system-ui";
  labels.clearLayers();
  for (const { name, at, kind } of places) {
    if (!name) continue;
    const { x, y } = map.latLngToContainerPoint(at);
    const w = ctx.measureText(name).width / 2 + (kind === "country" ? 16 : 5);
    const fits = cy => cy >= 14 && cy <= size.y - 14
      && !taken.some(([l, t, r, b]) => x + w > l && x - w < r && cy + 14 > t && cy - 14 < b);
    if (x - w < 0 || x + w > size.x) continue;
    const cy = kind === "castle" && !fits(y) ? y - 79 : y;
    if (!fits(cy)) continue;
    const text = document.createElement("span");
    text.textContent = name;
    const icon = L.divIcon({ className: "place-label " + kind, iconSize: [0, 0], html: text });
    L.marker(map.containerPointToLatLng([x, cy]), {
      pane: "names", icon, interactive: false, keyboard: false,
    }).addTo(labels);
    taken.push([x - w - 10, cy - 18, x + w + 10, cy + 18]);
  }
}

export function addGeography(map, message) {
  const names = map.createPane("names");
  names.style.zIndex = 440;
  names.setAttribute("aria-hidden", "true");
  const labels = L.layerGroup().addTo(map);
  const relief = L.imageOverlay(new URL("relief.webp", import.meta.url).href, reliefBounds, {
    className: "map-relief", interactive: false,
  });
  function updateRelief() {
    if (map.getZoom() <= 10 && map.getBounds().intersects(reliefBounds)) relief.addTo(map);
    else relief.remove();
  }
  map.on("moveend", updateRelief);
  updateRelief();

  function unavailable() {
    message.textContent = "Map detail unavailable. You can still select pins or use List.";
    message.hidden = false;
  }
  const layer = new Geography({
    tileSize, url: provider, minNativeZoom: 1, maxNativeZoom: 15, noWrap: true, bounds: map.options.maxBounds,
    updateWhenZooming: false, keepBuffer: 1,
  });
  let frame;
  function updateNames() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => labelPlaces(map, layer, labels));
  }
  layer.on("tileunload", e => e.tile.cancel());
  layer.on("tileerror", unavailable);
  layer.on("load", () => {
    if (!layer.getContainer().querySelector("canvas:not(.leaflet-tile-loaded)")) message.hidden = true;
    updateNames();
  });
  layer.addTo(map);
  map.on("moveend popupopen popupclose", updateNames);
  // Reuse the loaded vectors. Leaflet 1.9 redraw() requests fractional tile
  // coordinates when the overview fits between two integer zoom levels.
  new MutationObserver(() => {
    for (const tile of layer.getContainer().querySelectorAll("canvas.leaflet-tile-loaded")) tile.repaint();
  }).observe(document.documentElement, { attributeFilter: ["data-theme"] });
}
