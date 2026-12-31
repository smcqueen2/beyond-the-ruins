import {routes} from './routes.mjs'

// Match the visible paragraphs read by the viewer. A household visit
// replaces the stop text and must retain its "Imagined scene" label.
export function readings(site,chapters) {
  const {opening} = routes[site.id]
  return [opening,...chapters].flatMap(({key,title,text,encounter})=>{
    const entries = [{key,parts:[title,...text.split(/\n\s*\n/)]}]
    if (encounter) entries.push({
      key:key+'-visit',
      parts:[title,encounter.label,'Imagined scene',encounter.text]
    })
    return entries
  })
}
