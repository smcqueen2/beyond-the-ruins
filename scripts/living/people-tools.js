import {gripTurn} from './artisan-motion.mjs'

// Two hand tools built in their own grip frames. The impact surfaces
// are actual flat faces with a centre vertex, shared by both costumes.
const {PI,sin,cos,abs,sign}=Math
const chisel=5,mallet=8,iron=0x5b5a53,edge=0xa4a299
const oak=0x996034,ash=0xc3945c,hide=0x56351e
const shape=(n,p)=>sign(n)*abs(n)**p

function cuttingTool({strip,rod,medium,close},{artisan,role}){
  const {grip,length,drift,fine,peg}=artisan
  const end=length-grip,mason=role==='mason'
  const w=fine?.006:peg?.009:drift?.018:.015
  const d=fine?.001:peg?.009:drift?.01:.002
  // The drift has a broad foot to protect the timber. The two cutting
  // tools taper to an edge, with a narrower variant for the trefoil.
  const lower=[
    [0,0,0],[0,w,d],[.004,w,d+.001],[.019,w*.92,drift?d+.001:.005],
    [.036,.01,.009],[.05,.011,.01],[grip-.04,.011,.011]
  ]
  strip(chisel,peg?ash:iron,peg?7:6,close?12:8,lower.length,(a,j)=>{
    const [y,wide,depth]=lower[j]
    const p=peg?.94:j<5?.36:.74
    return [wide*shape(sin(a),p),y-grip,depth*shape(cos(a),p),j<3?1.27:.87]
  })
  const shaft=[[-.049,.011],[-.047,.016],[-.044,.017],[-.037,.017],
    [-.025,.016],[.029,.016],[.046,.018],[end-.013,.018],
    [end-.006,.02],[end-.002,.019],[end,.017],[end,0]]
  strip(chisel,mason?iron:peg?ash:oak,mason?6:7,medium,shaft.length,(a,j)=>{
    const [y,r]=shaft[j],power=mason?.72:1
    return [r*shape(sin(a),power),y,r*shape(cos(a),power),.88+.112*cos(a*7)]
  })
  if(!mason&&!peg)for(const h of [-.045,end-.013]){
    rod(chisel,iron,6,[0,h,0],[0,h+.007,0],.019,.019,medium)
  }
  if(close&&mason)rod(chisel,edge,6,[0,end-.004,0],[0,end-.002,0],.0204,.0201,medium)
}

function hammer({strip,rod,medium,close},{artisan,role,fringe}){
  const {reach,face,radius:r}=artisan
  const mason=role==='mason',cooper=role==='cooper'
  const shaft=[[-.086,0],[-.086,.015],[-.081,.019],[-.075,.021],
    [-.062,.02],[-.043,.017],[.041,.016],[.067,.014],
    [reach-r-.028,.016],[reach-r,.019],[reach,.018]]
  strip(mallet,fringe<.63?oak:ash,7,medium,shaft.length,(a,j)=>{
    const [h,w]=shaft[j]
    return [w*sin(a),h,w*cos(a)*.91,.86+.091*cos(6*a+.32*j)]
  })
  if(close)for(const h of [-.065,-.058,.054,.061]){
    const r=h<0?.0203:.016
    rod(mallet,hide,2,[0,h,0],[0,h+.003,0],r,r,10)
  }
  // Round beech head, faceted cooper's maul or a squared joiner's
  // mallet. The end grain, bevel and wedge respond to the court light.
  const rings=[[-1,0],[-1,.824],[-.969,.913],[-.878,.968],[-.62,1],
    [0,1.015],[.62,1],[.878,.968],[.969,.913],[1,.824],[1,0]]
  const n=close?mason?24:cooper?10:16:8
  const power=mason?1:cooper?.93:.34
  strip(mallet,mason?0xad7547:cooper?0x804622:0xb5834e,7,n,rings.length,(a,j)=>{
    const [x,width]=rings[j]
    const tone=j===0||j===10?.68:j===1||j===9?.82:.98+.087*sin(7*a+x)
    return [face*x,reach+r*width*shape(cos(a),power),
      r*width*shape(sin(a),power)*(mason?1:.855),tone]
  })
  if(cooper)for(const s of [-1,1]){
    strip(mallet,iron,6,n,2,(a,j)=>{
      const rr=r*(1.018-.016*j)
      return [s*face*(.58+.107*j),reach+rr*shape(cos(a),power),rr*.855*shape(sin(a),power)]
    })
  }
  const head=reach+r
  rod(mallet,ash,7,[0,head-.01,0],[0,head+.004,0],.016,.014,medium)
  if(close){
    rod(mallet,hide,7,[-.012,head+.004,0],[.012,head+.004,0],.0024,.0019,6)
    // Interrupted grain around the end of the mallet facing the viewer.
    for(const band of [.37,.61])strip(mallet,hide,7,n,2,(a,j)=>{
      const rr=r*(band+.018*j+.028*sin(3*a))
      return [face+.0003,reach+rr*shape(cos(a),power),rr*.855*shape(sin(a),power)]
    })
  }
}

export function handTools(kit,look){
  cuttingTool(kit,look)
  const c=cos(gripTurn),s=sin(gripTurn)
  const point=([x,y,z,t])=>[c*x-s*z,y,s*x+c*z,t]
  const strip=(bone,dye,kind,n,m,sample)=>kit.strip(bone,dye,kind,n,m,(a,j)=>point(sample(a,j)))
  const rod=(bone,dye,kind,p,q,...rest)=>kit.rod(bone,dye,kind,point(p),point(q),...rest)
  hammer({...kit,strip,rod},look)
}
