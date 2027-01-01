// Both editions and the spoken transcript link to the same records. The
// catalogue also supplies the source names for tooltips and further reading.
export const sourceNames=new Map()
function source(label,href){
 sourceNames.set(href,label)
 return href
}

export const listing=source('Cadw · Castle architecture','https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=21793&lang=en')
export const chepstowWindows=source('Cadw · Chepstow’s great tower, p. 4','https://cadw.gov.wales/sites/default/files/2019-05/Chepstowteachersnotes_EN.pdf#page=4')
export const monument=source('Cadw · Castle archaeology','https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2234&lang=en')
export const crossing=source('Cadw · The stepping stones','https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2875&lang=en')
export const visit=source('Cadw · Visiting Ogmore','https://cadw.gov.wales/visit/places-to-visit/ogmore-castle')
export const priory=source('Cadw · Ewenni Priory','https://cadw.gov.wales/visit/places-to-visit/ewenni-priory')
export const kidwelly=source('Cadw · Kidwelly Castle','https://cadw.gov.wales/visit/places-to-visit/kidwelly-castle')
export const gwenllian=source('Cadw · Gwenllian ferch Gruffudd','https://cadw.gov.wales/visit/whats-on/women-through-ages/gwenllian-ferch-gruffudd')
export const coity=source('Cadw · Castell Coety','https://cadw.gov.wales/visit/places-to-visit/castell-coety')
export const newcastle=source('Cadw · Newcastle Castle','https://cadw.gov.wales/visit/places-to-visit/newcastle-castle')
export const uprising=source('Cadw · Medieval Wales and Owain Glyndŵr','https://cadw.gov.wales/learn/sites-through-centuries/medieval-wales')
export const coflein=source('Royal Commission · Ogmore Castle','https://coflein.gov.uk/en/sites/93019')
export const mill=source('Royal Commission · Ogmore fulling mill','https://coflein.gov.uk/en/sites/414237')
export const digging=source('Archaeology Wales · The 2012 excavation (PDF)','https://coflein.gov.uk/media/47/101/awp_098_01.pdf#page=4')
export const landscape=source('Heneb · The village of Ogmore','https://heneb.org.uk/hcla/merthyr-mawr-kenfig-and-margam-burrows/ogmore/')
export const knights=source('Castles of Wales · Four knights for Cardiff Castle','https://www.castlewales.com/ogmore.html')
export const service=source('University of Southampton · Knight service and cash payments (PDF)','https://eprints.soton.ac.uk/169897/1/AJChapman_ethesis.pdf#page=161')
export const cross=source('Museum Wales · The Ogmore cross','https://museum.wales/collections/online/object/4b776955-da00-35ad-a04c-9173c47a54e1/ECM-Ogmore-slab-cross-shaft/')
export const fulling=source('Museum Wales · Fulling cloth (PDF)','https://museum.wales/media/38774/Drefach-Source.pdf#page=6')
export const castlePlan=source('People’s Collection Wales · Plan of the castle','https://www.peoplescollection.wales/items/575065')
export const guidePage=page=>source('Radford · Castle guide, p. '+page+' (PDF)','https://www.peoplescollection.wales/sites/default/files/chs02965OgmoreCastlehistory1974_0.pdf#page='+page)

export const cite=(text,href)=>({text,href})
export const plainText=parts=>parts.map(part=>part.text??part).join('')
export const linkTitle=href=>sourceNames.get(href)+' (opens in a new tab)'
export const crossingAdvice=[cite('Cadw',visit),' advises against using the stepping stones to cross the river, as they can be slippery and uneven.']
