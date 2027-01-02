import * as T from 'three'
import {household} from './household.js'
import {furnish} from './objects.js'
import {local} from './placement.mjs'
import {visitView} from './newport/entrance.mjs'
import {stations,stock} from './newport/stock.js'

// A broad contact under each trestle or chest. Follow the ground outside
// the tower, while respecting the raised timber floor inside the lodgings.
function shadow(pair, p, terrainHeight) {
  const patch = new T.PlaneGeometry(1.54,1.02,16,12)
  const points = patch.attributes.position, colours = [], point = new T.Vector3()
  for (let i=0;i<points.count;i++) {
    const u = points.getX(i), v = points.getY(i)
    const [x,n,h] = local(p,u,v+p.offset+.38)
    const y = terrainHeight(point.set(x,0,-n))
    points.setXYZ(i,x,Math.max(h,y)+.006,-n)
    const r = Math.hypot(Math.max(0,Math.abs(u)-.33),Math.max(0,Math.abs(v)-.14))
    colours.push(0,0,0,.42*(1-T.MathUtils.smoothstep(r,0,.34)))
  }
  patch.setAttribute('color',new T.Float32BufferAttribute(colours,4))
  pair.add(new T.Mesh(patch,new T.MeshBasicMaterial({
    transparent:true,depthWrite:false,vertexColors:true
  })))
}

function stage(scene, placements, model, mobile, invalidate) {
  const pairs = new T.Group()
  scene.add(pairs)
  const timber = scene.getObjectsByProperty('isMesh',true).find(m=>m.material.name==='timber')?.material.map
  // Keep the four named encounters at their normal portrait distances.
  function quality(p) {
    if (p.minimum===undefined) return
    const tier = model.tier ?? 0
    if (tier<p.minimum) return 'hidden'
    if (tier===0) return 'compact'
    if (tier===1) return 'near'
    if (!mobile && model.crossing) return 'approach'
  }
  // Each pair has its own culling group. Keep its objects with it and
  // sample roof cover at head height once, including for late portraits.
  function prepare(pair,p,roles) {
    if (p.solo) roles.pop()
    const [x,n,h] = p.at
    if (p.goods) {
      const {material} = furnish(pair,[p]).children[0]
      if (timber) {
        // The unbroken oak between two rows of bolts in the existing scan.
        // Keep the pale paper, feather and loaves out of the dark oak grain.
        material.map = timber
        material.onBeforeCompile = shader => {
          shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',`
            float grain = texture2D(map, vec2(.038+.024*vMapUv.y,.2+.32*vMapUv.x)).g;
            float pale = smoothstep(.12,.2,vColor.g);
            diffuseColor.rgb *= mix(clamp(.2+3.8*grain,.32,1.62),1.,pale*.84);
          `)
        }
      }
      shadow(pair,p,model.terrainHeight)
    }
    const cover = model.shelter?.('past',{x,y:h+1.55,z:-n})
    if (cover) {
      const shade = node => node.traverse(o => o.material?.color?.multiplyScalar(1-.42*cover))
      shade(pair)
      pair.addEventListener('childadded',e=>shade(e.child))
    }
    return p.start
  }
  const rows = placements.concat(stations(model.terrainHeight))
  return household(pairs,rows,model.terrainHeight,mobile,invalidate,[],prepare,
    {quality,prepare:model.preparePortrait})
}

// Keep the opening ruin view free of both the cast and their belongings.
// Build compact rigs on first entering 1450. Stream nearby portraits, with
// extra lead time on the known route through the gate on fast desktops.
export function newportHousehold(scene, model, mobile, invalidate, placements) {
  if (!model.textured || !placements.length) return null
  let cast,goods,dirty = false
  return {
    view(key) {
      const p = placements.find(p => p.key === key)
      if (p) return visitView(p)
    },
    get shadowDirty() { return dirty },
    update(camera, era, seconds, animate, visible = true) {
      const show = visible && era === 'past'
      if (!cast) {
        if (!show) return false
        cast = stage(scene,placements,model,mobile,invalidate)
        goods = stock(model.terrainHeight)
        goods.visible = false
        scene.add(goods)
      }
      const moving = cast.update(camera,show ? 'past' : 'present',seconds,animate)
      dirty = cast.shadowDirty || goods.visible!==show
      goods.visible = show
      return moving
    }
  }
}
