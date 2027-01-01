import {chapters} from './chapters.mjs'
import {spokenTitle} from './reading.js'
import {entranceFor} from './entrances.mjs'
import {evidence} from './evidence.mjs'
import {passage} from './passage.mjs'

// Build the same chapter data for a voice recording as for the viewer,
// without loading the terrain, light maps or mesh generation tools.
export async function wardSite({id,name,summary,status}){
  const scene=(await import('../../castles/'+id+'/scene.mjs')).default
  const notes=status==='ready'?await evidence(id,scene.views):null
  const site={id,name,summary,...scene,notes,entrance:entranceFor(id)}
  if(notes)site.chapters=chapters(site)
  return site
}

export function readings(site){
  const stops=site.chapters.map(({key,title,paragraphs})=>({
    key,parts:[spokenTitle(title),...paragraphs.map(row=>row.map(part=>part.text??part).join(''))]
  }))
  // Walking through the gate changes the caption but keeps #restored in the URL.
  stops.push({key:'inside',parts:['Inside the entrance.',passage(site).inside]})
  return stops
}
