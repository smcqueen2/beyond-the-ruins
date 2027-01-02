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

// Records behind the feature notes. Welsh names and review decisions are in docs/review/evidence-and-names.md.
const kenfigSand = {
  label: "Wessex Archaeology · Kenfig, §§7.6.2–4",
  url: "https://www.wessexarch.co.uk/sites/default/files/77509_Kenfig_report.pdf#page=31",
};
const kenfigRoads = {
  label: "Wessex Archaeology · Kenfig, §§7.4.1–3",
  url: "https://www.wessexarch.co.uk/sites/default/files/77509_Kenfig_report.pdf#page=30",
};
const candlestonListing = {
  label: "Cadw · Listed building 11230",
  url: "https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=11230",
};
const candlestonCommission = {
  label: "Royal Commission · Candleston Castle (93050)",
  url: "https://coflein.gov.uk/en/sites/93050",
};
const llanblethianSchedule = {
  label: "Cadw · Scheduled monument GM094 · Description",
  url: "https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=3389&lang=en",
};
const llanblethianListing = {
  label: "Cadw · Listed building 13146",
  url: "https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=13146",
};
const pennardSchedule = {
  label: "Cadw · Scheduled monument GM044 · Description",
  url: "https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=3757&lang=en",
};
const swanseaListing = {
  label: "Cadw · Listed building 11568",
  url: "https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=11568&lang=en",
};
const carregCennenSchedule = {
  label: "Cadw · Scheduled monument CM001 · Description",
  url: "https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=3300&lang=en",
};
const carregCennenListing = {
  label: "Cadw · Listed building 20923",
  url: "https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=20923",
};
const kidwellySchedule = {
  label: "Cadw · Scheduled monument CM002 · Description",
  url: "https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2750",
};
const kidwellyListing = {
  label: "Cadw · Listed building 11876",
  url: "https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=11876",
};
const laugharneSchedule = {
  label: "Cadw · Scheduled monument CM003 · Description",
  url: "https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=3078&lang=en",
};
const laugharneListing = {
  label: "Cadw · Listed building 9653",
  url: "https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=9653&lang=en",
};
const chepstowSchedule = {
  label: "Cadw · Scheduled monument MM003 · Description",
  url: "https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=3137&lang=en",
};
const chepstowListing = {
  label: "Cadw · Listed building 2475",
  url: "https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=2475",
};
const whiteCastleSchedule = {
  label: "Cadw · Scheduled monument MM006 · Description",
  url: "https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2957&lang=en",
};
const grosmontListing = {
  label: "Cadw · Listed building 1949",
  url: "https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=1949&lang=en",
};
const grosmontSchedule = {
  label: "Cadw · Scheduled monument MM007 · Description",
  url: "https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2343&lang=en",
};
const skenfrithSchedule = {
  label: "Cadw · Scheduled monument MM088 · Description",
  url: "https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=586",
};
const skenfrithListing = {
  label: "Cadw · Listed building 2083",
  url: "https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=2083&lang=en",
};
const raglanListing = {
  label: "Cadw · Listed building 2101",
  url: "https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=2101",
};
const raglanSchedule = {
  label: "Cadw · Scheduled monument MM005 · Description",
  url: "https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2342",
};
const cilgerranSchedule = {
  label: "Cadw · Scheduled monument PE002 · Description",
  url: "https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=3057",
};
const cilgerranListing = {
  label: "Cadw · Listed building 14491",
  url: "https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=14491&lang=en",
};
const tenbyArchitecture = {
  label: "Medieval Heritage · Tenby Castle · Architecture",
  url: "https://medievalheritage.eu/en/main-page/heritage/wales/tenby-castle/",
};
const dolforwynListing = {
  label: "Cadw · Listed building 7550",
  url: "https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=7550&lang=en",
};
const dolforwynSchedule = {
  label: "Cadw · Scheduled monument MG114 · Description",
  url: "https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2997&lang=en",
};
const montgomerySchedule = {
  label: "Cadw · Scheduled monument MG022 · Description",
  url: "https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=1976&lang=en",
};
const montgomeryListing = {
  label: "Cadw · Listed building 7947",
  url: "https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=7947",
};
const castellYBereSchedule = {
  label: "Cadw · Scheduled monument ME023 · Description",
  url: "https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2458&lang=en",
};
const castellYBerePlan = {
  label: "People’s Collection Wales · Castell y Bere ground plan",
  url: "https://www.peoplescollection.wales/items/575170",
};
const cricciethListing = {
  label: "Cadw · Listed building 4396",
  url: "https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=4396",
};
const cricciethSchedule = {
  label: "Cadw · Scheduled monument CN015 · Description",
  url: "https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=294&lang=en",
};
const harlechArchitecture = {
  label: "Medieval Heritage · Harlech Castle · Architecture",
  url: "https://medievalheritage.eu/en/main-page/heritage/wales/harlech-castle/",
};
const harlechSchedule = {
  label: "Cadw · Scheduled monument ME044 · Description",
  url: "https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2464&lang=en",
};
const harlechListing = {
  label: "Cadw · Listed building 25500",
  url: "https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=25500",
};
const dolwyddelanSchedule = {
  label: "Cadw · Scheduled monument CN040 · Description",
  url: "https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=3406&lang=en",
};
const dolwyddelanListing = {
  label: "Cadw · Listed building 18253",
  url: "https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=18253",
};
const denbighListing = {
  label: "Cadw · Listed building 968",
  url: "https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=968",
};
const rhuddlanSchedule = {
  label: "Cadw · Scheduled monument FL004 · Description",
  url: "https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=194&lang=en",
};
const rhuddlanListing = {
  label: "Cadw · Listed building 14977",
  url: "https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=14977",
};
const flintListing = {
  label: "Cadw · Listed building 16403",
  url: "https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=16403&lang=en",
};
const flintSchedule = {
  label: "Cadw · Scheduled monument FL003 · Description",
  url: "https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=3806&lang=en",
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
      aliases: ["Castell Coety"],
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
      aliases: ["Y Castell Newydd"],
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
          feature: "Timber buildings around 1190",
          level: "speculative",
          basis: "O’Neil described two successive hearths and suggested a 12th-century hall on the east side. Cadw tentatively dates the visible foundations to the early 1200s. The model imagines an earlier timber hall and a detached building to the north, whose date and purpose are unknown. The curved wall in the south-east may have belonged to an older building.",
          sources: [newcastleSchedule, newcastlePlan, {
            label: "Ministry of Works · O’Neil, Description, PDF p. 6",
            url: "https://archive.org/download/newcastle-bridgend-glamorgan/NewcastleBridgendGlamorgan_Images.pdf#page=6",
          }],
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
      aliases: ["Castell Ogwr"],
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
          sources: [ogmoreEvidenceNotes],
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
      aliases: ["Castell Cynffig"],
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
          feature: "Sand over the town",
          level: "documented",
          basis: "The dunes advanced in stages. Excavators found soil buried between layers of sand, a sign that the ground had time to settle before the next drift. The finds allow abandonment to extend into the 16th century.",
          sources: [kenfigSand, castleEvidence("kenfig")],
        },
        {
          feature: "Two roads under the sand",
          level: "documented",
          basis: "Trenches in the town uncovered stretches of road. On the survey you can follow the lines of two routes beyond the edges of the trenches.",
          sources: [kenfigRoads],
        },
        {
          feature: "Where the streets might meet",
          level: "inferred",
          basis: "Follow the two streets towards the castle. Their lines suggest a junction, but the survey stops short of the place where they would meet.",
          sources: [kenfigRoads, castleEvidence("kenfig")],
        },
        {
          feature: "Yards behind the houses",
          level: "speculative",
          basis: "The excavators found possible walls beside the streets. The long plots, fences and sheds show how a household might have used that space. We do not know the boundaries of individual properties.",
          sources: [kenfigRoads, castleEvidence("kenfig")],
        },
      ],
    },
    {
      id: "candleston",
      name: "Candleston Castle",
      aliases: ["Castell Tregantllo", "Castell Candleston"],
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
          feature: "An upstairs hall",
          level: "documented",
          basis: "The tower house dates to the 14th century. Cadw dates the present hall block beside it to around 1500. Its main room occupied the upper floor, with an undercroft below.",
          sources: [candlestonCadw, candlestonListing, candlestonCommission, castleEvidence("candleston")],
        },
        {
          feature: "Five surviving battlements",
          level: "documented",
          basis: "Follow the courtyard wall round to its northern end. Cadw records five battlements still standing here along the curve.",
          sources: [candlestonCadw],
        },
        {
          feature: "A stair inside the wall",
          level: "documented",
          basis: "In the west wall of the tower, a narrow doorway opens onto stone steps. They turn both ways to reach the walk along the courtyard wall.",
          sources: [candlestonListing],
        },
        {
          feature: "A shortcut to the hall",
          level: "inferred",
          basis: "Someone cut a doorway through the tower wall towards the hall. It could have given the household a direct route between the rooms. The cut is harder to date than the wall it passes through.",
          sources: [candlestonListing, castleEvidence("candleston")],
        },
        {
          feature: "Where the roofs meet",
          level: "speculative",
          basis: "Look at the join between the hall roof and the older tower. The walls give us the positions of the two buildings. The pitch of the roof and the way the eaves met the tower are our choices.",
          sources: [candlestonListing, castleEvidence("candleston")],
        },
      ],
    },
    {
      id: "llanblethian",
      name: "Llanblethian Castle",
      aliases: ["Castell Llanfleiddan", "St Quintin’s Castle"],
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
          basis: "A high stretch of the north wall survives alongside the great gatehouse. The twin towers stand out in front of the wall, with a pointed arch between them and a smaller opening at the back.",
          sources: [llanblethianSchedule, llanblethianListing, castleEvidence("llanblethian")],
        },
        {
          feature: "An earlier keep?",
          level: "inferred",
          basis: "Thick walls rise from a mound inside the enclosure. The listing identifies a 12th-century keep. The scheduled monument record is more cautious. Scaffolding against the taller fragment suggests a possible repair. We do not know the height of this building in 1314.",
          sources: [llanblethianSchedule, llanblethianListing, castleEvidence("llanblethian")],
        },
        {
          feature: "Two colours of stone",
          level: "documented",
          basis: "Look for the contrast around the gate. The builders used grey local limestone for the main walls and buff Sutton stone to frame the openings. Cross-shaped arrow slits survive at ground level.",
          sources: [llanblethianListing],
        },
        {
          feature: "A room at the end of the wall walk",
          level: "inferred",
          basis: "Cadw describes a lost upper room in the north-east tower, reached from the gatehouse. The tour imagines the household using it by 1314. Its roof, chimney and shutters are conjectural.",
          sources: [{label: "Cadw · St Quentin’s Castle, pp. 3–4", url: "https://www.peoplescollection.wales/sites/default/files/chs06289StQuentinscastleLlanblethianCADWleaflet_0.pdf#page=3"}, castleEvidence("llanblethian")],
        },
        {
          feature: "A working building yard",
          level: "speculative",
          basis: "The ditch and low walls suggest the builders still had work to do. The wheel crane, scaffolding, timber buildings and mason’s shelter show how construction and daily life might have shared this space.",
          sources: [castleEvidence("llanblethian"), {label: "Matthies · Medieval Treadwheels, pp. 515 and 533", url: "https://www.jstor.org/stable/3106635"}],
        },
        {
          feature: "Who commissioned the gate?",
          level: "inferred",
          basis: "The listing suggests that Gilbert de Clare began the new enclosure around 1312. He died in 1314. It is unclear how far the builders had got by then.",
          sources: [llanblethianListing, llanblethianSchedule, castleEvidence("llanblethian")],
        },
        {
          feature: "The crossing over the ditch",
          level: "speculative",
          basis: "The gate fixes where the crossing had to lead. The shape of the bridge, the slope of the ditch and the stepped bases beneath the gate towers show one way to make the approach work.",
          sources: [llanblethianListing, castleEvidence("llanblethian")],
        },
      ],
    },
    {
      id: "pennard",
      name: "Pennard Castle",
      aliases: ["Castell Pennard"],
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
          basis: "Cadw records a 12th-century ringwork, an enclosure defended by a bank and ditch. Excavation revealed a detached stone hall built inside it in the 13th century.",
          sources: [pennardSchedule],
        },
        {
          feature: "The floor above the gate",
          level: "documented",
          basis: "Look inside the north tower of the gatehouse. A ledge in the stonework marks the level of the first-floor beams. An arrow slit opened towards the gateway itself.",
          sources: [pennardListing],
        },
        {
          feature: "Following the drains",
          level: "inferred",
          basis: "On the north wall a row of drains sits above the holes left by scaffolding. The drains help us place the deck of the wall walk. Its width is harder to judge.",
          sources: [pennardListing, castleEvidence("pennard")],
        },
        {
          feature: "Getting upstairs at the gate",
          level: "speculative",
          basis: "The back of the gatehouse has largely gone. The timber flight, its landing and the doorway at the top give a visitor one possible route to the upper rooms.",
          sources: [pennardListing, castleEvidence("pennard")],
        },
      ],
    },
    {
      id: "swansea",
      name: "Swansea Castle",
      aliases: ["Castell Abertawe"],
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
        {
          feature: "Windows above the vaults",
          level: "documented",
          basis: "Two large windows lit the first-floor hall. Look below them for narrower openings into three rooms with barrel vaults. The walls still tell us where the floors divided the building.",
          sources: [swanseaSchedule],
        },
        {
          feature: "When did the arches go up?",
          level: "inferred",
          basis: "Cadw suggests the row of arches came after the main hall block. Similar work survives at Lamphey and St Davids. The resemblance alone cannot tell us who designed Swansea’s arcade.",
          sources: [swanseaSchedule, swanseaListing, castleEvidence("swansea")],
        },
        {
          feature: "Down to the Tawe",
          level: "speculative",
          basis: "The lowest room in the east wing gave access towards the river. The Tawe has since changed course. The path from the doorway to the water follows a route we have imagined.",
          sources: [swanseaSchedule, castleEvidence("swansea")],
        },
      ],
    },
    {
      id: "carreg-cennen",
      name: "Carreg Cennen Castle",
      aliases: ["Castell Carreg Cennen"],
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
          basis: "A pair of towers guards the entrance to the inner enclosure. A vaulted passage leads down into the rock to a natural cave.",
          sources: [carregCennenCadw, carregCennenHistory, castleEvidence("carreg-cennen")],
        },
        {
          feature: "Dismantling in 1462",
          level: "documented",
          basis: "Cadw records that Sir Roger Vaughan captured the castle in 1462 during the Wars of the Roses. A large workforce then spent four months dismantling its defences.",
          sources: [carregCennenHistory],
        },
        {
          feature: "A series of crossings",
          level: "documented",
          basis: "The approach climbs through a narrow passage between the two wards. Two gates had movable bridges over pits. A further drawbridge led to the main gatehouse.",
          sources: [carregCennenSchedule, carregCennenListing],
        },
        {
          feature: "Which side held the chapel?",
          level: "inferred",
          basis: "The schedule places the chapel on the west. The listing describes a stair from the hall to a chapel in the east tower, which agrees with the plan. The tour follows that reading and shows the tower from outside.",
          sources: [carregCennenSchedule, carregCennenListing, castleEvidence("carreg-cennen")],
        },
        {
          feature: "How the bridges moved",
          level: "speculative",
          basis: "The pits help us place the crossings. The movement in the tour tests one way the decks could rise. The position of the pivots and the machinery below are uncertain.",
          sources: [carregCennenSchedule, castleEvidence("carreg-cennen")],
        },
      ],
    },
    {
      id: "dinefwr",
      name: "Dinefwr Castle",
      aliases: ["Castell Dinefwr"],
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
        {
          feature: "A doorway in the air",
          level: "documented",
          basis: "The original entrance to the round keep was on the first floor. A later bridge blocked it, and someone cut a new entrance through the wall at ground level.",
          sources: [dinefwrSchedule],
        },
        {
          feature: "A way into the basement",
          level: "inferred",
          basis: "With the door one floor up, how did people reach the dark room underneath? Cadw suggests a hatch in the floor. Its exact position remains open.",
          sources: [dinefwrSchedule, castleEvidence("dinefwr")],
        },
        {
          feature: "How tall was the keep?",
          level: "speculative",
          basis: "The summerhouse changed the top of the tower so thoroughly that even the number of medieval storeys is uncertain. The roofline in the tour is one possible answer.",
          sources: [dinefwrSchedule, castleEvidence("dinefwr")],
        },
      ],
    },
    {
      id: "kidwelly",
      name: "Kidwelly Castle",
      aliases: ["Castell Cydweli"],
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
        {
          feature: "A hall that defended a gate",
          level: "documented",
          basis: "The inner portcullis rose into the first-floor hall. A separate room nearer the front of the gatehouse served the outer grille.",
          sources: [kidwellySchedule],
        },
        {
          feature: "Why raise the inner towers?",
          level: "inferred",
          basis: "As the outer defences grew taller, they could block the view from the inner towers. Cadw connects the raising of those towers with the need to keep the ground beyond the walls in sight.",
          sources: [kidwellySchedule, kidwellyListing, castleEvidence("kidwelly")],
        },
        {
          feature: "Lifting the bridge",
          level: "speculative",
          basis: "The gatehouse had room for lifting gear. The movement shown in the tour is illustrative. The surviving rooms leave the precise arrangement of the mechanism and the construction of the timber deck open.",
          sources: [kidwellySchedule, castleEvidence("kidwelly")],
        },
      ],
    },
    {
      id: "laugharne",
      name: "Laugharne Castle",
      aliases: ["Castell Talacharn"],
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
        {
          feature: "A gate below the gate",
          level: "documented",
          basis: "Beneath the main entrance passage is a basement. A small doorway there opened beside the ditch, so there was a way out under the feet of people crossing the bridge.",
          sources: [laugharneSchedule],
        },
        {
          feature: "How old is the north range?",
          level: "inferred",
          basis: "The listing identifies a 15th-century hall between the towers. The schedule emphasises Perrot’s later building work. The Tudor house in the tour probably incorporated part of an older range here.",
          sources: [laugharneSchedule, laugharneListing, castleEvidence("laugharne")],
        },
        {
          feature: "A fountain in the court",
          level: "speculative",
          basis: "Accounts mention a working fountain in the courtyard. Its position among the buildings and the shape of its basin are our interpretation. We do not know whether the nearby well supplied it.",
          sources: [laugharneSchedule, castleEvidence("laugharne")],
        },
      ],
    },
    {
      id: "chepstow",
      name: "Chepstow Castle",
      aliases: ["Castell Cas-gwent"],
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
        {
          feature: "A covered way beside the river",
          level: "documented",
          basis: "The gallery joined the middle and upper courtyards. Its roof sheltered people passing alongside the Great Tower, giving them a way through without entering its principal rooms.",
          sources: [chepstowSchedule, castleEvidence("chepstow")],
        },
        {
          feature: "When did the Great Tower go up?",
          level: "inferred",
          basis: "The first castle dates to 1067. That need not be the date of the Great Tower. The listing suggests the Crown may have begun work on it after taking possession in 1075.",
          sources: [chepstowListing, castleEvidence("chepstow")],
        },
        {
          feature: "The gallery roof",
          level: "speculative",
          basis: "Look up as you pass between the courtyards. The spacing of the bays and the timber lining overhead show one way of roofing the gallery. The evidence for a covered route leaves those details open.",
          sources: [chepstowSchedule, castleEvidence("chepstow")],
        },
      ],
    },
    {
      id: "white-castle",
      name: "White Castle",
      aliases: ["Y Castell Gwyn"],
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
        {
          feature: "An entrance that changed ends",
          level: "documented",
          basis: "The first stone entrance lay beside the keep at the southern end. When the keep came down, the approach shifted to the north-west, where a pair of round towers guarded the way in.",
          sources: [whiteCastleSchedule],
        },
        {
          feature: "Sleeping in the outer ward",
          level: "inferred",
          basis: "Cadw suggests troops may have slept in timber buildings in the outer enclosure. It offered space for a garrison. The number of men and the layout of their quarters are unknown.",
          sources: [whiteCastleSchedule, castleEvidence("white-castle")],
        },
        {
          feature: "Baking beside the kitchen",
          level: "speculative",
          basis: "The kitchen on the west side had a circular oven. Its plan gives us the shape at ground level. We have supplied the dome, the opening for the baker and the hearth.",
          sources: [whiteCastleSchedule, castleEvidence("white-castle")],
        },
      ],
    },
    {
      id: "grosmont",
      name: "Grosmont Castle",
      aliases: ["Castell y Grysmwnt", "Castell Grysmwnt"],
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
        {
          feature: "The chimney above the rooms",
          level: "documented",
          basis: "Look above the northern chambers for a narrow stone chimney. Its shaft has eight sides. Near the top each face carries a little carved gable.",
          sources: [grosmontListing, grosmontSchedule],
        },
        {
          feature: "A hall and a private room",
          level: "inferred",
          basis: "The upper floor appears to have been divided into two rooms. The larger southern one would suit a hall where people gathered, with a more private chamber at the far end.",
          sources: [grosmontSchedule, castleEvidence("grosmont")],
        },
        {
          feature: "An outside stair",
          level: "speculative",
          basis: "A spiral stair survives inside. An approach from the yard is less certain. The timber flight in the tour runs towards the north-west, with a slope and handrails we have supplied.",
          sources: [grosmontListing, castleEvidence("grosmont")],
        },
      ],
    },
    {
      id: "skenfrith",
      name: "Skenfrith Castle",
      aliases: ["Castell Ynysgynwraidd"],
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
          feature: "Earth around the keep",
          level: "documented",
          basis: "The keep rises from a mound inside the walls. Excavation showed that soil had been piled against the foot of the tower. Part of the masonry is hidden below today’s ground level.",
          sources: [skenfrithSchedule, castleEvidence("skenfrith")],
        },
        {
          feature: "The Three Castles of Gwent",
          level: "documented",
          basis: "Hubert de Burgh built the fortress visible today in the 13th century. Skenfrith, Grosmont and White Castle together guarded the borderlands between the Wye and the Black Mountains.",
          sources: [skenfrithCadw],
        },
        {
          feature: "A wharf on the Monnow",
          level: "documented",
          basis: "Excavation revealed a stone wharf in a large enclosure north of the castle. The same river that brought boats to the wharf also fed the moat.",
          sources: [skenfrithSchedule],
        },
        {
          feature: "From river to courtyard",
          level: "inferred",
          basis: "Steps run down from the inner yard to a small gate on the river side. Someone carrying goods from the wharf could have entered here. The route from the landing to the door remains uncertain.",
          sources: [skenfrithListing, skenfrithSchedule, castleEvidence("skenfrith")],
        },
        {
          feature: "Alongside the wharf",
          level: "speculative",
          basis: "The discovery of masonry gives us a place for boats to unload. The steps at the landing, mooring posts and boat in the tour illustrate how that might have worked.",
          sources: [skenfrithSchedule, castleEvidence("skenfrith")],
        },
      ],
    },
    {
      id: "raglan",
      name: "Raglan Castle",
      aliases: ["Castell Rhaglan"],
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
          basis: "Sir William ap Thomas built a six-sided tower surrounded by water. Four of its sides still stand to a substantial height. The reconstruction restores the full outline.",
          sources: [raglanCadw, raglanListing, castleEvidence("raglan")],
        },
        {
          feature: "Openings above the gate",
          level: "documented",
          basis: "Look up at the projecting stonework on Herbert’s gatehouse. Openings called machicolations let defenders drop objects on anyone attacking the entrance.",
          sources: [raglanCadw],
        },
        {
          feature: "An older way in",
          level: "documented",
          basis: "Before the great gatehouse became the main entrance, visitors approached by the South Gate. One of its first-floor windows has since been blocked.",
          sources: [raglanSchedule, raglanListing],
        },
        {
          feature: "Two phases of offices",
          level: "inferred",
          basis: "The records associate offices here with William Herbert and also describe work on the wing under a later earl. We show a possible earlier building in 1469. It is difficult to separate the two phases.",
          sources: [raglanSchedule, raglanListing, castleEvidence("raglan")],
        },
        {
          feature: "A private crossing",
          level: "speculative",
          basis: "A socket for the drawbridge later became part of a flue. A fixed deck in the tour shows the route over the water. It leaves open how the medieval bridge moved.",
          sources: [raglanListing, castleEvidence("raglan")],
        },
      ],
    },
    {
      id: "cilgerran",
      name: "Cilgerran Castle",
      aliases: ["Castell Cilgerran"],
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
          feature: "The younger William Marshal",
          level: "documented",
          basis: "In 1223 William Marshal the younger recovered Cilgerran. The records associate him with the rebuilding in stone that followed. The two round towers project well beyond the wall between them.",
          sources: [cilgerranSchedule, cilgerranListing, castleEvidence("cilgerran")],
        },
        {
          feature: "An earlier earthwork",
          level: "inferred",
          basis: "Cadw suggests Gerald of Windsor may have built a ringwork here in 1108. The bank and ditch across the headland could belong to an early enclosure. Its identification with Gerald’s castle is uncertain.",
          sources: [cilgerranCadw, cilgerranSchedule, cilgerranListing],
        },
        {
          feature: "Two entrances to the east tower",
          level: "documented",
          basis: "A doorway from the court led directly into the lowest room. A separate entrance one floor up gave access to a spiral stair. The two routes let people reach different levels independently.",
          sources: [cilgerranSchedule],
        },
        {
          feature: "A chapel above the gate?",
          level: "inferred",
          basis: "A vaulted room lay over the entrance, with a passage connecting the two towers above it. Cadw suggests a chapel. The masonry tells us more about the shape of the room than what happened inside.",
          sources: [cilgerranSchedule, cilgerranListing, castleEvidence("cilgerran")],
        },
        {
          feature: "A stair in the yard",
          level: "speculative",
          basis: "The upper doorway needs a way up from the courtyard. The outside flight and its landing show one possible solution. The idea of carrying sacks up those steps comes from the tour writers.",
          sources: [cilgerranSchedule, castleEvidence("cilgerran")],
        },
      ],
    },
    {
      id: "tenby",
      name: "Tenby Castle",
      aliases: ["Castell Dinbych-y-pysgod"],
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
        {
          feature: "A later stair on the hilltop",
          level: "documented",
          basis: "The small round tower came first. On its west side the builders added a square turret containing a spiral stair. Both parts are medieval, though the sequence is clearer than their dates.",
          sources: [tenbyListing, tenbySchedule],
        },
        {
          feature: "A marker for sailors?",
          level: "inferred",
          basis: "The tower on the summit would have been easy to pick out from the water. Sailors may have used it to find their bearings, even if that was never the builders’ intention.",
          sources: [tenbyArchitecture, castleEvidence("tenby")],
        },
        {
          feature: "Joining fragments of wall",
          level: "speculative",
          basis: "Part of the northern wall survives with its arrow slits and walkway. Another fragment stands by the gate. The line joining them, the spacing of the slits and the stair to the walk are proposals.",
          sources: [tenbyListing, castleEvidence("tenby")],
        },
      ],
    },
    {
      id: "dolforwyn",
      name: "Dolforwyn Castle",
      aliases: ["Castell Dolforwyn"],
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
        {
          feature: "Quarries inside the castle",
          level: "documented",
          basis: "Excavation uncovered the pits where the builders dug out their stone. They used local siltstone on both faces of the walls and packed the space between them.",
          sources: [dolforwynListing],
        },
        {
          feature: "Was the south gate still open?",
          level: "inferred",
          basis: "The smaller entrance beside the ditch was blocked early in the castle’s history. We show it open in 1276. The record gives no firm date for the blocking.",
          sources: [dolforwynListing, dolforwynSchedule, castleEvidence("dolforwyn")],
        },
        {
          feature: "Crossing a ditch inside the walls",
          level: "speculative",
          basis: "The listing describes a stone bridge over the rock-cut ditch but gives no firm date for it. The timber crossing in the tour explores an earlier way across. The position of its supports is conjectural.",
          sources: [dolforwynSchedule, dolforwynListing, castleEvidence("dolforwyn")],
        },
      ],
    },
    {
      id: "montgomery",
      name: "Montgomery Castle",
      aliases: ["Castell Trefaldwyn"],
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
        {
          feature: "Water beside the gatehouse",
          level: "documented",
          basis: "Just beyond the inner gatehouse, a well descends about 64 metres into the rock. The tower that protected it stands on the western side of the enclosure.",
          sources: [montgomerySchedule],
        },
        {
          feature: "Where did the soldiers sleep?",
          level: "inferred",
          basis: "The inner ward had rooms for the royal household. Cadw suggests that many soldiers slept in the middle ward, near the buildings that served the wider castle community.",
          sources: [montgomerySchedule, castleEvidence("montgomery")],
        },
        {
          feature: "A roof over the well",
          level: "speculative",
          basis: "Much of the well tower was rebuilt, probably late in the 14th century. Its remains give us little guidance on the roof that sheltered the well around 1290.",
          sources: [montgomeryListing, castleEvidence("montgomery")],
        },
      ],
    },
    {
      id: "castell-y-bere",
      name: "Castell y Bere",
      aliases: ["Bere Castle"],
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
        {
          feature: "Water just inside the entrance",
          level: "documented",
          basis: "Just beyond the gates are the remains of a water feature. Cadw leaves open whether it was a well reaching groundwater or a cistern storing water.",
          sources: [castellYBereSchedule],
        },
        {
          feature: "A yard across a ditch",
          level: "inferred",
          basis: "At the southern end a small yard spans an older ditch cut into the rock. Its position suggests the castle grew towards the far tower in a later phase. The date of that change is uncertain.",
          sources: [castellYBereSchedule, castleEvidence("castell-y-bere")],
        },
        {
          feature: "The landing on the north stair",
          level: "speculative",
          basis: "The plan shows two stretches of steps beside the northern tower. We have supplied a landing between them. The height of each doorway depends on how we join the surviving stairs.",
          sources: [castellYBerePlan, castleEvidence("castell-y-bere")],
        },
      ],
    },
    {
      id: "criccieth",
      name: "Criccieth Castle",
      aliases: ["Castell Cricieth"],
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
          feature: "A second enclosure",
          level: "documented",
          basis: "Llywelyn ap Gruffudd extended the defences around his grandfather’s castle. The tour shows this Welsh stronghold before the English capture of 1283 and the later alterations to the gatehouse.",
          sources: [cricciethCadw, cricciethListing, castleEvidence("criccieth")],
        },
        {
          feature: "A spring in the gatehouse",
          level: "documented",
          basis: "A natural spring fed a cistern inside the western gate tower, close to the inner end of the entrance passage. Stairs behind it led to the rooms above.",
          sources: [cricciethSchedule],
        },
        {
          feature: "Where was the floor?",
          level: "inferred",
          basis: "In the south-east tower, bare rock shows through at the bottom of the room. A surviving platform near the entrance suggests the floor people used was higher than the rock we see today.",
          sources: [cricciethSchedule, castleEvidence("criccieth")],
        },
        {
          feature: "Before the gatehouse grew taller",
          level: "speculative",
          basis: "Later builders raised the gatehouse. The skyline in the tour suggests how it might have looked before that work. The height of the parapet and the number of gaps in it are choices we have made.",
          sources: [cricciethListing, cricciethSchedule, castleEvidence("criccieth")],
        },
      ],
    },
    {
      id: "harlech",
      name: "Harlech Castle",
      aliases: ["Castell Harlech"],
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
          basis: "Supplies came by sea during the rising led by Madog ap Llywelyn. A defended route climbed the rock from the landing. Cadw counts 108 steps and Medieval Heritage gives 127. The reconstruction uses neither count as a survey.",
          sources: [harlechCadw, harlechArchitecture, castleEvidence("harlech")],
        },
        {
          feature: "Two lines of defence",
          level: "documented",
          basis: "Master James of St George oversaw seven years of construction for Edward I. The inner walls sit inside a second defensive circuit on the crag.",
          sources: [harlechCadw],
        },
        {
          feature: "A gate above the landing",
          level: "documented",
          basis: "The lower gate had its own drawbridge and portcullis. Look up the slope for two platforms cut into the rock above the approach.",
          sources: [harlechSchedule],
        },
        {
          feature: "Who slept above the gate?",
          level: "inferred",
          basis: "The first-floor rooms lay close to the machinery for the portcullises. Cadw suggests the constable may have lived there. The finer rooms above could have been kept for important visitors.",
          sources: [harlechSchedule, harlechListing, castleEvidence("harlech")],
        },
        {
          feature: "Where the ships came in",
          level: "speculative",
          basis: "The sea gate helps us trace the climb, but the shoreline has changed. We have had to choose where the water met the rock. The gate alone cannot tell us how a landing was built.",
          sources: [harlechSchedule, castleEvidence("harlech")],
        },
      ],
    },
    {
      id: "dolwyddelan",
      name: "Dolwyddelan Castle",
      aliases: ["Castell Dolwyddelan"],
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
          feature: "An entrance on the first floor",
          level: "documented",
          basis: "The keep had a raised doorway in its north-west wall. A small structure in front contained a pit. A short drawbridge crossed it and could be raised against the door.",
          sources: [dolwyddelanSchedule, castleEvidence("dolwyddelan")],
        },
        {
          feature: "A later skyline",
          level: "documented",
          basis: "Lord Willoughby de Eresby restored the keep in 1848–50. The battlements and projecting imitation drains belong to that work. They have helped shape the silhouette familiar to visitors today.",
          sources: [dolwyddelanListing, dolwyddelanCadw],
        },
        {
          feature: "A window across an old roofline",
          level: "documented",
          basis: "Part of the line of an early steep gable survives in the keep wall. A later window cuts across it. The masonry records a change in the shape of the building.",
          sources: [dolwyddelanSchedule],
        },
        {
          feature: "When did the keep grow taller?",
          level: "inferred",
          basis: "The listing suggests the walls rose after the English capture in 1283. The schedule credits Maredudd ab Ieuan with an extra floor after he took the lease in 1488. Raising a wall and adding a floor could be separate events.",
          sources: [dolwyddelanListing, dolwyddelanSchedule, castleEvidence("dolwyddelan")],
        },
        {
          feature: "The skyline around 1290",
          level: "speculative",
          basis: "We show one main chamber over a basement. The old gable gives us a clue to the roof’s slope. We have had to choose how high it rose and what covered it.",
          sources: [dolwyddelanSchedule, dolwyddelanListing, castleEvidence("dolwyddelan")],
        },
      ],
    },
    {
      id: "denbigh",
      name: "Denbigh Castle",
      aliases: ["Castell Dinbych"],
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
        {
          feature: "A turn inside the gate",
          level: "documented",
          basis: "Between the two front towers, the passage opened into an eight-sided vaulted hall. To reach the courtyard you turned right, between the Prison Tower and Badness Tower.",
          sources: [denbighListing],
        },
        {
          feature: "A king above the entrance?",
          level: "inferred",
          basis: "A seated figure survives in a niche over the entrance. The carving has weathered badly. Cadw suggests Edward I. The tour leaves the niche empty because the identity and appearance are uncertain.",
          sources: [denbighListing, castleEvidence("denbigh")],
        },
        {
          feature: "Overhead in the entrance hall",
          level: "speculative",
          basis: "The hall has lost its vaulted ceiling. The model suggests the space above your head, but we cannot trace the full pattern of the stone ribs overhead.",
          sources: [denbighListing, castleEvidence("denbigh")],
        },
      ],
    },
    {
      id: "rhuddlan",
      name: "Rhuddlan Castle",
      aliases: ["Castell Rhuddlan"],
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
        {
          feature: "A dock in a dry ditch",
          level: "documented",
          basis: "Only a short stretch of the ditch south of the castle served as a dock. The rest of the artificial moat was dry. A ship could come alongside without water surrounding the whole fortress.",
          sources: [rhuddlanSchedule],
        },
        {
          feature: "Two names for one gate?",
          level: "inferred",
          basis: "The schedule calls one of the gates from the town Friary Gate. The listing calls the south-eastern crossing Priory Gate. Both accounts also name Town Gate, so we think the two other names refer to the same crossing.",
          sources: [rhuddlanSchedule, rhuddlanListing, castleEvidence("rhuddlan")],
        },
        {
          feature: "The vanished halls",
          level: "speculative",
          basis: "The timber buildings inside the walls have disappeared. The tour gives the royal households places to live, but the positions of individual rooms and the way the roofs met are our reconstruction.",
          sources: [rhuddlanSchedule, rhuddlanListing, castleEvidence("rhuddlan")],
        },
      ],
    },
    {
      id: "flint",
      name: "Flint Castle",
      aliases: ["Castell y Fflint"],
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
        {
          feature: "A chapel facing east",
          level: "documented",
          basis: "Five rooms radiated around the tower’s first floor. In the eastern room a small basin for holy water and the start of a vaulted roof help identify the chapel.",
          sources: [flintListing],
        },
        {
          feature: "Water in the ditch",
          level: "inferred",
          basis: "Cadw suggests seawater may have entered the ditch around the Great Tower at high tide. The water in the tour represents one possible state of the tide. We cannot assume the moat was always full.",
          sources: [flintSchedule, castleEvidence("flint")],
        },
        {
          feature: "Inside the chapel",
          level: "speculative",
          basis: "The altar and cross in the tour suggest how the room could have looked in use. Their design and position are imagined. The surviving basin and vault fragment are outside the detail shown in the model.",
          sources: [flintListing, castleEvidence("flint")],
        },
      ],
    },
  ],
};
