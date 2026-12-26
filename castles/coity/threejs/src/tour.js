import { narrator } from "../../../ogmore/threejs/src/guide.js";

const cadw = "https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=11254";
const survey = file => "https://medievalheritage.eu/wp-content/uploads/2022/02/Coity-" + file + ".jpg";
const stops = [
  {
    id:"fabric", view:"west", title:"The missing gatehouse",
    intro:"Look for the arch at the far end of the passage. How much of the gate can we put back from that single curve?",
    story:"You are looking east from the road into Coity. The inner arch and part of the wall beside it survived. On the drawing, solid lines and dashed ones tell two different stories. One records what could be measured. The other offers a way to fill the gaps. Watch the outer arch and the room above the entrance return.",
    evidence:"This opening view hides selected reconstructions. It is a study of the evidence, not a survey of the present ruins. The land surface comes from modern laser measurements.",
    source:"https://medievalheritage.eu/wp-content/uploads/2025/08/Coity-plan-88.jpg"
  },
  {
    id:"west", title:"The west gate",
    intro:"The road disappears into shadow. Beyond the arch lies a second gate, and beyond that a private household.",
    story:"Imagine arriving with a cart. The opening is about three and a quarter metres across. There is room to pass, but the walls on either side funnel you down to one narrow route. This entrance changed during the rebuilding that followed the sieges of 1404 and 1405. By about 1500 it led into a broad working yard.",
    evidence:"The west gate section gives the span. The outer arch, upper chamber, gable and slate covering are reconstructed. The passage follows provisional ground levels.",
    source:"https://medievalheritage.eu/wp-content/uploads/2025/08/Coity-plan-88.jpg"
  },
  {
    id:"overview", title:"Two wards, one road",
    intro:"Trace the track from the square yard to the smaller, curved enclosure. That curve may be the oldest clue in the castle.",
    story:"Coity probably began with a bank and timber defences. The inner wall follows the shape of an early ringwork. Later, builders enclosed the outer yard in stone. A ditch once separated the two wards. Filling it in during the fifteenth century changed the journey through the castle. You can now follow the road from one court to the other.",
    evidence:"Cadw describes an early ringwork and bailey. The precise fit of the plan to modern terrain remains provisional. The trees, paths and wear show one possible setting.",
    source:"https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2853&lang=en"
  },
  {
    id:"barn", title:"Under a long roof",
    intro:"The barn stretches along one side of the outer ward. Count the repeated bays between its projecting stone supports.",
    story:"A visitor looking for the keep might walk right past this building. Pause instead at the porch. A cart could turn aside here before it reached the private court. Under a single long roof there was room to keep a considerable store dry. Imagine the sound of rain on the slates and the work of getting a load under cover.",
    evidence:"The ground plan gives the footprint, porch and bay divisions. The upper walls, roof, activity and optional supplies are illustrative.",
    source:"https://www.peoplescollection.wales/items/575074", label:"Cadw ground plan"
  },
  {
    id:"carrier", title:"A delivery at the porch",
    intro:"A basket of fruit has arrived. Look past the carrier to see the scale of the stonework beside a person.",
    story:"It takes just a few steps to leave the broad track and reach the porch. For a moment, imagine the yard as a place of work. A small delivery could be carried in from the gate. A load of timber would need space to turn and somewhere to stack it out of the way.",
    evidence:"The plan records the barn. The carrier, journey, clothes and provisions are imagined. The figure uses a costume made for the earlier Ogmore scene. It is a scale reference, not a reconstruction of Coity dress.",
    source:"https://www.peoplescollection.wales/items/575074", label:"Cadw ground plan"
  },
  {
    id:"middle", title:"A turn by the keep",
    intro:"The arch sits to one side of the gatehouse. A guardroom takes up most of the space beside the passage.",
    story:"Follow the line of the road. It bends to pass beside the great stone tower. From the outer ward the route looks almost straight, but the passage crosses the wall at an angle. Inside, a doorway connected it to the guardroom. Whoever stood there could watch every visitor on the last few steps into the inner ward.",
    evidence:"The measured passage runs for about 9.7 metres. The guardroom survives mainly at low level. The vault, upper room, gate leaves and grille are interpretations.",
    source:survey("plan-04")
  },
  {
    id:"keep", title:"A tower grows",
    intro:"Look for the sloping foot of the keep. Above it, a second, narrower building presses against the tower.",
    story:"The first stone keep belonged to the late twelfth century. Later builders made the tower part of a more elaborate home. They extended it with an annexe and fitted stone vaults inside. The outside gives little away about the work needed to support one stone ceiling above another. For that, we need to go below.",
    evidence:"The sections and surviving masonry guide the lower walls. The roof and upper openings are provisional. Later Tudor windows and an extra storey are omitted from this interpretation.",
    source:survey("plan-06")
  },
  {
    id:"vault", title:"The weight of stone",
    intro:"Stand under the vault. Follow one heavy rib from the central pier until it disappears into the wall.",
    story:"The walls are nearly two metres thick in places. A central pier divides the span so that the builders could cover the room in smaller sections. Look at the top of the pier, where the separate ribs seem to grow out of a single neck of stone. Even where a vault has fallen, these beginnings can tell us how its arches set out.",
    evidence:"The pier and springing points survive. The heavy, plain rib profile follows the listing. The completed rib runs, individual stones and infill are inferred.",
    source:survey("plan-06")
  },
  {
    id:"upper-vault", title:"A finer edge",
    intro:"One floor higher, the same idea looks different. Notice the narrow band of light along the edge of each rib.",
    story:"The masons cut away the sharp corners. This sloping face is called a chamfer. It catches the light as you move, making the ribs look slimmer than the ones below. Compare the two rooms from the same angle. In both, the surviving pier helps us locate the centre of a ceiling that has largely disappeared.",
    evidence:"Cadw distinguishes the plain lower ribs from the chamfered ones above. The window light is representative. The optional inspection light is a viewing aid.",
    source:cadw
  },
  {
    id:"inner", title:"The household court",
    intro:"Below you, the hall, kitchen and chapel follow the bend in the curtain wall. The well stands apart in the yard.",
    story:"Imagine carrying water from the well to the kitchen. On this short journey the scale of the castle changes. Here the great outer wall does two jobs. It defines the defences and forms part of the buildings where the household ate, worked and gathered. A projecting tower on the far side housed the garderobe, or latrine.",
    evidence:"The published range plans guide the layout. Roofs, upper wall heights and the hall chimney are provisional. The date and function of footings farther north remain uncertain.",
    source:survey("plan-33")
  },
  {
    id:"chapel", title:"Two roof lines",
    intro:"Look above the chapel window. Two different gable lines in the surviving stonework record a change of roof.",
    story:"A wall can preserve a building that no longer exists. Here it preserves two versions. The lower line suggests an earlier roof. The higher one gives the chapel a steeper profile. Try changing the chapel roof in Settings. Only the pitch changes, so you can judge the effect against the same window and the same stretch of curtain wall.",
    evidence:"Both gable lines are recorded. Their exact heights and the completion of the window are uncertain. The higher profile is the default interpretation around 1500.",
    source:cadw
  },
  {
    id:"gate-reverse", title:"A second way out",
    intro:"Beyond the open passage, a timber deck leads towards the churchyard. The arch on this side is remarkably plain.",
    story:"At the west gate you had to cross two wards to reach the household. This later entrance offered a much shorter route. Follow the passage with your eye. It broadens behind the arch, then narrows again at the far end. Look up into the shadow and you can make out the teeth of a raised portcullis.",
    evidence:"The survey shows the simpler inner opening and stepped passage. The completed lining, portcullis, paving, sill and timber crossing are interpretations.",
    source:survey("plan-22")
  },
  {
    id:"portal", title:"The churchward face",
    intro:"From the bridge the gate makes a different impression. A square recess frames the point of the arch.",
    story:"Look at the contrast between the regular stones around the opening and the rougher wall beside them. Among the greys and browns you may find narrow beds of red. This is the final entrance on our route, and a useful reminder of how to read the whole model. A measured opening, a surviving detail and an imagined crossing can all appear together in one view.",
    evidence:"The outer doorway, recess and paired lights follow the measured elevation. The parapet, stone colours, individual courses and deck remain provisional.",
    source:survey("plan-22")
  }
];

export function guide({ select, restore, leaveFlight, views }) {
  const $ = id => document.getElementById(id);
  const voice = narrator($("listen"), $("listen-more"));
  const last = stops.length-1;
  let current = 0;
  let guided = false;
  const buttons = stops.map((s,i) => {
    const b = document.createElement("button");
    b.textContent = (i || "Start")+" · "+s.title;
    b.onclick = () => { $("stops").close(); visit(i); };
    $("stop-list").append(b);
    return b;
  });
  function display(on) {
    guided = on;
    document.body.classList.toggle("guided",on);
    $("resume").textContent = current ? "Resume tour" : "Guided tour";
    if (!on) voice.stop();
    $("settings").open = false;
  }
  function visit(i, update = true) {
    leaveFlight();
    current = i;
    const s = stops[i];
    display(true);
    $("count").textContent = i ? "Stop "+i+" of "+last : "Introduction";
    $("stop-title").textContent = $("read-title").textContent = s.title;
    $("stop-intro").textContent = $("transcript").textContent = s.intro;
    $("story").textContent = s.story;
    $("evidence").textContent = s.evidence;
    $("source").href = s.source;
    $("source").textContent = s.label || (s.source === cadw ? "Cadw architectural listing" :
      s.source.includes("cadwpublic") ? "Cadw monument record" : "Royal Commission drawing");
    $("earlier").hidden = !i;
    $("later").textContent = !i ? "Step beyond the ruins" : i === last ? "Finish tour" : "Next stop →";
    buttons.forEach((b,k) => b.setAttribute("aria-current",String(i === k)));
    restore(i === 0);
    select(s.view || s.id,false);
    if (update) history.replaceState(null,"","#tour-"+s.id);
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
    visit(Math.max(0,stops.findIndex(s => "tour-"+s.id === hash)),false);
  }
  function next() {
    if (current === last) {
      voice.stop();
      $("finish").showModal();
    } else if (!current) {
      voice.pause();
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
    if (!guided || e.altKey || e.metaKey || e.ctrlKey || e.repeat ||
        document.querySelector("dialog[open]") || e.target.matches("input,select,textarea")) return;
    if (e.key === "ArrowRight") next();
    else if (e.key === "ArrowLeft" && current) visit(current-1);
    else return;
    e.preventDefault();
  });
  return { open, suspend:() => {display(false);restore(false);}, resume:() => visit(current) };
}
