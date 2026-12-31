import { chapterNarrator } from "../../../../scripts/narration/chapters.js";
import { tourEra } from "../../../../scripts/tour-era.js";
import { tourActions } from "../../../../scripts/tour-actions.js";

import { cadw, monument, stops } from "./stories.js";

function part(item) {
  if (typeof item === "string") return item;
  const a = document.createElement("a");
  a.textContent = item.text;
  a.href = item.href;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  a.title = "Open source in a new tab";
  return a;
}
function paragraph(parts) {
  const p = document.createElement("p");
  p.append(...parts.map(part));
  return p;
}

export function guide({ select, restore, compare, leaveFlight, views, travel, onTour }) {
  const $ = id => document.getElementById(id);
  let current = 0;
  const voice = chapterNarrator({
    buttons: [$("listen"), $("listen-more")],
    chapter: () => stops[current], follow: true
  });
  const comparison = tourEra($("era-slot"), compare, { after: $("stop-title"), entry: TOUR_HOUSEHOLD, pause: voice.stop });
  const last = stops.length-1;
  let guided = false;
  const chapter = $("chapter"), settings = $("settings");
  // The text-only companion is generated for Pages beside the hosted viewer.
  $("book").hidden = location.protocol === "file:";
  const bars = stops.slice(1).map(() => $("bars").appendChild(document.createElement("span")));
  function fade() {
    chapter.classList.toggle("more",chapter.scrollHeight-chapter.scrollTop-chapter.clientHeight>3);
  }
  function expand(open) {
    document.body.classList.toggle("expanded", open);
    $("expand").setAttribute("aria-expanded", String(open));
    $("expand").querySelector("span").textContent = open ? "Collapse" : "Expand";
    if (open) settings.open = false;
    chapter.scrollTop = 0;
    requestAnimationFrame(fade);
  }
  $("expand").onclick = () => expand(!document.body.classList.contains("expanded"));
  chapter.addEventListener("scroll",fade);
  if (window.ResizeObserver) new ResizeObserver(fade).observe(chapter);
  function clean(on) {
    document.body.classList.toggle("clean",on);
    const label = on ? "Show controls" : "Hide controls";
    $("hide").setAttribute("aria-label",label);
    $("hide").title = label + " (H)";
    settings.open=false;
  }
  $("hide").onclick = () => clean(!document.body.classList.contains("clean"));
  $("full").hidden = !document.fullscreenEnabled;
  $("full").onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { $("full").hidden = !document.fullscreenElement; }
  };
  document.addEventListener("fullscreenchange",() => {
    const text = document.fullscreenElement ? "Exit full screen" : "Full screen";
    $("full").title=text;
    $("full").setAttribute("aria-label",text);
  });
  document.addEventListener("pointerdown",e=>{
    if(!settings.contains(e.target)) settings.open=false;
  });
  const buttons = stops.map((s,i) => {
    const b = document.createElement("button");
    b.textContent = (i || "Start")+" · "+s.title;
    b.onclick = () => { $("stops").close(); visit(i); };
    $("stop-list").append(b);
    return b;
  });
  function display(on) {
    if (on && !guided) onTour();
    guided = on;
    expand(false);
    clean(false);
    document.body.classList.toggle("guided",on);
    $("resume").setAttribute("aria-pressed",String(on));
    $("resume").querySelector("span").textContent = !on && current ? "Resume tour" : "Guided tour";
    if (!on) {
      comparison.hide();
      voice.stop();
    }
    $("settings").open = false;
  }
  function visit(i, update = true) {
    travel.cancel();
    leaveFlight();
    current = i;
    const s = stops[i];
    display(true);
    document.body.classList.toggle("introduction", !i);
    $("count").textContent = i ? "Stop "+String(i).padStart(2,"0")+" / "+last : "Introduction";
    bars.forEach((bar,k)=>bar.setAttribute("aria-current",String(k===i-1)));
    $("stop-title").textContent = $("read-title").textContent = s.title;
    const [intro,...rest] = s.paragraphs;
    for (const id of ["stop-intro","transcript"]) $(id).replaceChildren(...intro.map(part));
    for (const id of ["account","story"]) $(id).replaceChildren(...rest.map(paragraph));
    $("book").href = "Guide.html#"+s.id;
    $("evidence").textContent = s.evidence;
    $("source").href = s.source;
    $("source").textContent = s.sources[0][0];
    $("listing").hidden = s.source === cadw;
    $("listing-link").href = cadw;
    $("monument").hidden = s.source === monument || !s.sources.some(([,url])=>url === monument);
    $("monument-link").href = monument;
    $("other-sources").replaceChildren();
    for (const [text,href] of s.sources) {
      if (![s.source,monument,cadw].includes(href)) $("other-sources").append(" · ",part({text,href}));
    }
    $("earlier").hidden = !i;
    $("later").textContent = !i ? "Step beyond the ruins" : i === last ? "Finish tour" : "Next stop →";
    buttons.forEach((b,k) => b.setAttribute("aria-current",String(i === k)));
    restore(i === 0);
    // The introduction and stop 1 share the same west gate camera.
    comparison.show(!i, i ? undefined : next, i === 1);
    select(s.view || s.id,false);
    if (update) history.replaceState(null,"",i ? "#tour-"+s.id : "#entrance");
    voice.visit();
  }
  function explore(id, update = true) {
    travel.cancel();
    leaveFlight();
    display(false);
    restore(false);
    select(id,update);
  }
  function open() {
    const hash = location.hash.slice(1);
    if (Object.hasOwn(views,hash)) return explore(hash,false);
    if (["","entrance","ruins","tour-ruins","tour-fabric"].includes(hash)) return visit(0,false);
    visit(Math.max(0,stops.findIndex(s => "tour-"+s.id === hash)),false);
  }
  function move(i) {
    if (travel.active || document.body.dataset.era === "building") return;
    if (!i) return visit(0);
    voice.pause();
    comparison.hide();
    restore(false);
    expand(false);
    clean(false);
    travel.play(current,i,() => visit(i));
  }
  function next() {
    if (document.body.dataset.era === "building") return;
    if (current === last) {
      voice.stop();
      $("finish").showModal();
    } else if (!current) {
      voice.pause();
      comparison.hide();
      restore(false, () => visit(1));
    } else move(current+1);
  }
  $("resume").onclick = () => visit(current);
  $("all").onclick = () => $("stops").showModal();
  $("read").onclick = () => $("history").showModal();
  $("later").onclick = next;
  $("earlier").onclick = () => move(Math.max(0,current-1));
  $("explore").onclick = () => explore($("view").value || "overview");
  $("finish").append(tourActions({
    exploreLabel: "Explore the wards",
    explore: () => explore("overview"),
    replay: () => visit(0)
  }));
  $("view").onchange = () => explore($("view").value);
  window.addEventListener("hashchange",open);
  document.addEventListener("keydown", e => {
    if (e.altKey || e.metaKey || e.ctrlKey || e.repeat ||
        document.querySelector("dialog[open]") || e.target.matches("input,select,textarea")) return;
    if (travel.active) { travel.key(e); return; }
    if (e.key==="Escape") {
      settings.open=false;
      clean(false);
      expand(false);
      return;
    }
    if (e.key.toLowerCase()==="h" && (guided || document.body.classList.contains("flying"))) {
      $("hide").click();
      return;
    }
    if (!guided) return;
    if (e.key === "ArrowRight") next();
    else if (e.key === "ArrowLeft" && current) move(current-1);
    else return;
    e.preventDefault();
  });
  return { open, suspend:() => {display(false);restore(false);}, resume:() => visit(current) };
}
