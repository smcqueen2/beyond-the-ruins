// Keep the opening outside the numbered stops. The same linked paragraphs
// feed the reader, the 3D tour, its transcript and the recording.
const paragraphs = [
  ['Here stands what remains of ',['Newport Castle','/places-to-visit/newport-castle'],', once the heart of a medieval lordship. Step beyond the ruins and sail up the Usk to the castle as it might have looked around 1450.'],
  ['Look between the two bridges. Can you pick out the three towers along the river? Now follow the road from ',['Newport Bridge','id=23139'],' to ',['Old Green roundabout','/photo/3800380'],'. Where would you put the rest of the castle?'],
  ['In 1970, a ',['road was built','/sites/93389'],' across the western part of the castle. Watch what happens to the traffic when we put the courtyard back.'],
  ['For now, look at the middle tower. Why would anyone put a doorway so low down that the river could come in?'],
  ['We’ll take a boat through that arch. On the way, we’ll find out who kept the keys and what it took to get the castle ready for a duke.']
]

export const introduction = {
  key:'entrance', title:'Newport Castle today', feature:'Newport between the bridges',
  text:paragraphs.map(parts=>parts.map(part=>typeof part==='string' ? part : part[0]).join('')).join('\n\n')
}

export function introductionText(site,esc) {
  const note=site.confidence.find(n=>n.feature===introduction.feature)
  return paragraphs.map(parts=>'<p>'+parts.map(part=>{
    if(typeof part==='string') return esc(part)
    const [label,record]=part
    const source=note.sources.find(s=>s.url.includes(record))
    if(!source) throw new Error('Missing Newport introduction source for '+label)
    return '<a href="'+esc(source.url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>'
  }).join('')+'</p>').join('')
}
