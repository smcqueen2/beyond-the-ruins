// The narrated paragraphs are also the transcript. Keep links on the phrases they support.
export const listing='https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=21793&lang=en'
export const monument='https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2234&lang=en'
const crossing='https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2875&lang=en'
const visit='https://cadw.gov.wales/visit/places-to-visit/ogmore-castle'
const coflein='https://coflein.gov.uk/en/sites/93019'
const landscape='https://heneb.org.uk/hcla/merthyr-mawr-kenfig-and-margam-burrows/ogmore/'
const guidePage=page=>'https://www.peoplescollection.wales/sites/default/files/chs02965OgmoreCastlehistory1974_0.pdf#page='+page
const cite=(text,href)=>({text,href})
export const paragraphs=stop=>[[stop.intro],...stop.story].map(parts=>parts.map(part=>part.text??part).join(''))

export const opening={
 key:'ruins',view:2,title:'Ogmore Castle today',
 intro:'Welcome to Ogmore, once home to Norman lords. Step beyond the ruins and cross the drawbridge into twelve eighty, over a century before rebellion swept through the village.',
 story:[
  ['There’s a puzzle here. If you wanted a good view, why build your castle down here, with a hill rising behind you? We’ll find the answer by the ',cite('river crossing',guidePage(1)),'.'],
  ['For now, keep your eye on the gap beside the tower. The ',cite('stone supports',listing),' of a drawbridge still survive. Let’s put back the missing timber, and take the castle back to the year twelve eighty.']
 ],
 evidence:'In 2012, workers digging a hole for an audio post near the entrance found fragments of clay pipes and pottery. Our modern footbridge and broken wall profiles are approximations. The west wall of the keep survives to about 12.5 metres. We use the same ground model for both periods.',
 source:monument,reading:[
  ['Ogmore village and the rebellion',landscape],
  ['The 2012 excavation','https://coflein.gov.uk/media/47/101/awp_098_01.pdf#page=4']
 ]
}

export const stops=[
 {key:'entrance',view:2,title:'The drawbridge',point:[-5,-9],
  intro:'That gateway is only twelve feet deep. Four good strides and you’d be through. First, though, you have to get across the bridge.',
  story:[
   ['Look up at the little slit in the stonework beside the gate. An archer up there could ',cite('watch the bridge',listing),' all the way across. Now look down at the planks nearest the arch. Those are the ones that lift.'],
   ['How do we know? On the castle side, stone steps lead down into a ',cite('hollow',guidePage(4)),'. There’s just the space you’d want for the inner end of a bridge to swing down as the outer end went up.'],
   ['The ',cite('passage itself',guidePage(7)),' was surprisingly simple. The chains you see are our best guess. Once we’re through, look back at the tower. By twelve eighty, it had already been standing for more than a century.']
  ],
  evidence:'Cadw describes a lightly defended passage. The drawbridge pit is a plausible reading of the remains. The pivot, chains, upper gate room and open doors are reconstructed. Try raising the bridge to see the counterweight descend.',
  source:monument,guide:guidePage(4)},
 {key:'ward',view:3,title:'Inside the ward',point:[-5,5],
  intro:'Look up at the keep. Take away the whole top floor, and you’re looking at the shape of one of the earliest stone towers of its kind in Wales.',
  story:[
   ['The first castle here was made of ',cite('earth and timber',listing),'. A Norman lord, William de Londres, built it around eleven hundred. His son Maurice may have been the one who built ',cite('this stone keep',coflein),'.'],
   ['Just up the valley at ',cite('Ewenny Priory','https://cadw.gov.wales/visit/places-to-visit/ewenni-priory'),', Maurice is remembered as a founder. In eleven forty-one, he gave Benedictine monks a home there. Further west, at Kidwelly, his name brings quite a different story to mind.'],
   ['Five years earlier, a Welsh princess called ',cite('Gwenllian','https://cadw.gov.wales/visit/whats-on/women-through-ages/gwenllian-ferch-gruffudd'),' led an army against his forces. She was captured and killed. The battlefield took her name. Maes Gwenllian.'],
   ['So when you look at this tower, think about which side of the gate you’re on. To the family inside, a safe home. To people losing their land, a sign that the Normans meant to stay.']
  ],
  evidence:'Maes Gwenllian means “Gwenllian’s field”. The fighting took place near Kidwelly. Here at Ogmore, the band on the outside of the keep and two fireplaces sharing a chimney help us distinguish the extra storey, added in the early 1200s.',
  source:listing,guide:guidePage(5)},
 {key:'hall',view:4,title:'The great hall',point:[3,28],
  intro:'Follow that long roof from one end to the other. The hall was twenty-one metres long. You could fit three rooms, each seven metres square, into that space.',
  story:[
   ['Imagine the scrape of benches as everyone makes room for a late arrival. Who gets a seat near the lord? Here at Ogmore, even the lord owed service to somebody else.'],
   ['The price of holding these lands included providing ',cite('four knights for Cardiff Castle','https://www.castlewales.com/ogmore.html'),'. In turn, some of the lord’s own tenants held their land in exchange for military service. Imagine the conversations over supper when that debt fell due.'],
   ['Now imagine carrying supper in. Would you need a free hand for the stairs? The ',cite('surviving walls',monument),' tell us how big the building was. The windows are so small that one archaeologist thought they might belong to ',cite('a cellar',guidePage(7)),'.'],
   ['If he was right, the whole meal we’ve just imagined took place one floor higher.']
  ],
  evidence:'We show the hall at ground level. C. A. Ralegh Radford suggested an upper hall in his guide. We have no seating plan or menu for that supper. Four knights was the measure of the service owed. By 1280 a cash payment could stand in for sending the men. It tells us nothing about how many slept here.',
  source:monument,reading:[['Knight service and cash payments','https://eprints.soton.ac.uk/169897/1/AJChapman_ethesis.pdf#page=161']]},
 {key:'cellar',view:19,title:'Above the cellar',point:[18,10],
  intro:'Beneath this building, three steps once led down to a cellar. Then the builders added five more. The cellar hadn’t moved. The courtyard had risen around it.',
  story:[
   ['Those ',cite('five extra steps',guidePage(5)),' give away a change of about three quarters of a metre. The timber rooms above are a guess. We have much better evidence for what happened down below, long after the castle fell into ruin.'],
   ['Someone used the cellar to burn limestone. In nineteen twenty-nine, workers clearing out the kiln found a slab of sandstone built into its base. It weighs ',cite('two hundred and eighty kilos','https://museum.wales/collections/online/object/4b776955-da00-35ad-a04c-9173c47a54e1/ECM-Ogmore-slab-cross-shaft/'),'. And it had writing on both sides.'],
   ['Among the Latin words was a name. ',cite('Arthmail',guidePage(8)),'. He’d given a field to the church. Someone had recorded his gift on a stone cross, at least half a century before William built his castle.'],
   ['The stone can’t show us which field it was. But because someone needed a heavy slab for a furnace, we still have the name of the man who gave it.']
  ],
  evidence:'Museum Wales dates the fragment to about 1000–1050. It is just over a metre high. The inscription survives in part, and reuse obscures the original site. The nineteenth-century kiln here was separate from the medieval kiln in the outer yard. Hide the timber upper floor in Advanced settings to compare the masonry.',
  source:listing},
 {key:'south',view:55,title:'The south range',point:[14,-10],
  intro:'Here’s a building we might have to take away. We’ve given it three rooms and a roof. The best argument for keeping it is the edge of a doorway.',
  story:[
   ['In the ruins, the edge of one door is rounded, just like a ',cite('door in the hall',guidePage(7)),'. And the ',cite('hard white mortar',guidePage(3)),' holding the stones together looks similar too. That’s why one archaeologist thought the builders might have put them up together.'],
   ['The old plan calls these rooms offices. We can’t be sure what anyone did in them. With another building at Ogmore, we have exactly the opposite problem.'],
   ['Fourteenth-century accounts give us the rent for ',cite('a mill beside the castle','https://coflein.gov.uk/en/sites/414237'),'. Twenty shillings. We even know its job. Heavy hammers ',cite('pounded woollen cloth','https://museum.wales/media/38774/Drefach-Source.pdf#page=6'),' to thicken it. But where, exactly, did that mill stand? We’ve yet to find a trace.']
  ],
  evidence:'Cadw dates these rooms much later in the Middle Ages. If so, this may have been open ground in 1280. Compare both possibilities with the button beside the transcript. Even the location of the western partition is uncertain. The fulling mill appears in later accounts and is not shown.',
  source:monument,plan:'https://www.peoplescollection.wales/items/575065'},
 {key:'defences',view:48,title:'The curtain wall',point:[19,-21],
  intro:'Look down into the ditch, then up at the wall. Digging out one gave the builders the material for the other.',
  story:[
   ['Early in the twelve hundreds, workmen cut down through ',cite('solid rock',monument),' around the inner courtyard. They laid the stone in short, straight lengths. See how the wall changes direction as it goes round the castle.'],
   ['That ditch was deep enough to let in the tide. There’s a clever detail where a wall crosses it. Leave a solid wall there, and you’ve built a dam. So the masons left ',cite('openings at the bottom',guidePage(7)),' for water to flow through.'],
   ['You might expect a castle moat to be full all the time. A guide to the ruins describes this one as ',cite('usually dry',guidePage(4)),'. At spring tides, the water could reach nearly three feet deep.'],
   ['On the river side, the builders saved themselves a great deal of work. The river itself did the job.']
  ],
  evidence:'High tide gives a bird’s-eye view of the water entering the ditch. The water level and speed are illustrative. Radford’s observations of the later ruins cannot establish exactly how deep the water was in 1280.',
  source:monument},
 {key:'turret',view:16,title:'The stair turret',point:[-16,1],
  intro:'See the rounded tower jutting out of the keep? Inside it, halfway up a winding stair, you could slip away to use a private toilet.',
  story:[
   ['It was called a garderobe. Down at the foot of the tower, a ',cite('low stone arch',listing),' marks the other end of the arrangement. Anything dropped down the shaft ended up in the ditch. Think back to how often it filled with water.'],
   ['The first occupants had to climb ',cite('outside stairs',guidePage(5)),' to get into their main room. Later, the family could go upstairs under cover and sit by a new fireplace. It shared a chimney with the fire directly below.'],
   ['Who inherited all this comfort? In twelve eighty, the lord here was ',cite('Patrick de Chaworth',guidePage(2)),'. When he died just a few years later, his heir was a little girl called Maud. She was still a baby.'],
   ['Maud’s marriage brought Ogmore into the ',cite('Lancaster family',coflein),'. As we go round to the river, think of all the land that changed hands with this one child. It ran for miles beyond these walls.']
  ],
  evidence:'The earlier stair was on the other side of the keep. The low arch is recorded in the surviving fabric. Radford calls Maud “Matilda” and gives 1297 for her marriage to Henry of Lancaster. Cadw gives 1298. The castle passed to the Crown in 1399.',
  source:listing},
 {key:'stones',view:36,title:'The stepping stones',point:[-42,26],
  intro:'Follow the stones across the water. There are forty-one in the crossing today. You might have chosen the narrowest stretch of river. Whoever laid them chose a wide one.',
  story:[
   ['Here the river spreads out. The water runs ',cite('slower and shallower',crossing),'. And the far bank is only half the story. Beyond this crossing of the Ewenny, the route led to ',cite('another ford',guidePage(2)),', over the River Ogmore.'],
   ['Remember the hill behind the castle? Now you can see why the Normans chose the low ground. They could watch the route between two rivers. Further inland, ',cite('Coity and Newcastle',visit),' guarded other ways into Glamorgan.'],
   ['For the people who lived here, that made Ogmore a dangerous place when fighting broke out. Before the uprising of Owain Glyndŵr, the village had ',cite('twenty-two tenants and twenty-seven cottages',landscape),'. Afterwards, just six tenants remained.'],
   ['Take one last look at the line of stones. The castle has been a ruin for centuries. Yet you can still trace the path that made it worth building. Thank you for walking with me.']
  ],
  evidence:'The 35-metre crossing is probably medieval and has been altered. It led towards a second ford at Merthyr Mawr. Ogmore, Coity and Newcastle guarded the routes from Welsh-held lands to the west. The block positions in 1280 are unknown. The tenant figures record a shrinking settlement, not a death toll. For a real visit, follow Cadw’s advice and stay off the stones.',
  source:visit}
]
