import {cite,plainText,listing,monument,crossing,visit,priory,kidwelly,gwenllian,coity,newcastle,uprising,
 coflein,mill,digging,landscape,knights,service,cross,fulling,castlePlan,guidePage,crossingAdvice} from './citations.js'

// The same written chapters appear in the viewer and the lightweight guide.
// Keep the separate spoken script in stories.js in sync when the history changes.
export const chapters={
 ruins:{
  alt:'Across a dry ditch, a broken stone tower stands to the left of an open arch.',
  caption:'The approach today, with the surviving west wall of the keep on the left.',
  paragraphs:[
   ['Here stands what remains of ',cite('Ogmore Castle',visit),', once home to Norman lords. Step beyond the ruins and cross the drawbridge into 1280, over a century before rebellion swept through the village.'],
   ['Look across the ditch. Even with its top broken away, the ',cite('west wall of the keep',monument),' still stands about 12 metres high. But why build a castle down here when you could have had the hill behind you?'],
   ['We’ll find the answer on the riverbank. That’s also where we’ll discover what happened to the village during ',cite('Owain Glyndŵr’s uprising',landscape),'.'],
   ['For now, find the arch beside the tower. The ',cite('stone supports for a drawbridge',listing),' survive on the approach. They give us a starting point for putting the missing timber back.'],
   ['In 2012, someone dug a hole near this very entrance for an audio guide post. Out came ',cite('pieces of pottery and clay pipes',digging),'. Even the work of telling Ogmore’s story can turn up something new.'],
   ['Over eight stops, we’ll see where the stones give us answers and where two people can look at the same doorway and disagree.']
  ]
 },
 entrance:{
  alt:'A timber bridge leads to the open gateway beside the keep. Chains hang from the gatehouse.',
  caption:'The last section of the bridge could lift. The chains are a reconstruction.',
  paragraphs:[
   ['Four good strides would take you through the gate passage. It was only ',cite('12 feet deep',guidePage(7)),'. Getting as far as the gate was the trick.'],
   ['Look for the ',cite('narrow slit',listing),' in the stone beside the gateway. An archer there could watch you all the way across. Now follow the planks to the arch. Imagine the last stretch of timber rising in front of you.'],
   ['How could you lift something so heavy? Picture a seesaw. As the outer end of the bridge rose, the inner end needed somewhere to go.'],
   ['On the castle side, ',cite('stone steps lead down into a hollow',guidePage(4)),', just where that inner end could have swung down. The hollow survives. The precise mechanism, right down to the chains you see here, is our best guess.'],
   ['When we reach the courtyard, turn your attention to the tower. By 1280, it had already stood here for ',cite('more than a century',monument),'.']
  ]
 },
 ward:{
  alt:'The square keep rises above the courtyard. A band of stone runs below the upper windows.',
  caption:'The line below the top windows gives away a later addition to the keep.',
  paragraphs:[
   ['Trace the line of stone below the highest windows. Imagine lifting off everything above it. You’re left with one of the ',cite('earliest stone keeps',listing),' of its kind in Wales.'],
   ['The first castle here was earth and timber. ',cite('William de Londres',landscape),', a Norman lord, built it around 1100. His son ',cite('Maurice',coflein),' may have built the stone tower. The ',cite('extra floor',monument),' came later, in the early 1200s.'],
   ['Two places in south Wales tell very different stories about Maurice. At ',cite('Ewenny Priory',priory),', just up the valley, he’s remembered as a founder. In 1141 he gave Benedictine monks a home there.'],
   ['Five years earlier, near ',cite('Kidwelly',kidwelly),', the Welsh ',cite('princess Gwenllian',gwenllian),' led an army against his forces. She was captured and killed. The battlefield took her name, Maes Gwenllian, or “Gwenllian’s field”.'],
   ['Think back to the gate we’ve just come through. For the family inside, this tower offered safety. For people losing their land, it was a sign that the Normans meant to stay.']
  ]
 },
 hall:{
  alt:'A long stone building with a central doorway and rows of arched windows faces the yard.',
  caption:'We’ve placed the great hall at ground level. The height of the windows raises a question.',
  paragraphs:[
   ['Follow the roof from end to end. The hall was ',cite('21 metres long',monument),'. Imagine the scrape of benches as everyone made room for a late arrival. Who would get a seat beside the lord?'],
   ['Even the man at the head of the table owed service to somebody else. The price of holding Ogmore included providing ',cite('four knights for Cardiff Castle',knights),'. Some of his own tenants held their land in return for military service too.'],
   ['So were four knights eating here that night? The number tells us what the lord owed. By 1280 he could have ',cite('paid in cash',service),' instead.'],
   ['Now imagine carrying in a heavy dish. Would you need a hand free for the stairs?'],
   ['The surviving walls tell us how big this building was. But the windows are so small that the archaeologist ',cite('C. A. Ralegh Radford',guidePage(7)),' wondered whether they lit a cellar. If he was right, supper was served a whole floor higher.']
  ]
 },
 cellar:{
  alt:'A timber upper floor projects over the stone base of a building beside a cart.',
  caption:'The stone cellar survives. We can only suggest how the rooms above it looked.',
  paragraphs:[
   ['Three steps once led down to this cellar. Then the builders added ',cite('five more',guidePage(5)),'. The cellar hadn’t moved. The courtyard had risen around it by about three quarters of a metre.'],
   ['Long after the castle fell into ruin, someone built a kiln here to burn limestone. In 1929, workers clearing it out found a ',cite('280 kg slab of sandstone',cross),' built into the base. Both sides bore writing.'],
   ['Among the Latin words was a name, ',cite('Arthmail',guidePage(8)),'. He had given a field to the church. Someone recorded the gift on a stone cross around 1000–1050, at least half a century before William built his castle.'],
   ['Which field did he give? The inscription survives only in part, and the stone had been moved. Yet because someone needed a heavy slab for a furnace, we can still read the name of the man who made the gift.']
  ]
 },
 south:{
  alt:'A long range of rooms with shuttered windows stands against the south wall.',
  caption:'One possible south range. There may still have been open ground here in 1280.',
  paragraphs:[
   ['We’ve given this building three rooms and a roof. We might have to take the whole thing away. The best argument for keeping it is the edge of a doorway.'],
   ['In the ruins, the ',cite('rounded edge',guidePage(7)),' of one door matches a doorway in the hall. The ',cite('hard white mortar',guidePage(3)),' looks similar too. Radford thought the same builders might have put up both buildings.'],
   [cite('Cadw',monument),' dates these rooms much later in the Middle Ages. If that dating is right, imagine the grass running all the way to the wall in 1280.'],
   ['An ',cite('old plan',castlePlan),' calls the rooms “offices”. We know where the walls stood, but what did people do inside them? Elsewhere at Ogmore, we have the opposite puzzle.'],
   ['Fourteenth-century accounts put the rent for a ',cite('fulling mill',mill),' beside the castle at 20 shillings. We even know its job. Heavy hammers ',cite('pounded woollen cloth',fulling),' to thicken it. Where exactly did the mill stand? We’ve yet to find a trace.']
  ]
 },
 defences:{
  alt:'The main wall changes direction above a grass-lined ditch. A low opening pierces the cross wall.',
  caption:'Look low on the right for the opening that let water through the wall.',
  paragraphs:[
   ['Look down into the ditch, then up at the wall. Digging out one gave the builders the stone for the other.'],
   ['Early in the 1200s, workmen ',cite('cut through solid rock',monument),' around the inner courtyard. They laid the stone in short, straight lengths. Follow the top of the wall and see how often it changes direction.'],
   ['Now find the lower wall crossing the ditch. What would happen here on a rising tide? A solid wall would make a dam. The masons left ',cite('openings at the bottom',guidePage(7)),' so that water could pass through.'],
   [cite('Radford',guidePage(4)),' described the ditch he saw at the ruins as usually dry, though water could reach nearly three feet at spring tides. We can’t be sure how deep it got in 1280.'],
   ['On the river side, the builders could put down their tools. The ',cite('river itself',listing),' did the work of a ditch.']
  ]
 },
 turret:{
  alt:'A slim round turret projects from the left corner of the keep above the ditch.',
  caption:'The round turret enclosed a winding staircase and a surprisingly private space.',
  paragraphs:[
   ['Halfway up the winding stair in that round turret, you could slip away to a private toilet. It was called a ',cite('garderobe',listing),'.'],
   ['A ',cite('low stone arch',listing),' at the foot of the tower marks the other end of the arrangement. Anything dropped down the shaft landed in the ditch. Remember how often it filled with water?'],
   ['The first occupants had to climb ',cite('outside stairs',guidePage(5)),' to reach their main room. Later, the family could go upstairs under cover and sit by a new fireplace. It shared a chimney with the fire directly below.'],
   ['Who inherited all this comfort? In 1280 the lord here was ',cite('Patrick de Chaworth',guidePage(2)),'. When he died a few years later, his heir was a little girl called Maud. She was still a baby.'],
   [cite('Maud’s marriage to Henry of Lancaster',coflein),' brought Ogmore into the Lancaster family. As we head towards the river, think of all the land that changed hands with this one child. It ran for miles beyond these walls.']
  ]
 },
 stones:{
  alt:'A line of stepping stones leads across the wide, shallow river towards a wooded bank.',
  caption:'The Ewenny crossing. The positions of the stones in 1280 are unknown.',
  paragraphs:[
   ['There are ',cite('41 stepping stones',crossing),' here today. If you were choosing a place to cross, would you pick the narrowest stretch of river? Whoever laid these stones chose a wide one.'],
   ['Here the Ewenny spreads out. The water runs slower and shallower. Beyond the far bank, the route led to a ',cite('second ford at Merthyr Mawr',guidePage(2)),', across the River Ogmore.'],
   ['Remember the hill behind the castle? From the low ground, the Normans could watch the route between the two rivers. Further inland, ',cite('Coity',coity),' and ',cite('Newcastle',newcastle),' guarded other ways into Glamorgan.'],
   ['For the people who lived here, that made Ogmore a dangerous place when fighting broke out. Before ',cite('Owain Glyndŵr’s uprising',uprising),', the village had ',cite('22 tenants and 27 cottages',landscape),'. Afterwards, just six tenants remained. The records tell us how the village shrank. They can’t tell us what became of each family.'],
   ['Take one last look along the line of stones. The castle has been a ruin for centuries. You can still trace the path that made it worth building.'],
   crossingAdvice
  ]
 }
}

// Keep plain text available for reading times, accessibility checks and exports.
for(const chapter of Object.values(chapters))chapter.text=chapter.paragraphs.map(plainText)
