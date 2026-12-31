import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {readJSON,records,root} from '../community/content.mjs'
import {routes} from './tour/routes.mjs'
import {court,local,meeting,householdWidth} from './placement.mjs'
import {visitView} from './newport/entrance.mjs'

const T=createRequire(join(root,'castles/ogmore/threejs/package.json'))('three')
const position=([x,n,z])=>new T.Vector3(x,z,-n)
// Project both figures through the regular chapter camera before the
// visit, including a portrait tablet that keeps the desktop layout.
function framing(view,p,ray,label,id) {
  const target=position(view.look)
  for(const [w,height] of [[1120,680],[390,804],[844,390],[820,930]]) {
    const aspect=w/height, portrait=w<=780 && height>510
    const shift=portrait ? 0 : height<=510 ? -.085 : -.08
    const width=aspect<.94 && routes[id]?.portraitWidth?.[view.key]
    const horizontal=Math.max(view.key==='kitchen' ? 1.05 : .87,householdWidth(view,p,shift),width || 0)
    const padding=Math.max(1,horizontal/aspect)
    const fov=2*Math.atan(Math.tan(24*Math.PI/180)*padding)*180/Math.PI
    const camera=new T.PerspectiveCamera(fov,aspect,.045,2000)
    camera.position.copy(position(view.eye))
    const distance=routes[id]?.portraitDistance[view.key]
    if (aspect<.94 && distance) camera.position.sub(target).multiplyScalar(distance).add(target)
    const vertical=portrait ? .105 : height<=510 ? -.02 : .007
    camera.setViewOffset(w,height,w*shift,height*vertical,w,height)
    camera.lookAt(target)
    camera.updateMatrixWorld()
    const {x,y,z}=camera.position
    for(const u of [-.68,.68]) {
      assert(ray([x,-z,y],local(p,u,0,1.55)),label+' face behind masonry at '+aspect)
      for(const h of [1.2,1.62]) {
        const q=position(local(p,u,0,h)).project(camera)
        const margin=.16/camera.position.distanceTo(position(p.at))
        assert(Math.abs(q.x)+margin<.95 && Math.abs(q.y)<.95 && Math.abs(q.z)<1,
          label+' cropped figure at '+aspect)
      }
    }
  }
}

let studies=0, scenes=0
for(const {site,dir,chapters} of records()) {
  const cast=chapters.flatMap(c=>c.encounter?[c.encounter]:[])
  if (!cast.length) continue
  const scene=readJSON(dir,'scene.json')
  const {fits,stands,ray}=court(scene,readJSON(dir,'terrain.json'))
  for (const [i,p] of cast.entries()) {
    const label=site.id+'/'+p.key
    assert(fits(p),label+' needs clear foot positions and an unobstructed eye line')
    const view=scene.views.find(v=>v.key===p.key)
    assert(view,label+' needs an authored camera')
    framing(view,p,ray,label,site.id)
    const eye=site.id==='newport' ? visitView(p).eye : meeting(p).eye
    for(const u of [-.9,-.68,-.48,.48,.68,.9]) for(const h of [.08,.18,.8,1,1.55,1.72,1.88]) {
      assert(ray(eye,local(p,u,0,h)),label+' obscured figure at '+u+' / '+h)
    }
    if (p.task==='provisions' && ['kitchens','cargo'].includes(p.key)) {
      for (const u of [-.9,-.68,-.48,.48,.68,.9]) for (const n of [-.15,0,.2])
        assert(ray(eye,local(p,u,n,.02)),label+' foreground obscures feet')
    }
    for(const other of cast.slice(0,i))
      assert(Math.hypot(...other.at.map((x,j)=>x-p.at[j]))>2.65,label+' overlaps '+other.key)
    if (p.goods) for(const x of [-.5,-.25,0,.25,.5]) for(const y of [.05,.42,.72])
      assert(stands(local(p,x,y+p.offset),.048,1.3),label+' needs clear ground for '+p.goods)
    scenes++
  }
  studies++
}
console.log('Household ·',scenes,'visits at',studies,'sites, standing surfaces, furniture, chapter framing and close views')
