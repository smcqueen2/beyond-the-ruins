import {dockTravel} from './river.mjs'

// Manual demonstrations. They run independently of ambient animation and
// respect reduced motion. Both controls can reverse during the crossing.
export function dock(tide,boat,reduced,request) {
  const state = {waterLevel:1,berth:0,hullSpeed:0}
  const movements = new Map()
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
  }
  control(tide,'waterLevel','Raise tide','Lower tide',2400)
  control(boat,'berth','Dock boat','Cast off',5600)
  return {
    state,
    show(key,restored) {
      tide.hidden = !restored || !['tide','dock'].includes(key)
      boat.hidden = !restored || key!=='dock'
    },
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
