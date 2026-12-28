// Each meal connects a local scene to the people who need feeding.
// Entries describe a fictional outdoor hearth, never an excavated kitchen.
// Each row gives a broad view and a view over the pot, followed by the
// local camera position and the cook's place in the stirring cycle.
function meal(title,note,detail,description,eye,start,coat){
  return {title,note,detail,description,eye,start,coat}
}
export const kitchens={
  coity:meal('From the garden to the pot',
    'Broad beans from the beds go into the pot by the barn. The carter will want a bowl before the next load.',
    'Shelling the beans','Look down into the pot. The cook has kept some pods beside the bowls to shell for the next batch.',[-1.11,2.96,1.57],3.48,0x833b2b),
  flint:meal('Fish broth by the Dee',
    'A cook makes a thin broth with fish from the river. Across the yard a trader has bowls for sale.',
    'Fish from the river','Look for pale pieces of fish breaking the surface. The cook slows the spoon to keep them whole.',[.96,3.16,1.53],6.79,0x455876),
  kenfig:meal('A meal on market day',
    'While the sellers mind their stalls, a cook stirs leeks into a thick pottage. Look for the cut ends on the board.',
    'Rings of leek','A cut leek opens into pale rings as the broth turns. Follow one round the edge of the pot.',[-1.79,2.65,1.79],1.21,0x386257),
  kidwelly:meal('Supper for the visitors',
    'The carriage has arrived. A cook tends a pot of golden spiced broth for the guests while the horses rest.',
    'Spice for the guests','A little spice has coloured the whole pot. Watch the spoon rise as the cook checks the broth.',[-.35,3.23,1.42],10.34,0x723744),
  newcastle:meal('Peas for the porters',
    'The peas have softened. A cook stirs in herbs, ready for the porters to eat with bread from the baker.',
    'A spoonful of peas','Watch the peas in the wake of the spoon. The cook will pause to see how the soup is thickening.',[-1.11,2.86,1.56],.42,0x875234),
  rhuddlan:meal('Barley for the watch',
    'Barley swells in the pot as the cook adds greens. The relief watch will eat before taking over at the gate.',
    'Grain for the garrison','The cook keeps the barley from catching on the bottom. Small bubbles collect between strokes.',[-1.44,2.91,1.37],5.69,0x946430),
  tenby:meal('A pot above the harbour',
    'Part of the catch from the harbour goes into a fish stew. The cook keeps it moving over the embers.',
    'The harbour catch','Look for pieces of fish and greens in the stew. A bowl is ready for the next person up the hill.',[.61,3.25,1.8],8.67,0x325852)
}
