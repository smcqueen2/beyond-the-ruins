import assert from 'node:assert/strict'
import {passage} from './passage.mjs'

// The first two phrases point to the surviving site and the most relevant
// gate record. Each subsequent phrase is taken from that stop's own caption.
// A named reference after @ overrides the primary source in its evidence row.
// Fail the build if a caption, stop order or source changes underneath a link.
const phrases={
  candleston:['leaves carved above its fireplace','square tower@gate',
    'fortified manor','tower projects','middle of the range','fireplace@hearth photograph','stone vault@section','latrine','Steps within the thick tower wall','later stable and west wing'],
  'carreg-cennen':['Carreg Cennen','three bridges@ascent',
    'Giffards','cross-wall','Two timber spans','head of the steps','great gatehouse','small chapel','collected rainwater','nesting holes','lime kiln@Lewis plan'],
  'castell-y-bere':['Llywelyn the Great','second drawbridge@barbican',
    'Llywelyn ap Iorwerth','round tower','inner gate','basin','north tower','older ditch','Cadw’s plan@Plan','second ditch','ditch yard'],
  chepstow:['originals','round towers@east',
    'Great Tower','surviving gate doors@Doors','Roger Bigod’s accounts','kitchen and stores','medieval buildings','early doorway','covered way','fine chamber','upper barbican','apartments high over the Wye','three baileys'],
  cilgerran:['Cilgerran','dry ditch@bridge',
    'pair of round towers','Quarrying','portcullis@Schedule','exposed sides thicker@Listing','spiral stair','hatch from above','cliff-side hall','later tower','sally port'],
  criccieth:['twin towers','cistern fed by a spring@spring',
    'paired gate towers','barbican','Great Tower','narrow corridor','D-shaped towers','spring','inner court','siege engine','western passage'],
  denbigh:['unfinished castle','niche above the arch@bridge',
    'Three towers','seated figure','eight-sided hall','Prison Tower','Great Kitchen','raised gallery','Bishop’s Tower','Postern Tower','many-sided towers'],
  dinefwr:['round keep','round keep@door',
    'princes of Deheubarth','deep ditch','five buildings','inner ward','gatehouse','original door','upper chamber','five-sided court'],
  dolforwyn:['Llywelyn ap Gruffudd','keep@west',
    'Llywelyn ap Gruffudd','narrow entrance','keep stood on its own','second rock cutting','second doorway','upper door','upper hall','Roger Mortimer@Architecture','diagonal crossing@Plan'],
  dolwyddelan:['Dolwyddelan','west tower@crossing',
    'Welsh princes','simple opening','sandstone jambs','upper room','pit','oven','Victorian restoration@Listing','postern'],
  flint:['great round tower','separate crossing@crossing',
    'Great Tower','bridge supports','south curtain','second supply','short bridge','vaulted gallery','tower well','holy water basin','five rooms','Three corner towers','inner bridge'],
  grosmont:['stone chimney','upstairs hall@hall',
    'long hall','pit beneath the bridge@Listing','private chamber','second stair','Lancasters','third round tower','surviving chimney@chimney photograph','earlier mound'],
  harlech:['Welsh uprising of 1294','drawbridge@bridge',
    'gatehouse','water gate@Cadw visit','timber drawbridges@Ashbee','sixteen metres','courtyard stair','kitchen and stores','chapel and bakehouse','succession of gates'],
  kenfig:['medieval town','keep@keep',
    'larger enclosure','surveyed roads','Trench 2','substantial masonry','stone curtain','rebuilt gateway','fourteen by fifteen metres','south-west corner','76 metres','3.34 hectares'],
  kidwelly:['great gatehouse','kitchen@lodgings',
    'earth bank','siege of 1403','two tall corner towers','foundations','Sutton stone','inner towers','stone approach','kitchen','offset entrances'],
  laugharne:['Sir John Perrot','three-storey bay@arrival',
    'Sir John Perrot','stair turret','Three tiers of windows','basement','playing fountain','curved foundation','north range','narrow exit','projecting gatehouse'],
  llanblethian:['St Quintin’s Castle','cross-shaped slits@splay',
    'level approach','ditch cut through rock','four loops','Two portcullises','Stone brackets','Thick walls','solid turret','curved foundations','south curtain'],
  montgomery:['Henry III','second ditch@ridge',
    'two rock-cut ditches','banks of the barbican','6.7 metres','medieval court','portcullis','well about 64 metres deep@Schedule','timber chapel','kitchen and brewhouse','well tower'],
  pennard:['Pennard Castle','narrow slits@beams',
    'Pennard Pill','window above the gate','square chamber','arrow slit','hearth and stone benches','Drain holes','half-round turret','older enclosure'],
  raglan:['Sir William ap Thomas','projecting battlements@approach',
    'Yellow Tower of Gwent','rows of corbels','Kitchen Tower','later rebuilding','White Horse fountain','South Gate','Great Tower','short bridge','Pitched Stone Court'],
  rhuddlan:['west gate towers','round towers@west',
    'Clwyd channelled','dry ditch','narrow passage','portcullis','fifteen metres deep','hall and chamber','south-eastern entrance','dock','waterside entrance','inner castle'],
  skenfrith:['Hubert de Burgh','keep’s door@keep',
    'Monnow','masonry wharf','early engraving','small gate','steps survive','entrance one storey up','upper chamber','stone basement','four round corner towers@Kenyon plan'],
  swansea:['Swansea Castle','New Castle@tawe',
    'Tawe','entered from the west','pointed windows','blind arches','solar','eastern vault@Section','extra cellar','separate tower','Old Castle@GM012'],
  tenby:['castle gate','side entrance@harbour',
    'watchtower','small arch','curved wall','passage','Tenby Museum','arrow slits','5.8 metres','spiral stair','landward curtain'],
  'white-castle':['twin towers','bridge@moat',
    'six round towers','outer gate','fireplace','moat','Grooves in the stone','buttery and pantry','circular oven','chapel nave','crescent bank','two later gates@Plan']
}
function linked(text,term,href){
  const i=text.toLowerCase().indexOf(term.toLowerCase())
  assert.ok(i>=0&&href?.startsWith('https://'),'Check reference for '+term+' in '+text)
  return [text.slice(0,i),{text:text.slice(i,i+term.length),href},text.slice(i+term.length)].filter(Boolean)
}
export function chapters(site){
  const {id,entrance,summary,views,notes,history,name}=site
  const [intro,entry,...stops]=phrases[id]
  assert.equal(stops.length,views.length,id)
  const [phrase,gate]=entry.split('@')
  const gateSources=Object.entries(notes[gate].links)
  const route=passage(site)
  return [
    {key:'ruins',title:name+' today',paragraphs:[linked(entrance.text,intro,entrance.source)],sources:[['Site record',entrance.source]]},
    {key:'restored',title:'At the entrance',paragraphs:[linked(route.caption,phrase,gateSources[0][1]),[summary]],sources:gateSources},
    ...views.map(([key,title,,,caption],i)=>{
      const [term,label]=stops[i].split('@'),sources=Object.entries(notes[key].links)
      const href=label?notes[key].links[label]:sources[0][1]
      const paragraphs=[linked(caption,term,href),[history[key]]]
      return {key,title,paragraphs,sources}
    })
  ]
}
