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

const inside={
  candleston:'Find the doorway halfway along the house on your right. Imagine carrying a meal through it and up to the hall.',
  'carreg-cennen':'See how the wall on your right cuts across the yard. It separates the way up to the inner castle from the northern court.',
  'castell-y-bere':'Now the second arch comes into view above the steps. Notice how little of the courtyard you can see through it.',
  chepstow:'Follow the doorways on the right towards the timbered gables. A passage connected the kitchen and hall on different levels.',
  cilgerran:'Count the tall upper windows across the yard. Here four of them light the hall overlooking the river cliffs.',
  criccieth:'Find the small arch just left of the low gabled building. It gave the inner court a second entrance from the south.',
  denbigh:'Look for the sliver of an arch on the right. That is the way out of the eight-sided hall between the three towers.',
  dinefwr:'Follow the pale stone band along the right wall. The entrance to the inner court stays hidden until the last turn.',
  dolforwyn:'Follow the wooden stair up the face of the keep. A ladder might have been enough to reach the upper chamber.',
  dolwyddelan:'Look at the pale blocks framing the doorway on the right. The west tower had imported sandstone here, right down at yard level.',
  flint:'Find the little roof over the courtyard well. The Great Tower had its own water supply across a separate ditch.',
  grosmont:'Look along the underside of the wooden stair on the right. A flight like this could take guests straight up to the hall.',
  harlech:'Follow the arches into the distance until they frame two windows. Two suites of rooms lay above this long passage.',
  kenfig:'See how far to the left the keep’s doorway sits. The depth of its shadow gives a sense of the thick walls.',
  kidwelly:'The track curves left as it leaves the passage. The round tower on your right belongs to a second ring of defences.',
  laugharne:'Follow the curve of the stone steps on the right. A stair here could have taken guests up to dinner in the hall.',
  llanblethian:'The narrower inner arch frames a low shell of masonry. Those thick walls may belong to an earlier keep.',
  montgomery:'Find the next pair of round towers across the yard. The passage between them ran beneath rooms for the royal household.',
  pennard:'Can you trace the low walls across the end of the track? They mark the outline of a stone hall older than the gate.',
  raglan:'Follow the two rows of windows along the right side of Pitched Stone Court. Can you spot the little roof over the well?',
  rhuddlan:'The track runs straight to the twin towers of the east gate. Look for the well just to the right of the route.',
  skenfrith:'See how the foot of the round keep flares out. The builders piled earth against the stonework to form the mound.',
  swansea:'Can you see two flights of stone steps on the right? One leads to the hall and the other to a private chamber.',
  tenby:'The next passage opens off to the left. Imagine turning a loaded cart between the two arches in this little yard.',
  'white-castle':'Find the bright opening just right of centre in the far wall. The castle’s main entrance once stood at that end.'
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
  const turn=({tenby:-5.8,dolforwyn:-3.2,denbigh:1.17})[id]||0
  const aim=entrance.look.map((coord,i)=>coord-entrance.eye[i])
  const length=Math.hypot(...aim)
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
    // Begin at the exact entrance angle, then look into the turn, not
    // straight at the enclosure wall. This never moves the tested eye.
    const across=u*.36+turn*smooth((fraction-.78)/.22)
    const look=at(across,v+7,1.63+1.65*(1-smooth(fraction/.82)))
    const start=1-smooth(fraction/.22)
    for(let i=0;i<3;i++)look[i]+=start*(eye[i]+7*aim[i]/length-look[i])
    return {eye,look}
  }
  return {gate,width,d,h,z,c,s,at,pose,front,distance,caption:stops[id],inside:inside[id]}
}
