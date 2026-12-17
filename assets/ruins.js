const ccBySa20 = { label: "CC BY-SA 2.0", url: "https://creativecommons.org/licenses/by-sa/2.0/" };

const catalogue = {
  heroCredit: {
    title: "Coity Castle keep",
    author: "Martyn Winters",
    source: "https://commons.wikimedia.org/wiki/File:Coity_Castle_keep.JPG",
    license: { label: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0/" },
  },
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
      summary: "The ruined keep and curtain walls stand beside the village of Coity. The surviving stonework records centuries of rebuilding, including changes in the 14th and 15th centuries.",
      visit: "https://cadw.gov.wales/visit/places-to-visit/castell-coety",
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
      status: "researching",
      destination: "ruin.html?castle=newcastle",
      summary: "Newcastle stands on a hill above Bridgend. Its carved Norman doorway is part of the surviving stonework from a late 12th-century rebuilding.",
      visit: "https://cadw.gov.wales/visit/places-to-visit/newcastle-castle",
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
      destination: "castles/ogmore/threejs/Ogmore.html?fly=1#entrance",
      summary: "Ogmore Castle looks out over the stepping stones across the River Ewenny. The interactive reconstruction explores how the castle and its courtyard might have looked around 1280.",
      visit: "https://cadw.gov.wales/visit/places-to-visit/ogmore-castle",
    },
  ],
};
