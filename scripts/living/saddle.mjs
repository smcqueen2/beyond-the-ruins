import {journey} from './errands.mjs'

// Position in survey coordinates. A horse faces local +Z, with north
// pointing along world -Z. Keep the horizon level as the saddle rolls.
export function saddle(route,time,seed,height){
  const {x,n,yaw,speed,distance}=journey(route,time,seed)
  const turn=(seed%2?1:-1)/route[3]
  const a=Math.min(1,speed/.46)
  const walk=a*a*(3-2*a)
  // Match the 1.23 m stride in stud.js. The rider absorbs most of the
  // saddle's vertical movement and leans a little into a moving turn.
  const step=2*Math.PI*distance/1.23
  const side=walk*(.09*turn-.009*Math.sin(step))
  // The viewing point is just behind the centre of the seat, 802 mm
  // above its surface. Clip the helm at 0.36 m while tracking this shot.
  const forward=-.021
  const h=height(x,n)+2.292+.006*walk*Math.sin(2*step-.37)
  const east=x+Math.sin(yaw)*forward+Math.cos(yaw)*side
  const north=n-Math.cos(yaw)*forward+Math.sin(yaw)*side
  // Look a fraction of a stride into the bend. Keep the angle fixed
  // during deceleration so the view settles without a last swivel.
  const ahead=yaw+Math.atan(.385*turn)
  return {
    eye:[east,north,h],
    look:[east+4*Math.sin(ahead),north-4*Math.cos(ahead),h-1]
  }
}
