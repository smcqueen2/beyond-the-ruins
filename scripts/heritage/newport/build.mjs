import {entrance,portraitDistance,approaches} from './entrance.mjs'

import {introduction,introductionText} from './introduction.mjs'

// Identify confidence records by feature, independently of their order.
const features = {
  entrance:introduction.feature, usk:'Newport around 1450',
  tide:'A court with two land gates', gate:'The lost landward defences',
  steward:'The north tower and the accounts', undercroft:'A vaulted cellar below the hall',
  hall:'Hall windows and hearth', stair:'The water gate and the room above',
  dock:'The water gate and the room above', vault:'Receiving guests',
  gallery:'A passage inside the wall', kitchen:'An oven in the kitchens',
  lodgings:'Roofs, fittings and daily life', crossing:'The trestles and the boat'
}

export const newport = {
  opening:introduction, introductionText, features, entrance, portraitDistance, approaches, present:['stair'],
  credits:'The modern streets and buildings are approximate. The lost roofs, interiors and household are interpretations. The two water levels illustrate the tide.',
  conclusion:'Back on the Usk',
  reflection:'From Newport Bridge, look for the arch again. How much of the castle would you have missed if you’d only looked from the town?'
}
