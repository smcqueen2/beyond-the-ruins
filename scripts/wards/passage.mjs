// Walk to the opening on its own axis. Widths, heights and bridge grades
// come from the model. The route and household are illustrative.
const stops={
  candleston:'See how far the square tower projects beyond the courtyard wall. Anyone following the track would pass close beneath it.',
  'carreg-cennen':'Peer between the round towers at the wall across the yard. Three bridges still lay ahead on the climb to the inner castle.',
  'castell-y-bere':'Can you see the steps in the shadow of the arch? They lead up towards a second drawbridge.',
  chepstow:'Do the two round towers look the same size? The one on the left is slightly wider.',
  cilgerran:'Glance down at the dry ditch beside the bridge. The round tower on your right overlooks the crossing.',
  criccieth:'The towers crowd so close together that the arch almost disappears. The one on your right held a cistern fed by a spring.',
  denbigh:'Find the tall, empty niche above the arch. Inside, a third tower forces the passage to turn right.',
  dinefwr:'Only the crown of the round keep shows above the wall on your right. Beyond the arch the path skirts its foot.',
  dolforwyn:'The bridge points straight at a blank wall beyond the arch. The keep stood so close that visitors had to turn around it.',
  dolwyddelan:'Find the tall gable just to the right of the arch. The west tower stands so close that the bridge seems to lead straight to it.',
  flint:'Can you spot the smaller arch to the right of the bridge? A separate crossing led from there to the Great Tower.',
  grosmont:'Find the chimney in the gable on the right. The tall windows on either side probably lit the upstairs hall.',
  harlech:'Watch for the change from wood to stone underfoot. A drawbridge at each end could leave a visitor stranded halfway across.',
  kenfig:'Look for a second doorway through the arch. We have lined up the gate with the keep to test one possible route from the town.',
  kidwelly:'Find the three dark openings high above the arch. This gatehouse held a hall over the passage and a kitchen beside it.',
  laugharne:'Count the tiers of windows above the bridge. Sir John Perrot added a three-storey bay to the medieval gatehouse.',
  llanblethian:'Look for the cross-shaped slits on either side of the bridge. The angled faces of the towers turn them towards the approach.',
  montgomery:'Notice how abruptly the rock drops away beside the bridge. A second ditch just as wide guarded the inner court.',
  pennard:'Compare the windows on the left with the narrow slits on the right. Those slits flare out inside the tower to give an archer room to aim.',
  raglan:'Follow the sharp corners of the towers up to the projecting battlements. Rows of stone brackets carry their weight.',
  rhuddlan:'Count the rows of windows and slits in the round towers. Each tower held four main rooms beside this entrance to the inner court.',
  skenfrith:'Look through the arch for a wooden stair rising to the right. The keep’s door stood a whole storey above the courtyard.',
  swansea:'Find the gable peeping over the wall to the right. The New Castle behind this gate occupied one corner of a much larger enclosure.',
  tenby:'Why does the arch frame a blank wall? This was a side entrance, forcing visitors to turn before they reached the next gate.',
  'white-castle':'Follow the bridge to the gap between the round towers. Here a short section of deck lifts to cut the crossing over the moat.'
}
export function passage(site){
  const {id,entrance}=site
  // At Harlech the barbican precedes the inner gatehouse. The manor has
  // a lintelled opening in its perimeter, without a separate gate tower.
  const gate=id==='candleston'?[9.25,-9.7,3,1.4,3.4,0,0,2.18]:
    site.gates[['harlech','tenby','dinefwr'].includes(id)?1:0]
  const [x,y,w,d,h,deg=0,z=0,width=3]=gate
  const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
  const at=(u,v,r)=>[x+c*u-s*v,y+s*u+c*v,z+r]
  const [ex,ey,ez]=entrance.eye
  const reach=(ex-x)*s-(ey-y)*c,cross=(ex-x)*c+(ey-y)*s
  const front=-d/2
  const end=Math.min(d/2-.24,1.4)
  const distance=reach+end
  const smooth=t=>(t<0?0:t>1?1:t*t*(3-2*t))
  // Steer into line before the bridge. Lift the eye gently from the
  // entry photograph angle to a walking height relative to the deck.
  function pose(fraction){
    const v=fraction*distance-reach
    const k=smooth(fraction/.34)
    const u=cross*(1-k)
    const eye=at(u,v,(ez-z)*(1-k)+1.61*k)
    const look=at(u*.36,v+7,1.63+1.65*(1-smooth(fraction/.82)))
    return {eye,look}
  }
  return {gate,width,d,h,z,c,s,at,pose,front,distance,caption:stops[id]}
}
