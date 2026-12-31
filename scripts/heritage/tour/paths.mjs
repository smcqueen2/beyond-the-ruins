// Intermediate camera positions in local east, north and height. The
// chapter views supply both endpoints and the two points of interest.
// [] travels directly. Omit a pair to fade between views instead.
export const paths = {
  abergavenny: {
    'stores-arches': [[1,-15,23]],
    'flue-outlets': [[-24,-21,26]]
  },
  aberystwyth: {
    'gathering-fragments': [[-4,-5,18]],
    'fragments-smallgate': [[-15.4,8.4,15.4]],
    'crossing-parade': [[-29,48,15]]
  },
  beaumaris: {
    'dock-cargo': [[-12,-86,9]],
    'cargo-bridge': []
  },
  caernarfon: {
    'cistern-queens-gate': [[89,-10,29]]
  },
  caerphilly: {
    'constable-hall': [[-6,6,9.4]],
    'water-door-lean': [[1,-62,6]]
  },
  carew: {
    // Pass the people in the outer court on their way to the gate.
    'grassy-courts-wrong-door': [[65,10,2.6],[49,2,4.2]]
  },
  conwy: {
    'service-hall': [[-29,-2,23]],
    'court-chapel': [[22,17,40]]
  },
  'dinas-bran': {
    'quarry-bridge': [[79,19,81]],
    'bridge-slot': [[50,32,78]],
    'vault-stair': []
  },
  dolbadarn: {
    // Descend along the western slope. After the hall, follow the
    // line of the wooden stair from the court to the high door.
    'pass-slabs': [[-48,-29,54],[-32,-17,41]],
    'thread-threshold': []
  },
  dryslwyn: {
    // Clear the gatehouse in the rebuilt view on the way up the ridge.
    'elbow-guest-hall': [[45,28,57],[40,26,59],[33,23,55]],
    'guest-hall-slot': []
  },
  ewloe: {
    'crossing-crescent': [[15,15,29],[14,7,30]]
  },
  holt: {
    // Rise over the timber yard and approach the lion from the bridge.
    'yard-chequers': [[11,70,27],[25,56,32]],
    'chequers-lion': [[18,35,26],[6,35,24]]
  },
  llandovery: {
    'bailey-rise': [[35,20,21],[18,11,19]],
    'rise-wall': []
  },
  llansteffan: {
    'wicket-chambers': [[3,4,44]],
    'chambers-gables': [],
    'crossing-inner-gate': [[-21,21,54]],
    'vaults-well': []
  },
  llawhaden: {
    'crest-spur': [[-55,-50,58],[-46,-42,44]],
    'spur-bar': []
  },
  loughor: {
    'tide-rim': [[27,25,42]]
  },
  'newcastle-emlyn': {
    'face-water': []
  },
  oystermouth: {
    'knoll-grille': []
  },
  pembroke: {
    'outer-green-horseshoe': [[-35,-25,16]]
  },
  // At Tretower the turn from the outer gate back to the bridges
  // reverses the view. The next passage is too narrow for a safe glide.
  tretower: {},
  weobley: {
    'stores-porch': [[-4,-4,51.5]]
  }
}
