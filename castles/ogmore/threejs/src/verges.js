import {plan,span,axis} from './model.js'

// Illustrative vegetation and scree. Derive runs from the actual wall axes.
// A separate stream keeps the original riverbank, trees and meadow stable.
export function verges(height,track){
 let seed=93251
 const pick=(lo,hi)=>lo+(hi-lo)*((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const tufts=[],stones=[]
 const [deck]=axis(plan.bridge)
 function clear(x,y){
  // Keep both access decks, the turning pit and the approaches clear.
  const u=x-deck.x,v=y-deck.y
  return Math.abs(u*deck.c+v*deck.s)>8.9 || Math.abs(v*deck.c-u*deck.s)>2.34
 }
 function run(a,b,side,offset,width,density){
  const [frame,length]=span(a,b)
  for(let i=0;i<length*density;i++){
   const u=pick(-.5,.5)*length,v=side*(offset+width*pick(0,1)**1.7)
   const plume=frame.sub(u,v)
   const tall=pick(.7,1.68),spread=pick(.16,.78)
   const rock=pick(0,1)<.30
   for(let j=0;j<6;j++){
    const p=plume.sub(pick(-1,1)*spread,pick(-.66,.66)*spread)
    const {x,y}=p,z=height(x,y)
    if(z<4.6||!clear(x,y))continue
    if(rock&&j<3)stones.push([x,y,z,.033+pick(0,1)**2*(width>2?.195:.09)])
    else tufts.push([x,y,tall*pick(.74,1.2)])
   }
  }
 }
 const {ward,keep,hall,cellar}=plan
 run(ward[8],ward[9],1,.46,8.4,12)
 run(ward[7],ward[8],1,.52,7.2,3)
 run(keep[3],keep[0],-1,.5,6.1,8)
 run(keep[0],keep[1],-1,.55,6.2,5)
 // The shelter of the wing walls carries taller grass across the slopes.
 run(ward[8],[1,-29],-1,.81,1.72,4)
 run(keep[3],[-26.5,.375],1,.78,1.51,3)
 // Interrupted growth at the edges of the working court. Avoid the steps,
 // the entrance to the cellar and the footprint of the removable rooms.
 run(ward[6],ward[7],-1,.83,.91,2)
 run(hall[0],[-4.8,22.03],-1,1.13,.67,3)
 run([11.25,25.43],hall[1],-1,1.16,.61,3)
 run(cellar[3],cellar[2],1,.32,.89,2)
 run(keep[2],[-3.76,8.74],1,.47,.86,2)
 run(ward[9],ward[10],1,.76,7.9,10)
 run(ward[0],ward[1],1,.82,4.2,3)
 // Append ungrazed patches outside the paling and at the house eaves.
 // The two long elevations have central steps. Keep the treads, both
 // gate approaches and the graded ends by the wing walls clear.
 function fringe(a,b,house){
  const [frame,length]=span(a,b)
  const margin=house?.2:1.1
  for(let j=0;j<length*(house?4:2);j++){
   const u=pick(-.5,.5)*(length-2*margin)
   const d=(house?.65:.8)+pick(0,1)**2*1.87
   const scale=pick(.91,1.69),reach=pick(.22,.65)
   for(let k=0;k<8;k++){
    const along=u+reach*pick(-1,1)
    if(house&&Math.abs(along)<1.84)continue
    const {x,y}=frame.sub(along,-d+pick(-.19,.19))
    if(height(x,y)<4.6||track(x,y)>.02)continue
    tufts.push([x,y,scale*pick(.6,1.13)])
   }
  }
 }
 const {precursor,outer}=plan
 // Leave the gables open. The grass stays when the conjectural house
 // layer is off, so avoid outlining a rectangular foundation in the turf.
 for(let i=0;i<4;i+=2)fringe(precursor[i],precursor[i+1],true)
 for(let i=1;i<outer.length-2;i++)if(i!==5)fringe(outer[i],outer[i+1],false)
 return {tufts,stones}
}
