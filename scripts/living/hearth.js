import {contacts} from './ground-shadows.js'
import {cookfire} from './cookfire.js'
import {scullery} from './scullery.js'

// Both halves share the resting plane of the pot. Individually planted
// feet and shadows still sample the actual surface on either side.
export function hearth(T,group,plan,lite,tex,light){
  const {id:site,ground,seed,colour}=plan
  const options={site,ground,seed,colour,lite,tex}
  const fire=cookfire(T,options),board=scullery(T,options)
  for(const root of [fire.root,board.root]){
    group.add(root)
    light?.receive(root)
  }
  const shadow=contacts(T,group,8,'Hearth contacts')
  function patch(x,z,w,d,strength){
    const east=(ground(x+w,z)-ground(x-w,z))/(2*w)
    const south=(ground(x,z+d)-ground(x,z-d))/(2*d)
    shadow.add(x,ground(x,z),z,w,d,1,0,east,south,strength)
  }
  shadow.begin()
  patch(-.16,0,.67,.60,.48)
  patch(-.16,0,.43,.41,.73)
  patch(-.788,.242,.32,.34,.68)
  patch(.673,.226,.555,.77,.39)
  for(const x of [.418,.928])for(const z of [-.22,.67])patch(x,z,.125,.15,.64)
  shadow.end()
  return fire.update
}
