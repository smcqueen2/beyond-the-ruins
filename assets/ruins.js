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
const ogmoreEvidenceNotes = {
  label: "Ogmore · Evidence and interpretation",
  url: "https://github.com/smcqueen2/beyond-the-ruins/blob/main/castles/ogmore/evidence/README.md",
};
const ogmoreViewerNotes = {
  label: "Ogmore viewer · Reconstruction notes",
  url: "https://github.com/smcqueen2/beyond-the-ruins/blob/main/castles/ogmore/threejs/README.md#what-carries-over",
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
          sources: [coityCadw],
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
          sources: [newcastleSchedule, newcastleTowerSurvey],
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
  ],
};
