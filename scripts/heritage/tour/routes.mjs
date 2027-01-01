import {newport} from '../newport/build.mjs'
import {paths} from './paths.mjs'
import {subjects} from './subjects.mjs'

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
      eye: [17.38, 46.54, 22.77],
      look: [24.987, 29.19, 24.58]
    },
    features: {
      entrance: "Gate and upper chamber",
      spur: "The spur above the rivers",
      rebate: "Gate and upper chamber",
      chamber: "Gate and upper chamber",
      memory: "The deaths at Christmas 1175",
      corbels: "Floor of the great hall",
      stores: "Floor of the great hall",
      arches: "Two joined western towers",
      seat: "Two joined western towers",
      passage: "Two joined western towers",
      flue: "Two joined western towers",
      outlets: "Lodgings beside the western wall",
      angle: "The cross-wall",
      steps: "The cellar by Mill Street",
      lodge: "A shooting lodge and public grounds"
    },
    conclusion: "Looking back from the mound",
    reflection: "From the lodge, try to pick out the gate again. Where would you have had to stand to watch someone arrive without being seen?",
    present: ["arches", "passage", "lodge"],
    portraitDistance: {flue:1.18, outlets:1.5},
    portraitWidth: {corbels:1.16},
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
      eye: [-16, 7.5, 16.3],
      look: [-27, 1, 15]
    },
    features: {
      entrance: "A broken western tower",
      point: "Two enclosures",
      borough: "The market and its bounds",
      bend: "Rock under the northern wall",
      porth: "Two lines of defence at the town end",
      leaves: "Two lines of defence at the town end",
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
      text: "Stand outside the first gateway and look past it. How many more walls would a cart have to cross before it could unload in the court?\n\nTravel back to about 1330. There’s a dock by the walls and a garrison to supply, even though work on the castle is still unfinished."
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
      rings: "Supply by sea"
    },
    conclusion: "An unfinished fortress",
    reflection: "Trace the two circuits again. Which parts do you think a small household could have used while building work went on?",
    present: ["llanfaes"],
    portraitDistance: {rings:1.14},
    approaches: {
      "entrance-marsh": [[-37, -98, 28]]
    }
  },
  "caernarfon": {
    opening: {
      key: "entrance",
      title: "Caernarfon Castle today",
      text: "Follow a band of stone round the face of the tower. At every corner the light changes. Now try following it along the river wall.\n\nCome down to the Seiont around 1325. We’ll turn from the striped river wall to the King’s Gate and look for clues to a hall that may never have been finished."
    },
    entrance: {
      eye: [-127, -77, 8],
      look: [-60, -14, 21.5]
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
    portraitDistance: {seiont:1.28},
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
      "water-door": "Watermill and lake entrance",
      lean: "A broken corner",
      hornwork: "Dams, moats and western island"
    },
    conclusion: "The weight of water",
    reflection: "Take a flight along a dam. What would become of the island, the mill and the approach if the water ran out?",
    present: [
      "lean"
    ],
    portraitDistance: {hall:1.17},
    portraitWidth: {"second-bridge":1.02},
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
      eye: [5, 97, 0.45],
      look: [-1, 20, 4.6]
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
    portraitWidth: {undercroft:1.12},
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
      eye: [-58, 53, 17],
      look: [-53, 14, 25.1]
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
      eye: [-11, 29, 35.7],
      look: [0, 1, 41.2]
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
    conclusion: "Above the roofs of Dolbadarn",
    reflection: "Follow the steps down in your mind. Where would a single person have had the best chance of stopping someone coming up?",
    present: ["slabs"],
    portraitDistance: {turn:1.4},
    portraitWidth: {hall:1.22},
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
      slot: "Outer gate and inner entrance",
      "round-tower": "Two ways into the round tower",
      "low-room": "A possible prison",
      hearth: "Hall, chamber, chapel and apartments",
      "three-lights": "Hall, chamber, chapel and apartments",
      "return-wall": "From residence to ruin"
    },
    conclusion: "Above the Tywi",
    reflection: "Look down the terraces towards the valley. Where does the evidence for a castle end and the evidence for a town begin?",
    present: ["hearth", "return-wall"],
    portraitDistance: {},
    portraitWidth: {"guest-hall":1.02},
    approaches: {
      "entrance-tywi": [[-10, -90, 75]]
    }
  },
  "ewloe": {
    opening: {
      key: "entrance",
      title: "Ewloe Castle today",
      text: "Trace the curve at the foot of the Welsh Tower. Walk round it in your mind. What shape would you expect the room inside to be?\n\nGo back to about 1270 and cross the ditch. A high doorway and a steep climb stand between us and the room where a fire might have burned."
    },
    entrance: {
      eye: [21, 9, 25.9],
      look: [3, -3, 28.94]
    },
    features: {
      entrance: "The two courts",
      hollow: "A castle in a wooded hollow",
      crossing: "Crossing the eastern ditch",
      crescent: "Scale and sandstone",
      landing: "The high door and stair",
      hearth: "The hearth and fittings",
      daylight: "The principal room",
      gutter: "An uneven roof",
      seam: "The two courts",
      well: "The well and West Tower",
      change: "The well and West Tower"
    },
    conclusion: "A hollow in the woods",
    reflection: "Take a flight over the straight wall and the curved one. Can you fit the hearth, the stair and the high doorway into that outline?",
    present: ["crossing", "gutter", "change"],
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
      cobbles: "Five drums and a wing",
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
    reflection: "Return to the cobbles. Which room would have stood furthest beyond the edge of the surviving stone?",
    present: [
      "quarry"
    ],
    portraitDistance: {},
    portraitWidth: {park:1.39},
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
      bailey: "Two distinct elevations",
      rise: "Sheds and steps",
      wall: "The choice of about 1300",
      well: "The well and curtain",
      gap: "A gate in the break",
      batter: "The western tower",
      splay: "The western tower",
      turn: "A possible privy",
      room: "The upper room",
      market: "The market and its plots"
    },
    conclusion: "The view from the market",
    reflection: "Face the summit again. Where would you put a gate if you had to bring supplies up from the market?",
    present: ["rise", "wall"],
    portraitDistance: {room:1.14},
    portraitWidth: {room:1.05},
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
      entrance: "The entrance moves east",
      estuary: "The castle around 1300",
      banks: "Life on a defended headland",
      "two-ways": "The entrance moves east",
      "ten-holes": "Defence below the chambers",
      "lifting-room": "Defence below the chambers",
      wicket: "The entrance moves east",
      chambers: "North Tower and West Tower",
      gables: "The earlier hall and later barn",
      "broken-vault": "North Tower and West Tower",
      crossing: "The bridge and the inner ditch",
      "inner-gate": "Two courts and a square gate",
      vaults: "Two courts and a square gate",
      well: "Upper court and well"
    },
    conclusion: "Finding another way in",
    reflection: "From the upper court, try tracing a visitor’s route back out. Which doorway would have been easiest to overlook from below?",
    present: [],
    portraitDistance: {"inner-gate":1.28, crossing:1.13},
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
        look: [-22, -20, 44],
        // The return of the next room is 0.77 m from the orbit centre.
        orbitLimits: {guests:.6}
    },
    features: {
      entrance: "The high gate",
      crest: "A castle on the crest",
      spur: "The high gate",
      bar: "The high gate",
      draw: "A castle on the crest",
      flour: "A hall over a vaulted store",
      cellar: "A hall over a vaulted store",
      company: "Levels of hospitality",
      garden: "Levels of hospitality",
      guests: "Levels of hospitality",
      heads: "An entrance rising above the roofs",
      lights: "An entrance rising above the roofs",
      altar: "Custody and the chapel tower",
      below: "Custody and the chapel tower",
      accounts: "Separate stairs and separate business"
    },
    conclusion: "Who held the keys?",
    reflection: "Set out once more from the gate. At which turn would a guest and a prisoner have parted company?",
    present: ["below"],
    portraitDistance: {guests:1.25, lights:1.14},
    portraitWidth: {guests:1.18},
    approaches: {
      "entrance-crest": [[-49, -49, 54]]
    }
  },
  "loughor": {
    opening: {
      key: "entrance",
      title: "Loughor Castle today",
      text: "Find the fallen corner at the foot of the tower. A stair once turned through that stone. Can you put it back against the standing wall?\n\nStep back to about 1300. We’ll start at a crossing that depended on the tide and finish below the tower’s broken outer wall."
    },
    entrance: {
      eye: [17, -3.1, 25.7],
      look: [5, -0.8, 24.5]
    },
    features: {
      entrance: "Fallen stair",
      tide: "A crossing at low tide",
      rim: "Which wall and when",
      gate: "A house on the edge",
      yard: "How the yard rose",
      pitcher: "A repaired vessel",
      store: "Lost masonry",
      turn: "Fallen stair",
      hearth: "A house on the edge",
      west: "Tower dimensions and lights",
      privy: "A house on the edge",
      upper: "A household around 1300",
      fall: "Fallen stair"
    },
    conclusion: "A tower in pieces",
    reflection: "Put the stair back in your mind. Where would you step off to reach the hearth and where would you have to keep going?",
    present: ["rim", "fall"],
    portraitDistance: {hearth:1.3},
    portraitWidth: {hearth:1.08},
    approaches: {
      "entrance-tide": [[20, 6, 36], [27, 20, 48]]
    }
  },
  "newcastle-emlyn": {
    opening: {
      key: "entrance",
      title: "Newcastle Emlyn Castle today",
      text: "Look between the two broken towers. The court narrows beyond them. Which buildings would you put down by the river?\n\nVisit the bend in the Teifi in 1532. A survey from that year gives us a way to match written descriptions to the buildings that have disappeared."
    },
    entrance: {
      eye: [-55, -3, 26.5],
      look: [-27, -2, 29]
    },
    features: {
      entrance: "The earlier gate and hall",
      river: "A castle inside a bend",
      neck: "Reading the banks",
      face: "Which room was which",
      water: "The earlier gate and hall",
      porter: "Which room was which",
      stair: "Which room was which",
      stone: "The earlier gate and hall",
      roof: "Height and light",
      store: "A stair next to the hall",
      thirteen: "A stair next to the hall",
      board: "The survey of 1532",
      point: "The survey of 1532",
      thatch: "What lay by the water",
      glass: "An unexpectedly long stable"
    },
    conclusion: "Inside the river bend",
    reflection: "Look along the upper windows from the water. Would you have guessed what lay beneath that gallery?",
    present: ["face", "stone"],
    portraitDistance: {},
    approaches: {
      "entrance-river": [[-55, -3, 57], [-13, 55, 109]]
    }
  },
  "oystermouth": {
    opening: {
      key: "entrance",
      title: "Oystermouth Castle today",
      text: "Look at the two hollows beside the gateway. Did round towers once stand here? Even the excavation left that question open.\n\nWalk up from Mumbles around 1350. We’ll follow an older stronghold into a much larger house and look for colour in the chapel."
    },
    entrance: {
      eye: [25, -56, 14.5],
      look: [15, -26, 20]
    },
    features: {
      entrance: "The missing fronts of the towers",
      ridge: "The hill above the bay",
      knoll: "The missing fronts of the towers",
      grille: "A gate that could be heated",
      winch: "A gate that could be heated",
      court: "Buildings beside the court",
      porch: "Buildings beside the court",
      hearth: "A house enlarged to the north",
      alley: "A higher block over the cellars",
      vaults: "A higher block over the cellars",
      hall: "A chapel over two heated rooms",
      paint: "Chapel colour",
      tracery: "Restoring the chapel windows"
    },
    conclusion: "Windows above the court",
    reflection: "Find the chapel from outside, then look down at the gate. Which of the two would you feel more confident drawing from the surviving stone?",
    present: ["court", "tracery"],
    portraitDistance: {alley:1.26},
    portraitWidth: {vaults:1.22},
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
    present: ["wall-walk"],
    portraitDistance: {},
    approaches: {
      "entrance-tidal-spur": [[78, -99, 30], [-21, -97, 80], [-119, 2, 92]]
    }
  },
  "tretower": {
    opening: {
      key: "entrance",
      title: "Tretower Castle today",
      text: "The round tower rises behind a broken ring of stone. What had to be cut away to make it fit?\n\nVisit the tower around 1250. Follow the line of an older room until you reach a window where a stair takes an unexpected turn."
    },
    entrance: {
      eye: [-34, 7, 11],
      look: [-1, 0, 17.25]
    },
    features: {
      entrance: "An older house in the wall",
      green: "The castle and its setting",
      angle: "Outer ward and valley",
      pit: "A timber crossing and a pit",
      bend: "A timber crossing and a pit",
      vents: "An older house in the wall",
      scars: "An older house in the wall",
      hood: "Four levels in the tower",
      down: "Four levels in the tower",
      store: "A vault over the store",
      crossing: "The high crossing",
      parapet: "An older house in the wall",
      overhead: "Four levels in the tower",
      crown: "The top of the tower"
    },
    conclusion: "The older house",
    reflection: "Trace the wall of the earlier hall until it meets the tower. How much of the older room can you still imagine on the other side?",
    present: ["angle", "vents", "crown"],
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
      eye: [-31, -9, 51.8],
      look: [-11, -2, 54.75]
    },
    features: {
      entrance: "A gate without a portcullis",
      marsh: "A house on the scarp",
      gate: "A gate without a portcullis",
      rain: "Rain and the two towers",
      watch: "A gate without a portcullis",
      stores: "The private room and the stores",
      porch: "A porch for Sir Rhys",
      kitchen: "A hall over a kitchen",
      dais: "A castle and a manor",
      leaves: "A hall over a kitchen",
      guest: "Heat and privacy",
      kiln: "The shortened east range",
      chapel: "A south chapel",
      tide: "A changing shore"
    },
    conclusion: "Above the salt marsh",
    reflection: "Go back to the gate. How far into the house might a visitor have had to go before they saw the marsh?",
    present: ["rain"],
    portraitDistance: {},
    approaches: {
      "entrance-marsh": [[-28, -8, 72]]
    }
  }
}

// The entrance and first chapter are the two ends of the opening journey.
// Keep their framing with the route, independent of historical geometry.
for (const [id,frames] of Object.entries(subjects)) {
  routes[id].entrance = {...routes[id].entrance,frames}
}

// The approaches from today's ruins belong to the invitations above.
// Paths between existing chapters are reviewed separately for clearance.
for (const [id,links] of Object.entries(paths)) {
  Object.assign(routes[id].approaches,links)
}
