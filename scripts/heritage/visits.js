import * as T from 'three'
import {household} from './household.js'
import {exchange} from './handwork.js'
import {workshop} from './workshop.js'
import {local,meeting} from './placement.mjs'

// Follow the actual ground under the load, including decks. A table has
// four narrow contacts, a pair of casks two much broader ones.
function contacts(pair, p, ground) {
  const pads = p.goods==='casks' ? [[-.211,.046,.28],[.277,-.066,.213]] :
    p.goods==='arrows' ? [[0,0,.17]] : [-1,1].flatMap(s=>[-1,1].map(t=>[.35*s,.17*t,p.goods==='chest' ? .14 : .083]))
  const patch = new T.PlaneGeometry(1.54,1.08,32,24)
  const points = patch.attributes.position, colours = []
  for (let i=0;i<points.count;i++) {
    const u = points.getX(i), v = -points.getY(i)
    const [x,n] = local(p,u,p.offset+.38-v)
    points.setXYZ(i,x,ground(x,n)+.006,-n)
    const near = Math.min(...pads.map(([a,b,r])=>Math.hypot(u-a,v-b)/r))
    const edge = Math.hypot(Math.max(0,Math.abs(u)-.32),Math.max(0,Math.abs(v)-.13))
    const soft = .28*(1-T.MathUtils.smoothstep(edge,.04,.34))
    const dark = .5*(1-T.MathUtils.smoothstep(near,.25,1.45))
    colours.push(0,0,0,soft+dark)
  }
  patch.setAttribute('color',new T.Float32BufferAttribute(colours,4))
  const material = new T.MeshBasicMaterial({transparent:true,depthWrite:false,vertexColors:true})
  pair.add(new T.Mesh(patch,material))
}

// Start on the exchange of the letter or key, the fruit held up for
// inspection, or the string check. Give a route, task or delivery its
// own moment in the gesture when the visitor prefers a still scene.
const starts = {provisions:6.1,archery:3.22,counsel:2.8,watch:6.25}
function still({task,goods,key}) {
  if (task==='watch' && ['turn','rebate','second-bridge','oblique-gate','barriers'].includes(key)) return 2.62
  if (task==='archery' && ['rise','vaults','bridge','outer-green'].includes(key)) return 9.83
  if (task==='provisions' && (goods==='bread' || key==='pit')) return 2.43
  if (task==='provisions' && goods==='casks') return 9.12
  if (task==='counsel' && ['dais','grassy-courts','hearth','stair','rafters'].includes(key)) return 6.28
  if (task==='counsel' && !goods) return 9.6
  return starts[task]
}

function arrange(model) {
  return (pair,p,roles,ground) => {
    const [x,n,h] = p.at
    const cover = model.shelter?.('past',{x,y:h+1.55,z:-n})
    if (cover) {
      // Sample once per location, also used when a portrait arrives after
      // the compact figures. Keep the dye relative to the room's light.
      pair.addEventListener('childadded',({child})=>child.traverse(o=>{
        o.material?.color?.multiplyScalar(1-.42*cover)
      }))
    }
    if (p.goods) {
      workshop(pair,p,ground)
      contacts(pair,p,ground)
    }
    // Vary age and beard as well as wool. Use two different Ogmore face
    // shapes at each post, regardless of whether a company bears a bow.
    const index = Math.abs(Math.round((x+n)*100))%3
    if (p.task==='watch') roles[0].portrait = ['guard','bowman','sentry'][index]
    if (p.task==='archery') {
      roles[0].portrait = ['archer','bowman','guard'][index]
      roles[1].portrait = ['lookout','sentry','lookout'][index]
    }
    exchange(pair,p,roles)
    return still(p)+.16*Math.sin(x+n)
  }
}

// Wait until the visitor first enters the reconstruction. The compact
// cast, streamed portraits, hand props and furnishings share one visibility
// decision for each encounter. A ruin or partial reveal always stays empty.
export function visits(scene, model, mobile, invalidate, placements) {
  if (!model.textured || !placements.length) return null
  let cast
  return {
    view(key) {
      const p = placements.find(p=>p.key===key)
      return p && meeting(p)
    },
    get shadowDirty() { return !!cast?.shadowDirty },
    update(camera,era,seconds,animate,visible=true) {
      const occupied = visible && era==='past'
      if (!cast && !occupied) return false
      cast ??= household(scene,placements,model.terrainHeight,mobile,invalidate,model.decks,arrange(model))
      return cast.update(camera,occupied ? 'past' : 'present',seconds,animate)
    }
  }
}
