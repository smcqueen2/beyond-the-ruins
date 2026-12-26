// The 3D reader, device narration and illustrated guide share one script.
// Keep the evidence separate so a visitor can listen without hearing URLs.
export const cadw = "https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=11254&lang=en";
export const monument = "https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2853&lang=en";
const visit = "https://cadw.gov.wales/visit/places-to-visit/castell-coety";
const west = "https://medievalheritage.eu/wp-content/uploads/2025/08/Coity-plan-88.jpg";
const survey = file => "https://medievalheritage.eu/wp-content/uploads/2022/02/Coity-" + file + ".jpg";
const gate = survey("plan-04"), keep = survey("plan-06"), south = survey("plan-33");
const chapel = survey("detal-03"), portal = survey("plan-22");
const records = new Map([
  [cadw, "Cadw architectural listing"], [monument, "Cadw monument record"], [visit, "Visit Castell Coety with Cadw"],
  [west, "West and south gate drawings"], [gate, "Keep and gatehouse plan"], [keep, "Keep and annexe sections"],
  [south, "South range plans"], [chapel, "East window detail"], [portal, "North-east gate plan and elevation"]
]);
const cite = (text,href) => ({text,href});
export const chapters = [
  {
    key:"entrance", title:"At the west gate",
    paragraphs:[
      ["Look to your left at Coity Castle’s west gate. Only a ", cite("fragment of the arch",cadw), " survives. In 1405, even ", cite("Henry IV",monument), " failed to lift the siege here. Step beyond the ruins to see how the Gamage family rebuilt Coity after the fighting."],
      ["You’re looking east along the way into ", cite("Castell Coety",visit), ". At the far end of the castle, a second entrance faces the churchyard. By the time we reach it, see if you can tell which gate you’d choose for a loaded cart."],
      ["First, follow the surviving curve of the stonework. How much higher do you think the arch once rose? On the left of the ", cite("survey drawing",west), ", a broken line suggests how an upper room might have spanned the gap."]
    ],
    evidence:"Cadw identifies the west gate as the main entrance. Its broken arch and the low footings opposite follow the survey drawing. The outlines of the broken walls are approximate. The ground follows modern laser measurements. The paths and trees are illustrative and the surrounding village is outside the model.",
    source:west
  },
  {
    key:"west", title:"The west gate",
    paragraphs:[
      ["The road disappears into shadow. Imagine steering a cart between these walls. From one side of the arch to the other, you have about ", cite("three and a quarter metres",west), " to play with."],
      ["A century before our visit, Sir Lawrence Berkerolles defended Coity during ", cite("Owain Glyndŵr’s uprising",visit), ". In 1405 both Prince Henry and his father, Henry IV, tried to relieve the siege. Neither succeeded. We know the castle suffered badly. Whether the defenders ever surrendered it is ", cite("less certain",monument), "."],
      ["The ", cite("Gamage family",cadw), " inherited Coity in 1411. They built a new gatehouse here. Look through it towards the next arch. Even a visitor admitted at this gate had another to negotiate."]
    ],
    evidence:"The west gate section gives the span. The outer arch, upper chamber, gable and slate covering are reconstructed. The passage follows provisional ground levels. The timber leaves, ironwork, projecting stone courses and attendant are illustrative.",
    source:west
  },
  {
    key:"overview", title:"Two wards, one road",
    paragraphs:[
      ["Trace the long outer yard with your eye. Beyond it, the smaller enclosure curves around the hilltop. That curve may be our oldest clue."],
      ["Imagine lifting away the stone walls. An early castle here probably had a ditch encircling a bank topped with timber defences. Archaeologists call that a ", cite("ringwork",monument), ". By the end of the twelfth century the inner defences were largely stone. The outer yard still relied on timber."],
      ["Now follow the track between the two enclosures, or wards. A ditch once cut right across your route. ", cite("Fifteenth-century builders",cadw), " filled it in. That easy, continuous road is one of the youngest things in the view."]
    ],
    evidence:"Cadw describes an early ringwork and bailey. The precise fit of the plan to modern terrain remains provisional. The trees, paths and wear show one possible setting.",
    source:monument
  },
  {
    key:"barn", title:"Under a long roof",
    paragraphs:[
      ["Find the little roof jutting out into the yard. It marks the middle of a ", cite("barn seven bays long",cadw), "."],
      ["A bay is the space between two supports. Count the porch as one, then allow three bays on either side. The builders tucked this long building against the south wall of the outer yard."],
      ["Here’s a puzzle. How could someone standing outside the castle guess the length of a building hidden behind that wall? The stone supports on the far side, called ", cite("buttresses",cadw), ", repeat the rhythm of the bays within. They help us read the plan even after the roof has gone."]
    ],
    evidence:"The porch, buttresses and seven bays can be traced at ground level. The height of the barn walls and the sweep of the slate roof are our interpretation.",
    source:cadw
  },
  {
    key:"carrier", title:"A delivery at the porch",
    paragraphs:[
      ["Imagine bringing a basket of fruit to the barn. A person at the porch gives us a measure of the building that metres alone can’t convey."],
      ["It takes just a few steps to leave the broad track and reach the porch. A cartload of timber would need room to turn and somewhere to stack the load. Where would you put it to keep the road clear?"],
      ["There was another way in. During the rebuilding, the Gamages turned a tower in this south wall into ", cite("a gatehouse",cadw), ". The ", cite("drawing of the south gate",west), " shows the route squeezed to one side of the old tower. We’re about to find a similar arrangement on the way into the inner ward."]
    ],
    evidence:"The plan records the barn. The carrier, journey, clothes and provisions are imagined. We borrowed the costume from the Ogmore scene to give a sense of scale. We have no record of this delivery.",
    source:cadw
  },
  {
    key:"middle", title:"A turn by the keep",
    paragraphs:[
      ["The arch sits to one side of the gatehouse. A ", cite("guardroom",gate), " takes up most of the space beside the passage."],
      ["From the outer yard the route looks almost straight. Look again where the gatehouse meets the keep. The passage crosses the wall ", cite("at an angle",cadw), ". A visitor would spend nearly ten metres under cover before emerging into the inner ward."],
      ["Find the small opening between the guardroom and the passage on the ", cite("ground-floor plan",gate), ". Picture the changing light as a visitor passes that doorway. Someone inside could watch each arrival without once stepping out into the road."]
    ],
    evidence:"The measured passage runs for about 9.7 metres. The guardroom survives mainly at low level. The vault, upper room, gate leaves and grille are interpretations.",
    source:gate
  },
  {
    key:"keep", title:"A tower grows",
    paragraphs:[
      ["Follow the wall to the keep. A narrower building projects beyond the old line of defence. It gave the household ", cite("three more floors",cadw), "."],
      ["The ", cite("Turbervilles",monument), " already had a stone keep here by the end of the twelfth century. Two centuries later the tower had gained an annexe on its north side. Traces of lime plaster still cling to the inside of the walls. Imagine how different these rooms would look in a pale coat of plaster."],
      ["Look at a ", cite("slice through the keep",keep), " and trace a line straight down through the middle of the tower. What carries the weight of two stone ceilings, one above the other? Let’s go inside."]
    ],
    evidence:"The sections and surviving masonry guide the lower walls. The roof and upper openings are provisional. Later Tudor windows and an extra storey are omitted from this interpretation.",
    source:keep
  },
  {
    key:"vault", title:"The weight of stone",
    paragraphs:[
      ["Look where the heavy ribs fan out from the pier. There’s a ", cite("second eight-sided pier",cadw), " standing directly above this one."],
      ["We’re in the undercroft, the room below the main floor. The ", cite("walls",gate), " are nearly two metres thick in places. A central pier divides the span so the builders could cover the room in smaller sections."],
      ["Follow the pier up to the point where the ribs seem to grow out of one neck of stone. Those beginnings are called springers. Even when a ceiling falls, the ", cite("surviving springers",keep), " can tell us which way each arch ran. Remember the square edges of the ribs here."]
    ],
    evidence:"The pier and springing points survive. The heavy, plain rib profile follows the listing. The completed rib runs, individual stones and infill are inferred.",
    source:keep
  },
  {
    key:"upper-vault", title:"A finer edge",
    paragraphs:[
      ["One floor higher, the same idea looks different. Notice the narrow band of light along the edge of each rib."],
      ["The masons cut away the sharp corners. This sloping face is called a ", cite("chamfer",cadw), ". It catches the light as you move, making the ribs look slimmer than the ones below."],
      ["Picture the pier you left downstairs. The ", cite("two piers",keep), " line up so that the upper one passes its load straight down to the lower one. Both rooms share that ingenious arrangement. Yet someone took the trouble to finish this ceiling more finely. Which visitors do you imagine were invited upstairs?"]
    ],
    evidence:"Cadw distinguishes the plain lower ribs from the chamfered ones above. The window light is representative. The optional inspection light is a viewing aid.",
    source:keep
  },
  {
    key:"inner", title:"The household court",
    paragraphs:[
      ["The hall, kitchen and chapel follow the bend in the curtain wall. Under these roofs, a flight of stairs could take you up to dinner."],
      ["To reach the hall you turned into a ", cite("passage",south), " from the yard and climbed a winding stair. Guests ate above a vaulted cellar. Nearby, a tower projected over the ditch. It housed the household’s ", cite("latrines",monument), "."],
      ["What would you have to drink? Under the kitchen, a circle of masonry survives with flues spreading out like spokes. Cadw identifies it as the base of a ", cite("kiln for drying malt",cadw), ", an ingredient in ale."]
    ],
    evidence:"The plan shows how the rooms connect. The stair and kiln are described here but omitted from the model. The roofs, upper walls, doors, shutters and hall chimney remain provisional.",
    source:south
  },
  {
    key:"chapel", title:"Two roof lines",
    paragraphs:[
      ["The stonework above the chapel window preserves ", cite("two roof lines",cadw), ". Which one would you choose to put back?"],
      ["The lower line belongs to the fourteenth century. A later gable gives the chapel a steeper profile. We’ve chosen that higher line for our visit to Coity around 1500."],
      ["In the 3D tour, try changing the chapel roof in Settings. Watch the ridge move against the same stretch of curtain wall. Then compare the ", cite("east window drawing",chapel), " with the ", cite("plan of the chapel",south), ". One tells you how the building rose above the yard. The other tells you how little floor space it occupied."]
    ],
    evidence:"The taller gable is our choice for around 1500. The model raises the ridge by 1.1 metres at the same eaves. That difference is an estimate.",
    source:cadw
  },
  {
    key:"gate-reverse", title:"A second way out",
    paragraphs:[
      ["Beyond the open passage, a timber deck leads towards the churchyard. The arch on this side is remarkably plain."],
      ["At the west gate you had to cross two wards to reach the household. This ", cite("fifteenth-century entrance",cadw), " offered a much shorter route. Look up into the shadow and you can make out the teeth of a raised portcullis."],
      ["Follow the ", cite("passage",portal), " with your eye. It broadens behind the arch, then narrows again at the far end. Would the same cart that fitted through the west gate make it all the way through?"]
    ],
    evidence:"The survey shows the simpler inner opening and stepped passage. The completed lining, portcullis, paving, sill and timber crossing are interpretations.",
    source:portal
  },
  {
    key:"portal", title:"The churchward face",
    paragraphs:[
      ["From the bridge the gate makes a different impression. A square recess frames the point of the arch. Look up at the stone bar dividing the window in two."],
      ["Remember the cart we brought through the west gate? There we had ", cite("three and a quarter metres",west), ". Here the ", cite("outer doorway",portal), " is barely a metre and eighty centimetres across. A cart two metres wide would have to go the long way round."],
      ["The builders took care over the face people saw coming from the church. Think back to the plain arch on the inside. The gate that gave the household its shortest route also gave visitors a handsome first impression."],
      ["By the middle of the eighteenth century, Coity was ", cite("largely in ruins",cadw), ". Yet you can still compare those two entrances and work out which road a carter might have chosen."]
    ],
    evidence:"The outer doorway, recess and paired lights follow the measured elevation. The parapet, stone colours, individual courses and deck remain provisional.",
    source:portal
  }
];

for (const chapter of chapters) {
  const refs = new Set([chapter.source, cadw]);
  for (const part of chapter.paragraphs.flat()) if (part.href) refs.add(part.href);
  chapter.sources = Array.from(refs, href => [records.get(href),href]);
}

const plain = parts => parts.map(part => part.text ?? part).join("");
export const stops = chapters.map(chapter => ({
  ...chapter, id:chapter.key, view:chapter.key === "entrance" ? "west" : chapter.key,
  intro:plain(chapter.paragraphs[0]), story:chapter.paragraphs.slice(1).map(plain).join(" ")
}));
