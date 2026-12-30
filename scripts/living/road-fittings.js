// The observer sees the +X side. Furnish the same frame as the load,
// above the axles and clear of the hosts at the side rail. The older
// fittings, cargo, cabin and canopy remain in stud-tack and stud-loads.
const {sin,cos,PI}=Math
const gold=0xc59851,ivory=0xe0c58f,oak=0x986034,iron=0x484744,leather=0x683b26

export function roadFittings(m,frame,site,cloth){
  const {lite}=m
  const line=(dye,path,r,h=r,nap=.13,n=lite?4:6,normal=[1,0,0])=>m.cord(frame,dye,path,r,h,nap,n,normal)
  const slat=(dye,a,b,w,h,nap=.15)=>m.plank(frame,dye,a,b,w,h,nap)
  const bead=(dye,x,y,z,w,h,d,nap=-1.3,n=lite?4:6)=>m.oval(frame,dye,x,y,z,w,h,d,nap,0,n)
  if(site==='coity'){
    const neck=[[.431,1.508,-2.002],[.514,1.524,-1.976],[.584,1.474,-1.958],
      [.642,1.418,-1.946],[.682,1.362,-1.959],[.693,1.234,-1.974]]
    line(0xb18a3c,neck,.015,.015,.17)
    // Pale straw twists over the darker stem at the basket edge.
    if(!lite)for(let k=0;k<2;k++)line(k?ivory:0xd3a050,neck.map(([x,y,z],i)=>
      [x+.012*sin(PI*k+2*i),y+.009*cos(PI*k+2*i),z+.014*cos(PI*k+2*i)]),.007)
    for(let i=-1;i<=1;i++){
      line(i===0?ivory:0xac7531,[[.693,1.239,-1.974],[.721,1.19,-1.974+.027*i],
        [.707,1.126+.024*i,-1.951+.046*i,.18]],.009,.006,.14,4)
    }
    if(!lite)bead(0xbf762d,.49,1.49,-2.008,.035,.046,.041,.22,8)
  }else if(site==='flint'){
    // Wound straw under the green pitcher and the lifted end of the
    // binding. The second pot and its own handle are behind it.
    const ring=(j,n)=>Array.from({length:n+1},(_,i)=>{
      const a=i*2*PI/n
      return [.235+(.18+j*.009)*sin(a),1.39+.026*j+.004*sin(6*a),-2.024+(.18+j*.009)*cos(a)]
    })
    for(let j=0;j<(lite?1:3);j++)line(j===1?0xc49c63:ivory,ring(j,lite?12:14),.015,.013,.19,4,[0,1,0])
    line(0xbf8b48,[[.421,1.389,-1.981],[.479,1.416,-1.904],[.552,1.409,-1.882],
      [.667,1.397,-1.867],[.686,1.342,-1.842],[.704,1.249,-1.882,.6]],.014,.006,.32,4,[0,0,1])
    if(!lite)for(let i=-1;i<=1;i++){
      const z=-1.878+.023*i
      line(ivory,[[.702,1.267,-1.873],[.704,1.231,z],[.696,1.182,z+.007*i,.29]],.006)
    }
  }else if(site==='kenfig'){
    // Folded carrying sling and the free end over the unloaded bay.
    line(0xb99764,[[.473,1.254,-1.877],[.517,1.37,-1.876],[.573,1.404,-1.869],
      [.644,1.4,-1.873],[.67,1.354,-1.884],[.689,1.144,-1.891],[.675,1.014,-1.92]],
      .092,.018,.17,lite?5:10,[0,0,1])
    for(const s of [-1,1]){
      const z=-1.891+.069*s
      slat(0x694832,[.691,1.035,z-.026],[.696,1.17,z],.007,.012)
    }
    if(!lite)for(let i=0;i<5;i++){
      const z=-1.92+.035*(i-2)
      line(0xcaaa73,[[.674,1.024,z],[.683,.993,z+.005],[.673,.962+.009*sin(i*3),z+.011,.29]],.006)
    }
  }else if(site==='ogmore'){
    // Spare grey roll with its own pair of short buckled straps, on
    // the cloth bay behind the main lashing.
    const z=-3.476
    line(0x736e64,[[.614,1.396,z-.19,0],[.614,1.415,z-.17],[.614,1.414,z+.165],
      [.614,1.395,z+.18,0]],.046,.048,.23,lite?7:12)
    for(const s of [-1,1]){
      const at=z+.101*s
      line(leather,[[.539,1.333,at],[.557,1.435,at],[.608,1.478,at],[.661,1.445,at],
        [.677,1.367,at],[.672,1.276,at]],.019,.008,.25,4,[0,0,1])
      slat(gold,[.682,1.317,at-.024],[.682,1.317,at+.024],.015,.028,-1.3)
      if(!lite)slat(leather,[.69,1.317,at-.013],[.69,1.317,at+.013],.006,.012)
    }
  }else if(site==='rhuddlan'){
    // A rubbed test piece showing the two corresponding empty holes.
    slat(oak,[.664,1.189,-2.071],[.664,1.189,-1.718],.066,.14)
    slat(0x85502b,[.696,1.192,-1.99],[.696,1.192,-1.858],.004,.042)
    for(const z of [-1.99,-1.858]){
      bead(0x432d20,.699,1.19,z,.003,.017,.019,.14)
      bead(iron,.697,1.15,z+.097,.007,.011,.012)
    }
  }else if(site==='skenfrith'){
    // Two weights in a rack. A dark cup between them awaits the third.
    slat(oak,[.666,1.166,-2.026],[.666,1.166,-1.678],.134,.088)
    for(const z of [-1.96,-1.849,-1.738]){
      bead(0x442c20,.68,1.209,z,.042,.005,.046,.12)
      if(z===-1.849)continue
      line(iron,[[.68,1.194,z],[.68,1.234,z],[.68,1.282,z,.64],[.68,1.29,z,0]],
        .041,.041,-1.3,lite?5:8)
      if(!lite)line(gold,[[.68,1.234,z],[.68,1.243,z]],.042,.042,-1.3,8)
    }
    slat(0x6a4028,[.733,1.212,-2.026],[.733,1.212,-1.678],.017,.043)
  }else if(site==='tenby'){
    // The spare wedge is stowed on the bed, clear of the iron tyre.
    const z=-3.483
    slat(oak,[.661,1.133,z-.179],[.661,1.133,z+.167],.079,.034)
    slat(0xb27637,[.663,1.186,z-.12],[.663,1.151,z+.093],.073,.058)
    slat(0x72401c,[.664,1.227,z-.137],[.664,1.153,z+.141],.082,.023)
    for(const d of [-.085,.058])line(leather,[[.639,1.328,z+d],[.714,1.229,z+d],
      [.723,1.126,z+d],[.633,1.056,z+d]],.016,.011,.17,4,[0,0,1])
  }else if(site==='chepstow'){
    // A framed lattice on the near board.
    const z=-1.919
    for(const y of [.917,1.198])slat(0x3d4961,[.649,y,z-.257],[.649,y,z+.257],.038,.034)
    for(const k of [-1,1])for(const j of [-1,0,1]){
      const a=z+.167*j
      slat(k<0?gold:ivory,[.654+.006*k,.914,a-.087*k],[.654+.006*k,1.201,a+.087*k],.013,.014)
    }
  }else if(site==='denbigh'){
    // Two-colour inlay below the opening. Repeat the escort's checks.
    const start=-2.197
    for(let i=0;i<10;i++){
      const z=start+.054*i
      slat(i%2?0x6f3142:ivory,[.642,1.244,z],[.642,1.244,z+.054],.021,.041)
    }
  }else if(site==='kidwelly'){
    // A blue knot beside the foremost canopy bow, away from the waving hand.
    const blue=0x325b95,z=-1.514
    bead(blue,.691,1.631,z,.039,.047,.043,.33,lite?6:8)
    for(const s of [-1,1]){
      line(blue,[[.691,1.631,z],[.703,1.671,z+.064*s],[.702,1.627,z+.089*s],[.692,1.61,z]],
        .014,.021,.37,lite?4:6)
      line(s>0?blue:0x39538d,[[.699,1.613,z],[.712,1.521,z+s*.031],
        [.69,1.414+.023*s,z+s*.064,.71]],.023,.007,.25,4,[0,0,1])
    }
  }else if(site==='laugharne'){
    for(let i=0;i<4;i++){
      const y=1.217+.013*i
      line(i%2?0x7a4b2e:0x946238,[[.664,y,-1.65],[.68,y,-1.824],
        [.675,y+.012*i,-2.032+.013*sin(i)]],.009,.009,.14,4)
    }
    for(const z of [-1.727,-1.926])line(ivory,[[.64,1.284,z],[.702,1.281,z],[.699,1.196,z],[.628,1.193,z]],.01,.01,.21,4)
  }else if(site==='raglan'){
    // A gold diaper border over the dark rail, following the woven sample.
    slat(0x66303b,[.639,1.241,-3.596],[.639,1.241,-3.022],.031,.102)
    const x=.658
    for(let i=0;i<4;i++){
      const z=-3.516+.14*i
      line(gold,[[x,1.249,z-.066],[x,1.285,z],[x,1.249,z+.066],
        [x,1.213,z],[x,1.249,z-.066]],.006,.009,-1.3,lite?4:6)
      if(!lite)bead(cloth,x,1.249,z,.009,.012,.012,.18)
    }
  }
}
