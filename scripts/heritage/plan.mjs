// An orientation aid derived from the same reconstruction as the viewer.
// Project the substantial masonry at every level, omitting floors and roofs.
// Round scene coordinates here only. The 3D camera retains its full precision.
export function tourPlan(scene, chapters) {
  const views = chapters.map(({key},i) => scene.views?.find(v => v.key === key) ||
    scene.views?.filter(v => !v.key)[i])
  if (!views.every(Boolean) || !scene.parts?.length) return ''
  const paths = new Set()
  let left = Infinity, bottom = Infinity, right = -Infinity, top = -Infinity
  function include(x,y) {
    left = Math.min(left,x)
    bottom = Math.min(bottom,y)
    right = Math.max(right,x)
    top = Math.max(top,y)
  }
  for (const {look:[x,y]} of views) include(x,y)
  for (const {type,at:[x,y],size:[w,d,h],rotate=0,phase,pitch,material='stone',sides=32,thickness} of scene.parts) {
    if (phase === 'present' || pitch || !['stone','coursed','brick'].includes(material) ||
        !['ring','column','wall','box'].includes(type) || h < .75 || w*d < .45) continue
    const tower = type === 'ring' || type === 'column'
    const a = rotate*Math.PI/180, c = Math.cos(a), s = Math.sin(a)
    function outline(offset) {
      const r = w/2-offset, t = d/2-offset
      const shape = tower ? Array.from({length:sides},(_,i) => {
        const angle = 2*Math.PI*i/sides
        return [r*Math.cos(angle),t*Math.sin(angle)]
      }) : [[-r,-t],[r,-t],[r,t],[-r,t]]
      return 'M'+shape.map(([u,v]) => {
        const east = x+u*c-v*s, north = y+u*s+v*c
        include(east,north)
        return Number(east.toFixed(2))+','+Number((-north).toFixed(2))
      }).join(' ')+'Z'
    }
    paths.add('<path d="'+outline(0)+(type === 'ring' ? outline(thickness) : '')+'"/>')
  }
  if (!paths.size) return ''
  const span = Math.max(right-left,top-bottom)*1.2
  const box = [(left+right-span)/2,-(bottom+top+span)/2,span,span].join(' ')
  const marks = views.map(({look:[x,y]}) =>
    '<circle cx="'+x+'" cy="'+(-y)+'" r="'+span*.025+'"/>')
  return '<div id="itinerary"><div id="stops"></div><figure>' +
    '<svg viewBox="'+box+'" aria-hidden="true"><g fill-rule="evenodd">'+[...paths].join('')+
    '</g>'+marks.join('')+'</svg><figcaption>Reconstructed masonry · The dot marks the subject of each stop.</figcaption>' +
    '</figure></div>'
}
