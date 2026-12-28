const {sin,cos,PI}=Math
const iron=0x504841,bronze=0xb48c53,polished=0xada59a,haft=0xba8050

// Spare chisels held against the apron by a sheet of hide, punched
// through and sewn back on itself to form three dark channels.
function slip({rod,stock,top,lite,site},x){
  const h=top-.074,bottom=h-.174
  const hide=site==='skenfrith'?0x733f29:0x985833
  stock.face([x-.121,bottom,.414],[x+.121,bottom,.414],[x+.121,top-.012,.414],[x-.121,top-.012,.414],0x483026)
  const point=(u,v)=>[x+(u-.5)*.242,bottom+.173*v+.008*sin(3*PI*u),.417+.054* Math.abs(sin(3*PI*u))*(.44+.56*v)]
  stock.grid(lite?12:24,4,(u,v)=>{
    stock.vertex(point(u,v),hide,.5+.43*v+.12*sin(u*PI*6))
  })
  for(let i=0;i<4;i++){
    const u=x+(i/3-.5)*.242
    rod([u,top-.037,.381],[u,top-.037,.422],.016,0x5b4333,.012)
    if(!lite)for(let j=0;j<7;j++){
      const y=bottom+.017+.022*j
      rod([u,y,.418],[u,y+.011,.418],.002,0xcca47b)
    }
  }
  for(let i=0;i<3;i++){
    const u=x+.081*(i-1),z=.437,y=h+.077+i*.019
    rod([u,h-.09,z],[u,y,z],.008,iron,.011)
    rod([u,h-.016,z],[u,y,z],.017,haft,.019)
    rod([u,h-.016,z],[u,h+.001,z],.019,bronze,.018)
    rod([u,y-.022,z],[u,y-.012,z],.0195,0x563721)
  }
}

function lash({top,rod,cord,lite},x){
  const y=top-.049
  rod([x,y,.395],[x,y,.498],.016,0x623d22,.019)
  const loops=lite?3:5
  for(let i=0;i<loops;i++){
    const d=.419+.015*i
    cord(lite?10:19,t=>{
      const a=t*2*PI
      return [x+.081*sin(a)+.011*cos(a+i),y+.027-.161*(1-cos(a)),d+.009*sin(a*2)]
    },.0091,i%2?0xa67a46:0xc19760)
  }
  for(let i=0;i<3;i++){
    cord(lite?6:11,t=>[x+.075*cos(2*PI*t),y-.019-i*.012,.45+.061*sin(2*PI*t)],.0063,0x966537)
  }
}

function drawknife({top,rod,beam,pad}){
  const y=top+.016
  beam([-.161,y,.231],[.161,y,.231],.047,.012,1,iron)
  beam([-.15,y-.004,.256],[.15,y-.004,.256],.01,.005,1,polished)
  for(const s of [-1,1]){
    rod([s*.151,y,.227],[s*.186,y,.269],.011,iron)
    rod([s*.183,y,.264],[s*.211,y,.372],.018,haft,.021)
    rod([s*.181,y,.258],[s*.186,y,.272],.019,bronze,.019)
  }
  pad(0,.229,.243,.082,.69,top)
}

// The square cutting edge and tapered neck are forged in one piece.
function gouge({top,beam,rod,pad},x,z){
  const p=(a,y=.016)=>[x+a,top+y,z-.079*a]
  rod(p(0),p(.138),.02,0xb77e4e,.016)
  rod(p(.117),p(.144),.017,0x8c6547,.017)
  rod(p(.139),p(.202,.009),.01,iron,.008)
  beam(p(.193,.009),p(.295,.005),.026,.011,1,iron)
  beam(p(.29,.005),p(.304,.004),.029,.006,1,polished)
  pad(x+.117,z-.009,.224,.051,.51,top)
}

function chalk({turn,pad,top,beam,oval,lite,rand},x){
  const z=.29
  turn(x,top,z,[[0,.048],[.047,.056],[.055,.052],[.057,.047],[.044,.044,0x7d4130],[.043,.001,0xa3462b]],0xb06b42,lite?8:15)
  for(let i=0;i<4;i++){
    oval(x+rand(-.026,.026),top+.048,z+rand(-.022,.022),.011,.009,.015,0xb54826,lite?4:6)
  }
  pad(x,z,.095,.081,.68,top)
  beam([x-.077,top+.009,z-.01],[x-.155,top+.009,z+.033],.015,.016,1,0xd3c5a5)
}

export function tools(w){
  switch(w.site){
    case 'dolforwyn':lash(w,-.427);break
    case 'llanblethian':chalk(w,.326);break
    case 'grosmont':slip(w,-.483);chalk(w,.369);break
    case 'dolwyddelan':lash(w,.423);break
    case 'pennard':lash(w,.545);gouge(w,-.48,.249);break
    case 'skenfrith':slip(w,.409);gouge(w,.131,.252);break
    case 'criccieth':drawknife(w);break
  }
}
