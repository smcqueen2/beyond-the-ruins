import {workshop,sides,tau} from './trade-workshop.js'
import {stir} from './cook-motion.mjs'

const {sin,cos,sqrt,abs,PI}=Math
const centre=-.16,level=.758
// Kitchen scenes are conjectural. Each pot picks up the conversation
// and produce in its court, without identifying a documented recipe.
const pots={
  coity:    [0x98632d,'bean',  0x76513a,0xb98448],
  flint:    [0xa97338,'fish',  0x594842,0xb27445],
  kenfig:   [0x939240,'leek',  0x655447,0xad8150],
  kidwelly: [0xd5861c,'spice', 0x925634,0xe8b565],
  newcastle:[0x617735,'pea',   0x5e5142,0xb48954],
  rhuddlan: [0x977041,'grain', 0x5d4c44,0xb38650],
  tenby:    [0x904723,'fish',  0x574335,0xa6784e]
}
const recipe=site=>pots[site]||pots.coity
const polar=(a,r,y)=>[centre+r*cos(a),y,r*sin(a)]
const iron=0x443933,coal=0x39312b

// Irregular blocks, with close bevels at the broken upper edges.
// The centre of the ash bed is flat. The skirt follows the actual yard.
function hearth({ground,lite,linen:stone,fire,rand,phase,oval,rod}){
  const n=lite?21:39
  stone.grid(n,3,(t,v,j,i)=>{
    const r=[0,.22,.311,.363+.018*sin(j*35)][i]
    const p=polar(t*tau,r,0)
    p[1]=[.084,.072,.035,ground(p[0],p[2])-.016][i]
    stone.vertex(p,[0x4d3f33,0x372e2a,0x423e37,0x29241c][i],rand(.54,1.16))
  },true)
  const count=13
  const rocks=[0x746b5e,0x88786b,0x60584e,0x66645e,0x746d5e]
  for(let i=0;i<count;i++){
    const a=(i+.083*sin(i*34))*tau/count
    const tint=rocks[i%rocks.length]
    const top=.126+.026*cos(81*a+phase)+.018*cos(i*9)
    const lean=.018*sin(i*35+phase)
    const outline=[[-1,-.7],[-.77,-1],[.69,-1],[1,-.69],[1,.77],[.75,1],[-.8,1],[-1,.69]]
    stone.grid(8,lite?3:5,(u,v,j,k)=>{
      const row=lite?[0,2,4,5][k]:k
      const [along,across]=outline[j],d=[.84,1,.99,.97,.78,0][row]
      const r=.311+across*.062*d+.004*d*sin(i*25+j*14)
      const p=polar(a+(.24+.022*cos(i*35))*along*d,r,0)
      const bottom=ground(p[0],p[2])-.061
      p[1]=bottom+(top+d*(along*lean+.012*sin(i*53+j*43))-bottom)*[0,.34,.62,.89,.994,1][row]
      const char=1-.65*Math.max(0,-across)*d
      stone.vertex(p,tint,[.23,.5,.76,.9,1.12,1][row]*char*rand(.68,1.14),
        3.3*p[0]+p[1],3.3*p[2]+p[1])
    },true)
  }
  // A mottled glowing bed glimpsed through the cracked charcoal.
  fire.grid(lite?10:23,3,(t,v)=>{
    fire.vertex(polar(t*tau,.248*v,.094-.019*v*v),0x832a18,rand(.28,.98))
  },true)
  const lumps=lite?32:61
  for(let i=0;i<lumps;i++){
    const a=i*2.4,r=sqrt((i+.5)/lumps)*.238
    const size=rand(.032,.055),p=polar(a,r,.095+rand(-.007,.017))
    oval(...p,size,size*.68,size*.81,i%3?coal:0x928373,lite?4:6,rand(.52,.99),stone)
    if(i%3===1)continue
    p[1]+=.01
    const tint=i%2?0xea4e12:0xf89721
    const gain=rand(.65,1.42)
    fire.grid(5,2,(u,v,j,k)=>{
      const d=size*sin(PI*v)*(.96+.12*cos(i+4*j))
      const y=p[1]+size*.54*(2*v-1)
      fire.vertex([p[0]+d*cos(tau*u),y,p[2]+d*.83*sin(tau*u)],tint,k===1?gain:gain*.16)
    },true)
  }
  // Interlocking brands. The bright edge of each fissure runs lengthwise
  // in the bark and ends before the ash-coloured cross-section.
  for(let i=0;i<5;i++){
    const a=(i<2?.12:i<4?1.37:-.4)+i*.084
    const off=[-.11,.098,.074,-.108,.022][i]
    const h=.119+Math.floor(i/2)*.072
    const len=[.209,.221,.212,.193,.207][i]
    const point=(t,y,z)=>[centre+cos(a)*len*t-sin(a)*(off+z),h+y+t*.013*sin(i),sin(a)*len*t+cos(a)*(off+z)]
    const n=lite?7:13
    stone.grid(n,lite?2:5,(u,v,j,k)=>{
      const r=(.046-.008*v)*(.939+.077*sin(31*j+5*i))
      const p=point(2*v-1,r*sin(tau*u),r*cos(tau*u))
      stone.vertex(p,j%5===0?0x81756a:0x40352e,.72+.38*cos(k*24+j*6))
    },true)
    for(const s of sides)stone.grid(n,2,(u,v,j,k)=>{
      const r=(s===1?.038:.046)*(.939+.077*sin(31*j+5*i))*v
      stone.vertex(point(s,r*sin(tau*u),r*cos(tau*u)),
        k===1?0x7f5540:k===2?0x3d322b:0x44322b,.83+.31*cos(j*4))
    },true)
    for(let j=0;j<(lite?4:9);j++){
      const d=j*2.4
      const start=rand(-.96,.45),end=Math.min(.92,start+rand(.31,.88))
      const edge=(t,k)=>{
        const b=d+k*.071+.106*sin(26*t+i)
        const r=.041-.004*t
        return point(t,sin(b)*r,cos(b)*r)
      }
      fire.grid(1,lite?1:4,(u,v)=>{
        const t=start+(end-start)*v
        fire.vertex(edge(t,u),j%2?0xef5410:0xe12c05,.47+.86*sin(v*2.64))
      })
    }
  }
}

// Legs cast into the lower body carry the belly above the coals. Keep
// the bail folded against the front shoulder, clear of the moving ladle.
function kettle(w){
  const {site,stock,lite,turn,rod,oval,cord}=w
  const [,,patina,rim]=recipe(site)
  const soot=0x302b29
  const profile=[
    [.402,0,soot],[.402,.156,soot],[.422,.203,soot],[.473,.251,soot],
    [.554,.287,0x39322e],[.602,.291,0x473b32],
    [.649,.281,patina,.86],[.673,.268,patina],[.702,.252,patina],
    [.738,.247,patina],[.768,.255,patina],[.776,.266,rim,.82],[.786,.267,rim],
    [.790,.262,rim,1.27],[.790,.242,rim],[.786,.239,rim,.69],
    [.764,.239,patina,.57],[.688,.237,patina,.35],[.558,.184,soot],[.555,0,soot]
  ]
  turn(centre,0,0,profile,patina,lite?26:56)
  // Fine moulding, polished by handling, and a row of punched bosses.
  for(const [y,r] of [[.655,.279],[.678,.267],[.751,.253]]){
    turn(centre,0,0,[[-.006,-.001],[0,.004],[.004,.003],[.007,-.006]].map(
      ([a,b],i)=>[a+y,b+r,i===1?rim:patina,i===2?1.43:.85]),patina,lite?23:52)
  }
  if(!lite){
    const n=site==='kidwelly'?23:13
    for(let i=0;i<n;i++){
      const a=i*tau/n
      oval(...polar(a,.274,.666),.005,.005,.005,rim,5)
      if(site==='kidwelly'){
        const p=(d,h)=>polar(a+d,.252-.2*h,.711+h)
        stock.face(p(0,-.009),p(.035,0),p(0,.011),p(-.035,0),rim,.82)
      }
    }
  }
  for(let i=0;i<3;i++){
    const a=-PI/2+i*tau/3
    const point=(r,y)=>polar(a,r,y)
    rod(point(.288,.081),point(.196,.447),.022,iron,.033,lite?5:9)
    rod(point(.292,.05),point(.273,.159),.04,soot,.029,lite?6:10)
    rod(point(.213,.374),point(.208,.399),.037,patina,.033)
    rod(point(.267,.157),point(.265,.173),.031,patina,.027)
    oval(...point(.213,.442),.04,.063,.035,iron,lite?5:9)
    if(!lite)rod(point(.297,.156),point(.238,.402),.006,patina,.008)
  }
  for(const s of sides){
    const p=(r,y,z)=>[centre+s*r,y,z]
    for(const d of sides){
      rod(p(.248,.691,d*.031),p(.304,.742,d*.022),.017,patina,.013)
      oval(...p(.26,.697,d*.031),.013,.013,.013,rim,lite?5:7)
    }
    rod(p(.304,.742,-.027),p(.304,.742,.027),.014,patina)
    cord(lite?8:14,t=>p(.304+.022*sin(t*tau),.737+.025*cos(t*tau),.005),.007,iron)
  }
  const bail=t=>[centre-.316*cos(t*PI),.727-.142*sin(t*PI),.298*sin(t*PI)]
  stock.grid(lite?5:8,lite?17:41,(u,t)=>{
    const [x,y,z]=bail(t)
    const r=abs(t-.5)<.08?.013:.009
    const h=r*cos(tau*u),d=r*sin(tau*u)
    stock.vertex([x-d*cos(t*PI),y+.91*h-.43*d*sin(t*PI),z+.43*h+.91*d*sin(t*PI)],
      r>.01?patina:iron)
  },true)
  for(const t of [.417,.575])rod(bail(t),bail(t+.01),.015,rim)
}

// Bark and a lighter cut end in the same oak batch. The split billets
// form a small pyramid to the left of the hearth.
function kindling({oak,lite,ground,rand,rod}){
  const tone=oak.options.map?0xdfc49c:0x71462b
  const r=.058
  for(let i=0;i<6;i++){
    const row=i<3?0:i<5?1:2
    const x=-.788+[0,-2,2,-1,1,0][i]*r,z=.242
    const length=.209+.022*cos(i*15)
    const base=ground(x,z)+r*(.87+row*1.61)
    const side=.014*sin(9*i)
    const end=side+.02*sin(i*54+1)
    const tilt=(ground(x,z+length)-ground(x,z-length))*.5
    const point=(u,t,d)=>{
      const a=tau*u+.69*i
      const edge=d*r*(1+.088*cos(5*a+i))
      const pz=z+length*t+end
      return [x+side*t+sin(a)*edge,base+tilt*t+cos(a)*edge,pz]
    }
    const n=lite?6:10
    const uv=.05+.1*i
    for(let j=0;j<n;j++){
      const k=rand(.65,1.01)
      oak.grid(1,2,(u,v)=>{
        oak.vertex(point((j+u)/n,v*2-1,1),tone,k,uv+.026*u,.597+.21*v)
      })
    }
    for(const s of sides){
      oak.grid(n,lite?2:5,(u,v,j,k)=>{
        const edge=v===1
        oak.vertex(point(u,s,v),edge?tone:oak.options.map?0xffdf9d:0xc49361,
          edge?.48:k%2?1.36:1.01,uv+v*.037*sin(tau*u),.65+v*.047*cos(tau*u))
      },true)
    }
    if(lite)continue
    const q=.24+.073*i
    rod(point(q,1.003,.07),point(q,1.003,.82),.003,0x4d3826,.001,3,oak)
  }
}

// Everything on the surface shares one wet material. Local positions
// are relative to the axis so that the ingredients follow a slow eddy.
function simmer({glass:dish,site,oval,lite,rand,dynamic,phase}){
  const [broth,kind]=recipe(site)
  const rows=lite?4:10,n=lite?16:44
  const foam=0xe9c787
  dish.grid(n,rows,(u,v,j,i)=>{
    const t=u*tau,r=.242*v
    const h=.0022*sin(5*t+8*v)*v+.0014*cos(13*t)*v
    const crust=i===rows||(!lite&&v>.84&&cos(j*14+phase)>.91)
    const gain=rand(.63,1.21)
    dish.vertex([r*cos(t),level+h,r*sin(t)],crust?0xc4a967:broth,
      i===0?.89:i===rows?.384*gain:gain)
  },true)
  const count=lite?22:47
  for(let i=0;i<count;i++){
    const a=phase+i*2.39996+rand(-.122,.122)
    const r=Math.min(.207,.212*sqrt((i+.7)/count)+rand(-.027,.026))
    const x=r*cos(a),z=r*sin(a),y=level+rand(-.0014,.003)
    const q=rand(0,tau),size=rand(.78,1.23)
    const p=(u,v,h)=>[x+size*(u*cos(q)+v*sin(q)),y+h,z+size*(v*cos(q)-u*sin(q))]
    // Torn leaves and folded ribbons drift among the larger pieces.
    if(i%5===1||(kind==='grain'&&i%3===1)||(kind==='pea'&&i%7===2)){
      for(let k=0;k<(lite?1:3);k++){
        dish.grid(2,3,(u,v)=>{
          const r=(u-.5)*(.003+.017*sin(v*PI))
          const d=v*.022
          const tint=k===0?0x617d34:k===1?0x404f20:0x829839
          dish.vertex(p(d*cos(k*2)+r*sin(k*2),d*sin(k*2)-r*cos(k*2),
            .005*sin(v*3.1)-.003*abs(u-.5)),tint,.76+.42*v)
        })
      }
    }else if((kind==='fish'&&i%2===0)||(kind==='spice'&&i%3===0)){
      const cut=kind==='fish'
      const a=cut?.019:.012,b=cut?.012:.009
      const tint=cut?site==='tenby'?0xeab292:i%4===0?0xd6aa7c:0xf4dfb8:0xf3bf59
      const corners=[[-a,-b],[a*.81,-b],[a,b*.71],[-a*.75,b]]
      dish.grid(4,2,(u,v,j,k)=>{
        const [r,d]=corners[j],m=k===2?.018:k===1?.908:1
        dish.vertex(p(r*m,d*m,[-.009,.009+.003*sin(i+j),.014][k]),
          cut&&j===3&&k<2?0x636653:tint,.65+v*.51)
      },true)
      if(cut&&!lite)for(const s of sides){
        const t=.005*s
        dish.face(p(t,-.008,.011),p(t+.003,-.008,.011),p(t+.004,.008,.013),p(t+.002,.008,.013),0xf2d9b4)
      }
    }else if(kind==='leek'||i%7===0){
      // Sliced leek, dark outer leaf and a pale cut annulus.
      const r=i%3?.014:.009
      dish.grid(lite?6:10,3,(u,v,j,k)=>{
        const d=r*[1,1,.53,.53][k]
        dish.vertex(p(d*cos(tau*u),d*.74*sin(tau*u),[-.008,.008,.006,-.005][k]+.002*sin(tau*u)),
          k===0?0x597327:k===2?0xd9d279:i%2?0xb1b962:0x8fa249)
      },true)
    }else if(kind==='bean'||kind==='pea'||kind==='grain'){
      const bean=kind==='bean',grain=kind==='grain'
      const tint=bean?i%3?0xcc9d5e:0x9b5135:grain?0xe1bd7c:i%2?0x8ea636:0x657e2d
      const width=grain?.0048:bean?.008:.009
      oval(x,y,z,width*size,width*.94,bean?.014:.009,tint,lite?4:7,1,dish)
      if(bean&&!lite)oval(x+.003,y+.006,z,.002,.0015,.005,0x714426,5,1,dish)
    }else{
      oval(x,y,z,.014*size,.008,.009,i%3?0xc57629:0xdca24c,lite?4:6,1,dish)
    }
  }
  // Fine flecks of seasoning and beads of fat gather along the edge.
  if(!lite)for(let j=0;j<91;j++){
    const a=2.4*j,r=rand(.037,.223)
    const x=r*cos(a),z=r*sin(a),h=level+rand(.002,.004)
    const d=rand(.001,.004),tint=j%5===0?0x392821:j%3?0xd9a343:0x3c5d27
    dish.face([x-d,h,z],[x,h,z+d],[x+d,h,z-d*.6],[x,h,z-d],tint)
  }
  if(!lite)for(let j=0;j<17;j++){
    const a=rand(0,tau),r=rand(.193,.23)
    for(let k=0;k<3;k++){
      const d=rand(.0019,.005)
      oval(r*cos(a+.031*k),level+.001,r*sin(a+.031*k),d,.002,d,foam,4,.76,dish)
    }
  }
  const bubbles=[]
  for(let i=0;i<(lite?4:16);i++){
    const a=i*2.4,r=rand(.03,.218)
    const x=cos(a)*r,z=sin(a)*r,size=rand(.003,.01)
    const offset=dish.positions.length/3
    dish.grid(7,2,(u,v)=>{
      const d=cos(v*PI/2)*size
      dish.vertex([x+cos(u*tau)*d,level+v*size,z+sin(u*tau)*d],v===0?broth:foam,.95)
    },true)
    bubbles.push({offset,size,speed:rand(.57,1.8)})
  }
  return ()=>{
    const mesh=dish.mesh
    mesh.position.x=centre
    if(lite)return
    const {position,normal}=mesh.geometry.attributes
    position.setUsage(dynamic)
    normal.setUsage(dynamic)
    return seconds=>{
      const spoon=stir(seconds)
      // Four circuits of the spoon impart one turn to the contents.
      const twist=spoon.angle*.25+.12*sin(seconds*1.47)
      mesh.rotation.y=twist
      const tx=spoon.x*cos(twist)-spoon.z*sin(twist)
      const tz=spoon.z*cos(twist)+spoon.x*sin(twist)
      for(let i=0;i<(rows+1)*n;i++){
        const x=position.getX(i),z=position.getZ(i),d=Math.hypot(x-tx,z-tz)
        const wave=seconds*4+31*x-42*z
        const q=96*d-9*seconds,m=.0032*(1-spoon.lift)/(1+11*d)
        const slope=-96*m*sin(q)/(.003+d)
        position.setY(i,level+m*cos(q)+.0016*sin(wave))
        normal.setXYZ(i,-slope*(x-tx)-.05*cos(wave),1,-slope*(z-tz)+.067*cos(wave))
      }
      for(const {offset,size,speed} of bubbles){
        const u=(seconds*speed+offset*.734)%1
        const h=size*(1-(2*u-1)**2)
        for(let j=0;j<21;j++){
          position.setY(offset+j,level-.001+Math.floor(j/7)*h*.68)
        }
      }
      position.needsUpdate=normal.needsUpdate=true
    }
  }
}

// The fire, rising steam and occasional sparks share one camera-facing
// draw, following the particle approach used for the workshop forge.
function vapour(T,root,{phase,stock}){
  const time={value:0},positions=[],indices=[]
  for(let i=-20;i<28;i++){
    const base=positions.length/3
    for(const [x,y] of [[-.5,0],[.5,0],[.5,1],[-.5,1]])positions.push(x,y,i)
    indices.push(base,base+1,base+2,base,base+2,base+3)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setIndex(indices)
  geometry.boundingBox=new T.Box3(new T.Vector3(-.545,.09,-.385),new T.Vector3(.225,1.46,.385))
  geometry.boundingSphere=geometry.boundingBox.getBoundingSphere(new T.Sphere())
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{elapsed:time,phase:{value:phase},grain:{value:stock.options.map}},
    vertexShader:`
      uniform float elapsed,phase;
      varying vec2 st,flow;
      varying float strength,index;
      void main(){
        float f=position.z;
        float a=2.4*f+phase;
        vec3 p;
        vec2 size;
        st=position.xy;
        index=f;
        if(f < -13.5){
          float u=fract(elapsed*.94+f*.387);
          p=vec3(-.16+.227*cos(a)+u*.036,.16+.32*u,.227*sin(a));
          size=vec2(.003,.014);
          strength=max(0.,1.-u*1.33)*smoothstep(.12,.7,cos(phase+elapsed*2.+f*4.));
          flow=vec2(0.);
        }else if(f < -.5){
          float beat=elapsed*(5.35+.74*cos(f))+a;
          float rise=.263+.072*sin(beat)+.04*cos(beat*2.13);
          float r=.185+.033*cos(f*19.);
          p=vec3(-.16+r*cos(a),.132+.025*sin(a*3.),r*sin(a));
          size=vec2(.148,rise);
          strength=.919;
          flow=vec2(a+elapsed*.043,-elapsed*(.55+.13*sin(f)));
        }else{
          float life=fract(f/28.+elapsed*.615);
          float born=elapsed-life/.615;
          float spread=.136+.152*life;
          float dx=.057*cos(born*4.+phase)-.132*life*life+.061*sin(life*7.+born);
          p=vec3(-.16+dx,.734+.43*life,.076*sin(born*3.));
          size=vec2(spread,spread*1.28);
          strength=.116*smoothstep(.0,.082,life)*pow(1.-life,1.79);
          flow=vec2(f*.13+life*.07,-.096*life);
        }
        vec4 centre=modelViewMatrix*vec4(p,1.);
        centre.xy+=size*st;
        strength*=1.-smoothstep(8.,21.,-centre.z);
        gl_Position=projectionMatrix*centre;
      }`,
    fragmentShader:`
      uniform sampler2D grain;
      varying vec2 st,flow;
      varying float strength,index;
      void main(){
        if(index < -13.5){
          gl_FragColor=vec4(vec3(4.,.98,.084),strength);
        }else{
          float h=st.y;
          vec2 uv=st*vec2(.177,.242)+flow;
          float cloud=texture2D(grain,uv).r-.80;
          float eddy=texture2D(grain,uv*.53+flow*.19).r-.80;
          if(index < -.5){
            float bend=.145*h*sin(6.*h+index+flow.y*7.);
            float core=1.-h-2.27*abs(st.x+bend+eddy*.38)+cloud*.64;
            vec3 heat=mix(vec3(1.36,.058,.002),vec3(4.1,.88,.019),smoothstep(.22,.83,core));
            float fade=smoothstep(.0,.12,h)*(1.-smoothstep(.71,.99,h));
            gl_FragColor=vec4(heat,strength*fade*smoothstep(.024,.65,core));
          }else{
            vec2 p=vec2(st.x+eddy*.21,h-.5);
            float soft=1.-smoothstep(.04,.463,length(p)+.32*cloud);
            gl_FragColor=vec4(vec3(.91,.91,.85),soft*strength);
          }
        }
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.name='Flame and steam'
  root.add(mesh)
  return time
}

export function cookfire(T,{site,seed=1,ground=()=>0,lite=false,tex}={}){
  const w=workshop(T,'cookfire',seed,lite,tex)
  w.site=site
  w.ground=ground
  // Reuse the workshop buffers. The usual glass batch is opaque here
  // and has its own transform so the broth can turn inside the pot.
  const {stock,linen,glass,oak,fire,phase}=w
  stock.name='Cast cauldron'
  Object.assign(stock.options,{roughness:.49,metalness:.44,bumpScale:.0018})
  linen.name='Hearth stones'
  Object.assign(linen.options,{map:stock.options.map,bumpMap:stock.options.map,bumpScale:.006})
  glass.name='Simmering broth'
  glass.options={map:stock.options.map,bumpMap:stock.options.map,bumpScale:.00053,roughness:.158}
  oak.name='Split billets'
  hearth(w)
  kettle(w)
  kindling(w)
  const motion=simmer(w)
  const root=w.finish()
  root.name='Cookfire'
  const stirPot=motion()
  const time=lite?null:vapour(T,root,w)
  function update(seconds){
    if(lite)return
    time.value=seconds
    stirPot(seconds)
    const glow=1+.091*sin(seconds*5.76+phase)+.074*cos(seconds*12.07)
    fire.mesh.material.color.setRGB(glow,glow*glow,.84*glow)
  }
  update(0)
  return {root,update}
}
