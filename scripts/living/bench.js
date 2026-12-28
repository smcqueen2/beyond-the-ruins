import {workshop} from './trade-workshop.js'
import {contacts} from './ground-shadows.js'
import {guilds} from './guilds.mjs'
import {tools} from './bench-tools.js'
import {masonry} from './bench-masonry.js'
import {carpentry} from './bench-carpentry.js'

const tops={dolforwyn:.775,llanblethian:.679,grosmont:.673,dolwyddelan:.712,
  pennard:.742,skenfrith:.727,criccieth:.775}
const iron=0x4b4741,brass=0xba9356

// Keep heavy work low on paired trestles. The working side is -Z.
// The long beams run through the legs and are fixed by removable keys.
function trestles({beam,rod,top,pad,ground,lite,stone}){
  const thick=stone?.089:.067
  const rail=top-thick-.038,span=stone?.527:.559
  const skirt=stone?.107:.084
  for(let i=0;i<4;i++){
    const z=-.146+i*.158,y=top-thick/2
    beam([-.791,y,z],[.791,y,z],.156,thick,i===3?.87:.98)
  }
  for(const s of [-1,1]){
    const x=span*s
    beam([x,rail,-.208],[x,rail,.412],.11,.076,.74)
    for(const z of [-.126,.318]){
      const low=x+.055*s
      const foot=ground(low,z)
      beam([low,foot-.01,z],[x,rail,z],skirt,skirt,.8)
      pad(low,z,.148,.119,.84)
      if(!lite){
        // Oak pegs through the cap and the corresponding shoulder.
        rod([x,top-.021,z],[x,top+.002,z],.011,0x8f6642)
        rod([x,rail-.119,z+.034],[x,rail-.119,z+skirt*.53],.013,0xc59861)
      }
    }
    beam([x+s*.045,.166,-.193],[x+s*.045,.166,.382],.113,.092,.66)
    beam([x,.198,.295],[s*.277,rail-.012,.295],.066,.078,.71)
    beam([x+s*.138,.101,.267],[x+s*.12,.236,.267],.047,.026,1.05)
    if(!lite){
      const q=x+s*.043
      rod([q,.165,.364],[q,.165,.387],.017,iron,.014)
    }
  }
  beam([-.739,.163,.267],[.739,.163,.267],.091,.077,.78)
  beam([-.718,rail-.04,.308],[.718,rail-.04,.308],.072,.085,.62)
  if(stone){
    for(const z of [-.044,.099,.242])beam([-.578,.228,z],[.578,.228,z],.141,.043,.66)
  }
  pad(0,.128,.94,.368,.48)
}

// A measuring square, its two arms lapped and pinned. Scribed dividers
// rest on the boards beside the work. No part enters the mallet path.
function gauges({site,top,rod,beam,pad,lite,stone}){
  const y=top
  if(stone||site==='skenfrith'){
    const s=site==='dolwyddelan'?-1:1
    const point=(x,z,h=.011)=>[s*x,y+h,z]
    const x=.706,z=.308
    beam(point(x,-.136),point(x,.333),.048,.023,.94)
    beam(point(.482,z),point(x-.022,z),.049,.022,1.09)
    rod(point(x,z,.019),point(x,z,.025),.016,brass,.016,lite?6:12)
    if(!lite)for(let i=0;i<15;i++){
      const t=-.105+i*.024
      beam(point(x-.022,t,.023),point(x-(i%5===0?-.004:.009),t,.023),.002,.001,1,0x483325)
    }
    pad(s*x,.091,.065,.273,.52,y)
  }
  if(stone){
    const x=site==='dolwyddelan'?.603:-.603
    const rear=-.12,z=.183
    for(const u of [-1,1]){
      rod([x,y+.017,rear],[x+u*.061,y+.011,z],.014,iron,.006)
      rod([x+u*.061,y+.011,z],[x+u*.067,y+.003,z+.025],.005,0x8e8777,.001)
    }
    rod([x,y,rear],[x,y+.034,rear],.023,iron)
    rod([x,y+.028,rear],[x,y+.037,rear],.013,brass)
    pad(x,.018,.09,.223,.58,y)
  }else{
    // Spare tapered pegs and their darkened end grain.
    const x=site==='pennard'?.46:site==='criccieth'?-.467:-.612
    const rear=.241,z=.363
    for(let j=0;j<3;j++){
      const u=x+.039*j
      rod([u,y+.014,rear],[u-.026+j*.013,y+.012,z],.016,0xd7a364,.011)
    }
    pad(x+.03,.298,.131,.099,.47,y)
  }
}

function litter(w){
  const {lite,stone,stock,ground,rand,top,tint}=w
  const count=lite?23:61
  for(let i=0;i<count;i++){
    const onTop=i%3===0
    const x=rand(-.64,.64),z=onTop?rand(.224,.37):rand(.431,.78)
    if(w.site==='criccieth'&&!onTop&&Math.hypot(x-.277,z-.565)<.16)continue
    if(w.site==='skenfrith'&&onTop&&Math.abs(x+.067)<.124)continue
    const y=onTop?top:ground(x,z)+.003
    const r=rand(.004,.018)*(onTop?.73:1.28)
    const a=rand(0,6.28),s=Math.sin(a),c=Math.cos(a)
    const point=(u,h,v)=>[x+r*(c*u+s*v),y+r*h,z+r*(c*v-s*u)]
    const t=rand(.67,1.12)
    if(stone||i%2){
      const p=point(-1.15,0,-.28),q=point(.22,0,.78),edge=point(1,0,-.45),d=point(.21,.61,-.01)
      const start=stock.positions.length/3
      for(const [j,v] of [p,q,edge,d].entries())stock.vertex(v,tint,t*(j===3?1.33:.67))
      for(let j=0;j<3;j++)stock.indices.push(start+j,start+(j+1)%3,start+3)
    }else{
      // Thin, uneven ribbons curl back on themselves in the cuttings.
      stock.grid(lite?4:9,1,(u,v)=>{
        const a=u*6.6-.7
        stock.vertex(point(.6*Math.sin(a)+u,.57-.56*Math.cos(a),v-.5+u*.48),tint,t)
      })
    }
  }
}

export function bench(T,{site,seed=1,tex,lite=false,ground=()=>0}){
  const w=workshop(T,'bench',seed,lite,tex)
  const pads=[]
  function pad(x,z,width,depth,opacity,level){
    const floor=level===undefined
    const rise=(dx,dz)=>floor?(ground(x+dx,z+dz)-ground(x-dx,z-dz))*.5:0
    pads.push([x,level??ground(x,z),z,width,depth,1,0,rise(width,0)/width,rise(0,depth)/depth,opacity])
  }
  const stone=guilds[site].role==='mason'
  Object.assign(w,{site,top:tops[site],ground,plank:!!tex?.['medieval_wood-Diffuse'],stone,pad,tint:guilds[site].chip})
  trestles(w)
  // Separate weathered support timber from the newly worked surfaces.
  const tone={pennard:[.63,.67,.68],skenfrith:[.69,.65,.62],criccieth:[.66,.69,.71],
    llanblethian:[.79,.78,.69],grosmont:[.88,.73,.59]}[site]||[.89,.86,.83]
  const colour=w.oak.colour
  for(let i=0;i<colour.length;i++)colour[i]*=tone[i%3]
  if(stone)masonry(w)
  else{
    const base=colour.length
    carpentry(w)
    for(let i=base;i<colour.length;i+=3){
      colour[i]*=1.39
      colour[i+1]*=1.21
      colour[i+2]*=.92
    }
  }
  gauges(w)
  tools(w)
  litter(w)
  const root=w.finish()
  root.name='Work bench'
  const shadow=contacts(T,root,pads.length,'Trestle and tool contacts')
  shadow.begin()
  for(const p of pads)shadow.add(...p)
  shadow.end()
  return {root}
}
