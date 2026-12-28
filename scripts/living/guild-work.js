import {bench} from './bench.js'
import {cooper} from './cooper.js'
import {cuttings} from './cuttings.js'

export function workstation(T,group,plan,worker,lite,tex){
  const {id:site,role,seed,colour,trim,ground}=plan
  const make=role==='cooper'?cooper:bench
  const {root}=make(T,{site,seed,colour,trim,ground,tex,lite})
  root.name='Workshop · '+site
  group.add(root)
  return cuttings(T,root,plan,worker,lite)
}
