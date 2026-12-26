import {profile} from '../wards/tower.mjs'

// Draw in the model's local east / north coordinates. The target of a
// camera locates a subject, not a spot a visitor could safely stand on.
const radians = degrees => degrees * Math.PI / 180
const rectangle = (w, d) => [[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]]
function placed(points, [x, y], angle = 0) {
  const c = Math.cos(angle), s = Math.sin(angle)
  return points.map(([u,v]) => [x + u*c - v*s, y + u*s + v*c])
}

function ward(site, {line, polygon}) {
  for (const [x,y,u,v,width] of site.paths) line([[x,y],[u,v]],width,'road')
  for (const [x,y,u,v,,width] of site.walls) line([[x,y],[u,v]],width)
  // Keep low walls and foundations in the footprint. Omit roof timbers,
  // corbels, parapets and other elevated details that would obscure them.
  for (const [p,base,top] of site.solids || []) if (base <= .8 && top > -.6) polygon(p)
  for (const [x,y,w,d,,angle] of site.halls) polygon(placed(rectangle(w,d),[x,y],radians(angle || 0)),'hall')
  for (const [kind,x,y,w,d,,angle] of site.towers) polygon(placed(profile(kind,w,d),[x,y],radians(angle || 0)))
  for (const [x,y,w,d,,angle] of site.gates) polygon(placed(rectangle(w,d),[x,y],radians(angle || 0)),'gate')
  return Object.fromEntries(site.views.filter(([key])=>key !== 'plan').map(([key,,,look])=>[key,look]))
}

function coity(plan, {line, polygon}) {
  for (const path of [plan.approach, ...plan.paths]) line(path, 2.2, 'road')
  for (const wall of plan.curtains) line(wall.line, wall.thickness)
  for (const b of Object.values(plan.buildings)) polygon(placed(rectangle(...b.size),b.center,radians(b.angle)),'hall')
  for (const {center,flanks:[lo,hi],depth,outward:[e,n]} of Object.values(plan.gates)) {
    const box = [[-depth/2,lo],[depth/2,lo],[depth/2,hi],[-depth/2,hi]]
    polygon(placed(box,center,Math.atan2(n,e)),'gate')
  }
  const {barn,porch,keep,hall,chapel} = plan.buildings
  const gate = plan.gates.northeast.center
  return {barn:barn.center, carrier:porch.center, middle:plan.gates.middle.center,
    keep:keep.center, vault:keep.center, 'upper-vault':keep.center, inner:hall.center,
    chapel:chapel.center, 'gate-reverse':gate, portal:gate}
}

function newcastle({plan}, {line,polygon}) {
  // The Newcastle plan is in the source drawing's pixels. Apply the same
  // scale and rotation as site.js, with north positive for the drawing.
  const [east,north] = plan.eastNorthPerPixel
  const angle = Math.atan2(north,east)
  function point([x,y]) {
    const u = x-plan.imageOrigin[0], v = y-plan.imageOrigin[1]
    return [u*east+v*north, u*north-v*east+plan.northAdjustment]
  }
  for (const run of plan.curtain) line(run.map(point), 1.6)
  for (const {runs} of plan.footings) for (const {axis,width} of runs) line(axis.map(point),width,'hall')
  for (const t of plan.towers) polygon(placed(rectangle(t.width,t.length),point(t.centre),angle-radians(t.angle)))
  const {centre,span,depth} = plan.gateway
  polygon(placed(rectangle(span,depth),point(centre),angle),'gate')
  const tower = point(plan.towers[1].centre)
  return {gateway:point(centre), ward:point(centre), 'west-ward':tower, west:tower,
    bluff:point([919,755]), foundations:point([716,840])}
}

export function drawing(id, layout) {
  const shapes = []
  const line = (points,width,kind='wall') => shapes.push({points,width,kind})
  const polygon = (points,kind='wall') => shapes.push({points,kind})
  const project = id==='coity' ? coity : id==='newcastle' ? newcastle : ward
  const stops = project(layout,{line,polygon})
  const points = shapes.flatMap(shape => shape.points).concat(Object.values(stops))
  const bounds = i => {
    const values = points.map(p => p[i])
    const low = Math.min(...values), high = Math.max(...values)
    return [(low+high)/2, high-low]
  }
  const [x,w] = bounds(0), [y,h] = bounds(1)
  const k = Math.min(386/w,258/h)
  const round = n => Math.round(n*10)/10
  const xy = ([u,v]) => [round(220+(u-x)*k), round(149-(v-y)*k)]
  const paths = shapes.map(({points,width,kind}) => {
    const stroke = width ? ' fill="none" stroke-width="'+round(Math.max(.9,width*k))+'"' : ' stroke-width=".45" fill="currentColor"'
    return '<path class="'+kind+'" d="M'+points.map(xy).join('L')+(width?'':'Z')+'"'+stroke+'/>'
  }).join('')
  const scale = [1,2,5,10,20,50,100].filter(m => m*k <= 90).at(-1)
  const key = '<path d="M22 291v8m0-4h'+round(scale*k)+'m0-4v8M411 300v-20l-6 10m6-10 6 10" fill="none" stroke="#153630" stroke-width="2"/>'+
    '<text x="22" y="285">'+scale+' m</text><text x="405" y="274">N</text>'
  // Reuse one inline plan, including on offline and JavaScript-free pages.
  const symbol = '<svg class="definitions" width="0" height="0" aria-hidden="true"><defs><g id="ground-plan">'+paths+key+'</g></defs></svg>'
  function figure(stop,number) {
    const point = stops[stop]
    let marker = '', description = 'Approximate plan of the reconstruction, with north at the top.'
    if (point) {
      const [u,v] = xy(point)
      const dx = u>220 ? -30 : 30, dy = v>150 ? -30 : 30
      const row = v<100 ? 'top' : v>200 ? 'bottom' : 'middle'
      const column = u<146 ? 'left' : u>294 ? 'right' : 'centre'
      description += ' Stop '+number+' is marked in the '+row+' '+column+'.'
      marker = '<g transform="translate('+u+' '+v+')"><circle class="pin" r="6"/>'+
        '<path stroke="#963b1b" stroke-width="2.4" d="M'+dx/7+' '+dy/7+'L'+dx+' '+dy+'"/>'+
        '<circle class="pin" cx="'+dx+'" cy="'+dy+'" r="17"/>'+
        '<text x="'+dx+'" y="'+(dy+6)+'" text-anchor="middle" fill="white" font-weight="700">'+number+'</text></g>'
    }
    return '<figure class="plan"><svg viewBox="0 0 440 320" role="img" aria-label="'+description+'"><use href="#ground-plan"/>'+marker+
      '</svg><figcaption>Approximate plan of the reconstruction.'+(point?' The dot marks the subject of this stop.':'')+'</figcaption></figure>'
  }
  return {symbol,figure}
}
