import {rangeFrame} from './offices.js'
import {surfaceHeight} from './land.js'

// The contact map is greyscale and the shader reads only red. Use its
// other channels for removable details. Keep the existing metre transform.
export function footprints(scene,contact){
 const ctx=contact.image.getContext('2d')
 ctx.save();ctx.filter='none'
 ctx.globalCompositeOperation='lighten'
 ctx.fillStyle='#00ffff';ctx.fillRect(-74,-74,148,148)
 ctx.globalCompositeOperation='multiply'
 function stamp(x,y,r,g,b,a){
  const ink=ctx.createRadialGradient(x,y,0,x,y,r)
  ink.addColorStop(0,`rgba(255,${g},${b},${a})`)
  ink.addColorStop(1,`rgba(255,${g},${b},0)`)
  ctx.fillStyle=ink;ctx.fillRect(x-r,y-r,r*2,r*2)
 }
 // Project the bases of the yard furniture including the relocated supplies.
 // One sample per 16 cm cell prevents repeated vertices blackening the soil.
 const low=new Map()
 let yard,rooms
 for(const o of scene.children){
  if(o.userData.option==='rangeWalls')rooms=o
  if(o.userData.option!=='yard'||o.isInstancedMesh)continue
  yard=o
  const p=o.geometry.attributes.position
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=-p.getZ(i),z=p.getY(i)
   if(z>9)continue
   const d=Math.max(0,z-surfaceHeight(x,y))
   if(d>.82)continue
   const k=Math.round(x*6)+Math.round(y*6)*512
   if(!low.has(k)||d<low.get(k).d)low.set(k,{x,y,d})
  }
 }
 for(const {x,y,d} of low.values()){
  stamp(x,y,.34+d*.61,0,255,.33/(1.+d*11.))
 }
 // Two treads converge on the edge of the working yard. The coordinate
 // frame and door centres are the ones used by the south range itself.
 const wall=rangeFrame()
 for(const offset of [4.53,2.24]){
  const step=wall.sub(offset,4.15)
  for(let i=0;i<28;i++){
   const t=i/27
   const x=step.x+(7.6-step.x)*t+.32*Math.sin(t*7)
   const y=step.y+(1.2-step.y)*t+.55*Math.sin(t*5.4)
   stamp(x,y,1.08+.13*Math.sin(i*1.14),255,0,.51-.41*t)
  }
 }
 ctx.restore();contact.needsUpdate=true
 // These objects are also hidden by the present-day view or the layer
 // controls. Sampling visibility keeps the live and still renderers in sync.
 return {
  yardPresent:{get value(){return yard?.visible?1:0}},
  roomsPresent:{get value(){return rooms?.visible?1:0}}
 }
}
