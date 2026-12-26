import * as T from 'three'
import {exercise,practiceTime,cycle,practiceDuration,pressureTime,pressureTrack,shock} from './drill.js'
import {hinge} from './joints.js'
import {cue} from './gestures.js'

const root=new T.Object3D(),chest=new T.Euler(),eye=new T.Vector3()
// Reconstruct the same collar and eye height as the displayed fighter
// before culling, even while the detailed model is still downloading.
// Stabilise the gaze on the line of engagement rather than following
// every degree of chest twist. Never integrate offsets across frames.
export function helmView(time,position,aim){
 const beat=practiceTime(time),t=beat%practiceDuration%cycle
 const {lift,lean,twist,roll,nod,turn}=exercise(beat,root,hinge)
 position.set(0,.47,0).applyEuler(chest.set(lean-.025,twist,roll))
 position.y+=1.04+lift+.007*Math.sin(beat*1.77)
 eye.set(0,.176,.095).applyEuler(chest.set(nod,turn,roll*.36))
 position.add(eye).applyMatrix4(root.matrix)
 const extra=pressureTime(beat)
 if(extra>=0){
  const {x,n}=pressureTrack(extra)
  const rock=shock(extra-1.74)+.44*shock(extra-3.3)
  const lead=cue(extra,.55,1.34,1.79,2.12)
  aim.set(x+.015-.123*lead+.041*rock,root.position.y+1.19-.46*nod+.055*rock+.154*lead,-n-.04)
  return -.106*roll+.035*rock
 }
 const reply=cue(t,6.64,7.39,7.76,8.33)
 const cross=cue(t,1.99,2.78,4.13,4.99)
 const rock=shock(t-7.51)
 aim.set(7.435-.148*cross-.132*reply+.038*rock,
  root.position.y+1.19-.46*nod+.055*rock,-1.68-.264*reply)
 return -.106*roll+.023*rock
}
