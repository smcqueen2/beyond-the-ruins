import {MathUtils} from 'three'
import {axis,plan,Frame} from './model.js'
import {rangeFrame} from './offices.js'
import {walkerPath} from './patrols.js'
import {groundScatter} from './ground-scatter.js'

// The shingle and tall grass already follow the water and walls. Reserve this
// smaller grade of grit for the tread, the cropped margins and the open court.
export function ogmoreScatter(scene,tex){
 const land=scene.children.find(o=>o.material?.map===tex['leafy_grass-Diffuse'])
 const [deck,span]=axis(plan.bridge),[hall]=axis(plan.hall)
 const clear=[axis(plan.keep),axis(plan.cellar),axis(plan.gate),[hall.sub(-6.7,-8.75),1.2,1.3],
  [rangeFrame(),14.9,8.4],[new Frame(9.3,9.31,-.89),2.9,2.5],
  [new Frame(3.11,13.08,.3),6.55,2.7],[hall.sub(-5.52,-5.54),4.6,4]]
 function cover(x,y,z){
  if(z<5.1)return 0
  if(y< -17){
   const a=x-deck.x,b=y-deck.y
   if(a*deck.c+b*deck.s> -span*.5-.24&&Math.abs(b*deck.c-a*deck.s)<2)return 0
   // Follow the turn and axle gauge in ground-finish.js. Tiny chips bed
   // into the ruts while larger fragments sit on their shoulders.
   const k=MathUtils.smoothstep(-y,37,47)
   const curve=k*((.44+2.6*MathUtils.smoothstep(-y,55,97))*Math.sin(.122*y-.36)-.21)+.103*Math.sin(.48*y)
   const d=Math.abs((x+30)*(.8575-.1361*k)-(y+43.5)*(.5145+.178*k)+curve)
   if(d>3.4||Math.abs(y+43.5)<1.4&&d>1.6)return 0
   const near=.22+.78*MathUtils.smoothstep(y,-56,-42)
   const fringe=.17*Math.sin(y*1.7-x)+.13*Math.sin(4.65*x+y*.6)
   if(d>1.62+fringe)return -near*MathUtils.smoothstep(3.4-d,0,1)
   if(d<.28+.58*fringe)return -.93*near
   return near*(Math.abs(d-.792)<.17?.25:d>1?1:.67)
  }
  if(x< -3.6||x>15.7||y< -5.5||y>17.7)return 0
  for(const [f,w,d] of clear){
   const a=x-f.x,b=y-f.y
   if(Math.abs(a*f.c+b*f.s)<w*.5+.34&&Math.abs(b*f.c-a*f.s)<d*.5+.34)return 0
  }
  // Keep the walking route clear to the width of a stride.
  const {frame,end}=walkerPath
  if(y>frame.y-.5&&y<end.y+.5&&Math.abs(x-frame.x-(y-frame.y)*(end.x-frame.x)/(end.y-frame.y))<.5)return 0
  // Leave the fighters' feet, the lodging threshold and the stores clear.
  if(Math.hypot(x-7.4,y-2.65)<2.13||x>10.4&&y>5||x>7&&y>14)return 0
  const lane=Math.abs(x-4.2-.5*Math.cos(.52*y))
  if(y< -2&&x>6||x>12&&y<4)return -.7
  // Loose stone is swept to either side of the walking route and collects
  // on the approach to the cart. Leave a worn channel down the centre.
  if(x>4.4&&x<9&&y>3.45&&y<11.7)return .96
  return lane<.68?.43:.74
 }
 return groundScatter(scene,land.geometry,{cover,bounds:[-59,-72,16,18],seed:2817,density:35,
  grain:tex['rock_pitted_mossy-Diffuse']})
}
