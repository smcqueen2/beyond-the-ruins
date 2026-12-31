import {entrance,portraitDistance,approaches} from './entrance.mjs'

// An invitation before the existing 13 guide chapters. Keep #usk as a
// direct route to the first reconstructed view, including from Guide.html.
const opening = {
  key:'entrance', title:'Newport Castle today',
  text:'Look for the arch at the foot of the middle tower. At high tide a boat could slip inside the castle. Step beyond the ruins to see where it would have taken you around 1450.\n\n' +
    'All three towers still stand beside the Usk. Roads and the railway now crowd the castle. We’ve left the city out of this view so you can follow the line of the surviving walls.'
}

// Identify confidence records by feature, independently of their order.
const features = {
  entrance:'Three towers beside the Usk', usk:'Newport around 1450',
  tide:'A court with two land gates', gate:'The lost landward defences',
  steward:'The north tower and the accounts', undercroft:'A vaulted cellar below the hall',
  hall:'Hall windows and hearth', stair:'The water gate and the room above',
  dock:'The water gate and the room above', vault:'Receiving guests',
  gallery:'A passage inside the wall', kitchen:'An oven in the kitchens',
  lodgings:'Roofs, fittings and daily life', crossing:'The trestles and the boat'
}

export const newport = {
  opening, features, entrance, portraitDistance, approaches, present:['stair'],
  credits:'The lost roofs, interiors and household are interpretations. Both views omit modern Newport. The two water levels illustrate the tide.',
  conclusion:'Back on the Usk',
  reflection:'From Newport Bridge, look for the arch again. How much of the castle would you have missed if you’d only looked from the town?'
}
