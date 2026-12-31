import {newport} from '../newport/build.mjs'

// Each opening is a separate view of the surviving fabric. East, north and
// elevation use the local scene grid. Feature names bind the guide to the
// site record independently of the order of its historical confidence notes.
export const routes = {
  newport,
  "abergavenny": {
    opening: {
      key: "entrance",
      title: "Abergavenny Castle today",
      text: "Start at the gate. A visitor could pass straight through here. To reach the room overhead, where would you have to turn?\n\nStep back to about 1420. We’ll trace a way through the gate, past the hall and into the rooms shared by two very different towers."
    },
    entrance: {
      eye: [10, 48, 23.2],
      look: [25, 28, 25]
    },
    features: {
      entrance: "Gate and upper chamber",
      spur: "The spur above the rivers",
      rebate: "Gate and upper chamber",
      chamber: "Gate and upper chamber",
      memory: "The deaths at Christmas 1175",
      corbels: "Floor of the great hall",
      stores: "The cellar by Mill Street",
      arches: "Two joined western towers",
      seat: "Two joined western towers",
      passage: "Two joined western towers",
      flue: "Lodgings beside the western wall",
      outlets: "Lodgings beside the western wall",
      angle: "The cross-wall",
      steps: "The cellar by Mill Street",
      lodge: "A shooting lodge and public grounds"
    },
    conclusion: "Looking back from the mound",
    reflection: "From the lodge, try to pick out the gate again. Where would you have had to stand to watch someone arrive without being seen?",
    present: ["arches", "passage", "lodge"],
    portraitDistance: {},
    approaches: {
      "entrance-spur": [[-9, 41, 49], [-60, 3, 78]]
    }
  },
  "aberystwyth": {
    opening: {
      key: "entrance",
      title: "Aberystwyth Castle today",
      text: "Look among the broken stones for a piece of tower lying on its side. Can you work out which way was up?\n\nGo back to about 1290 and try the journey from the town. On the way out we’ll take a second route towards the sea."
    },
    entrance: {
      eye: [-14, 10, 16],
      look: [-27, 1, 15.6]
    },
    features: {
      entrance: "A broken western tower",
      point: "Two enclosures",
      borough: "The market and its bounds",
      bend: "Rock under the northern wall",
      porth: "Two lines of defence at the town end",
      leaves: "Lost rooms over the entrance",
      stairs: "Lost rooms over the entrance",
      board: "The position of the hall",
      gathering: "A well and the later Gorsedd stones",
      fragments: "A broken western tower",
      smallgate: "The second route",
      crossing: "The timber crossings",
      parade: "The north tower today"
    },
    conclusion: "Two ways in",
    reflection: "Which entrance would you use if you arrived from the town? Turn towards the sea and try to trace the other route through the walls.",
    present: [
      "fragments",
      "parade"
    ],
    portraitDistance: {},
    approaches: {
      "entrance-point": [[-31, -7, 53], [24, -105, 118]]
    }
  },
  "beaumaris": {
    opening: {
      key: "entrance",
      title: "Beaumaris Castle today",
      text: "Stand outside the first gateway and look past it. How many more walls would a cart have to cross before it could unload in the court?\n\nTravel back to about 1330. There’s a landing place by the walls and a household to supply, even though work on the castle is still unfinished."
    },
    entrance: {
      eye: [-20, -83, 4.5],
      look: [-12, -51, 6]
    },
    features: {
      entrance: "Barbican and gate passages",
      marsh: "Two circuits on level ground",
      dock: "Supply by sea",
      cargo: "A boat at the landing",
      bridge: "Barbican and gate passages",
      turn: "Barbican and gate passages",
      passage: "Defensive fittings",
      court: "An incomplete castle",
      hall: "A hall facing the ward",
      hearths: "Roofs and a working hearth",
      chapel: "The chapel in the eastern tower",
      llanfaes: "A fortress and a new borough",
      rings: "Two circuits on level ground"
    },
    conclusion: "An unfinished fortress",
    reflection: "Trace the two circuits again. Which parts do you think a small household could have used while building work went on?",
    present: ["llanfaes"],
    portraitDistance: {},
    approaches: {
      "entrance-marsh": [[-37, -98, 28]]
    }
  },
  "caernarfon": {
    opening: {
      key: "entrance",
      title: "Caernarfon Castle today",
      text: "Follow a band of stone round the face of the tower. At every corner the light changes. Now try following it along the river wall.\n\nCome down to the Seiont around 1325. We’ll follow the changing colours of the stone up to the King’s Gate and look for the lost rooms behind it."
    },
    entrance: {
      eye: [-107, -57, 7],
      look: [-60, -14, 19]
    },
    features: {
      entrance: "River front and colour bands",
      seiont: "A castle and borough from 1283",
      bands: "River front and colour bands",
      "kings-gate": "The King’s Gate and the ditch",
      kitchens: "Cooking beside the Well Tower",
      hall: "Possible kitchen and great hall",
      trestles: "Possible kitchen and great hall",
      eagle: "Two wards, seven large single towers and two twin gates",
      cistern: "Cooking beside the Well Tower",
      "queens-gate": "High approach to the Queen’s Gate",
      "two-wards": "Two wards, seven large single towers and two twin gates"
    },
    conclusion: "Two courts above the Seiont",
    reflection: "Find the kink between the two courts. Which route to the higher ground would bring a visitor into view soonest?",
    present: [],
    portraitDistance: {},
    approaches: {
      "entrance-seiont": [[-114, -112, 34]]
    }
  },
  "caerphilly": {
    opening: {
      key: "entrance",
      title: "Caerphilly Castle today",
      text: "Find the broken tower that leans out over the wall. Keep your eye on the gap beside it as the broken corner comes together.\n\nCross the water around 1326. The first clue to how this fortress worked lies outside the walls, in a stretch of earth between two lakes."
    },
    entrance: {
      eye: [14, -70, 9],
      look: [34, -28, 12]
    },
    features: {
      entrance: "A broken corner",
      lakes: "Dams, moats and western island",
      mill: "Watermill and lake entrance",
      platform: "One gate behind another",
      "second-bridge": "The wheel, door fittings and bridges",
      constable: "One gate behind another",
      hall: "Beginnings and the Despenser hall",
      rafters: "The great hall’s windows and roof",
      apartments: "Household fittings",
      "water-door": "Dams, moats and western island",
      lean: "A broken corner",
      hornwork: "Dams, moats and western island"
    },
    conclusion: "The weight of water",
    reflection: "Take a flight along a dam. What would become of the island, the mill and the approach if the water ran out?",
    present: [
      "lean"
    ],
    portraitDistance: {},
    approaches: {
      "entrance-lakes": [[-1, -91, 36]]
    }
  },
  "carew": {
    opening: {
      key: "entrance",
      title: "Carew Castle today",
      text: "Look across the millpond at the long rows of windows. How much light could you bring into a house that began as a stronghold?\n\nVisit Carew around 1592. The rooms behind those windows are among the hardest parts of the house to put back. Watch for the places where the evidence runs out."
    },
    entrance: {
      eye: [4, 84, -0.35],
      look: [-1, 20, 5.2]
    },
    features: {
      entrance: "Long Gallery fit-out",
      millpond: "Setting and plan",
      "grassy-courts": "Approach and earlier defences",
      "wrong-door": "Approach and earlier defences",
      "chapel-light": "Vaults in the east range",
      undercroft: "Vaults in the east range",
      "kitchen-tower": "Southern kitchen in 1592",
      "two-endings": "Great Hall and porch",
      "music-stair": "Great Hall and porch",
      "hidden-postern": "Approach and earlier defences",
      "glass-in-waiting": "Long Gallery fit-out"
    },
    conclusion: "The house across the pond",
    reflection: "Look back across the water. What can the stone frames tell you about the gallery, and what would you still need to know about the glass?",
    present: [],
    portraitDistance: {},
    approaches: {
      "entrance-millpond": []
    }
  },
  "conwy": {
    opening: {
      key: "entrance",
      title: "Conwy Castle today",
      text: "Look up at the towers, then down at the narrow way between them. Picture bringing a full cart to this bend. Where would you need to turn?\n\nCome inside around 1350. We’ll follow the turn of the rock to a great hall and see why the builders gave it such an unusual shape."
    },
    entrance: {
      eye: [-56, 39, 16.7],
      look: [-53, 14, 21]
    },
    features: {
      entrance: "Two ways into the inner ward",
      rock: "Two courts above the crossing",
      approach: "The new town and the abbey",
      passage: "Two ways into the inner ward",
      service: "The household at work",
      hall: "Re-roofing in 1346–47",
      arches: "Re-roofing in 1346–47",
      well: "Two ways into the inner ward",
      court: "Two ways into the inner ward",
      chapel: "Roofs and glazing",
      river: "Two ways into the inner ward"
    },
    conclusion: "From the river to the rock",
    reflection: "Start at the river and find a way to the private rooms. How much of the busy outer court would you have to cross?",
    present: [],
    portraitDistance: {},
    approaches: {
      "entrance-rock": [[-68, 25, 38], [-55, -48, 75]]
    }
  },
  "dinas-bran": {
    opening: {
      key: "entrance",
      title: "Castell Dinas Brân today",
      text: "Two tall openings look out from this broken wall. Imagine sitting in the room behind them. Would you expect to hear a meal being served or a prayer being said?\n\nReturn to the summit around 1270. The castle is only one of the enclosures on this hill. From above, you can pick out the curve of the older one."
    },
    entrance: {
      eye: [20, 4, 78],
      look: [23, -5, 78.6]
    },
    features: {
      entrance: "Two tall windows",
      summit: "Two enclosures, a single summit",
      bank: "The earlier rampart",
      quarry: "Court, great ditch and separate keep",
      bridge: "Court, great ditch and separate keep",
      slot: "The two gatehouse rooms",
      vault: "The two gatehouse rooms",
      stair: "A stair to the upper chamber",
      chutes: "A stair to the upper chamber",
      lights: "Two tall windows",
      bow: "The projecting south tower",
      service: "Materials and daily work",
      threshold: "Burning and brief occupation"
    },
    conclusion: "A room with a view",
    reflection: "The same pair of windows could light very different rooms. What other trace would help you choose between a hall and a chapel?",
    present: [],
    portraitDistance: {},
    approaches: {
      "entrance-summit": [[20, 4, 96], [58, -37, 135]]
    }
  },
  "dolbadarn": {
    opening: {
      key: "entrance",
      title: "Dolbadarn Castle today",
      text: "Look for the doorway high in the round tower. The climb starts outside. How could the people inside decide who was allowed any further?\n\nClimb the ridge around 1260. We’ll cross the hall of a Welsh prince and follow the stairs towards a view over the Llanberis Pass."
    },
    entrance: {
      eye: [-10, 26, 35.45],
      look: [0, 1, 40.9]
    },
    features: {
      entrance: "An entrance above the ground",
      pass: "The castle and the pass",
      slabs: "A break in the defences",
      hall: "A long northern hall",
      thread: "Which walls came first?",
      threshold: "An entrance above the ground",
      drawbar: "The door behind the portcullis",
      sockets: "Inside the keep",
      turn: "The stair changes direction",
      seats: "Owain’s imprisonment",
      watch: "The skyline and the valley",
      timber: "A princely castle around 1260"
    },
    conclusion: "Back at the foot of the tower",
    reflection: "Follow the steps down in your mind. Where would a single person have had the best chance of stopping someone coming up?",
    present: ["slabs"],
    portraitDistance: {},
    approaches: {
      "entrance-pass": [[-10, 23, 49], [-33, 7, 63]]
    }
  },
  "dryslwyn": {
    opening: {
      key: "entrance",
      title: "Dryslwyn Castle today",
      text: "Start with the high piece of wall above the hillside. Follow its line into the grass. How much of the house can you recover before the roof goes back on?\n\nFollow the hillside down to the Tywi. We’ll make the climb in the other direction, through the town as it might have looked just before the siege of 1287."
    },
    entrance: {
      eye: [-34, -53, 51],
      look: [-30, -18, 55]
    },
    features: {
      entrance: "Hall, chamber, chapel and apartments",
      tywi: "Three wards before the siege",
      terraces: "The town before 1287",
      "outer-gate": "Outer gate and inner entrance",
      elbow: "Outer gate and inner entrance",
      "guest-hall": "The middle court",
      slot: "The middle court",
      "round-tower": "Two ways into the round tower",
      "low-room": "A possible prison",
      hearth: "Hall, chamber, chapel and apartments",
      "three-lights": "Hall, chamber, chapel and apartments",
      "return-wall": "From residence to ruin"
    },
    conclusion: "Above the Tywi",
    reflection: "Look down the terraces towards the valley. Where does the evidence for a castle end and the evidence for a town begin?",
    present: [
      "return-wall"
    ],
    portraitDistance: {},
    approaches: {
      "entrance-tywi": [[-10, -90, 75]]
    }
  },
  "ewloe": {
    opening: {
      key: "entrance",
      title: "Ewloe Castle today",
      text: "Trace the curve of the Welsh Tower through the trees. Walk round it in your mind. What shape would you expect the room inside to be?\n\nGo back to about 1270 and cross the ditch. A high doorway and a difficult change of level stand between us and the hearth."
    },
    entrance: {
      eye: [18, 7, 25.4],
      look: [4, -3, 27.3]
    },
    features: {
      entrance: "The two courts",
      hollow: "A castle in a wooded hollow",
      crossing: "Crossing the eastern ditch",
      crescent: "Scale and sandstone",
      landing: "The high door and stair",
      hearth: "The principal room",
      daylight: "The hearth and fittings",
      gutter: "An uneven roof",
      seam: "Paths between the courts",
      well: "The well and West Tower",
      change: "A date around 1270"
    },
    conclusion: "A hollow in the woods",
    reflection: "Take a flight over the straight wall and the curved one. Can you fit the hearth, the stair and the high doorway into that outline?",
    present: [],
    portraitDistance: {},
    approaches: {
      "entrance-hollow": [[17, 2, 42], [6, -38, 64]]
    }
  },
  "holt": {
    opening: {
      key: "entrance",
      title: "Holt Castle today",
      text: "This low block of red stone looks too small to hold a castle. Trace the corners before the towers rise. Which parts of the house stood beyond the edge?\n\nFollow the river Dee back to about 1495. The first surprises come before we reach the court, on the way across two bridges."
    },
    entrance: {
      eye: [29, -36, 10],
      look: [7, -8, 12.4]
    },
    features: {
      entrance: "The surviving core",
      dee: "The new lordship",
      yard: "Timber yard",
      chequers: "The four gate lines",
      lion: "The lion",
      barriers: "The four gate lines",
      cobbles: "The original footprint",
      steps: "Stair and hall",
      plate: "Household, appraisal and plate",
      account: "Household, appraisal and plate",
      stalls: "Stable below the hall",
      channel: "Chapel and river entrance",
      door: "Southern opening",
      park: "Loss and landscape",
      quarry: "Loss and landscape"
    },
    conclusion: "What the stone can hold",
    reflection: "Return to the southern opening. If you had to put back just one part of the route from the river, where would you start?",
    present: [
      "quarry"
    ],
    portraitDistance: {},
    approaches: {
      "entrance-dee": [[44, -45, 29]]
    }
  },
  "llandovery": {
    opening: {
      key: "entrance",
      title: "Llandovery Castle today",
      text: "Let your eye climb from the bare rock to the broken tower. Can you see where the outcrop ends and the work of the masons begins?\n\nVisit the valley around 1300. We’ll climb past the well to the little space at the top and look for a way through the wall."
    },
    entrance: {
      eye: [-28, -8, 8],
      look: [-8, -5, 14]
    },
    features: {
      entrance: "The western tower",
      valley: "The outcrop in the Brân valley",
      yard: "Lower enclosure and former banks",
      bailey: "Lower enclosure and former banks",
      rise: "Sheds and steps",
      wall: "The well and curtain",
      well: "The well and curtain",
      gap: "A gate in the break",
      batter: "The western tower",
      splay: "The western tower",
      turn: "A possible privy",
      room: "The upper room",
      market: "The market and its plots"
    },
    conclusion: "The view from the market",
    reflection: "Face the summit again. How would you get a load of supplies from the market to the top without losing sight of the gate?",
    present: [],
    portraitDistance: {},
    approaches: {
      "entrance-valley": [[-36, -19, 27]]
    }
  },
  "llansteffan": {
    opening: {
      key: "entrance",
      title: "Llansteffan Castle today",
      text: "The tallest gateway looks like the obvious way in. Stand facing it and look to either side. What would you do if the passage ahead was blocked?\n\nReturn to about 1300. From the headland we’ll follow the changing entrances and look up into the passage roof for signs of how it was defended."
    },
    entrance: {
      eye: [7, 66, 44],
      look: [5, 33, 47]
    },
    features: {
      entrance: "Defence below the chambers",
      estuary: "Life on a defended headland",
      banks: "The castle around 1300",
      "two-ways": "The entrance moves east",
      "ten-holes": "Defence below the chambers",
      "lifting-room": "Defence below the chambers",
      wicket: "The entrance moves east",
      chambers: "North Tower and West Tower",
      gables: "The earlier hall and later barn",
      "broken-vault": "North Tower and West Tower",
      crossing: "The bridge and the inner ditch",
      "inner-gate": "Two courts and a square gate",
      vaults: "Upper court and well",
      well: "Upper court and well"
    },
    conclusion: "Finding another way in",
    reflection: "From the upper court, try tracing a visitor’s route back out. Which doorway would have been easiest to overlook from below?",
    present: [],
    portraitDistance: {},
    approaches: {
      "entrance-estuary": [[-5, 83, 68]]
    }
  },
  "llawhaden": {
    opening: {
      key: "entrance",
      title: "Llawhaden Castle today",
      text: "Look up the striped face of the gate. Beyond it a bishop could receive guests, hear business and worship. How did people know which way to go?\n\nCross the ditch around 1405. We’ll pass beneath the hall and follow separate stairs towards a chapel and a place of confinement."
    },
    entrance: {
      eye: [-42, -40, 40.6],
      look: [-22, -20, 44]
    },
    features: {
      entrance: "The high gate",
      crest: "A castle on the crest",
      spur: "The high gate",
      bar: "The high gate",
      draw: "The house around 1405",
      flour: "A hall over a vaulted store",
      cellar: "A hall over a vaulted store",
      company: "Levels of hospitality",
      garden: "Levels of hospitality",
      guests: "Levels of hospitality",
      heads: "An entrance rising above the roofs",
      lights: "Levels of hospitality",
      altar: "Custody and the chapel tower",
      below: "Custody and the chapel tower",
      accounts: "Separate stairs and separate business"
    },
    conclusion: "Who held the keys?",
    reflection: "Set out once more from the gate. At which turn would a guest and a prisoner have parted company?",
    present: [],
    portraitDistance: {},
    approaches: {
      "entrance-crest": [[-49, -49, 54]]
    }
  },
  "loughor": {
    opening: {
      key: "entrance",
      title: "Loughor Castle today",
      text: "Find the fallen corner at the foot of the tower. A stair once turned through that stone. Can you put it back against the standing wall?\n\nStep back to about 1300. We’ll start at a crossing that depended on the tide and finish with the last few steps inside the tower."
    },
    entrance: {
      eye: [-16, 9, 24.6],
      look: [-3, 2, 25.6]
    },
    features: {
      entrance: "Fallen stair",
      tide: "A crossing at low tide",
      rim: "How the yard rose",
      gate: "Which wall and when",
      yard: "How the yard rose",
      pitcher: "A repaired vessel",
      store: "A house on the edge",
      turn: "Fallen stair",
      hearth: "A house on the edge",
      west: "Tower dimensions and lights",
      privy: "A house on the edge",
      upper: "Lost masonry",
      fall: "Fallen stair"
    },
    conclusion: "A tower in pieces",
    reflection: "Try climbing the stair in reverse. Where would you step off to reach the hearth and where would you have to keep going?",
    present: [
      "fall"
    ],
    portraitDistance: {},
    approaches: {
      "entrance-tide": [[-16, 11, 34], [7, 28, 46]]
    }
  },
  "newcastle-emlyn": {
    opening: {
      key: "entrance",
      title: "Newcastle Emlyn Castle today",
      text: "Look between the two broken towers. The court narrows beyond them. How could a great hall, lodgings and a stable all fit here?\n\nVisit the bend in the Teifi in 1532. A survey from that year gives us a way to match written descriptions to the buildings that have disappeared."
    },
    entrance: {
      eye: [-55, -3, 26.5],
      look: [-27, -2, 29]
    },
    features: {
      entrance: "The earlier gate and hall",
      river: "A castle inside a bend",
      neck: "Reading the banks",
      face: "The earlier gate and hall",
      water: "Which room was which",
      porter: "Which room was which",
      stair: "A stair next to the hall",
      stone: "The earlier gate and hall",
      roof: "Height and light",
      store: "Which room was which",
      thirteen: "A stair next to the hall",
      board: "The survey of 1532",
      point: "What lay by the water",
      thatch: "An unexpectedly long stable",
      glass: "What lay by the water"
    },
    conclusion: "Inside the river bend",
    reflection: "From the water, trace the longest roof back towards the court. Would you have guessed what lay beneath that gallery?",
    present: [],
    portraitDistance: {},
    approaches: {
      "entrance-river": [[-55, -3, 57], [-13, 55, 109]]
    }
  },
  "oystermouth": {
    opening: {
      key: "entrance",
      title: "Oystermouth Castle today",
      text: "Look at the gap where the towers meet the entrance. How far out should they project? Even a gateway this tall can leave a large part of its story missing.\n\nWalk up from Mumbles around 1350. We’ll follow an older stronghold into a much larger house and look for colour in the chapel."
    },
    entrance: {
      eye: [25, -56, 14.5],
      look: [15, -26, 20]
    },
    features: {
      entrance: "The missing fronts of the towers",
      ridge: "A castle and a settlement",
      knoll: "The hill and the view",
      grille: "The missing fronts of the towers",
      winch: "A gate that could be heated",
      court: "Buildings beside the court",
      porch: "Buildings beside the court",
      hearth: "A house enlarged to the north",
      alley: "A house enlarged to the north",
      vaults: "A higher block over the cellars",
      hall: "A higher block over the cellars",
      paint: "Chapel colour",
      tracery: "Restoring the chapel windows"
    },
    conclusion: "Windows above the court",
    reflection: "Find the chapel from outside, then look down at the gate. Which of the two would you feel more confident drawing from the surviving stone?",
    present: [
      "tracery"
    ],
    portraitDistance: {},
    approaches: {
      "entrance-ridge": [[24, -60, 33]]
    }
  },
  "pembroke": {
    opening: {
      key: "entrance",
      title: "Pembroke Castle today",
      text: "Look along the approach to the gate. A cart could not travel straight through. Follow the turn and see how long the towers could keep you in sight.\n\nEnter Pembroke around 1310. We’ll climb towards a stone dome, then drop below the halls to a cavern in the limestone."
    },
    entrance: {
      eye: [69, -96, 3.7],
      look: [43, -61, 7.5]
    },
    features: {
      entrance: "Entry route",
      "tidal-spur": "Survey plan and map point",
      "oblique-gate": "Entry route",
      "outer-green": "Buildings beneath the grass",
      horseshoe: "Entry route",
      "high-door": "Keep and double crown",
      dome: "Keep and double crown",
      "paired-halls": "Halls in use around 1310",
      "high-table": "Halls in use around 1310",
      wogan: "Cave, tidal margins and furnishings",
      "wall-walk": "Survey plan and map point"
    },
    conclusion: "From the keep to the cave",
    reflection: "Try to find a line of sight from the wall walk to the water. How close can you get before the cliff hides the cavern beneath you?",
    present: [],
    portraitDistance: {},
    approaches: {
      "entrance-tidal-spur": [[78, -99, 30], [-21, -97, 80], [-119, 2, 92]]
    }
  },
  "tretower": {
    opening: {
      key: "entrance",
      title: "Tretower Castle today",
      text: "The round tower looks as though it belongs inside this broken ring of stone. Look down at its foot. What had to be cut away to make it fit?\n\nVisit the tower around 1250. Follow the line of an older room until you reach a window where a stair takes an unexpected turn."
    },
    entrance: {
      eye: [-25, 5, 10],
      look: [-1, 0, 14]
    },
    features: {
      entrance: "An older house in the wall",
      green: "The castle and its setting",
      angle: "An older house in the wall",
      pit: "A timber crossing and a pit",
      bend: "An older house in the wall",
      vents: "An older house in the wall",
      scars: "An older house in the wall",
      hood: "Four levels in the tower",
      down: "A vault over the store",
      store: "A vault over the store",
      crossing: "The high crossing",
      parapet: "The top of the tower",
      overhead: "The top of the tower",
      crown: "The top of the tower"
    },
    conclusion: "The older house",
    reflection: "Trace the wall of the earlier hall until it meets the tower. How much of the older room can you still imagine on the other side?",
    present: [],
    portraitDistance: {},
    approaches: {
      "entrance-green": [[-23, 5, 29], [19, -32, 58]]
    }
  },
  "weobley": {
    opening: {
      key: "entrance",
      title: "Weobley Castle today",
      text: "Look through the gate towards the house. The view over the salt marsh is still hidden. Which room would you choose to see the furthest?\n\nCome inside around 1500. We’ll climb from the kitchen to the hall and find out how the view changes on the way to the private rooms."
    },
    entrance: {
      eye: [-26, -8, 51.3],
      look: [-11, -2, 53]
    },
    features: {
      entrance: "A gate without a portcullis",
      marsh: "A house on the scarp",
      gate: "A gate without a portcullis",
      rain: "Rain and the two towers",
      watch: "Rain and the two towers",
      stores: "The private room and the stores",
      porch: "A porch for Sir Rhys",
      kitchen: "A hall over a kitchen",
      dais: "A hall over a kitchen",
      leaves: "A hall over a kitchen",
      guest: "The private room and the stores",
      kiln: "The shortened east range",
      chapel: "A south chapel",
      tide: "A changing shore"
    },
    conclusion: "The view from the hall",
    reflection: "Go back to the gate and turn towards the marsh. When did the household first allow a visitor to share its view?",
    present: [],
    portraitDistance: {},
    approaches: {
      "entrance-marsh": [[-28, -8, 72]]
    }
  }
}
