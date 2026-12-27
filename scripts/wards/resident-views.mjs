// Stay ahead of the walker, looking back along the path. Choose the
// shoulder that keeps the walls and other performances out of the shot.
const opposite=new Set(['carreg-cennen','castell-y-bere','chepstow','cilgerran',
  'denbigh','grosmont','kidwelly','laugharne','pennard','skenfrith','swansea'])

export function walkEye(id,[x,y,u,v,,base=0]){
  const length=Math.hypot(u-x,v-y),a=(u-x)/length,b=(v-y)/length
  const side=opposite.has(id)?-1.75:1.75
  return [(x+u)/2+2.55*a+b*side,(y+v)/2+2.55*b-a*side,base+1.5]
}

export function watchEye(id,[x,y,w,d,h,angle=0,z=0]){
  const a=angle*Math.PI/180,ux=Math.cos(a),uy=Math.sin(a)
  // Narrow decks need a view along the parapet. At three wider posts
  // the near battlements still mask the boots from the normal viewpoint.
  const tight=['castell-y-bere','pennard','swansea'].includes(id)
  const distance=d<3.5?.68:tight?2.45:3.3,along=d<3.5?2.65:0
  return [x+uy*distance+ux*along,y-ux*distance+uy*along,h+z+(d<3.5?3.18:3.42)]
}
