import {groundAt} from './relief.mjs'
import {clearGround} from './meadow.js'
import {wetMargins} from './margins.mjs'
import * as T from 'three'

// Treat the outside walls as a conservative enclosure. Close masonry
// gaps at gates and take the outermost line over inner wards. The
// open space behind the walls stays clear of exterior scrub.
function enclosure(site){
  const points=site.walls.flatMap(([x,y,u,v])=>[[x,y],[u,v]])
  for(const [,x,y] of site.towers)points.push([x,y])
  for(const [x,y] of site.gates)points.push([x,y])
  const side=([x,y],[u,v],[a,b])=>(u-x)*(b-y)-(v-y)*(a-x)
  function chain(points){
    const line=[]
    for(const p of points){
      while(line.length>=2&&side(line.at(-2),line.at(-1),p)<=0)line.pop()
      line.push(p)
    }
    line.pop()
    return line
  }
  points.sort(([x,y],[u,v])=>x-u||y-v)
  const hull=chain(points).concat(chain(points.reverse()))
  return (x,y)=>hull.length>=3&&hull.every((p,i)=>side(p,hull[(i+1)%hull.length],[x,y])>=0)
}

// In the gap between the wall and distant woodland, run loose groups of
// brush along the shoulders of the hill. Shorter on exposed headlands.
// Use the same cutout and contact field as the woods, in the same draw.
export function scrub(site,land,modest,canopy,field,corridor){
  if(site.terrain==='dunes'||site.id==='swansea')return
  const [rx,ry]=site.radius,coast=site.terrain==='coast'
  const [east,north]=site.entrance.eye
  const inside=enclosure(site),clear=clearGround(site,3),wet=wetMargins(site)
  const {position:p,wear}=land.geometry.attributes,n=Math.sqrt(p.count)
  const axis=Array.from({length:n},(_,i)=>p.getX(i))
  const at=groundAt(axis,p.array,wear.array,()=>[])
  let seed=57749,count=0
  for(const c of site.id)seed=Math.imul(seed,31)+c.charCodeAt(0)
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const tau=Math.PI*2,tone=new T.Color(),cap=modest?380:920
  const groups=Math.min(174,Math.round(26+rx*ry*.014)),origin=seed
  for(let i=0;i<groups&&count<cap;i++){
    // A rejected cluster on the coarser mesh must not move the rest.
    // Mix the high and low bits before choosing an angle. A constant
    // step alone would align successive groups on a handful of rays.
    const stream=origin+Math.imul(i+1,0x9e3779b9)
    seed=Math.imul(stream^(stream>>>13),1274126177)
    seed^=seed>>>16
    const azimuth=tau*rand(),r=.53+.6*rand()
    const cx=rx*r*Math.cos(azimuth),cy=ry*r*Math.sin(azimuth)
    const heading=Math.atan2(ry*Math.cos(azimuth),-rx*Math.sin(azimuth))+(rand()-.5)*1.91
    const dx=Math.cos(heading),dy=Math.sin(heading)
    const length=5+10*rand(),spread=1.9+3*rand(),size=(.83+1.19*rand())*(coast?.79:1)
    const hue=.164+.094*rand(),sun=.064+.084*rand()
    const shoots=Math.floor((modest?.46:1)*(8+rand()*15))
    for(let j=0;j<shoots&&count<cap;j++){
      const along=length*(rand()+rand()-1),across=spread*(rand()+rand()-1)
      const x=cx+along*dx-across*dy,y=cy+along*dy+across*dx
      if(Math.hypot(x/rx,y/ry)<.54||(x-east)**2+(y-north)**2<14**2||
        !clear(x,y)||inside(x,y))continue
      const [z,w]=at(x,y),h=size*(.45+.66*rand()),width=.86*h+.35
      if(w>.01||wet(x,y,z,1)||!corridor(x,y,z+h))continue
      let rooted=true
      for(const [u,v] of [[width,0],[-width,0],[0,width],[0,-width]]){
        const [a,b]=at(x+u,y+v)
        if(b>.01||Math.abs(z-a)>.38*width||wet(x+u,y+v,a,.56)){rooted=false;break}
      }
      if(!rooted)continue
      tone.setHSL(hue+.02*rand(),.38+.24*rand(),sun*(.78+.48*rand()))
      const start=tau*rand()
      for(let k=0;k<4;k++){
        const a=start+k*2.4,c=Math.cos(a)*width,s=Math.sin(a)*width
        const spread=.67+.31*rand(),rise=rand(),top=h*(.81+.31*rise)
        // Fold the upper spray along its existing diagonal. The centre
        // still meets the three upright sprays at the shadow height,
        // but both halves no longer turn edge-on together.
        const cap=k===3,pitch=.24+.124*rise
        const pt=(side,lift)=>{
          const u=side*(cap?.36+.31*spread:lift>0?spread:.37)
          const v=lift*(cap?.92-.78*pitch:.22)
          const height=cap?h*(.59+pitch*lift+(side*lift-1)*.103):lift<0?-.55*h:top
          const shade=cap?1.05+.23*lift:lift<0?.17:1.27
          return canopy.pt(x+c*u-s*v,y+s*u+c*v,z+height,
            [tone.r*shade,tone.g*shade,tone.b*shade],(side+1)*.5,(lift+1)*.5)
        }
        canopy.quad(pt(-1,-1),pt(1,-1),pt(1,1),pt(-1,1))
      }
      field.shadow(x,y,width*1.94)
      // The upper spray crosses the upright branches at .59 of the
      // shoot height. Let it interrupt direct sun beyond the root
      // patch, using the same terrain receiver as the taller trees.
      field.crown(x,y,z,h*.59,width*.78)
      count++
    }
  }
}
