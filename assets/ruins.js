const ccBySa20 = { label: "CC BY-SA 2.0", url: "https://creativecommons.org/licenses/by-sa/2.0/" };

const confidenceLevels = {
  documented: {
    label: "Documented",
    description: "Directly supported by surviving fabric, surveys or historical records.",
  },
  inferred: {
    label: "Inferred",
    description: "Interpreted from partial evidence or comparable buildings.",
  },
  speculative: {
    label: "Speculative",
    description: "An artistic choice where evidence for that detail is insufficient.",
  },
};

/**
 * Link a confidence note to the research maintained alongside the castle.
 * @param {string} id Stable catalogue ID and castle directory name.
 * @returns {{ label: string, url: string }} Source for the detail page.
 */
function castleEvidence(id) {
  return {
    label: "Beyond the Ruins · Evidence and interpretation",
    url: `https://github.com/smcqueen2/beyond-the-ruins/blob/main/castles/${id}/evidence/README.md`,
  };
}

const coityCadw = { label: "Cadw · Castell Coety", url: "https://cadw.gov.wales/visit/places-to-visit/castell-coety" };
const coityListing = {
  label: "Cadw · Coity Castle listed building record (11254)",
  url: "https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=11254",
};
const coityPlan = {
  label: "Cadw · Coity Castle ground plan at People’s Collection Wales",
  url: "https://www.peoplescollection.wales/items/575074",
};
const coitySurvey = {
  label: "Royal Commission · Coity plans and sections reproduced by Medieval Heritage",
  url: "https://medievalheritage.eu/en/main-page/heritage/wales/coity-castle/",
};
const newcastleCadw = { label: "Cadw · Newcastle Castle", url: "https://cadw.gov.wales/visit/places-to-visit/newcastle-castle" };
const newcastleSchedule = {
  label: "Cadw · Newcastle Castle scheduled monument record (GM063)",
  url: "https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=4354",
};
const newcastlePlan = {
  label: "Ministry of Works · 1949 Newcastle Castle plan",
  url: "https://commons.wikimedia.org/wiki/File:Newcastle_Bridgend_Plan.jpg",
};
const newcastleTowerSurvey = {
  label: "Royal Commission tower plans and sections · reproduced by Medieval Heritage",
  url: "https://medievalheritage.eu/en/main-page/heritage/wales/bridgend-newcastle-castle/",
};
const newcastleWestPhoto = {
  label: "UK Southwest · surviving west tower",
  url: "https://www.uksouthwest.net/bridgend/newcastle-castle/newcastle-west-tower.html",
};
const newcastleEastPhoto = {
  label: "UK Southwest · east curtain on the bluff",
  url: "https://www.uksouthwest.net/bridgend/newcastle-castle/newcastle-east-wall.html",
};
const newcastleFoundations = {
  label: "UK Southwest · surviving south-east foundations",
  url: "https://www.uksouthwest.net/bridgend/newcastle-castle/newcastle-southeast-foundations.html",
};
const ogmoreCastleRecord = {
  label: "Cadw · Ogmore Castle scheduled monument record (GM037)",
  url: "https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2234&lang=en",
};
const ogmoreCrossingRecord = {
  label: "Cadw · Ogmore stepping stones scheduled monument record (GM184)",
  url: "https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2875&lang=en",
};
const ogmoreEvidenceNotes = castleEvidence("ogmore");
const ogmoreViewerNotes = {
  label: "Ogmore viewer · Reconstruction notes",
  url: "https://github.com/smcqueen2/beyond-the-ruins/blob/main/castles/ogmore/threejs/README.md#what-carries-over",
};
const kenfigSchedule = {
  label: "Cadw · Kenfig Castle and Medieval Town scheduled monument record (GM042)",
  url: "https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2235",
};
const kenfigWalk = {
  label: "Wales Coast Path · Kenfig National Nature Reserve",
  url: "https://www.walescoastpath.gov.uk/plan-your-visit/itineraries/circular-walks/bridgend/kenfig-national-nature-reserve/?lang=en",
};
const llanblethianCadw = {
  label: "Cadw · Llanblethian Castle",
  url: "https://cadw.gov.wales/visit/places-to-visit/llanblethian-castle",
};
const pennardListing = {
  label: "Cadw · Pennard Castle listed building record (11539)",
  url: "https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=11539",
};
const swanseaSchedule = {
  label: "Cadw · Swansea Castle scheduled monument record (GM012)",
  url: "https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=3759&lang=en",
};
const carregCennenCadw = {
  label: "Cadw · Castell Carreg Cennen",
  url: "https://cadw.gov.wales/visit/places-to-visit/castell-carreg-cennen",
};
const carregCennenHistory = {
  label: "Cadw · More about Carreg Cennen",
  url: "https://cadw.gov.wales/more-about-carreg-cennen",
};
const dinefwrCadw = {
  label: "Cadw · Castell Dinefwr",
  url: "https://cadw.gov.wales/visit/places-to-visit/castell-dinefwr",
};
const dinefwrSchedule = {
  label: "Cadw · Dinefwr Castle scheduled monument record (CM029)",
  url: "https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=678&lang=en",
};
const kidwellyCadw = {
  label: "Cadw · Kidwelly Castle",
  url: "https://cadw.gov.wales/visit/places-to-visit/kidwelly-castle",
};
const chepstowCadw = {
  label: "Cadw · Chepstow Castle",
  url: "https://cadw.gov.wales/visit/places-to-visit/chepstow-castle",
};
const whiteCastleCadw = {
  label: "Cadw · White Castle",
  url: "https://cadw.gov.wales/visit/places-to-visit/white-castle",
};

const catalogue = {
  ruins: [
    {
      id: "coity",
      name: "Coity Castle",
      area: "Bridgend area, South Wales",
      image: {
        path: "assets/photos/coity.webp",
        alt: "The grass-covered ward and ruined walls of Coity Castle, seen from the west gate",
        title: "Ruins of Coity Castle, viewed from the West Gate",
        author: "John Lord",
        source: "https://commons.wikimedia.org/wiki/File:Ruins_of_Coity_Castle,_viewed_from_the_West_Gate_(geograph_2125809).jpg",
        license: ccBySa20,
      },
      status: "in-progress",
      destination: "ruin.html?castle=coity",
      preview: "castles/coity/threejs/Coity.html",
      summary: "The ruined keep and curtain walls stand beside the village of Coity. The surviving stonework records centuries of rebuilding, including changes in the 14th and 15th centuries.",
      visit: coityCadw.url,
      confidence: [
        {
          feature: "Stone keep and main curtain wall",
          level: "documented",
          basis: "The surviving ruins include the stone keep and main curtain wall. Cadw describes both as additions from the late 12th century.",
          sources: [coityCadw, castleEvidence("coity")],
        },
        {
          feature: "Later rebuilding",
          level: "documented",
          basis: "Cadw records major rebuilding in the 14th century and again in the 15th century, after Owain Glyndŵr’s siege. This supports the rebuilding dates in the ruin description.",
          sources: [coityCadw],
        },
        {
          feature: "Two wards, gates and domestic range",
          level: "documented",
          basis: "Cadw’s plan and description locate the west entrance, middle gate beside the keep, north-east gate facing the church, and the buildings along the south curtain. The viewer uses a provisional alignment to the surviving ruins.",
          sources: [coityPlan, coityListing],
        },
        {
          feature: "Keep vault supports and gatehouse openings",
          level: "documented",
          basis: "The measured drawings record two stacked octagonal piers and surviving vault springing in the keep. They locate the middle gate passage beside its guardroom and record the surviving north-east gate openings, dressings and corbels.",
          sources: [coitySurvey, coityListing],
        },
        {
          feature: "Sandstone facing and gate fittings",
          level: "inferred",
          basis: "The rubble sandstone and cut dressings are recorded in surviving fabric. Individual courses and colours are representative. The measured passages guide the placement of reconstructed timber grilles and doors, with their form and ironwork highlighted as inferred.",
          sources: [coitySurvey, coityListing],
        },
        {
          feature: "Lost vaults, upper walls, roofs and crossings around 1500",
          level: "inferred",
          basis: "The model completes the keep vaults and estimates the lost storey heights, roof pitches, parapets and bridge fittings. The later chapel gable is the default. The viewer can highlight inferred details, hide the roofs or compare the earlier chapel roof profile.",
          sources: [coitySurvey, coityListing],
        },
        {
          feature: "Approach surfaces, planting and barn supplies",
          level: "speculative",
          basis: "Modern LiDAR supplies the ground levels and surviving ditch. Cadw records stone paving in the inner ward. The paving layout, worn tracks, planting and optional barn supplies illustrate one possible setting around 1500.",
          sources: [coityListing],
        },
      ],
    },
    {
      id: "newcastle",
      name: "Newcastle Castle",
      area: "Bridgend area, South Wales",
      image: {
        path: "assets/photos/newcastle.webp",
        alt: "The Norman doorway in the stone curtain wall of Newcastle Castle",
        title: "Bridgend: Newcastle Castle",
        author: "Lewis Clarke",
        source: "https://commons.wikimedia.org/wiki/File:Bridgend_,_Newcastle_Castle_-_geograph.org.uk_-_4153593.jpg",
        license: ccBySa20,
      },
      status: "in-progress",
      destination: "ruin.html?castle=newcastle",
      preview: "castles/newcastle/threejs/Newcastle.html",
      summary: "Newcastle stands on a hill above Bridgend. Its carved Norman doorway is part of the surviving stonework from a late 12th-century rebuilding.",
      visit: newcastleCadw.url,
      confidence: [
        {
          feature: "Norman doorway and surviving masonry",
          level: "documented",
          basis: "The Norman doorway survives in the entrance wall. A semicircular arch frames the recessed segmental opening. The model checks its span, rise and springing against the published survey and uses photographs to interpret the details.",
          sources: [newcastleSchedule, newcastleTowerSurvey, castleEvidence("newcastle")],
        },
        {
          feature: "Ward, towers and eastern bluff",
          level: "documented",
          basis: "The south and west towers project from the straight curtain sections. The model uses the 1949 plan to place them and modern LiDAR for the hill. The survey of the south tower guides its footprint, thick walls and sloped base.",
          sources: [newcastleSchedule, newcastlePlan, newcastleTowerSurvey],
        },
        {
          feature: "West tower chamber and adjoining curtain",
          level: "documented",
          basis: "The surveyed plan shows a square chamber and a slit that widens into the chamber. The surviving walls guide the tower base and its joins with the curtain. The viewer estimates the slit’s height and completes the ward entrance above the surviving wall.",
          sources: [newcastleTowerSurvey, newcastleWestPhoto, newcastleSchedule],
        },
        {
          feature: "North and east curtain profiles",
          level: "inferred",
          basis: "The surviving north curtain rises above the low eastern stretches. The east wall’s battered base extends down the bluff. The model uses the standing masonry and modern LiDAR to estimate the surviving crest and the base on the slope.",
          sources: [newcastleSchedule, newcastleEastPhoto],
        },
        {
          feature: "Courtyard foundation traces",
          level: "documented",
          basis: "A fragmentary detached building survives in the north, with two foundation groups beside the east curtain. The viewer shows their low remains across several periods. The smaller eastern building may be an early 13th-century hall, and the purpose of the rounded south-east building remains open.",
          sources: [newcastlePlan, newcastleSchedule, newcastleFoundations],
        },
        {
          feature: "Completed curtain and approach",
          level: "inferred",
          basis: "Surviving wall and batter sections guide the massing. The entry uses an illustrative earth grade. The steps at the ruins today are modern.",
          sources: [newcastleSchedule, newcastlePlan],
        },
        {
          feature: "Wall tops and upper tower profiles",
          level: "speculative",
          basis: "The parapets, upper storeys, south tower slit and tower decks are provisional. Use the viewer’s reconstructed masonry checkbox to inspect the lower massing and portal.",
          sources: [newcastleSchedule],
        },
      ],
    },
    {
      id: "ogmore",
      name: "Ogmore Castle",
      area: "Bridgend area, South Wales",
      image: {
        path: "assets/photos/ogmore.webp",
        alt: "Ogmore Castle’s ruins across the River Ewenny beside the stepping stones",
        title: "Ogmore Castle, viewed across the Ewenny River",
        author: "Joseph French",
        source: "https://commons.wikimedia.org/wiki/File:Ogmore_Castle,_viewed_across_the_Ewenny_River_-_geograph.org.uk_-_8414496.jpg",
        license: ccBySa20,
      },
      status: "ready",
      destination: "castles/ogmore/threejs/Ogmore.html#entrance",
      viewerAction: "Take the 3D tour",
      summary: "Ogmore Castle looks out over the stepping stones across the River Ewenny. The interactive reconstruction explores how the castle and its courtyard might have looked around 1280.",
      visit: "https://cadw.gov.wales/visit/places-to-visit/ogmore-castle",
      confidence: [
        {
          feature: "Keep footprint and curtain wall",
          level: "documented",
          basis: "The surviving keep and curtain wall inform the plan used to place them in the model.",
          sources: [ogmoreCastleRecord, ogmoreEvidenceNotes],
        },
        {
          feature: "Location of the stepping-stone crossing",
          level: "documented",
          basis: "Cadw records the surviving stepping stones across the Ewenny. The model uses this crossing as its reference, with illustrative water height and individual stone positions.",
          sources: [ogmoreCrossingRecord, ogmoreViewerNotes],
        },
        {
          feature: "The moat at high tide",
          level: "inferred",
          basis: "The river could fill the ditch at high tide. The demonstration raises the water over the model terrain. Its depth and timing are illustrative and give no indication of today’s crossing conditions.",
          sources: [{label: "Heneb · Ogmore Castle", url: "https://archwilio.org.uk/her/chi3/report/page.php?watprn=GGAT00234m"}],
        },
        {
          feature: "The surviving walls in 3D",
          level: "inferred",
          basis: "The taller south-west face of the keep and eastern curtain, the gate and the low hall walls follow Cadw’s description. The viewer cuts back the reconstructed stonework to suggest the ruin. Its broken edges, surroundings and restoration sequence are approximate.",
          sources: [{label: "Cadw · Architectural listing", url: "https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=21793&lang=en"}],
        },
        {
          feature: "People, sheep and the handcart",
          level: "speculative",
          basis: "The household, belted tunics, hoods, animals and delivery of firewood suggest a working castle. The individuals, clothing colours and routes are imagined.",
          sources: [],
        },
        {
          feature: "Keep upper levels, roof and battlements",
          level: "inferred",
          basis: "The surviving masonry fixes the location of the keep. The upper levels, roofline and battlements complete the lost parts of the building using the working plan and architectural interpretation.",
          sources: [ogmoreCastleRecord, ogmoreEvidenceNotes],
        },
        {
          feature: "Timber lodging over the eastern undercroft",
          level: "inferred",
          basis: "The recorded undercroft locates the eastern range. The timber lodging above it is one interpretation of the lost upper structure.",
          sources: [ogmoreCastleRecord, ogmoreViewerNotes],
        },
        {
          feature: "Three rooms in the south range",
          level: "inferred",
          basis: "The model divides the range into three rooms. The western partition is less certain and appears as a dashed line on the plan. The range may have been built after 1280.",
          sources: [
            { label: "Cadw · Ogmore Castle ground plan", url: "https://www.peoplescollection.wales/items/575065" },
            { label: "Ogmore viewer · South range evidence", url: "https://github.com/smcqueen2/beyond-the-ruins/blob/main/castles/ogmore/threejs/South-range.md" },
          ],
        },
        {
          feature: "Drawbridge mechanism",
          level: "inferred",
          basis: "Cadw identifies drawbridge supports and a guide describes a probable pit on the castle side. The pivot, weighted timber frame, chains and fixed approach are a possible reconstruction.",
          sources: [
            { label: "Cadw · Ogmore Castle listed building record", url: "https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=21793" },
            { label: "Department of the Environment · Ogmore Castle, 1974, p. 4", url: "https://www.peoplescollection.wales/sites/default/files/chs02965OgmoreCastlehistory1974_0.pdf#page=4" },
            ogmoreEvidenceNotes,
          ],
        },
        {
          feature: "Outer palisade and courtyard furnishings",
          level: "speculative",
          basis: "The palisade, barrels, benches and other yard objects illustrate a possible working courtyard. Their particular form and placement are artistic choices.",
          sources: [ogmoreEvidenceNotes, ogmoreViewerNotes],
        },
        {
          feature: "Chaworth banner on the keep",
          level: "speculative",
          basis: "The design draws on Patrick de Chaworth’s arms. Flying it from this part of Ogmore Castle at the date shown is conjectural.",
          sources: [ogmoreViewerNotes],
        },
        {
          feature: "River height and atmosphere",
          level: "speculative",
          basis: "The water level and the light, smoke and wind in the scene are artistic settings selected to evoke a moment around 1280.",
          sources: [ogmoreEvidenceNotes, ogmoreViewerNotes],
        },
      ],
    },
    {
      id: "kenfig",
      name: "Kenfig Castle",
      area: "Bridgend area, South Wales",
      image: {
        path: "assets/photos/kenfig.webp",
        alt: "A low stone wall of Kenfig Castle’s keep among brambles and dune scrub",
        title: "Kenfig Castle",
        author: "Alan Hughes",
        source: "https://commons.wikimedia.org/wiki/File:Kenfig_Castle_-_geograph.org.uk_-_5211087.jpg",
        license: ccBySa20,
      },
      status: "researching",
      destination: "ruin.html?castle=kenfig",
      summary: "Fragments of a rectangular keep rise among the dunes at Kenfig. The castle stood beside a fortified medieval town, much of which now lies under sand.",
      visit: kenfigWalk.url,
      confidence: [
        {
          feature: "Keep and town defences",
          level: "documented",
          basis: "The scheduled monument record gives the keep a footprint of roughly 14 by 15 metres. It traces the town’s bank and ditch to where the earthworks disappear beneath the dunes.",
          sources: [kenfigSchedule, castleEvidence("kenfig")],
        },
        {
          feature: "Buried medieval settlement",
          level: "documented",
          basis: "The old settlement was overwhelmed by drifting sand in the 15th century. The Wales Coast Path guide shows the route to the castle ruins from the modern village.",
          sources: [kenfigSchedule, kenfigWalk],
        },
      ],
    },
    {
      id: "llanblethian",
      name: "Llanblethian Castle",
      area: "Vale of Glamorgan",
      image: {
        path: "assets/photos/llanblethian.webp",
        alt: "The ruined stone gatehouse of Llanblethian Castle above a grassy bank",
        title: "St Quentin’s Castle, Llanblethian",
        author: "Chris Andrews",
        source: "https://commons.wikimedia.org/wiki/File:St_Quentin%27s_Castle,_Llanblethian_-_geograph.org.uk_-_4980724.jpg",
        license: ccBySa20,
      },
      status: "researching",
      destination: "ruin.html?castle=llanblethian",
      summary: "Also called St Quintin’s Castle, this ruin near Cowbridge retains a twin-towered gatehouse and part of its northern curtain wall.",
      visit: llanblethianCadw.url,
      confidence: [
        {
          feature: "Gatehouse and northern wall",
          level: "documented",
          basis: "Cadw identifies both as prominent standing remains of the castle, which it dates to the early 14th century and tentatively attributes to Gilbert de Clare.",
          sources: [llanblethianCadw, castleEvidence("llanblethian")],
        },
        {
          feature: "Possible earlier keep",
          level: "inferred",
          basis: "Remains of a thick-walled building survive on a mound inside the enclosure. Cadw suggests they may belong to an earlier keep.",
          sources: [llanblethianCadw],
        },
      ],
    },
    {
      id: "pennard",
      name: "Pennard Castle",
      area: "Swansea and Gower",
      image: {
        path: "assets/photos/pennard.webp",
        alt: "A sandy path beside Pennard Castle’s ruined gatehouse above Three Cliffs Bay",
        title: "Pennard Castle above Three Cliffs Bay",
        author: "Alan Hughes",
        source: "https://commons.wikimedia.org/wiki/File:Pennard_Castle_above_Three_Cliffs_Bay_-_geograph.org.uk_-_7750856.jpg",
        license: ccBySa20,
      },
      status: "researching",
      destination: "ruin.html?castle=pennard",
      summary: "Pennard’s ruined gatehouse and curtain wall stand above Three Cliffs Bay on the Gower Peninsula. The stone defences replaced an earlier earthwork enclosure.",
      visit: "https://www.swansearamblers.org.uk/Self_Guided_Walks_Pages/SGW_U/2010_12_23-Pennard-Castle-SGW_U_Main_Page.php",
      confidence: [
        {
          feature: "Gatehouse and curtain wall",
          level: "documented",
          basis: "The listed building record dates the stone gatehouse and curtain wall to the late 13th or early 14th century. It records the half-round gate towers and later repairs to the south tower.",
          sources: [pennardListing, castleEvidence("pennard")],
        },
        {
          feature: "Earlier ringwork and hall",
          level: "documented",
          basis: "Cadw records a 12th-century ringwork, an enclosure defended by an earth bank and ditch. Excavations revealed a detached stone hall built inside it in the 13th century.",
          sources: [pennardListing],
        },
      ],
    },
    {
      id: "swansea",
      name: "Swansea Castle",
      area: "Swansea and Gower",
      image: {
        path: "assets/photos/swansea.webp",
        alt: "Swansea Castle’s arcaded stone parapet and tower beside a modern high-rise",
        title: "Swansea Castle",
        author: "Kevin Waterhouse",
        source: "https://commons.wikimedia.org/wiki/File:Swansea_Castle_-_geograph.org.uk_-_7157662.jpg",
        license: ccBySa20,
      },
      status: "researching",
      destination: "ruin.html?castle=swansea",
      summary: "The ruins beside Castle Square are part of Swansea’s medieval New Castle. A row of arches crowns the surviving residential block.",
      visit: "https://www.visitswanseabay.com/inspirations/swansea-bay-trails/castle-square-trail/",
      confidence: [
        {
          feature: "Residential blocks and arcaded parapet",
          level: "documented",
          basis: "Cadw dates the New Castle to the late 13th or early 14th century. Two blocks survive, linked by a short stretch of wall. The south block retains its arcaded parapet and the windows of its first-floor hall.",
          sources: [swanseaSchedule, castleEvidence("swansea")],
        },
        {
          feature: "Earlier castle and River Tawe crossing",
          level: "documented",
          basis: "The castle overlooked the original course of the Tawe and its lowest crossing. Excavations north of the standing ruins have found part of the ditch of the earlier motte-and-bailey castle.",
          sources: [swanseaSchedule],
        },
      ],
    },
    {
      id: "carreg-cennen",
      name: "Carreg Cennen Castle",
      area: "Carmarthenshire",
      image: {
        path: "assets/photos/carreg-cennen.webp",
        alt: "Carreg Cennen Castle on a limestone crag above wooded slopes, seen from the south-east",
        title: "Carreg Cennen seen from the southeast",
        author: "Nigel Davies",
        source: "https://commons.wikimedia.org/wiki/File:Carreg_Cennen_seen_from_the_southeast_-_geograph.org.uk_-_211604.jpg",
        license: ccBySa20,
      },
      status: "researching",
      destination: "ruin.html?castle=carreg-cennen",
      summary: "Carreg Cennen crowns a limestone crag above the River Cennen. Its ruins include a twin-towered gatehouse and a vaulted passage leading to a natural cave.",
      visit: carregCennenCadw.url,
      confidence: [
        {
          feature: "Gatehouse and cave passage",
          level: "documented",
          basis: "Cadw identifies the fortified approach, twin towers and vaulted passage leading into the rock. The standing castle probably dates from John Giffard’s rebuilding in the late 13th century.",
          sources: [carregCennenCadw, carregCennenHistory, castleEvidence("carreg-cennen")],
        },
        {
          feature: "Dismantling in 1462",
          level: "documented",
          basis: "Cadw records that Sir Roger Vaughan captured the castle in 1462 during the Wars of the Roses. A large workforce then spent four months dismantling its defences.",
          sources: [carregCennenHistory],
        },
      ],
    },
    {
      id: "dinefwr",
      name: "Dinefwr Castle",
      area: "Carmarthenshire",
      image: {
        path: "assets/photos/dinefwr.webp",
        alt: "Dinefwr Castle’s stone curtain wall and round keep on a wooded hilltop",
        title: "Dinefwr Castle",
        author: "Alan Hughes",
        source: "https://commons.wikimedia.org/wiki/File:Dinefwr_Castle_-_geograph.org.uk_-_6046385.jpg",
        license: ccBySa20,
      },
      status: "researching",
      destination: "ruin.html?castle=dinefwr",
      summary: "Dinefwr was a seat of the Welsh rulers of Deheubarth. Its round keep and curtain walls stand above the Tywi Valley near Llandeilo.",
      visit: dinefwrCadw.url,
      confidence: [
        {
          feature: "Round keep and inner ward",
          level: "documented",
          basis: "Cadw dates most of the standing remains to the 13th century. The high curtain wall encloses the inner ward, where the round keep stands above the foundations of the gatehouse.",
          sources: [dinefwrSchedule, castleEvidence("dinefwr")],
        },
        {
          feature: "Later summerhouse on the keep",
          level: "documented",
          basis: "The keep’s upper part was remodelled as a summerhouse with large windows. The earlier height of the medieval tower remains uncertain.",
          sources: [dinefwrSchedule],
        },
      ],
    },
    {
      id: "kidwelly",
      name: "Kidwelly Castle",
      area: "Carmarthenshire",
      image: {
        path: "assets/photos/kidwelly.webp",
        alt: "The walls and towers of Kidwelly Castle with fields stretching behind them",
        title: "Kidwelly Castle, South Wales",
        author: "Kevin Powell",
        source: "https://commons.wikimedia.org/wiki/File:Kidwelly_Castle,_South_Wales_-_geograph.org.uk_-_3608728.jpg",
        license: ccBySa20,
      },
      status: "researching",
      destination: "ruin.html?castle=kidwelly",
      summary: "Kidwelly’s stone walls overlook the River Gwendraeth. A four-towered inner ward stands inside a second line of defences.",
      visit: kidwellyCadw.url,
      confidence: [
        {
          feature: "Ringwork and stone wards",
          level: "documented",
          basis: "Cadw traces Kidwelly from an early 12th-century timber fortification with a bank and ditch to the stone fortress developed by the Chaworth brothers by the 1280s.",
          sources: [kidwellyCadw, castleEvidence("kidwelly")],
        },
        {
          feature: "Outer gatehouse",
          level: "documented",
          basis: "Cadw attributes the later gatehouse to the Duchy of Lancaster. Its entrance was protected by a drawbridge and portcullis.",
          sources: [kidwellyCadw],
        },
      ],
    },
    {
      id: "chepstow",
      name: "Chepstow Castle",
      area: "Monmouthshire",
      image: {
        path: "assets/photos/chepstow.webp",
        alt: "Chepstow Castle extending along a rocky cliff above the River Wye",
        title: "Chepstow Castle early morning",
        author: "Brassknocker",
        source: "https://commons.wikimedia.org/wiki/File:Chepstow_Castle_early_morning.jpg",
        license: { label: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0/" },
      },
      status: "researching",
      destination: "ruin.html?castle=chepstow",
      summary: "Chepstow Castle stretches along a limestone cliff over the Wye. Work began in 1067, and later owners extended its defences and domestic buildings.",
      visit: chepstowCadw.url,
      confidence: [
        {
          feature: "Early Norman castle",
          level: "documented",
          basis: "Cadw records that William fitz Osbern began building Chepstow in 1067. The cliff-top layout preserves additions made by successive medieval and Tudor owners.",
          sources: [chepstowCadw, castleEvidence("chepstow")],
        },
        {
          feature: "Medieval gatehouse doors",
          level: "documented",
          basis: "Tree-ring dating puts the original wooden doors no later than the 1190s. They are displayed inside the castle, and replicas hang in the gatehouse.",
          sources: [{ label: "Cadw · More about Chepstow Castle", url: "https://cadw.gov.wales/more-about-chepstow-castle" }],
        },
      ],
    },
    {
      id: "white-castle",
      name: "White Castle",
      area: "Monmouthshire",
      image: {
        path: "assets/photos/white-castle.webp",
        alt: "The rounded stone gate towers of White Castle seen across the grassy outer ward",
        title: "White Castle, Monmouthshire",
        author: "Colin Park",
        source: "https://commons.wikimedia.org/wiki/File:White_Castle,_Monmouthshire_-_geograph.org.uk_-_6006146.jpg",
        license: ccBySa20,
      },
      status: "researching",
      destination: "ruin.html?castle=white-castle",
      summary: "A water-filled moat surrounds White Castle’s inner ward. The fortress is one of Monmouthshire’s Three Castles, along with Grosmont and Skenfrith.",
      visit: whiteCastleCadw.url,
      confidence: [
        {
          feature: "Two wards and inner moat",
          level: "documented",
          basis: "Cadw describes a larger outer ward separated from the inner stronghold by a water-filled moat. A second, dry moat protects the approach to the outer ward.",
          sources: [whiteCastleCadw, castleEvidence("white-castle")],
        },
        {
          feature: "Origin of the name",
          level: "inferred",
          basis: "Cadw suggests that the name White Castle may come from pale render once applied to the stonework.",
          sources: [whiteCastleCadw],
        },
      ],
    },
  ],
};
