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

const candlestonCadw = {
  label: "Cadw · Candleston Castle scheduled monument record (GM095)",
  url: "https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2243&lang=en",
};
const laugharneCadw = {
  label: "Cadw · Laugharne Castle",
  url: "https://cadw.gov.wales/visit/places-to-visit/laugharne-castle",
};
const grosmontCadw = {
  label: "Cadw · Grosmont Castle",
  url: "https://cadw.gov.wales/visit/places-to-visit/grosmont-castle",
};
const skenfrithCadw = {
  label: "Cadw · Skenfrith Castle",
  url: "https://cadw.gov.wales/visit/places-to-visit/skenfrith-castle",
};
const raglanCadw = {
  label: "Cadw · Raglan Castle",
  url: "https://cadw.gov.wales/visit/places-to-visit/raglan-castle",
};
const cilgerranCadw = {
  label: "Cadw · Castell Cilgerran",
  url: "https://cadw.gov.wales/visit/places-to-visit/castell-cilgerran",
};
const tenbySchedule = {
  label: "Cadw · Tenby Castle scheduled monument record (PE163)",
  url: "https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2037&lang=en",
};
const tenbyListing = {
  label: "Cadw · Tenby Castle remains listed building record (6111)",
  url: "https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=6111&lang=en",
};
const dolforwynCadw = {
  label: "Cadw · Castell Dolforwyn",
  url: "https://cadw.gov.wales/visit/places-to-visit/castell-dolforwyn",
};
const montgomeryCadw = {
  label: "Cadw · Montgomery Castle",
  url: "https://cadw.gov.wales/visit/places-to-visit/montgomery-castle",
};
const bereCadw = {
  label: "Cadw · Castell y Bere",
  url: "https://cadw.gov.wales/visit/places-to-visit/castell-y-bere",
};
const cricciethCadw = {
  label: "Cadw · Castell Cricieth",
  url: "https://cadw.gov.wales/visit/places-to-visit/castell-cricieth",
};
const harlechCadw = {
  label: "Cadw · Castell Harlech",
  url: "https://cadw.gov.wales/visit/places-to-visit/castell-harlech",
};
const dolwyddelanCadw = {
  label: "Cadw · Castell Dolwyddelan",
  url: "https://cadw.gov.wales/visit/places-to-visit/castell-dolwyddelan",
};
const denbighCadw = {
  label: "Cadw · Denbigh Castle",
  url: "https://cadw.gov.wales/visit/places-to-visit/denbigh-castle",
};
const rhuddlanCadw = {
  label: "Cadw · Castell Rhuddlan",
  url: "https://cadw.gov.wales/visit/places-to-visit/castell-rhuddlan",
};
const flintCadw = {
  label: "Cadw · Flint Castle",
  url: "https://cadw.gov.wales/visit/places-to-visit/flint-castle",
};

const catalogue = {
  featuredId: "ogmore",
  overview: [[51.36, -5.35], [53.45, -2.62]],
  // Earliest castle phases across both collections. See docs/building-dates.md.
  // Broad periods have approximate sort keys. Only the label is for display.
  origins: {
    abergavenny: { sortYear: 1087, label: "c. 1087" },
    aberystwyth: { sortYear: 1277, label: "1277" },
    beaumaris: { sortYear: 1295, label: "1295" },
    caernarfon: { sortYear: 1090, label: "1090" },
    caerphilly: { sortYear: 1268, label: "1268" },
    candleston: { sortYear: 1315, label: "Early 14th century" },
    carew: { sortYear: 1100, label: "c. 1100" },
    "carreg-cennen": { sortYear: 1150, label: "12th century" },
    "castell-y-bere": { sortYear: 1221, label: "c. 1221" },
    chepstow: { sortYear: 1067, label: "1067" },
    cilgerran: { sortYear: 1164, label: "By 1164" },
    coity: { sortYear: 1100, label: "c. 1100" },
    conwy: { sortYear: 1283, label: "1283" },
    criccieth: { sortYear: 1230, label: "c. 1230" },
    denbigh: { sortYear: 1282, label: "1282" },
    "dinas-bran": { sortYear: 1265, label: "1260s" },
    dinefwr: { sortYear: 1150, label: "12th century" },
    dolbadarn: { sortYear: 1200, label: "c. 1200" },
    dolforwyn: { sortYear: 1273, label: "1273" },
    dolwyddelan: { sortYear: 1225, label: "c. 1210–1240" },
    dryslwyn: { sortYear: 1225, label: "1220s" },
    ewloe: { sortYear: 1257, label: "c. 1257" },
    flint: { sortYear: 1277, label: "1277" },
    grosmont: { sortYear: 1115, label: "Early 12th century" },
    harlech: { sortYear: 1283, label: "1283" },
    holt: { sortYear: 1311, label: "By 1311" },
    kenfig: { sortYear: 1115, label: "Early 12th century" },
    kidwelly: { sortYear: 1106, label: "c. 1106" },
    laugharne: { sortYear: 1115, label: "Early 12th century" },
    llanblethian: { sortYear: 1150, label: "Possibly 12th century" },
    llandovery: { sortYear: 1113, label: "By 1113" },
    llansteffan: { sortYear: 1146, label: "By 1146" },
    llawhaden: { sortYear: 1115, label: "Early 12th century" },
    loughor: { sortYear: 1115, label: "Early 12th century" },
    montgomery: { sortYear: 1223, label: "1223" },
    newcastle: { sortYear: 1106, label: "By 1106" },
    "newcastle-emlyn": { sortYear: 1257, label: "By 1257" },
    newport: { sortYear: 1348, label: "c. 1327–1368" },
    ogmore: { sortYear: 1100, label: "c. 1100" },
    oystermouth: { sortYear: 1150, label: "Mid-12th century" },
    pembroke: { sortYear: 1093, label: "1093" },
    pennard: { sortYear: 1150, label: "12th century" },
    raglan: { sortYear: 1435, label: "c. 1435" },
    rhuddlan: { sortYear: 1277, label: "1277" },
    skenfrith: { sortYear: 1115, label: "Early 12th century" },
    swansea: { sortYear: 1116, label: "By 1116" },
    tenby: { sortYear: 1153, label: "By 1153" },
    tretower: { sortYear: 1100, label: "c. 1100" },
    weobley: { sortYear: 1316, label: "c. 1304–1327" },
    "white-castle": { sortYear: 1115, label: "Early 12th century" },
  },
  ruins: [
    {
      id: "coity",
      name: "Coity Castle",
      area: "Bridgend",
      location: { lat: 51.52214, lng: -3.55360 },
      image: {
        path: "assets/photos/coity.webp",
        alt: "The grass-covered ward and ruined walls of Coity Castle, seen from the west gate",
        title: "Ruins of Coity Castle, viewed from the West Gate",
        author: "John Lord",
        source: "https://commons.wikimedia.org/wiki/File:Ruins_of_Coity_Castle,_viewed_from_the_West_Gate_(geograph_2125809).jpg",
        license: ccBySa20,
      },
      status: "ready",
      destination: "castles/coity/threejs/Coity.html#entrance",
      viewerAction: "Take the 3D tour",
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
      area: "Bridgend",
      location: { lat: 51.50893, lng: -3.58321 },
      image: {
        path: "assets/photos/newcastle.webp",
        alt: "The Norman doorway in the stone curtain wall of Newcastle Castle",
        title: "Bridgend: Newcastle Castle",
        author: "Lewis Clarke",
        source: "https://commons.wikimedia.org/wiki/File:Bridgend_,_Newcastle_Castle_-_geograph.org.uk_-_4153593.jpg",
        license: ccBySa20,
      },
      status: "ready",
      destination: "castles/newcastle/threejs/Newcastle.html#entrance",
      viewerAction: "Take the 3D tour",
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
      area: "Bridgend",
      location: { lat: 51.48059, lng: -3.61151 },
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
      area: "Bridgend",
      location: { lat: 51.53035, lng: -3.73006 },
      image: {
        path: "assets/photos/kenfig.webp",
        alt: "A low stone wall of Kenfig Castle’s keep among brambles and dune scrub",
        title: "Kenfig Castle",
        author: "Alan Hughes",
        source: "https://commons.wikimedia.org/wiki/File:Kenfig_Castle_-_geograph.org.uk_-_5211087.jpg",
        license: ccBySa20,
      },
      status: "ready",
      destination: "castles/kenfig/threejs/Explore.html?tour=1",
      viewerAction: "Take the 3D tour",
      preview: "castles/kenfig/threejs/Explore.html",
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
      id: "candleston",
      name: "Candleston Castle",
      area: "Bridgend",
      location: { lat: 51.48293, lng: -3.62679 },
      image: {
        path: "assets/photos/candleston.webp",
        alt: "The square stone tower of Candleston Castle among bare trees, with a doorway in the adjoining wall",
        title: "Candelston Castle 2009",
        author: "Thruxton",
        source: "https://commons.wikimedia.org/wiki/File:Candelston_Castle_2009.JPG",
        license: { label: "CC BY 3.0", url: "https://creativecommons.org/licenses/by/3.0/" },
      },
      status: "ready",
      destination: "castles/candleston/threejs/Explore.html?tour=1",
      viewerAction: "Take the 3D tour",
      preview: "castles/candleston/threejs/Explore.html",
      summary: "On the edge of the Merthyr Mawr dunes, a curved wall encloses the remains of a medieval manor. Look for the square tower at one end of the house.",
      confidence: [
        {
          feature: "A first-floor hall",
          level: "documented",
          basis: "Cadw dates the tower house to the 14th century. The Royal Commission identifies a hall on the upper floor beside a tower containing private rooms.",
          sources: [candlestonCadw, { label: "Royal Commission · Candleston Castle (93050)", url: "https://coflein.gov.uk/en/sites/93050" }, castleEvidence("candleston")],
        },
        {
          feature: "Five surviving battlements",
          level: "documented",
          basis: "Follow the courtyard wall round to its northern end. Cadw records five battlements still standing here along the curve.",
          sources: [candlestonCadw],
        },
      ],
    },
    {
      id: "llanblethian",
      name: "Llanblethian Castle",
      area: "Vale of Glamorgan",
      location: { lat: 51.45751, lng: -3.45640 },
      image: {
        path: "assets/photos/llanblethian.webp",
        alt: "The ruined stone gatehouse of Llanblethian Castle above a grassy bank",
        title: "St Quentin’s Castle, Llanblethian",
        author: "Chris Andrews",
        source: "https://commons.wikimedia.org/wiki/File:St_Quentin%27s_Castle,_Llanblethian_-_geograph.org.uk_-_4980724.jpg",
        license: ccBySa20,
      },
      status: "ready",
      destination: "castles/llanblethian/threejs/Explore.html?tour=1",
      viewerAction: "Take the 3D tour",
      preview: "castles/llanblethian/threejs/Explore.html",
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
      location: { lat: 51.57656, lng: -4.10254 },
      image: {
        path: "assets/photos/pennard.webp",
        alt: "A sandy path beside Pennard Castle’s ruined gatehouse above Three Cliffs Bay",
        title: "Pennard Castle above Three Cliffs Bay",
        author: "Alan Hughes",
        source: "https://commons.wikimedia.org/wiki/File:Pennard_Castle_above_Three_Cliffs_Bay_-_geograph.org.uk_-_7750856.jpg",
        license: ccBySa20,
      },
      status: "ready",
      destination: "castles/pennard/threejs/Explore.html?tour=1",
      viewerAction: "Take the 3D tour",
      preview: "castles/pennard/threejs/Explore.html",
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
      location: { lat: 51.62036, lng: -3.94113 },
      image: {
        path: "assets/photos/swansea.webp",
        alt: "Swansea Castle’s arcaded stone parapet and tower beside a modern high-rise",
        title: "Swansea Castle",
        author: "Kevin Waterhouse",
        source: "https://commons.wikimedia.org/wiki/File:Swansea_Castle_-_geograph.org.uk_-_7157662.jpg",
        license: ccBySa20,
      },
      status: "ready",
      destination: "castles/swansea/threejs/Explore.html?tour=1",
      viewerAction: "Take the 3D tour",
      preview: "castles/swansea/threejs/Explore.html",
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
      location: { lat: 51.85450, lng: -3.93525 },
      image: {
        path: "assets/photos/carreg-cennen.webp",
        alt: "Carreg Cennen Castle on a limestone crag above wooded slopes, seen from the south-east",
        title: "Carreg Cennen seen from the southeast",
        author: "Nigel Davies",
        source: "https://commons.wikimedia.org/wiki/File:Carreg_Cennen_seen_from_the_southeast_-_geograph.org.uk_-_211604.jpg",
        license: ccBySa20,
      },
      status: "ready",
      destination: "castles/carreg-cennen/threejs/Explore.html?tour=1",
      viewerAction: "Take the 3D tour",
      preview: "castles/carreg-cennen/threejs/Explore.html",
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
      location: { lat: 51.87681, lng: -4.01851 },
      image: {
        path: "assets/photos/dinefwr.webp",
        alt: "Dinefwr Castle’s stone curtain wall and round keep on a wooded hilltop",
        title: "Dinefwr Castle",
        author: "Alan Hughes",
        source: "https://commons.wikimedia.org/wiki/File:Dinefwr_Castle_-_geograph.org.uk_-_6046385.jpg",
        license: ccBySa20,
      },
      status: "ready",
      destination: "castles/dinefwr/threejs/Explore.html?tour=1",
      viewerAction: "Take the 3D tour",
      preview: "castles/dinefwr/threejs/Explore.html",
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
      location: { lat: 51.73951, lng: -4.30573 },
      image: {
        path: "assets/photos/kidwelly.webp",
        alt: "The walls and towers of Kidwelly Castle with fields stretching behind them",
        title: "Kidwelly Castle, South Wales",
        author: "Kevin Powell",
        source: "https://commons.wikimedia.org/wiki/File:Kidwelly_Castle,_South_Wales_-_geograph.org.uk_-_3608728.jpg",
        license: ccBySa20,
      },
      status: "ready",
      destination: "castles/kidwelly/threejs/Explore.html?tour=1",
      viewerAction: "Take the 3D tour",
      preview: "castles/kidwelly/threejs/Explore.html",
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
      id: "laugharne",
      name: "Laugharne Castle",
      area: "Carmarthenshire",
      location: { lat: 51.76964, lng: -4.46207 },
      image: {
        path: "assets/photos/laugharne.webp",
        alt: "Laugharne Castle’s stone towers and large windows overlooking the estuary and lawns",
        title: "Laugharne Castle",
        author: "Lynn Matthews",
        source: "https://commons.wikimedia.org/wiki/File:Laugharne_Castle_-_geograph.org.uk_-_3274241.jpg",
        license: ccBySa20,
      },
      status: "ready",
      destination: "castles/laugharne/threejs/Explore.html?tour=1",
      viewerAction: "Take the 3D tour",
      preview: "castles/laugharne/threejs/Explore.html",
      summary: "Two medieval towers rise above the Taf estuary. Between the castle walls, the broad windows of a Tudor hall tell a different story about life at Laugharne.",
      visit: laugharneCadw.url,
      confidence: [
        {
          feature: "A hall facing the water",
          level: "documented",
          basis: "Sir John Perrot turned the 13th-century castle into a home in Elizabeth I’s reign. The large openings overlooking the estuary belonged to his new hall.",
          sources: [laugharneCadw, castleEvidence("laugharne")],
        },
        {
          feature: "Gardens and a writer’s retreat",
          level: "documented",
          basis: "The ornamental gardens date from the 19th century. Later, Dylan Thomas wrote Portrait of the Artist as a Young Dog in the castle summerhouse.",
          sources: [laugharneCadw],
        },
      ],
    },
    {
      id: "chepstow",
      name: "Chepstow Castle",
      area: "Monmouthshire",
      location: { lat: 51.64387, lng: -2.67587 },
      image: {
        path: "assets/photos/chepstow.webp",
        alt: "Chepstow Castle extending along a rocky cliff above the River Wye",
        title: "Chepstow Castle early morning",
        author: "Brassknocker",
        source: "https://commons.wikimedia.org/wiki/File:Chepstow_Castle_early_morning.jpg",
        license: { label: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0/" },
      },
      status: "ready",
      destination: "castles/chepstow/threejs/Explore.html?tour=1",
      viewerAction: "Take the 3D tour",
      preview: "castles/chepstow/threejs/Explore.html",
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
      location: { lat: 51.84593, lng: -2.90207 },
      image: {
        path: "assets/photos/white-castle.webp",
        alt: "The rounded stone gate towers of White Castle seen across the grassy outer ward",
        title: "White Castle, Monmouthshire",
        author: "Colin Park",
        source: "https://commons.wikimedia.org/wiki/File:White_Castle,_Monmouthshire_-_geograph.org.uk_-_6006146.jpg",
        license: ccBySa20,
      },
      status: "ready",
      destination: "castles/white-castle/threejs/Explore.html?tour=1",
      viewerAction: "Take the 3D tour",
      preview: "castles/white-castle/threejs/Explore.html",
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
    {
      id: "grosmont",
      name: "Grosmont Castle",
      area: "Monmouthshire",
      location: { lat: 51.91543, lng: -2.86601 },
      image: {
        path: "assets/photos/grosmont.webp",
        alt: "The roofless walls and arched windows of Grosmont Castle above a grassy slope",
        title: "Grosmont Castle from the east, 2011",
        author: "Robert Cutts",
        source: "https://commons.wikimedia.org/wiki/File:Grosmont_Castle_from_the_east%2C_2011.jpg",
        license: { label: "CC BY 2.0", url: "https://creativecommons.org/licenses/by/2.0/" },
      },
      status: "ready",
      destination: "castles/grosmont/threejs/Explore.html?tour=1",
      viewerAction: "Take the 3D tour",
      preview: "castles/grosmont/threejs/Explore.html",
      summary: "Grosmont was one of the Three Castles of Gwent with Skenfrith and White Castle. Inside the defences, generations of builders made room for a noble household.",
      visit: grosmontCadw.url,
      confidence: [
        {
          feature: "A hilltop stronghold",
          level: "documented",
          basis: "The first builders used earth and timber on the hill. The stone gatehouse and round towers belong to a 13th-century rebuilding programme.",
          sources: [grosmontCadw, castleEvidence("grosmont")],
        },
        {
          feature: "Living quarters",
          level: "documented",
          basis: "In the 14th century builders remodelled Grosmont to provide apartments for a noble household. A century later the castle faced a siege during Owain Glyndŵr’s revolt.",
          sources: [grosmontCadw],
        },
      ],
    },
    {
      id: "skenfrith",
      name: "Skenfrith Castle",
      area: "Monmouthshire",
      location: { lat: 51.87827, lng: -2.79022 },
      image: {
        path: "assets/photos/skenfrith.webp",
        alt: "A breach in Skenfrith’s round keep above a grassy mound inside the castle walls",
        title: "SKENFRITH CASTLE",
        author: "Davidmholmes51",
        source: "https://commons.wikimedia.org/wiki/File:SKENFRITH_CASTLE.jpg",
        license: { label: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0/" },
      },
      status: "ready",
      destination: "castles/skenfrith/threejs/Explore.html?tour=1",
      viewerAction: "Take the 3D tour",
      preview: "castles/skenfrith/threejs/Explore.html",
      summary: "Beside the River Monnow, Skenfrith guarded a route between Wales and England. Its outer walls still surround a squat round tower on a mound.",
      visit: skenfrithCadw.url,
      confidence: [
        {
          feature: "The keep inside the walls",
          level: "documented",
          basis: "The ground rises beneath the round keep. Its position inside the enclosing walls gave defenders somewhere to retreat if attackers broke through.",
          sources: [skenfrithCadw, castleEvidence("skenfrith")],
        },
        {
          feature: "The Three Castles of Gwent",
          level: "documented",
          basis: "Hubert de Burgh built the fortress visible today in the 13th century. Skenfrith, Grosmont and White Castle together guarded the borderlands between the Wye and the Black Mountains.",
          sources: [skenfrithCadw],
        },
      ],
    },
    {
      id: "raglan",
      name: "Raglan Castle",
      area: "Monmouthshire",
      location: { lat: 51.77051, lng: -2.85017 },
      image: {
        path: "assets/photos/raglan.webp",
        alt: "A path leads to Raglan Castle’s entrance between two tall towers with projecting parapets",
        title: "Raglan Castle's main entrance",
        author: "Bob McCaffrey",
        source: "https://commons.wikimedia.org/wiki/File:Raglan_Castle%27s_main_entrance.jpg",
        license: ccBySa20,
      },
      status: "ready",
      destination: "castles/raglan/threejs/Explore.html?tour=1",
      viewerAction: "Take the 3D tour",
      preview: "castles/raglan/threejs/Explore.html",
      summary: "At Raglan, a father and son left their mark in stone. Sir William ap Thomas built the Great Tower, and his son William Herbert gave the castle its imposing entrance.",
      visit: raglanCadw.url,
      confidence: [
        {
          feature: "The Great Tower",
          level: "documented",
          basis: "A moat surrounds the Great Tower. Cadw dates Sir William ap Thomas’s tower to 1435, well before the later country house took shape.",
          sources: [raglanCadw, castleEvidence("raglan")],
        },
        {
          feature: "Openings above the gate",
          level: "documented",
          basis: "Look up at the projecting stonework on Herbert’s gatehouse. Openings called machicolations let defenders drop objects on anyone attacking the entrance.",
          sources: [raglanCadw],
        },
      ],
    },
    {
      id: "cilgerran",
      name: "Cilgerran Castle",
      area: "Pembrokeshire",
      location: { lat: 52.05713, lng: -4.63422 },
      image: {
        path: "assets/photos/cilgerran.webp",
        alt: "Two round towers joined by a stone wall at Cilgerran Castle",
        title: "01 Cilgerran Castle",
        author: "Waterborough",
        source: "https://commons.wikimedia.org/wiki/File:01_Cilgerran_Castle.jpg",
        license: { label: "CC BY-SA 3.0", url: "https://creativecommons.org/licenses/by-sa/3.0/" },
      },
      status: "ready",
      destination: "castles/cilgerran/threejs/Explore.html?tour=1",
      viewerAction: "Take the 3D tour",
      preview: "castles/cilgerran/threejs/Explore.html",
      summary: "Two round towers stand above the Teifi gorge and the Plysog stream. A walkway along the wall leads from the eastern tower.",
      visit: cilgerranCadw.url,
      confidence: [
        {
          feature: "Stone castle of 1223",
          level: "documented",
          basis: "William Marshal, Earl of Pembroke, built a stone castle here in 1223. The steep sides of the gorge helped protect the position.",
          sources: [cilgerranCadw, castleEvidence("cilgerran")],
        },
        {
          feature: "An earlier earthwork",
          level: "inferred",
          basis: "Cadw suggests Gerald of Windsor may have built a ringwork here in 1108. This type of fort enclosed an area with a bank and ditch. Its precise layout at Cilgerran remains uncertain.",
          sources: [cilgerranCadw],
        },
      ],
    },
    {
      id: "tenby",
      name: "Tenby Castle",
      area: "Pembrokeshire",
      location: { lat: 51.67257, lng: -4.69460 },
      image: {
        path: "assets/photos/tenby.webp",
        alt: "A path climbs through the stone arch of Tenby Castle’s ruined gateway",
        title: "Part of Tenby Castle",
        author: "Robert Edwards",
        source: "https://commons.wikimedia.org/wiki/File:Part_of_Tenby_Castle_-_geograph.org.uk_-_893440.jpg",
        license: ccBySa20,
      },
      status: "ready",
      destination: "castles/tenby/threejs/Explore.html?tour=1",
      viewerAction: "Take the 3D tour",
      preview: "castles/tenby/threejs/Explore.html",
      summary: "The path up Castle Hill from Tenby harbour passes through the old castle gateway. Welsh forces captured a Norman fort here in 1153. The surviving stonework probably dates from the 13th century.",
      visit: "https://www.visitpembrokeshire.com/attraction-listing/tenby-castle",
      confidence: [
        {
          feature: "From the gate to the watchtower",
          level: "documented",
          basis: "A D-shaped outer defence called a barbican protected the gate at the south-west entrance. At the top of the hill, a square stair turret adjoins the round watchtower.",
          sources: [tenbySchedule, tenbyListing, castleEvidence("tenby")],
        },
        {
          feature: "Was the castle hall here?",
          level: "inferred",
          basis: "Tenby Museum occupies a former school built into a medieval domestic building. Early pictures show its roofless gable ends. Cadw suggests this building may have been the castle hall, but its original use is uncertain.",
          sources: [tenbyListing],
        },
      ],
    },
    {
      id: "dolforwyn",
      name: "Dolforwyn Castle",
      area: "Powys",
      location: { lat: 52.54650, lng: -3.25204 },
      image: {
        path: "assets/photos/dolforwyn.webp",
        alt: "Low walls and a grassy enclosure at Dolforwyn Castle on a misty hillside",
        title: "Dolforwyn Castle, Powys",
        author: "Mr M Evison",
        source: "https://commons.wikimedia.org/wiki/File:Dolforwyn_Castle%2C_Powys_-_geograph.org.uk_-_404113.jpg",
        license: ccBySa20,
      },
      status: "ready",
      destination: "castles/dolforwyn/threejs/Explore.html?tour=1",
      viewerAction: "Take the 3D tour",
      preview: "castles/dolforwyn/threejs/Explore.html",
      summary: "Llywelyn ap Gruffudd began building above the Severn valley in 1273. When Edward I ordered him to stop, the prince replied that he could build on his own land.",
      visit: dolforwynCadw.url,
      confidence: [
        {
          feature: "The hilltop fortress",
          level: "documented",
          basis: "Llywelyn chose high ground overlooking the Severn valley. Roger Mortimer took the castle after a two-week siege in 1277, only four years after construction began.",
          sources: [dolforwynCadw, castleEvidence("dolforwyn")],
        },
        {
          feature: "Excavated walls",
          level: "documented",
          basis: "The castle fell out of use in the 14th century. Archaeological excavation brought the remains of its buildings back into view.",
          sources: [dolforwynCadw],
        },
      ],
    },
    {
      id: "montgomery",
      name: "Montgomery Castle",
      area: "Powys",
      location: { lat: 52.56345, lng: -3.14987 },
      image: {
        path: "assets/photos/montgomery.webp",
        alt: "A path along the ridge approaches the broken stone towers of Montgomery Castle",
        title: "Castle and Path",
        author: "Stoker243",
        source: "https://commons.wikimedia.org/wiki/File:Castle_and_Path.JPG",
        license: { label: "CC BY-SA 3.0", url: "https://creativecommons.org/licenses/by-sa/3.0/" },
      },
      status: "ready",
      destination: "castles/montgomery/threejs/Explore.html?tour=1",
      viewerAction: "Take the 3D tour",
      preview: "castles/montgomery/threejs/Explore.html",
      summary: "Low walls line the ridge above Montgomery. Deep ditches once broke up the approach, forcing visitors to cross a series of drawbridges.",
      visit: montgomeryCadw.url,
      confidence: [
        {
          feature: "A new site for a royal castle",
          level: "documented",
          basis: "Around 1223 Henry III ordered a stone castle here. It replaced the timber fort at nearby Hen Domen. The new castle included a walled inner enclosure and a well.",
          sources: [montgomeryCadw, castleEvidence("montgomery")],
        },
        {
          feature: "Demolition in 1649",
          level: "documented",
          basis: "The fortress survived attacks in 1228, 1231 and 1245. Centuries later, Parliament’s forces took the castle during the Civil War. Demolition in 1649 left the low walls and broken towers visible today.",
          sources: [montgomeryCadw],
        },
      ],
    },
    {
      id: "castell-y-bere",
      name: "Castell y Bere",
      area: "Gwynedd",
      location: { lat: 52.65827, lng: -3.97108 },
      image: {
        path: "assets/photos/castell-y-bere.webp",
        alt: "Grass and exposed rock between the low walls of Castell y Bere in the Dysynni valley",
        title: "Castel y Bere site",
        author: "Gareth James",
        source: "https://commons.wikimedia.org/wiki/File:Castel_y_Bere_site.jpg",
        license: ccBySa20,
      },
      status: "ready",
      destination: "castles/castell-y-bere/threejs/Explore.html?tour=1",
      viewerAction: "Take the 3D tour",
      preview: "castles/castell-y-bere/threejs/Explore.html",
      summary: "The walls of Castell y Bere follow a rocky ridge in the Dysynni valley. Llywelyn ap Iorwerth began building here in 1221 to guard the southern frontier of Gwynedd.",
      visit: bereCadw.url,
      confidence: [
        {
          feature: "Two successive gateways",
          level: "documented",
          basis: "The entrance had two gatehouses with drawbridges. The castle remained in use until 1294.",
          sources: [bereCadw, castleEvidence("castell-y-bere")],
        },
        {
          feature: "Did the gates have portcullises?",
          level: "inferred",
          basis: "Cadw suggests that sliding grilles called portcullises may have strengthened the gateways. The description leaves their presence uncertain.",
          sources: [bereCadw],
        },
      ],
    },
    {
      id: "criccieth",
      name: "Criccieth Castle",
      area: "Gwynedd",
      location: { lat: 52.91601, lng: -4.23252 },
      image: {
        path: "assets/photos/criccieth.webp",
        alt: "Two flags above the ruined stone entrance to Criccieth Castle",
        title: "Criccieth Castle IMGP2939",
        author: "Matt Buck",
        source: "https://commons.wikimedia.org/wiki/File:Criccieth_Castle_IMGP2939.jpg",
        license: ccBySa20,
      },
      status: "ready",
      destination: "castles/criccieth/threejs/Explore.html?tour=1",
      viewerAction: "Take the 3D tour",
      preview: "castles/criccieth/threejs/Explore.html",
      summary: "A grandfather and grandson shaped Criccieth Castle on its headland above Cardigan Bay. One built the imposing entrance and the other extended the defences.",
      visit: cricciethCadw.url,
      confidence: [
        {
          feature: "The gatehouse towers",
          level: "documented",
          basis: "Llywelyn ap Iorwerth built the gatehouse. In plan, each tower beside the entrance has a curved front and a flat back, forming a D.",
          sources: [cricciethCadw, castleEvidence("criccieth")],
        },
        {
          feature: "An outer enclosure",
          level: "documented",
          basis: "His grandson Llywelyn ap Gruffudd added an outer enclosure, defensive walls and two towers. After the English conquest, Edward I installed a stone-throwing engine in the north tower.",
          sources: [cricciethCadw],
        },
      ],
    },
    {
      id: "harlech",
      name: "Harlech Castle",
      area: "Gwynedd",
      location: { lat: 52.85991, lng: -4.10898 },
      image: {
        path: "assets/photos/harlech.webp",
        alt: "Harlech Castle’s towers and outer wall on a rocky rise above the trees",
        title: "Harlech Castle (geograph 4561829) (cropped)",
        author: "Jeff Buck",
        source: "https://commons.wikimedia.org/wiki/File:Harlech_Castle_%28geograph_4561829%29_%28cropped%29.jpg",
        license: ccBySa20,
      },
      status: "ready",
      destination: "castles/harlech/threejs/Explore.html?tour=1",
      viewerAction: "Take the 3D tour",
      preview: "castles/harlech/threejs/Explore.html",
      summary: "The sea looks distant from Harlech today. During a medieval siege, ships could bring supplies to the foot of the rock, leaving a steep climb to the castle.",
      visit: harlechCadw.url,
      confidence: [
        {
          feature: "The Way from the Sea",
          level: "documented",
          basis: "A flight of 108 steps linked the castle to its landing place. Supplies carried up this route sustained the garrison during Madog ap Llywelyn’s rebellion.",
          sources: [harlechCadw, castleEvidence("harlech")],
        },
        {
          feature: "Two lines of defence",
          level: "documented",
          basis: "Master James of St George oversaw seven years of construction for Edward I. The inner walls sit inside a second defensive circuit on the crag.",
          sources: [harlechCadw],
        },
      ],
    },
    {
      id: "dolwyddelan",
      name: "Dolwyddelan Castle",
      area: "Conwy",
      location: { lat: 53.05291, lng: -3.90824 },
      image: {
        path: "assets/photos/dolwyddelan.webp",
        alt: "Dolwyddelan’s square keep with battlements beside a broken wall on a rocky hillside",
        title: "Dolwyddelan Castle, Conwy, Wales (cropped)",
        author: "Jeff Buck",
        source: "https://commons.wikimedia.org/wiki/File:Dolwyddelan_Castle%2C_Conwy%2C_Wales_%28cropped%29.jpg",
        license: ccBySa20,
      },
      status: "ready",
      destination: "castles/dolwyddelan/threejs/Explore.html?tour=1",
      viewerAction: "Take the 3D tour",
      preview: "castles/dolwyddelan/threejs/Explore.html",
      summary: "Dolwyddelan guarded the mountain passes of Eryri. The outline of its keep has changed more than once, most recently when a later owner added medieval-style battlements.",
      visit: dolwyddelanCadw.url,
      confidence: [
        {
          feature: "A taller keep",
          level: "documented",
          basis: "After capturing the castle in 1283, Edward I raised the keep and added another tower. His garrison also received white tunics for camouflage in the mountains.",
          sources: [dolwyddelanCadw, castleEvidence("dolwyddelan")],
        },
        {
          feature: "A later skyline",
          level: "documented",
          basis: "By the early 19th century artists were painting the ruined castle. Lord Willoughby de Eresby later added the battlements, so the present skyline is an unreliable guide to the medieval roofline.",
          sources: [dolwyddelanCadw],
        },
      ],
    },
    {
      id: "denbigh",
      name: "Denbigh Castle",
      area: "Denbighshire",
      location: { lat: 53.18093, lng: -3.42055 },
      image: {
        path: "assets/photos/denbigh.webp",
        alt: "The high arch and upper window of Denbigh Castle’s ruined gatehouse",
        title: "Denbigh gatehouse",
        author: "Errol Edwards",
        source: "https://commons.wikimedia.org/wiki/File:Denbigh_gatehouse.jpg",
        license: { label: "CC BY-SA 3.0", url: "https://creativecommons.org/licenses/by-sa/3.0/" },
      },
      status: "ready",
      destination: "castles/denbigh/threejs/Explore.html?tour=1",
      viewerAction: "Take the 3D tour",
      preview: "castles/denbigh/threejs/Explore.html",
      summary: "Denbigh’s builders changed their plans during construction. An attack on the unfinished castle prompted higher walls, a new gatehouse and a discreet way out.",
      visit: denbighCadw.url,
      confidence: [
        {
          feature: "A castle above the town",
          level: "documented",
          basis: "Henry de Lacy took control in 1282 and began a stone castle on the site of Dafydd ap Gruffudd’s residence. The project also enclosed the town with walls.",
          sources: [denbighCadw, castleEvidence("denbigh")],
        },
        {
          feature: "The sally port",
          level: "documented",
          basis: "After Welsh forces captured the unfinished stronghold and the English regained it, builders added a small defended doorway. This sally port allowed the garrison to slip outside.",
          sources: [denbighCadw],
        },
      ],
    },
    {
      id: "rhuddlan",
      name: "Rhuddlan Castle",
      area: "Denbighshire",
      location: { lat: 53.28920, lng: -3.46425 },
      image: {
        path: "assets/photos/rhuddlan.webp",
        alt: "Round towers flank the entrance to Rhuddlan Castle across the River Clwyd",
        title: "Rhuddlan Castle, May 2012",
        author: "Julie Anne Workman",
        source: "https://commons.wikimedia.org/wiki/File:Rhuddlan_Castle%2C_May_2012.jpg",
        license: { label: "CC BY-SA 3.0", url: "https://creativecommons.org/licenses/by-sa/3.0/" },
      },
      status: "ready",
      destination: "castles/rhuddlan/threejs/Explore.html?tour=1",
      viewerAction: "Take the 3D tour",
      preview: "castles/rhuddlan/threejs/Explore.html",
      summary: "Rhuddlan stands several miles inland. To bring supplies to the castle by water, Edward I ordered a change to the course of the River Clwyd.",
      visit: rhuddlanCadw.url,
      confidence: [
        {
          feature: "Diverting the Clwyd",
          level: "documented",
          basis: "Edward I compelled hundreds of workers to divert and deepen the river. Ships could then deliver supplies even if fighting cut off access overland.",
          sources: [rhuddlanCadw, castleEvidence("rhuddlan")],
        },
        {
          feature: "A diamond inside a ring of walls",
          level: "documented",
          basis: "Work began in 1277. Pairs of towers guarded the gates of the diamond-shaped inner enclosure. A lower wall and a deep dry moat protected it from outside.",
          sources: [rhuddlanCadw],
        },
      ],
    },
    {
      id: "flint",
      name: "Flint Castle",
      area: "Flintshire",
      location: { lat: 53.25176, lng: -3.12993 },
      image: {
        path: "assets/photos/flint.webp",
        alt: "An aerial view of Flint Castle’s round towers and stone walls beside the Dee estuary",
        title: "Flint - Flint Castle - 20220322133345",
        author: "Gary Bealr",
        source: "https://commons.wikimedia.org/wiki/File:Flint_-_Flint_Castle_-_20220322133345.jpg",
        license: { label: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0/" },
      },
      status: "ready",
      destination: "castles/flint/threejs/Explore.html?tour=1",
      viewerAction: "Take the 3D tour",
      preview: "castles/flint/threejs/Explore.html",
      summary: "One corner of Flint Castle stands apart. A moat separated the great tower from the rest of the fortress, and a drawbridge controlled the crossing.",
      visit: flintCadw.url,
      confidence: [
        {
          feature: "The south-east tower",
          level: "documented",
          basis: "Work began in 1277 and most of the castle was complete by 1284. The great tower had unusually thick walls and its own defences.",
          sources: [flintCadw, castleEvidence("flint")],
        },
        {
          feature: "A last refuge?",
          level: "inferred",
          basis: "The separate moat, drawbridge and provisions for a siege suggest the garrison could have held out here after losing the main enclosure. Cadw presents this as a likely purpose.",
          sources: [flintCadw],
        },
      ],
    },
  ],
};
