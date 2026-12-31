import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {readJSON,records,root} from '../community/content.mjs'
import {court,local,meeting} from './placement.mjs'

const T=createRequire(join(root,'castles/ogmore/threejs/package.json'))('three')
const position=([x,n,z])=>new T.Vector3(x,z,-n)
// The chapter should show both people before the visitor chooses to zoom
// in. Exercise the camera at the two review sizes and in full-height portrait.
function framing(view,p,ray,label) {
  const target=position(view.look)
  for(const aspect of [1.196,.91,.48]) {
    const padding=Math.max(1,.91/aspect)
    const fov=2*Math.atan(Math.tan(24*Math.PI/180)*padding)*180/Math.PI
    const camera=new T.PerspectiveCamera(fov,aspect,.01,2000)
    camera.position.copy(position(view.eye)).sub(target)
      .multiplyScalar(Math.max(1,1/Math.max(.91,aspect))).add(target)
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
    framing(view,p,ray,label)
    const eye=site.id==='newport' ? local(p,0,-3.65,1.48) : meeting(p).eye
    for(const u of [-.9,-.68,-.48,.48,.68,.9]) for(const h of [.08,.8,1.55,1.88]) {
      assert(ray(eye,local(p,u,0,h)),label+' obscured figure at '+u+' / '+h)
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
