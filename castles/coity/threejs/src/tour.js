import { narrator } from "../../../ogmore/threejs/src/guide.js";
import { tourEra } from "../../../../scripts/tour-era.js";

const cadw = "https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=11254";
const monument = "https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2853&lang=en";
const westGates = "https://medievalheritage.eu/wp-content/uploads/2025/08/Coity-plan-88.jpg";
const survey = file => "https://medievalheritage.eu/wp-content/uploads/2022/02/Coity-" + file + ".jpg";
const stops = [
  {
    id:"entrance", view:"west", title:"At the west gate",
    intro:"Look to your left at Coity Castle’s west gate. Only a fragment of the arch survives. In 1405, even Henry IV failed to lift the siege here. Step beyond the ruins to see how the Gamage family rebuilt Coity after the fighting.",
    story:"You’re looking east along the way into Castell Coety. Look at the left half of the drawing. The broken line above the arch suggests how an upper room might once have spanned this gap. At the far end of the castle, a second entrance faces the churchyard.",
    evidence:"Cadw identifies the west gate as the main entrance. Its broken arch and the low footings opposite follow the survey drawing. The outlines of the broken walls are approximate. The ground follows modern laser measurements. The paths and trees are illustrative and the surrounding village is outside the model.",
    source:westGates, label:"West and south gate drawings", history:monument
  },
  {
    id:"west", title:"The west gate",
    intro:"The road disappears into shadow. Beyond the arch lies a second gate, and beyond that a private household.",
    story:"Imagine steering a cart between these walls. You have about three and a quarter metres to play with. A century before our visit, Sir Lawrence Berkerolles defended Coity during Owain Glyndŵr’s uprising. Attempts to relieve the siege in 1405 failed. The castle suffered badly. When the Gamage family took over, their repairs included a new gatehouse here.",
    evidence:"The west gate section gives the span. The outer arch, upper chamber, gable and slate covering are reconstructed. The passage follows provisional ground levels. The timber leaves, ironwork, projecting stone courses and attendant are illustrative.",
    source:westGates, label:"West and south gate drawings", history:monument
  },
  {
    id:"overview", title:"Two wards, one road",
    intro:"Follow the track across the long outer yard. The smaller enclosure beyond it curves around the hilltop. That curve may be our oldest clue.",
    story:"Coity probably began with a bank and timber defences. The inner wall follows the shape of an early ringwork. Later, builders enclosed the outer yard in stone. A ditch once separated the two wards. Filling it in during the fifteenth century changed the journey through the castle. You can now follow the road from one court to the other.",
    evidence:"Cadw describes an early ringwork and bailey. The precise fit of the plan to modern terrain remains provisional. The trees, paths and wear show one possible setting.",
    source:monument
  },
  {
    id:"barn", title:"Under a long roof",
    intro:"Find the little roof jutting out into the yard. It marks the middle of a barn seven bays long.",
    story:"The builders set the barn against the south wall of the outer yard. They gave it a porch in the middle, with three bays on either side. Even someone standing outside the castle could have guessed its length. Stone supports added to the far side of the curtain wall repeat the rhythm of the bays inside.",
    evidence:"The porch, buttresses and seven bays can be traced at ground level. The height of the barn walls and the sweep of the slate roof are our interpretation.",
    source:cadw
  },
  {
    id:"carrier", title:"A delivery at the porch",
    intro:"A basket of fruit has arrived. Look past the carrier to see the scale of the stonework beside a person.",
    story:"It takes just a few steps to leave the broad track and reach the porch. For a moment, imagine the yard as a place of work. A small delivery could be carried in from the gate. A load of timber would need space to turn and somewhere to stack it out of the way.",
    evidence:"The plan records the barn. The carrier, journey, clothes and provisions are imagined. The figure uses a costume made for the earlier Ogmore scene. It is a scale reference, not a reconstruction of Coity dress.",
    source:cadw
  },
  {
    id:"middle", title:"A turn by the keep",
    intro:"The arch sits to one side of the gatehouse. A guardroom takes up most of the space beside the passage.",
    story:"Follow the line of the road. It bends to pass beside the great stone tower. From the outer ward the route looks almost straight, but the passage crosses the wall at an angle. Inside, a doorway connected it to the guardroom. Whoever stood there could watch every visitor on the last few steps into the inner ward.",
    evidence:"The measured passage runs for about 9.7 metres. The guardroom survives mainly at low level. The vault, upper room, gate leaves and grille are interpretations.",
    source:survey("plan-04"), label:"Keep and gatehouse plan"
  },
  {
    id:"keep", title:"A tower grows",
    intro:"Follow the wall to the keep. A narrower building projects beyond the old line of defence. It gave the household three more floors.",
    story:"The Turbervilles already had a stone keep here by the end of the twelfth century. Two centuries later the tower had gained an annexe on its north side. Traces of lime plaster still cling to the inside of the walls. Imagine how different these rooms would look in a pale coat of plaster. Below us the masons had another problem. How do you carry two stone ceilings, one above the other?",
    evidence:"The sections and surviving masonry guide the lower walls. The roof and upper openings are provisional. Later Tudor windows and an extra storey are omitted from this interpretation.",
    source:survey("plan-06"), label:"Keep and annexe sections"
  },
  {
    id:"vault", title:"The weight of stone",
    intro:"Look where the heavy ribs fan out from the pier. There’s a second eight-sided pier standing directly above this one.",
    story:"The walls are nearly two metres thick in places. A central pier divides the span so that the builders could cover the room in smaller sections. Look at the top of the pier, where the separate ribs seem to grow out of a single neck of stone. Even where a vault has fallen, these beginnings can tell us how its arches set out.",
    evidence:"The pier and springing points survive. The heavy, plain rib profile follows the listing. The completed rib runs, individual stones and infill are inferred.",
    source:survey("plan-06"), label:"Keep and annexe sections"
  },
  {
    id:"upper-vault", title:"A finer edge",
    intro:"One floor higher, the same idea looks different. Notice the narrow band of light along the edge of each rib.",
    story:"The masons cut away the sharp corners. This sloping face is called a chamfer. It catches the light as you move, making the ribs look slimmer than the ones below. Compare the two rooms from the same angle. In both, the surviving pier helps us locate the centre of a ceiling that has largely disappeared.",
    evidence:"Cadw distinguishes the plain lower ribs from the chamfered ones above. The window light is representative. The optional inspection light is a viewing aid.",
    source:survey("plan-06"), label:"Keep and annexe sections"
  },
  {
    id:"inner", title:"The household court",
    intro:"The hall, kitchen and chapel follow the bend in the curtain wall. Under these roofs, a flight of stairs could take you up to dinner.",
    story:"To reach the hall you turned into a passage from the yard and climbed a winding stair. Guests ate above a vaulted cellar. Under the kitchen, archaeologists found a circle of masonry with flues spreading out like spokes. Cadw identifies it as the base of a kiln for drying malt, an ingredient in ale.",
    evidence:"The plan shows how the rooms connect. The stair and kiln are described here but omitted from the model. The roofs, upper walls, doors, shutters and hall chimney remain provisional.",
    source:survey("plan-33"), label:"South range plans"
  },
  {
    id:"chapel", title:"Two roof lines",
    intro:"The stonework above the chapel window preserves two roof lines. Try switching between them in Settings.",
    story:"A wall can preserve a building that no longer exists. Here it preserves two versions. The lower line suggests an earlier roof. The higher one gives the chapel a steeper profile. Try changing the chapel roof in Settings. Only the pitch changes, so you can judge the effect against the same window and the same stretch of curtain wall.",
    evidence:"Cadw dates the lower line to the fourteenth century. The taller gable is our choice for around 1500. The model raises the ridge by 1.1 metres at the same eaves. That difference is an estimate.",
    source:cadw
  },
  {
    id:"gate-reverse", title:"A second way out",
    intro:"Beyond the open passage, a timber deck leads towards the churchyard. The arch on this side is remarkably plain.",
    story:"At the west gate you had to cross two wards to reach the household. This later entrance offered a much shorter route. Follow the passage with your eye. It broadens behind the arch, then narrows again at the far end. Look up into the shadow and you can make out the teeth of a raised portcullis.",
    evidence:"The survey shows the simpler inner opening and stepped passage. The completed lining, portcullis, paving, sill and timber crossing are interpretations.",
    source:survey("plan-22"), label:"North-east gate sections"
  },
  {
    id:"portal", title:"The churchward face",
    intro:"From the bridge the gate makes a different impression. A square recess frames the point of the arch.",
    story:"Remember the cart we brought through the west gate? Here the opening is barely a metre and eighty centimetres across, a much tighter squeeze. Look up at the stone bar dividing the window in two. The builders took care with the face people saw coming from the church. Turn back towards the yard and you’ll find a much plainer arch.",
    evidence:"The outer doorway, recess and paired lights follow the measured elevation. The parapet, stone colours, individual courses and deck remain provisional.",
    source:survey("plan-22"), label:"North-east gate elevation"
  }
];

export function guide({ select, restore, compare, leaveFlight, views }) {
  const $ = id => document.getElementById(id);
  const voice = narrator($("listen"), $("listen-more"));
  const comparison = tourEra($("era-slot"), compare);
  const last = stops.length-1;
  let current = 0;
  let guided = false;
  const chapter = $("chapter"), settings = $("settings");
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
    leaveFlight();
    current = i;
    const s = stops[i];
    display(true);
    document.body.classList.toggle("introduction", !i);
    $("count").textContent = i ? "Stop "+String(i).padStart(2,"0")+" / "+last : "Introduction";
    bars.forEach((bar,k)=>bar.setAttribute("aria-current",String(k===i-1)));
    $("stop-title").textContent = $("read-title").textContent = s.title;
    $("stop-intro").textContent = $("transcript").textContent = s.intro;
    $("story").textContent = $("account").textContent = s.story;
    $("evidence").textContent = s.evidence;
    $("source").href = s.source;
    $("source").textContent = s.label || (s.source === cadw ? "Cadw architectural listing" :
      s.source.includes("cadwpublic") ? "Cadw monument record" : "Royal Commission drawing");
    $("listing").hidden = s.source === cadw;
    $("listing-link").href = cadw;
    $("monument").hidden = !s.history;
    $("monument-link").href = monument;
    $("earlier").hidden = !i;
    $("later").textContent = !i ? "Step beyond the ruins" : i === last ? "Finish tour" : "Next stop →";
    buttons.forEach((b,k) => b.setAttribute("aria-current",String(i === k)));
    restore(i === 0);
    // The introduction and stop 1 share the same west gate camera.
    comparison.show(!i, i ? undefined : next);
    select(s.view || s.id,false);
    if (update) history.replaceState(null,"",i ? "#tour-"+s.id : "#entrance");
    voice.visit(s);
  }
  function explore(id, update = true) {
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
  function next() {
    if (document.body.dataset.era === "building") return;
    if (current === last) {
      voice.stop();
      $("finish").showModal();
    } else if (!current) {
      voice.pause();
      comparison.hide();
      restore(false, () => visit(1));
    } else visit(current+1);
  }
  $("resume").onclick = () => visit(current);
  $("all").onclick = () => $("stops").showModal();
  $("read").onclick = () => $("history").showModal();
  $("later").onclick = next;
  $("earlier").onclick = () => visit(Math.max(0,current-1));
  $("explore").onclick = () => explore($("view").value || "overview");
  $("replay").onclick = () => { $("finish").close(); visit(0); };
  $("end").onclick = () => { $("finish").close(); explore("overview"); };
  $("view").onchange = () => explore($("view").value);
  window.addEventListener("hashchange",open);
  document.addEventListener("keydown", e => {
    if (e.altKey || e.metaKey || e.ctrlKey || e.repeat ||
        document.querySelector("dialog[open]") || e.target.matches("input,select,textarea")) return;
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
    else if (e.key === "ArrowLeft" && current) visit(current-1);
    else return;
    e.preventDefault();
  });
  return { open, suspend:() => {display(false);restore(false);}, resume:() => visit(current) };
}
