// Fictional errands for people already walking the yards. A second
// porter at Kenfig or Rhuddlan has a separate load on another route.
export const duties={
  candleston:['cloth','Fresh linen','Take the folded cloth from the weaver towards the hall. Keep the pale edges away from the mud.'],
  'carreg-cennen':['tools','Repairs on the ridge','The smith needs another hammer. Carry the tools across the high enclosure.'],
  'castell-y-bere':['bread','A round of bread','Carry the small loaves through the narrow ward. The last rider is still waiting for a share.'],
  chepstow:['fruit','Fruit for the guests','A basket of pears and apples has reached the castle. Take it across the court and hold it steady while a server checks the fruit.'],
  cilgerran:['fish','The Teifi catch','The fish have come up from the river. Take the last tray across the yard before the kitchen fire dies down.'],
  coity:['roots','Supper from the barn','Show the carter which roots you have and take the basket to the gardener at the stall.'],
  criccieth:['fish','Fish from the bay','A fresh catch has reached the hill. Carry the fish between the walls while the archer keeps watch.'],
  denbigh:['cloth','An extra bed','The visitors need another bed. Carry clean linen across the ward for the servants making up the room.'],
  dinefwr:['bread','Bread for the road','The horses will be ready soon. Take the bread across the yard before the party leaves.'],
  dolforwyn:['tools','A chest to mend','Carry the tools up to the stores. The fitting which holds the lid of a chest has split.'],
  dolwyddelan:['bread','From the oven','Carry the morning baking through the ward. A packhorse waits for the loaves going further afield.'],
  flint:['cups','Cups by the well','Two new cups have come in with a load of pots. Mind the rims as you carry them across the yard.'],
  grosmont:['cloth','The last of the linen','The table still needs covering. Take the remaining folds of linen across the court.'],
  harlech:['fish','A delivery for the watch','The climb from the shore is over. Take the fish across the yard while the watch changes.'],
  kenfig:['fruit','Market day','Hold the basket steady while a pilgrim inspects an apple. Then carry the fruit back towards the stall.','cloth'],
  kidwelly:['cups','Two more guests','The visitors have arrived. Carry two cups across the ward for the extra places at supper.'],
  laugharne:['roots','From the kitchen beds','There is less time than expected to cook supper. Take the vegetables in from the garden.'],
  llanblethian:['tools','Across the smith’s yard','Bring the tools through the working yard. The smith is finishing a repair for a rider.'],
  montgomery:['fruit','The lighter basket','One basket is too light for the packhorse. Carry it back for another handful of fruit.'],
  newcastle:['bread','A delivery uphill','The porter has brought bread up the hill. Carry it across the space inside the walls.'],
  ogmore:['cloth','Before the tide','The weaver has wrapped the cloth for the crossing. Carry it past the hall while the riders gather.'],
  pennard:['cups','Straw between the cups','There is sand all the way to the gate. Keep the cups upright in their bed of straw.'],
  raglan:['cloth','The household luggage','The guests have arrived in Pitched Stone Court. Take their folded bed linen across the court.'],
  rhuddlan:['fish','The first tray ashore','The river cargo has been counted. Take the fresh fish into the ward while the rest is unloaded.','tools'],
  skenfrith:['fish','From the wharf','The price is agreed. Take the tray across the ward for the cook.'],
  swansea:['cups','A load for the hall','The packhorse can take no more. Carry the last two cups from the town across the bailey.'],
  tenby:['bread','Loaves for the boat','A boat is preparing to leave. Take the loaves across Castle Hill for the journey down to the harbour.'],
  'white-castle':['bread','The next watch','The party on the gate will miss supper. Bring a basket of bread through the outer ward.']
}
export function loadFor(site,index,routes){
  const duty=duties[site]
  const second=index!==routes.findIndex(([role])=>role==='porter')
  return {kind:second?duty[3]:duty[0],site}
}
