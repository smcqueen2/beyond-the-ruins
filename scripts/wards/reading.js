// All strings are plain text. Narration uses the same paragraphs as the
// visitor, without speaking URLs or the controls that surround the reading.
export function write(el,parts){
  el.replaceChildren(...parts.map(part=>{
    if(typeof part==='string')return part
    const a=document.createElement('a')
    a.textContent=part.text
    a.href=part.href
    a.target='_blank'
    a.rel='noopener noreferrer'
    a.title='Open source in a new tab'
    return a
  }))
}

export function caption(el,chapter,fallback,detail){
  const paragraphs=chapter?.paragraphs||[[fallback],[detail||'']]
  write(el.querySelector('p'),paragraphs[0])
  write(el.querySelector('.detail'),paragraphs[1]||[])
}

export function guideURL(key){
  return (window.WARD_ARCHIVE?window.WARD_ARCHIVE.home+'castles/'+window.WARD_ARCHIVE.site.id+'/threejs/':'')+'Guide.html#'+key
}
