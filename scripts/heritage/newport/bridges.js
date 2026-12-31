// Newport's modern crossings. All lengths in the model frame, metres.
// Positions and levels are illustrative. See sites/newport/README.md.
import {bridgeStart,bridgeEnd} from './roads.mjs'

export function bridges(kit) {
  townBridge(frame(kit,bridgeStart,bridgeEnd))
  railway(frame(kit,[-128,96.96],[221,-14.72]))
}

// Work along each bridge from the town bank. Positive offsets face upstream.
function frame(kit,[x,y],[endX,endY]) {
  const angle=Math.atan2(endY-y,endX-x)
  const c=Math.cos(angle),s=Math.sin(angle)
  const point=([u,v,z])=>[x+c*u-s*v,y+s*u+c*v,z]
  return {
    lite:kit.lite,
    length:Math.hypot(endX-x,endY-y),
    box:(u,v,z,l,w,h,colour,yaw=angle)=>kit.box(...point([u,v,z]),l,w,h,colour,yaw),
    beam:(a,b,w,h,colour)=>kit.beam(point(a),point(b),w,h,colour),
    post:(u,v,z,r,h,colour,n=10,top=r)=>kit.cylinder(...point([u,v,z]),r,h,colour,kit.lite?n-2:n,top),
    face:(a,b,c,d,colour)=>kit.quad(point(a),point(b),point(c),point(d),colour)
  }
}

const sides=[-1,1]
const stone='#837d72', granite='#b9b1a1', shade='#5b574f', wet='#4a493b'
const steel='#64869a', flange='#92abb7', iron='#472f30', bronze='#40544e'

// Cadw 23139, Exterior. The lamps are simplified from the photograph
// of a tripod standard reproduced in Newport Past, "Reconstruction".
function lanterns({post,beam},x,y) {
  const metal='#293935'
  post(x,y,3.58,.47,.28,bronze,8,.35)
  for(let j=0;j<3;j++) {
    const a=j*2*Math.PI/3,c=Math.cos(a),s=Math.sin(a)
    beam([x+.29*c,y+.29*s,3.82],[x+.1*c,y+.1*s,6.17],.092,.092,bronze)
    const u=x+.51*c,v=y+.51*s
    beam([x,y,6.12],[u,v,6.64],.11,.11,metal)
    post(u,v,6.59,.22,.14,bronze,8,.14)
    post(u,v,6.73,.14,.55,'#e4e2ce',8,.235)
    post(u,v,7.28,.265,.19,metal,8,.055)
  }
  post(x,y,6.01,.22,.32,bronze,8,.27)
  post(x,y,6.32,.13,.75,metal,8,.028)
}

// Each stone pier is itself pierced across the road width. Keep the
// curved soffit open between its two bases, including below the water.
function roadPier(bridge,x) {
  const {box,post,face}=bridge
  const radius=6.325,half=1.89
  const spring=-5.21
  const curve=t=>[radius*Math.sin(t),spring+radius*Math.cos(t)]
  for(let i=0;i<12;i++) {
    const [a,b]=curve(Math.PI*(i/12-.5)),[c,d]=curve(Math.PI*((i+1)/12-.5))
    const p=[x-half,a,b],q=[x+half,a,b],r=[x+half,c,d],s=[x-half,c,d]
    face(p,s,r,q,shade)
    face(p,[x-half,a,1.74],[x-half,c,1.74],s,stone)
    face(q,r,[x+half,c,1.74],[x+half,a,1.74],stone)
  }
  for(const side of sides) {
    const y=side*9.78
    box(x,(9.78+radius)*side/2,spring,half*2,9.78-radius,6.95,stone)
    // Rounded cutwater, wet courses, granite cap and lamp pedestal.
    post(x,y,spring,2.13,2.73,wet,16,2.01)
    if(bridge.lite)post(x,y,-2.48,2.01,3.44,stone,16,1.92)
    else {
      // Stagger the joints of the ashlar around the battered drum.
      const shades=['#7a756b','#90897b',stone,'#81796e','#898376']
      const block=(u,j)=>{
        const a=u*Math.PI/8, r=2.01-.018*j
        return [x+r*Math.cos(a),y+r*Math.sin(a),-2.48+j*3.44/5]
      }
      for(let j=0;j<5;j++)for(let u=0;u<16;u++) {
        const i=Math.floor((u+j%2)/2)+3*j
        face(block(u,j),block(u+1,j),block(u+1,j+1),block(u,j+1),shades[i%shades.length])
      }
    }
    post(x,y,.96,1.99,.26,granite,16)
    post(x,y,1.22,1.86,1.13,stone,16)
    post(x,y,2.35,1.91,.19,granite,16,1.72)
    post(x,y,2.54,1.51,.75,'#928a7c',16)
    post(x,y,3.29,1.58,.3,granite,16)
    lanterns(bridge,x,y+side*.52)
  }
}

// The five spans have seven steel ribs apiece. Parabolic profiles,
// the pier spacing and the proportions of the web are interpretations.
function span({box,beam,face,lite},start,end) {
  const arch=t=>[start+(end-start)*t,-2.35+13.2*t*(1-t)]
  const steps=lite?6:10
  for(let i=0;i<steps;i++) {
    const [x,z]=arch(i/steps),[u,w]=arch((i+1)/steps)
    for(let j=-3;j<=3;j++) {
      const y=j*2.59
      if(lite && Math.abs(j)===2)continue
      beam([x,y,z],[u,y,w],.31,.48,Math.abs(j)===3?flange:'#405566')
      if(Math.abs(j)===3) {
        const p=[x,y,z],q=[u,y,w],r=[u,y,1.62],s=[x,y,1.62]
        if(j<0)face(p,q,r,s,steel)
        else face(s,r,q,p,steel)
      }
    }
    if(i>0 && i!==steps/2)
      for(const y of [-7.78,7.78])box(x,y,z,.11,.19,1.62-z,steel)
  }
  for(const side of sides) {
    // Open iron parapets between the pier heads.
    const y=side*9.55, middle=(start+end)/2, length=end-start+1.1
    box(middle,y,2.23,length,.14,.19,iron)
    box(middle,y,3.28,length,.21,.15,iron)
    const count=Math.round(length/2.35)
    for(let i=0;i<count;i++) {
      const u=middle-length/2+i*length/count
      box(u,y,2.23,.15,.19,1.22,iron)
      const bars=lite?3:5
      for(let j=1;j<bars;j++)box(u+j*length/(bars*count),y,2.4,.062,.077,.9,iron)
    }
  }
}

function townBridge(bridge) {
  const {length,box,face}=bridge
  // Newport Past reproduces 356 ft 7½ in between the abutment faces.
  // The remaining length carries the approaches over the model banks.
  const west=16,east=west+108.7
  const piers=[west+19.3,west+41.9,east-41.9,east-19.3]
  for(const x of piers)roadPier(bridge,x)
  const stations=[west,...piers,east]
  for(let i=0;i<5;i++)span(bridge,stations[i]+(i?1.74:0),stations[i+1]-(i===4?0:1.74))
  for(const [a,b] of [[0,west],[east,length]]) {
    const x=(a+b)/2
    box(x,0,-5.4,b-a,19.59,6.86,stone)
    for(const side of sides) {
      box(x,side*9.48,2.23,b-a,.53,.9,stone)
      box(x,side*9.48,3.13,b-a,.64,.16,granite)
    }
  }
  box(length/2,0,1.42,length,19.6,.53,'#586777')
  box(length/2,0,1.95,length,14,.15,'#414447')
  for(const side of sides) {
    box(length/2,side*8.4,1.95,length,2.8,.28,'#aa9f8d')
    box(length/2,side*9.73,1.84,length,.28,.23,granite)
    box(length/2,side*7.09,2.03,length,.18,.23,'#cecabf')
    box(length/2,side*6.76,2.1,length,.105,.018,'#d1ad57')
    for(let x=2;x<length-3;x+=6) {
      const y=side*3.5
      face([x,y-.08,2.12],[x+2.1,y-.08,2.12],[x+2.1,y+.08,2.12],[x,y+.08,2.12],'#e1ded1')
    }
    box(length/2,side*.125,2.1,length,.11,.018,'#e1ded1')
  }
}

// Steel plate girders on masonry piers, four tracks and overhead
// electrification. Coflein 308394 and Jaggery, Geograph 6246051.
function railway(bridge) {
  const {length,box,post,beam,face,lite}=bridge
  const beamGrey='#52626c',galvanised='#96a0a0',edge='#788890',tie='#413e38'
  const station=x=>(x+128)*length/349
  const supports=[-128,-90,-54,-18,6,31,57,89,115,145,166,192,221]
  for(const [i,across] of supports.entries()) {
    const x=station(across)
    const end=i===0||i===supports.length-1
    const base=end?6.6:3.7
    if(across===-54) {
      // Skew crossing. Turn this pier to fit the A4042 central reserve.
      box(x,0,-4.5,1.05,20.45,9.44,stone,0)
      box(x,0,4.94,2.54,20.7,.46,granite,0)
      box(x,0,5.4,2.1,20.6,.38,beamGrey,0)
    } else {
      box(x,0,-5.41,base,18.8,10.47,shade)
      for(const side of sides) {
        post(x,side*9.35,-5.41,base*.54,2.89,wet,12)
        post(x,side*9.35,-2.52,base*.535,7.46,stone,12,base*.47)
        post(x,side*9.35,4.94,base*.53,.46,granite,12)
      }
      box(x,0,4.94,base*1.09,18.9,.46,granite)
      box(x,0,5.4,base*.85,19.8,.38,beamGrey)
    }
    if(i===0)continue
    const before=station(supports[i-1]),mid=(x+before)/2,size=x-before
    for(const side of sides) {
      const y=9.85*side
      box(mid,y,5.72,size-.08,.23,2.74,edge)
      for(const z of [5.64,8.42])box(mid,y,z,size-.03,.43,.16,beamGrey)
      const bays=Math.ceil(size/(lite?4.7:2.85))
      for(let j=0;j<bays;j++)box(before+j*size/bays,y,5.8,.096,.49,2.62,beamGrey)
    }
  }
  box(length/2,0,6.57,length,19.68,.68,beamGrey)
  for(const y of [-7.5,-3.75,0,3.75,7.5])box(length/2,y,5.74,length,.35,.85,beamGrey)
  const tracks=[-6.51,-2.17,2.17,6.51]
  function run(a,b,za,zb) {
    for(const y of tracks) {
      const line=(v,z,w,h,colour)=>beam([a,v,za+z],[b,v,zb+z],w,h,colour)
      line(y,.125,3.67,.25,'#7d7469')
      for(const side of sides)line(y+side*.7175,.325,.12,.15,'#b0aba2')
      line(y,5.79,.045,.05,tie)
      if(lite || za!==zb)continue
      for(let x=a+.3;x<b-.25;x+=1.1)
        face([x-.125,y-1.35,za+.27],[x+.125,y-1.35,za+.27],[x+.125,y+1.35,za+.27],[x-.125,y+1.35,za+.27],tie)
    }
  }
  function gantry(x,z) {
    for(const side of sides) {
      const y=side*9.22
      box(x,y,z,.33,.36,7.84,galvanised)
      beam([x,y,z+5.82],[x,y*.79,z+7.62],.15,.16,galvanised)
    }
    box(x,0,z+7.52,.33,19.41,.41,galvanised)
    for(const y of tracks) {
      box(x,y,z+5.81,.084,.084,1.75,beamGrey)
      if(!lite)box(x,y,z+6.85,.2,.2,.48,tie)
    }
  }
  run(0,length,7.25,7.25)
  for(let i=0;i<=8;i++)gantry(length*i/8,7.25)

  // Compress both approach embankments into the modelled district.
  for(const [a,b,za,zb] of [[station(-205),0,.04,7.25],[length,station(300),7.25,.04]]) {
    face([a,-9.9,za],[b,-9.9,zb],[b,9.9,zb],[a,9.9,za],'#696659')
    face([a,-19,-.15],[b,-19,-.15],[b,-9.9,zb],[a,-9.9,za],'#657247')
    face([a,9.9,za],[b,9.9,zb],[b,19,-.15],[a,19,-.15],'#5a653d')
    run(a,b,za,zb)
    gantry((a+b)/2,(za+zb)/2)
    if(za<zb)gantry(a,za)
    else gantry(b,zb)
  }
}
