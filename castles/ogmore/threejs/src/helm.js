import * as T from 'three'
import {exercise,practiceTime,openingHits,instructorTrack,pressureTime,pressureTrack,shock} from './drill.js'
import {hinge} from './joints.js'
import {cue} from './gestures.js'

const root=new T.Object3D(),chest=new T.Euler(),eye=new T.Vector3()
// Reconstruct the same collar and eye height as the displayed fighter
// before culling, even while the detailed model is still downloading.
// Stabilise the gaze on the line of engagement rather than following
// every degree of chest twist. Never integrate offsets across frames.
export function helmView(time,position,aim){
 const t=practiceTime(time)
 const {lift,lean,twist,roll,nod,turn}=exercise(t,root,hinge)
 position.set(0,.47,0).applyEuler(chest.set(lean-.025,twist,roll))
 position.y+=1.04+lift+.007*Math.sin(t*1.77)
 eye.set(0,.176,.095).applyEuler(chest.set(nod,turn,roll*.36))
 position.add(eye).applyMatrix4(root.matrix)
 const extra=pressureTime(t)
 if(extra>=0){
  const {x,n}=pressureTrack(extra)
  const rock=shock(extra-1.74)+.44*shock(extra-3.3)
  const lead=cue(extra,.55,1.34,1.79,2.12)
  aim.set(x+.015-.123*lead+.041*rock,root.position.y+1.19-.46*nod+.055*rock+.154*lead,-n-.04)
  return -.106*roll+.035*rock
 }
 // Let the instructor's real steps carry the sight line through both
 // passes. Only the pupil's own contacts travel back into the helm.
 const {x,n}=instructorTrack(t)
 let rock=0
 for(const hit of openingHits){
  if(hit.kind==='buckler')rock+=shock(t-hit.t)
  if(hit.kind==='bind')rock+=.44*shock(t-hit.t)
 }
 aim.set(x+.015+.038*rock,root.position.y+1.19-.46*nod+.055*rock,-n-.04)
 return -.106*roll+.023*rock
}
