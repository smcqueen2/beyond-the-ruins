import {tau,sides} from './trade-workshop.js'

const {sin,cos}=Math
const iron=0x45413d,strap=0x393431,leather=0x673f26

function staves({oak,lite,rand},x,z,r,h,base,y=0){
  const n=lite?10:17
  for(let i=0;i<n;i++){
    const angle=t=>tau*(i+t*.98)/n
    const k=rand(.46,.92)
    const a=rand(.618,.65),u=.05+.1*Math.floor(rand(0,10))
    oak.grid(lite?1:3,2,(t,v)=>{
      const d=r*(base+v*(1-base))
      oak.vertex([x+cos(angle(t))*d,y+h*v-.041*(1-v),z+sin(angle(t))*d],
        oak.options.map?0xf2d3aa:0x896842,k*(v?.93:.55),u+.048*(t-.5),a+v*.139)
    })
  }
}

export function bucket(w,x,z,r,h,y=0){
  const {turn,hoop,cord}=w
  const small=r<.16,n=small&&w.lite?8:17
  staves(w,x,z,r,h,.815,y)
  turn(x,y,z,[[-.063,.721*r],[h*.24,.79*r],[h,r*.995],[h,.88*r],[h*.86,.84*r,0x4e6e70],
    [h*.86,.51*r,0x516868],[h*.86,0,0x35464b]],0x876442,n)
  for(const t of [.22,.83])hoop(x,y+h*t,z,r*(.811+.201*t),r*(.811+.201*t),small?.011:.019,strap,n)
  cord(small&&w.lite?6:12,t=>[x+r*cos(t*Math.PI),y+h*(.748+.12*sin(t*Math.PI)),z+r*sin(t*Math.PI)],small?.007:.012,iron)
}

export function stable(w){
  const {beam,cord,rod,oval,stock,rand,lite,ground,indoors}=w
  // At Dinefwr the shutter boxes start above a low panel. Extend the
  // lower boards to the rear, keeping the upper rails between jambs.
  const front=indoors?1.39:1.536
  // Clear lane for the horse, including the lowered muzzle. Split rails
  // stop short of the front to leave a way into the stall.
  for(const s of sides){
    const x=1.159*s
    for(const z of [indoors?-.863:-1.594,0,front]){
      beam([x,-.118,z],[x,rand(1.245,1.308),z],.123,.124)
      for(const h of [.51,1.046])rod([x-.084,h,z],[x+.084,h,z],.022,iron)
    }
    for(const h of [.51,1.046]){
      const rear=indoors&&h>.61?-.917:-1.69
      beam([x,-.114+h,rear],[x,h-.114,front+.06],.087,.09)
      beam([x,h-.114,front+.062],[x,h+.058,front+.062],.089,.066)
      beam([x,h,rear-.004],[x,h,front+.075],.084,.113)
    }
    for(let j=0;j<6;j++){
      const z=-1.461+j*.262
      beam([x,-.04,z],[x,indoors&&j<3?.68:.927,z],.048,.247,.8)
    }
  }
  for(let j=0;j<(indoors?4:7);j++){
    const y=.093+j*.167
    beam([-1.156,y,-1.596],[1.156,y,-1.596],.086,.158)
  }
  // The crib is along the left rail. Each angled spindle retains loose hay.
  for(let j=0;j<9;j++){
    const z=.372+j*.129
    rod([-1.065,.453,z],[-.673,.976,z],.029,0x976d43,.027)
  }
  beam([-.667,.964,.345],[-.667,.964,1.46],.073,.082)
  beam([-1.067,.45,.345],[-1.067,.45,1.46],.083,.101)
  for(const z of [.373,1.403])beam([-1.129,.972,z],[-.66,.972,z],.091,.085)
  oval(-.899,.89,.871,.206,.228,.524,0xbd9149,12)
  for(let i=0;i<(lite?50:215);i++){
    const x=rand(-1.051,-.756),z=rand(.445,1.324),h=rand(.972,1.223)
    const a=rand(-.194,.118),b=rand(-.244,indoors?.136:.221)
    const straw=rand()<.45?0xe2bf76:0xb88a46
    stock.face([-.908,.712,z], [x+.011,h,z], [x+a,h-.086,z+b], [x,h-.006,z],straw,rand(.78,1.13))
    if(!lite)stock.face([x,h-.005,z],[x+.013,h,z],[x+a,h-.086,z+b],[x+a-.006,h-.088,z+b],straw,.87)
  }
  // A few handfuls caught beside the posts break up the edge of the litter.
  for(let i=0;i<(lite?67:330);i++){
    const x=rand(-1.041,1.045),z=rand(-1.369,1.36),y=rand(.006,.026)
    const dx=rand(-.14,.14),dz=rand(.034,.221)
    const a=y+ground(x,z),b=y+ground(x+dx,z+dz)
    stock.face([x,a,z],[x+.019,a,z],[x+dx+.011,b+.017,z+dz],[x+dx,b,z+dz],
      i%2?0xc69747:0xd7b978,rand(.63,.94))
  }
  const x=1.074
  for(let i=0;i<4;i++){
    cord(lite?9:23,t=>[x-.013*i+.017*sin(t*tau),.842+.27*cos(t*tau),.031+.138*sin(t*tau)],
      .011,i===3?0xaa7843:0x8d5c35)
  }
  bucket(w,.79,.931,.24,.438)
}

function anvil(w){
  const {turn,beam,rod,hoop,fire}=w
  const z=.32
  staves(w,0,z,.227,.54,1.124)
  turn(0,0,z,[[-.11,.235],[.056,.218],[.347,.213],[.523,.22],
    [.541,.207,0xb28851],[.544,0,0x7a4b29]],0x67482f,18)
  for(const y of [.134,.476])hoop(0,y,z,.255-.052*y,.255-.052*y,.019,strap,18)
  beam([-.183,.564,z],[.179,.564,z],.248,.05,1,iron)
  beam([-.16,.616,z],[.152,.616,z],.211,.06,1,iron)
  for(const s of sides){
    for(const d of sides){
      rod([s*.141,.548,z+d*.087],[s*.141,.601,z+d*.087],.014,strap)
    }
    beam([s*.081,.628,z],[s*.041,.77,z],.168,.077,1,iron)
  }
  beam([-.069,.635,z],[.069,.635,z],.16,.105,1,iron)
  beam([-.178,.76,z],[.159,.76,z],.177,.074,1,iron)
  beam([-.25,.808,z],[.179,.808,z],.183,.064,1,0x635f5a)
  rod([.16,.785,z],[.281,.792,z],.063,iron,.051,12)
  rod([.281,.792,z],[.418,.808,z],.051,iron,.006,12)
  // Cool scale along the ends of the bar, hot yellow where the
  // hammer lands. Keep the top 21 mm above the face for the strike.
  const palette=[0x301f1c,0x691f0e,0xc73006,0xff5d09,0xff8b15,0xffac39,0xffc85a]
  const n=w.lite?6:9,segments=w.lite?12:32
  fire.grid(n,segments,(u,v,j,i)=>{
    const t=v*2-1,a=tau*u,cap=i===0||i===segments
    const r=cap?0:.0103+.0007*cos(5*a+t*34)
    const hot=Math.min(1,Math.max(0,1-Math.abs(t+.033)*1.19))
    const tint=palette[Math.round(hot*6)]
    const fleck=.83+.19*cos(8*a+2.74*i)+.11*sin(4*a-7*i)
    fire.vertex([.173*t,.85+r*sin(a),z+r*cos(a)],tint,fleck*(.79+2.67*hot))
  },true)
}

function furnace({rand,rod,beam,oval,fire,lite}){
  const x=-.752,z=.049
  oval(x,.328,z,.345,.532,.345,0x4e473d)
  for(let i=0;i<5;i++){
    const h=.073+i*.159
    for(let j=0;j<10;j++){
      const stone=rand(.84,1.1)
      const a=tau*(j+i*.491)/10
      const pt=t=>[x+.292*cos(a+t),h,z+.292*sin(a+t)]
      beam(pt(-.348),pt(.348),.161,.153,stone*(1-.09*i),j%2?0x7e7161:0x8c7f70)
    }
  }
  // Light comes through the cracks between the clinker. Fracture
  // every piece separately, with a dark crust over the burning edges.
  oval(x,.754,z,.292,.084,.277,0x611808)
  oval(x,.816,z,.222,.046,.211,0xf44306,10,1.46,fire)
  const count=lite?43:152
  for(let i=0;i<count;i++){
    const a=i*2.39996,r=.248*Math.sqrt((i+.35)/count)
    const u=x+r*cos(a),v=z+r*sin(a)
    const b=rand(.022,.049)*(lite?1.43:1)
    const top=.874-r*.23+rand(-.011,.017)
    const centre=Math.max(0,1-r*4)
    const ember=rand(.36,1.43)*(.34+centre*1.2)
    const crust=i%4===0?0x403532:0x211c1b
    const tint=i%3?0xfe4a05:0xff9409
    const width=rand(.86,1.37),skew=rand(-.31,.31)
    fire.grid(lite?4:6,3,(s,t,j,k)=>{
      const yaw=a+s*tau,rad=b*(k===3?.13:k===0?.68:1)*rand(.74,1.2)
      const h=b*(t-.46)*1.44
      const pt=[u+rad*cos(yaw)*width+h*skew,top+h*rand(.73,1.17),v+rad*sin(yaw)]
      const burning=k===1&&i%5||k===2&&j===i%5
      fire.vertex(pt,burning?tint:crust,burning?ember*rand(.81,2.47):rand(.52,1.28))
    },true)
  }
  // A leather bellows joined to the back of the hearth.
  rod([x,.79,-.062],[x,.88,-.643],.036,iron,.062)
  rod([x,.82,-.27],[x,.9,-.701],.062,leather,.195,12)
  for(const s of sides){
    beam([x+s*.026,.852,-.33],[x+s*.143,.995,-.704],.093,.052)
    beam([x,.82+s*.069,-.295],[x,.91+s*.186,-.706],.17,.036)
    beam([x-.085,.91+s*.185,-.704],[x+.163,.91+s*.185,-.704],.05,.046)
  }
  beam([x,.808,-.631],[x,-.07,-.626],.14)
}

export function smith(w){
  const {rand,rod,beam,lite,fire,dynamic}=w
  anvil(w)
  furnace(w)
  bucket(w,.786,.361,.269,.563)
  for(const d of [-1,0,1]){
    const z=-.368+d*.168
    beam([.621,.247,z],[1.079,.247,z],.158,.087)
    if(d!==0)for(const x of [.68,1.019])beam([x,-.084,z],[x,.243,z],.082)
    rod([.641,.331,z],[1.07,.331,z],.021,0x815534)
    rod([.719,.321,z-.059],[.719,.321,z+.059],.041,iron)
  }
  if(lite)return
  const sparks=[]
  for(let i=0;i<21;i++){
    const first=fire.positions.length/3
    const colour=i%3?0xff8b17:0xffe677
    fire.face([0,.861,.32],[0,.861,.32],[0,.861,.32],[0,.861,.32],colour,1.8)
    sparks.push({first,x:rand(-1.84,1.84),y:rand(.517,2.63),z:rand(.241,1.153),life:rand(.142,.384)})
  }
  return ()=>{
    const p=fire.mesh.geometry.attributes.position
    p.setUsage(dynamic)
    let active=false
    return seconds=>{
      const glow=.95+.09*sin(w.phase+seconds*5.4)+.081*sin(seconds*13.8)
      fire.mesh.material.color.setRGB(glow,glow*glow,.8*glow)
      const t=seconds%7
      const elapsed=t-(t>=3.5?3.5:t>=2.25?2.25:1)
      const live=elapsed>=0&&elapsed<.388
      if(!active&&!live)return
      active=live
      for(const {first,x,y,z,life} of sparks){
        const age=live&&elapsed<life?elapsed:0
        const width=age?.005*(1-age/life):0
        for(let i=0;i<4;i++){
          const dt=i<2?age:Math.max(age-.02,0)
          const position=age?dt*x+(i===0||i===3?-width:width):0
          p.setXYZ(first+i,position,.861+dt*(y-dt*4.9),.32+dt*z)
        }
      }
      p.needsUpdate=true
    }
  }
}

// Adapt the layered camera-facing puffs from Ogmore's breeze.js. Here the
// sheet is small enough for a single indexed mesh. Sample the same noise
// tile as the nearby stone and anchor the rise to the shared scene clock.
export function smoke(T,root,{phase,stock}){
  const age={value:0},p=[],indices=[]
  // Negative indices share this transparent draw with five small
  // tongues of fire. Anchor the lower edge at the top of the fuel.
  for(let j=-5;j<18;j++){
    const base=p.length/3
    for(const [x,y] of [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]])p.push(x,y,j/18)
    indices.push(base,base+1,base+2,base,base+2,base+3)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geometry.setIndex(indices)
  geometry.boundingSphere=new T.Sphere(new T.Vector3(-.89,1.45,.023),1.03)
  geometry.boundingBox=geometry.boundingSphere.getBoundingBox(new T.Box3())
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{elapsed:age,phase:{value:phase},grain:{value:stock.options.map}},
    vertexShader:`
      uniform float elapsed,phase;
      varying vec2 offset,st;
      varying float opacity,flame;
      void main(){
        flame=-18.*position.z;
        st=position.xy;
        if(flame>.5){
          float beat=elapsed*5.4+phase+flame*2.14;
          float rise=.16+.048*sin(beat)+.023*cos(beat*2.23);
          float x=(flame-3.)*.053;
          float z=.058*sin(4.1*flame);
          vec4 centre=modelViewMatrix*vec4(-.752+x,.84+rise*(st.y+.5),.049+z,1.);
          float drift=.023*sin(beat*1.5+st.y)*(st.y+.5);
          centre.x+=st.x*.134+drift;
          offset=vec2(.274*flame+elapsed*.11,phase-elapsed*.72);
          opacity=1.-smoothstep(12.,28.,-centre.z);
          gl_Position=projectionMatrix*centre;
          return;
        }
        float life=fract(position.z+elapsed*.47);
        float launch=elapsed-life/.47;
        float cycle=phase+launch*3.4;
        float dx=-.32*life*life+.13*sin(cycle)*life+.04*cos(phase+launch*5.);
        float dz=.08*sin(launch*7.3)+.12*life*cos(cycle);
        vec4 centre=modelViewMatrix*vec4(-.752+dx,.886+1.14*life,.049+dz,1.);
        centre.xy+=position.xy*(.268+life*.72);
        gl_Position=projectionMatrix*centre;
        offset=vec2(position.z*7.6,-life*.345);
        opacity=.205*smoothstep(.0,.074,life)*pow(1.-life,1.82)*(1.-smoothstep(16.,31.,-centre.z));
      }`,
    fragmentShader:`
      uniform sampler2D grain;
      varying vec2 offset,st;
      varying float opacity,flame;
      void main(){
        float cloud=texture2D(grain,st*.35+offset).r;
        if(flame>.5){
          vec2 trail=st*vec2(.42,.75)+offset*1.34;
          float drift=(texture2D(grain,trail).r-.80)*.26;
          float h=st.y+.5;
          float fuel=max(0.,1.-h-2.4*abs(st.x+drift)+.53*(cloud-.8));
          vec3 heat=mix(vec3(1.35,.12,.006),vec3(4.6,1.65,.139),smoothstep(.17,.86,fuel));
          gl_FragColor=vec4(heat,opacity*(1.-smoothstep(.72,1.,h))*smoothstep(.015,.72,fuel));
        }else{
          float shape=1.-smoothstep(.055,.456,length(st)+.279*(cloud-.69));
          gl_FragColor=vec4(vec3(.332,.314,.288),shape*opacity);
        }
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.name='Rising forge smoke'
  root.add(mesh)
  return age
}
