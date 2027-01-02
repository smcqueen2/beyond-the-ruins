import {dockTravel} from './river.mjs'
import {passage,passageDuration} from './passage.mjs'

// Manual demonstrations. They run independently of ambient animation and
// respect reduced motion. Both controls can reverse during the crossing.
export function dock(tide,boat,reduced,request,follow,lens,travel) {
  const state = {waterLevel:1,berth:0,hullSpeed:0}
  const movements = new Map()
  let yard = false
  function control(button,key,low,high,duration) {
    let goal = state[key]
    function label() { button.textContent = goal ? high : low }
    button.onclick = ()=>{
      goal = 1-goal
      label()
      const from = state[key]
      movements.set(key,{from,goal,start:performance.now(),duration:duration*Math.abs(goal-from)})
      request()
    }
    label()
    return value=>{goal = value; label()}
  }
  control(tide,'waterLevel','Raise tide','Lower tide',2400)
  const berth = control(boat,'berth','Dock boat','Cast off',5600)
  if (follow) follow.onclick = ()=>{
    if (yard) {
      yard = false
      lens.set('dock')
      show('dock',true)
      return
    }
    // Allow a visitor to take over mid-crossing without teleporting the hull.
    const from = state.berth, aspect = lens.camera.aspect
    const startFov = 360/Math.PI*Math.atan(Math.tan(24*Math.PI/180)*Math.max(1,.87/aspect))
    movements.delete('berth')
    berth(1)
    travel({button:follow,title:'Into the courtyard',duration:passageDuration,tick(t) {
      const view = passage(t,aspect<.94)
      state.berth = from+(1-from)*view.berth
      state.hullSpeed = (1-from)*view.hullSpeed
      yard = t===1
      const u = Math.min(1,t/.3)
      const widen = Math.min(91,view.fov+Math.max(0,1-aspect)*48)
      lens.pose({...view,fov:startFov+(widen-startFov)*u*u*(3-2*u)})
    }})
  }
  function show(key,restored) {
    tide.hidden = yard || !restored || !['tide','dock'].includes(key)
    boat.hidden = yard || !restored || key!=='dock'
    if (!follow) return
    follow.hidden = !restored || key!=='dock'
    const label = yard ? 'Back to dock' : state.berth===1 ? 'Enter court' : 'Follow boat'
    if (follow.textContent!==label) follow.textContent = label
    follow.title = yard ? 'Return to the river' : 'Travel through the water gate into the courtyard'
  }
  return {
    state,show,
    reset(){ yard = false },
    update(now) {
      if (!movements.size) return false
      for (const [key,{from,goal,start,duration}] of movements) {
        const t = !duration || reduced.matches ? 1 : Math.min(1,Math.max(0,(now-start)/duration))
        state[key] = from+(goal-from)*t*t*(3-2*t)
        // Derivative of the same eased crossing, in metres per second
        // along the river axis. Independent of frame rate and tide.
        if (key==='berth') state.hullSpeed = t===1 ? 0 :
          (from-goal)*dockTravel*6000*t*(1-t)/duration
        if (t===1) movements.delete(key)
      }
      return true
    }
  }
}
