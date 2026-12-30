import {porterLoad} from './people.js'
import {hash} from './errands.mjs'
import {linenVisit} from './linen-visit.mjs'
import {linenCorner} from './linen.mjs'

let load
// Transform the folded edge from the porter's palms to the server's
// shoulder frame. Include the grade between their feet on either terrain.
export function linenContact(time,height){
  const visit=linenVisit(time)
  visit.corner=[0,0,0]
  if(visit.reach){
    load??=porterLoad(hash('chepstow/route/2'))
    const {size}=load,{porter:p,partner:q,shift}=visit
    const [u,h,w]=linenCorner(visit.lift)
    const x=size*(u+shift[0]),z=size*(.332+w+shift[2])
    const east=p.x-q.x+x*Math.cos(p.yaw)+z*Math.sin(p.yaw)
    const north=p.n-q.n+x*Math.sin(p.yaw)-z*Math.cos(p.yaw)
    visit.corner=[east*Math.cos(q.yaw)+north*Math.sin(q.yaw),
      (load.y(time)+h+shift[1])*size+height(p.x,p.n)-height(q.x,q.n),
      east*Math.sin(q.yaw)-north*Math.cos(q.yaw)]
  }
  return visit
}
