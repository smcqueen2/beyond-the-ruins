// Coity and Newcastle use inline citations. Keep only the linked words.
// Count the title as part of paragraph one for Newcastle's short reading.
export function readings(chapters) {
  return chapters.map(({key,title,paragraphs})=>{
    const parts = paragraphs.map(row=>row.map(part=>part.text ?? part).join(''))
    parts[0] = title+'. '+parts[0]
    return {key,parts}
  })
}
