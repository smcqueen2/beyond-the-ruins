// One reading for the 3D panel, the optional voice and the illustrated guide.
// The last two paragraphs distinguish the evidence from the reconstruction.
const monument = ['Cadw · Newcastle Castle, GM063', 'https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=4354&lang=en'];
const listing = ['Cadw · architectural listing 11313', 'https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=11313&lang=en'];
const visit = ['Cadw · visiting Newcastle Castle', 'https://cadw.gov.wales/visit/places-to-visit/newcastle-castle'];
const afan = ['Calon Afan · the princes of Afan, 1183–89', 'https://calonafan.org/en/our-projects/princes-of-afan/chapter-8-time-line-of-events-relating-to-the-princes-of-afan/'];
const gerald = ['Gerald of Wales · A journey through Wales, chapter VIII', 'https://www.gutenberg.org/cache/epub/1148/pg1148-images.html#citation65'];
const survey = ['Royal Commission · west tower plan, drawing (g) at bottom right', 'https://medievalheritage.eu/en/main-page/heritage/wales/bridgend-newcastle-castle/'];
const plan = ['Ministry of Works · 1949 castle plan', 'https://commons.wikimedia.org/wiki/File:Newcastle_Bridgend_Plan.jpg'];
const exterior = ['Photograph · doorway detail', 'https://commons.wikimedia.org/wiki/File:Romanesque_gateway_to_Bridgend_Castle_-_geograph.org.uk_-_7823273.jpg'];
const interior = ['Photograph · the gate from inside', 'https://commons.wikimedia.org/wiki/File:Newcastle_Castle,_Bridgend,_Interior_of_south_wall,_Portal_with_mural_towers,_St_Illtyd_Church_behind.JPG'];
const tower = ['Photograph · west tower', 'https://www.uksouthwest.net/bridgend/newcastle-castle/newcastle-west-tower.html'];
const east = ['Photograph · east wall', 'https://www.uksouthwest.net/bridgend/newcastle-castle/newcastle-east-wall.html'];

// Visual prompts and source notes sit outside the recorded reading.
const courtyard = {
  today: 'Watch the gap beside the gravel. Choose Beyond the ruins to see it become a doorway.',
  castle: 'The long roof could have sheltered a hall. Both timber buildings are conjectural.',
  evidence: 'The 1949 guide describes one hearth above another and suggests a timber-framed hall here in the 1100s. Cadw puts the surviving hall foundations a little later, perhaps in the early 1200s. We have imagined an earlier hall with its door facing the yard. Only short stretches of wall survive from the detached building to the north. Its date and use are unknown. The low curved wall shows what might have been left when the curtain went up.',
  sources: [
    ['Ministry of Works · O’Neil, Description, PDF p. 6', 'https://archive.org/download/newcastle-bridgend-glamorgan/NewcastleBridgendGlamorgan_Images.pdf#page=6'],
    ['Medieval Heritage · courtyard buildings, end of Architecture', survey[1]],
  ],
};

function chapter(key, title, primary, write, comparison) {
  const sources = [primary];
  const link = (text, source) => {
    if (!sources.includes(source)) sources.push(source);
    return { text, href: source[1] };
  };
  const paragraphs = write(link);
  if (comparison) sources.push(...comparison.sources);
  return { key, title, paragraphs, sources, comparison, evidence: comparison?.evidence };
}

export const chapters = [
  chapter('ruins', 'On Newcastle Hill', monument, link => [
    ['Look above the steps. How many arches can you see over this one doorway?'],
    ['Newcastle’s ', link('carved Norman doorway', monument), ' still stands above the River Ogmore in Bridgend. Henry II once held this fortress. Step beyond the ruins and discover why a river crossing mattered to a king.'],
    ['The ', link('eight steps', visit), ' up to the gateway are modern. The wide window to the left belongs to the south tower’s later life as a home. Watch what happens to it as the clock turns back.'],
    ['We’re going back to about 1190. The neighbouring ', link('church of St Illtyd', listing), ' and the streets of Bridgend are outside this reconstruction.'],
  ]),
  chapter('overview', 'Watching the Ogmore crossing', monument, link => [
    ['Trace the bends in the wall. They enclose the hilltop in a rough circle, yet the masons built it in straight lines.'],
    ['Down in the valley, the Ogmore stood between travellers and the road into Glamorgan. From here, a lookout could watch the ', link('river crossing', visit), '. Coity and Ogmore castles guarded other ways in.'],
    ['In the 1180s, the Welsh lord ', link('Morgan ap Caradog', afan), ' helped lead attacks on Newcastle and other strongholds. Within a few years, he would be holding this very castle. Look for the doorway in the curve of the wall. Who would open it for him?'],
    ['A castle hereabouts is ', link('recorded in 1106', monument), '. We don’t know the exact site. Cadw suggests these stone defences took shape in the 1180s, when Henry II held Newcastle.'],
    ['The ', link('1949 plan', plan), ' fixes the bends in the walls. The height of each stretch in 1190 is an estimate.'],
  ]),
  chapter('gateway', 'Two arches, one entrance', listing, link => [
    ['Start with the great round arch. Inside it a much flatter curve spans the doorway. Can you pick out the tiny panels around it?'],
    ['A mason cut each ', link('little rectangle', exterior), ' into pale Sutton stone. Look for dots between the panels. Historians call them pellets. Cadw knows of ', link('no other decoration quite like this', monument), ' in Glamorgan.'],
    ['A plain opening would have let you through just as well. Imagine the message all that careful carving sent to a visitor waiting outside. Keep the pattern in mind as we go over the wall.'],
    ['The ', link('architectural listing', listing), ' dates the gateway to around 1175–80. Both arches survive. Our approach slope is an estimate.'],
    ['Look for the same pale stone at the corners of the towers. We have left the opening clear because the medieval gate fittings remain uncertain.'],
  ]),
  chapter('ward', 'The other face of the gate', monument, link => [
    ['Look back at the arch. Where have all the carved panels gone?'],
    ['The ', link('courtyard face', interior), ' is plain. The masons put their finest work where people seeking entry would see it. In 1189, one of the men who had attacked Newcastle gained entry by a remarkable turn of events.'],
    ['Henry’s son ', link('John gave Newcastle to Morgan ap Caradog', afan), '. Imagine Morgan here, looking back at the gateway he had once faced from outside.'],
    ['Parts of the south tower beside the gateway still rise three storeys. ', link('Tudor windows and fireplaces', monument), ' were added in the late 1500s, when the tower became a more comfortable home.'],
    ['The people, cart, casks and pottery in the yard are imagined. Use them to judge the scale of the two towers as we turn towards the western one.'],
  ]),
  chapter('west-ward', 'A doorway into the west tower', survey, link => [
    ['Look at the doorway, then follow the stonework down. See how the foot of the tower spreads out on either side?'],
    ['The tower measures nearly nine metres across on the outside. Now picture the room you could enter from here. How many paces would it take to cross it?'],
    ['About five long strides. In the ', link('ground-floor plan', survey), ', almost four metres of that outside width disappear into the thickness of the two walls.'],
    ['Only the ', link('ground floor survives', monument), '. The five-metre room and the thickness of the walls are estimates from the survey.'],
    ['The ', link('surviving entrance', tower), ' gives us a starting point. We’ve imagined the short flight of steps to meet the threshold. On the opposite side of the room is a very different opening.'],
  ]),
  chapter('west', 'A slit in the stone', survey, link => [
    ['Find the narrow slit on the outer face. How much daylight could it possibly let in?'],
    ['Look at ', link('drawing (g)', survey), ', the little plan of the west tower. See how the sides of the opening fan out towards the room? That widening is called a splay. It allows light to spread and gives someone inside room to change their angle of view.'],
    ['In our model the gap outside is about the span of a hand, 24 centimetres. Inside, it opens to more than a metre.'],
    ['Those widths are estimates from the plan. The heights of the top and bottom of the slit are more uncertain.'],
    ['Compare the ', link('ruin', tower), ' with the complete tower. The upper floor and battlements are one possible solution. The opposite side of the castle presents a different puzzle. There, a whole wall has lost its outer skin.'],
  ]),
  chapter('bluff', 'Where the facing fell away', monument, link => [
    ['Follow the long eastern wall above the slope. Switch to the present day and look for the rough stone beneath the smooth outer courses.'],
    ['The masons built a wall with two faces and a core between them. All along this stretch the ', link('outer facing has gone', monument), '. The remains let you see work that was meant to stay hidden.'],
    ['Remember Morgan? In 1188 he guided a party along the coast towards the River Neath. One traveller, ', link('Gerald of Wales', gerald), ', tells us that his packhorse sank in quicksand. They got the horse out, but his books suffered.'],
    ['Gerald was describing ', link('another crossing, further west', afan), '. His story gives us an idea of the value of knowing where to cross a river and whom to trust as a guide.'],
    ['Compare the ', link('east wall photograph', east), ' with our reconstruction. The outline follows the survey. How far the facing projected from the core remains uncertain.'],
  ]),
  chapter('foundations', 'Several centuries in one courtyard', monument, link => [
    ['Look for the rounded corner among the low foundations in the south-east. Could this be the oldest part of the castle?'],
    ['In the 1800s a mound of stones was recorded here. The historian G. T. Clark thought it was the wreckage of a keep, the main tower of an earlier castle.'],
    ['Compare the ', link('scheduled monument record', monument), ' with the ', link('listed building description', listing), '. One suggests a keep here. The other places its remains to the west. We’ve left the question open.'],
    ['The ', link('1949 plan', plan), ' shows walls from several periods. The smaller building further north on the same side may date to the early 1200s. The gravel marks out the rooms as you see them today.'],
    ['In ', link('1217', monument), ', Newcastle passed to the lords of Coity. They already had a home nearby and little reason to rebuild this one. That may help explain why, after more than eight centuries, you can still find both arches over a single doorway.'],
  ], courtyard),
];
