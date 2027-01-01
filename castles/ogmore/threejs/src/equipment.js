import * as T from 'three'
import {stave} from './longbow.js'

// Centre grip, rolled iron rim and a fluted boss on a painted buckler.
// The handle is at the origin, along the local Y axis.
export function buckler(){
 const {strip,mesh}=builder()
 const ring=(rows,colour,kind,segments=48)=>strip(segments,rows.length-1,colour,kind,(a,v,i,j)=>{
  const [r,z]=rows[j]
  return [r*sin(a),r*cos(a),z,.93+.06*cos(9*a)]
 })
 ring([[.063,.047],[.18,.04],[.18,.055],[.064,.062],[.063,.047]],0x324e61,2)
 ring([[.171,.04],[.182,.039],[.185,.046],[.182,.058],[.171,.057]],0x7d7a70,6)
 ring([[.148,.058],[.154,.058]],0xc59943,3)
 ring([[.074,.062],[.081,.064],[.084,.06]],0xbc9452,3)
 strip(48,10,0x959792,6,(a,v)=>{
  const r=(.073+.003*cos(8*a))*Math.cos(Math.PI*v*.5)
  return [r*sin(a),r*cos(a),.06+.073*Math.sin(Math.PI*v*.5)]
 })
 for(let i=0;i<12;i++){
  const b=i*tau/12
  strip(8,4,0xc1a471,3,(a,v)=>{
   const r=.0055*sin(v*Math.PI)
   return [.162*sin(b)+r*sin(a),.162*cos(b)+r*cos(a),.056+.005*cos(v*Math.PI)]
  })
  strip(6,2,0xb69554,3,(a,v)=>{
   const r=.085+v*.056
   return [r*sin(b)+.006*sin(a),r*cos(b)+.006*cos(a),.061-.003*v]
  })
 }
 strip(12,10,0x412c22,2,(a,v)=>[.015*sin(a),.19*v-.095,.015*cos(a)+.048*(2*v-1)**4])
 // Seen from inside the guard. A dark annular pad, turned seam and
 // paired iron tangs keep the clenched fingers clear of the steel.
 ring([[.071,.044],[.076,.031],[.093,.025],[.131,.029],[.143,.041]],0x553927,2)
 ring([[.128,.028],[.132,.026],[.137,.031]],0x916339,2)
 for(let i=0;i<32;i++){
  const a=i*tau/32
  strip(5,1,0xbe9659,1,(b,v)=>{
   const r=.119+.0015*sin(b),u=a+.078*v
   return [r*sin(u),r*cos(u),.026+.0015*cos(b)]
  })
 }
 for(const sign of [-1,1]){
  strip(10,4,0x585853,6,(a,v)=>[.017*sin(a),sign*(.077+.084*v),.019+.017*v+.006*cos(a)])
  for(const r of [.102,.143])strip(8,4,0xb39663,3,(a,v)=>[
   .007*sin(a)*sin(v*Math.PI),sign*r+.007*cos(a)*sin(v*Math.PI),.014+(r-.102)*.2+.006*cos(v*Math.PI)])
 }
 practiceGlove(strip,false)
 return mesh('Buckler')
}

const tau=2*Math.PI
const {sin,cos}=Math
// Build only when the associated close model loads. Index all parts of a
// prop together so woven rows, fruit and wood share the existing dress shader.
function builder(){
 const xyz=[],rgb=[],surface=[],index=[],colour=new T.Color()
 function strip(edges,rows,shade,kind,point,omit){
  colour.setHex(shade)
  for(let j=0;j<=rows;j++){
   for(let i=0;i<edges;i++){
    const [x,y,z,tone=1]=point(i*tau/edges,j/rows,i,j)
    const n=xyz.length/3,m=i+1===edges?n+1-edges:n+1
    xyz.push(x,y,z)
    rgb.push(colour.r*tone,colour.g*tone,colour.b*tone)
    surface.push(kind)
    if(j&&!omit?.(i,j))index.push(n-edges,m-edges,m,n-edges,m,n)
   }
  }
 }
 function mesh(name){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setAttribute('_surface',new T.Float32BufferAttribute(surface,1))
  g.setIndex(index)
  g.computeVertexNormals()
  g.computeBoundingSphere()
  const result=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true}))
  result.name=name
  return result
 }
 return {strip,mesh}
}

// Ward practice armour. The sights are open to the face beneath.
// Build in head-local space so every rivet follows the same pivot.
export function greatHelm(){
 const {strip,mesh}=builder()
 const steel=0xa5a6a0,edge=0x777973,bronze=0xbc8d45
 function band(rows,tint,kind,skip){
  strip(64,rows.length-1,tint,kind,(a,v,i,j)=>{
   const [y,x,z]=rows[j]
   const ridge=.011*Math.max(0,1-Math.abs(sin(a))*3.9)*Math.max(0,cos(a))
   return [x*sin(a),y,z*cos(a)+ridge,.93+.04*cos(a*9)+.025*cos(a*31)]
  },skip)
 }
 band([[-.061,.141,.161],[0,.131,.14],[.072,.122,.143]],0x535451,5)
 band([[.029,.128,.155],[.037,.131,.16],[.105,.139,.17],[.164,.14,.175],
  [.188,.14,.175],[.221,.14,.173],[.246,.139,.171],[.338,.123,.148],
  [.349,.12,.145],[.352,.118,.14],[.359,.001,.001]],steel,6,
  (i,j)=>j===4&&(i<7||i>=57))
 for(const [y,x,z] of [[.029,.13,.157],[.213,.143,.177],[.337,.126,.151]])
  band([[y,x,z],[y+.004,x+.002,z+.002],[y+.012,x+.002,z+.002],[y+.014,x,z]],edge,6)
 // Deep rolled edges on the lower face plate and brow.
 for(const y of [.159,.188]){
  band([[y,.141,.176],[y+.005,.141,.176]],edge,6)
 }
 strip(12,16,bronze,3,(a,v)=>{
  const w=.012+.019*Math.exp(-(((v-.54)*16)**2))+.005*Math.cos(v*tau)
  const z=.173+Math.min(1,v*2)*.015-.013*Math.max(0,(v-.74)*4)
  return [w*sin(a),.034+.239*v,z+.004*cos(a)]
 })
 function stud(a,y,r,x,z,tint,kind){
  strip(9,4,tint,kind,(b,v)=>{
   const radius=r*sin(v*Math.PI),depth=r*cos(v*Math.PI)*.43
   return [x*sin(a)+radius*sin(b)*cos(a)+depth*sin(a),y+radius*cos(b),
    z*cos(a)-radius*sin(b)*sin(a)+depth*cos(a)+.011*Math.max(0,1-Math.abs(sin(a))*3.9)*Math.max(0,cos(a))]
  })
 }
 for(let i=0;i<20;i++){
  const a=tau*(i+.5)/20
  stud(a,.219,.0048,.146,.18,bronze,3)
  stud(a,.343,.0036,.129,.154,edge,6)
 }
 for(const sign of [-1,1])for(let j=0;j<4;j++)for(let k=0;k<5-j%2;k++){
  const a=sign*(.235+.156*k+.078*(j%2)),y=.067+.023*j
  stud(a,y,.006,.137+.002*j,.168+.0027*j,0x171818,2)
 }
 return mesh('GreatHelm')
}

// A flat board for the instructor, with a rawhide edge, painted pale
// and iron nails. All the front details stay within 2 mm of the face.
export function heater(){
 const {strip,mesh}=builder()
 const width=y=>.337*Math.sqrt(Math.max(0,1-Math.pow(Math.max(0,-y/.425),1.6)))
 const surface=(v,a,r=1)=>{
  const y=.409*v
  return [r*width(y)*Math.sign(sin(a))*Math.abs(sin(a))**.55,y]
 }
 strip(48,3,0x563725,2,(a,v)=>[...surface(cos(a),a),.041+v*.041])
 for(const [z,dye] of [[.041,0x63452d],[.082,0x8c3022]])
  strip(48,16,dye,2,(a,v)=>{
   const [x,y]=surface(cos(a),a)
   return [x*v,y*v,z,.86+.09*sin(60*x*v)]
  })
 strip(48,1,0xd6b36d,2,(a,v)=>{
  const [x,y]=surface(cos(a),a),k=.94+.061*v
  return [k*x,k*y,.083]
 })
 strip(12,1,0xe2cc94,1,(a,v)=>[.049*sin(a),.768*v-.384,.0827+.0006*cos(a)])
 for(const sign of [-1,1])strip(12,1,0xe2cc94,1,(a,v)=>[sign*(.246*v),.132-.163*v+.033*sin(a),.083+.0006*cos(a)])
 // Fine painted keyline inside the bound edge.
 for(const [start,end,colour] of [[.89,.902,0xd6a453],[.92,.94,0x471c17]]){
  strip(48,1,colour,2,(a,v)=>{
   const [x,y]=surface(cos(a),a),k=start+(end-start)*v
   return [k*x,k*y,.0835]
  })
 }
 for(let i=0;i<24;i++){
  const a=tau*i/24,[x,y]=surface(cos(a),a)
  strip(7,3,0x625c4a,6,(b,v)=>[x*.967+.006*sin(b)*sin(Math.PI*v),y*.967+.006*cos(b)*sin(Math.PI*v),.082+.002*cos(Math.PI*v)])
 }
 strip(14,12,0x422f24,2,(a,v)=>[.016*sin(a),.211*v-.105,.016*cos(a)+.048*(2*v-1)**4])
 // Two leather reinforcements and clinched nails on the exposed back.
 for(const sign of [-1,1]){
  strip(10,8,0x462c1b,2,(a,v)=>[
   sign*(.158+.019*sin(a)),.568*v-.241,.038+.006*cos(a)])
  for(const h of [-.207,.031,.29])strip(10,4,0x71675d,6,(a,v)=>[
   sign*.158+.009*cos(a)*sin(Math.PI*v),h+.009*sin(a)*sin(Math.PI*v),.032+.004*cos(Math.PI*v)])
 }
 practiceGlove(strip,false)
 return mesh('Heater')
}

// The two training grips stand on Y. Build each closed glove directly
// around its handle so the fingers and thumb follow the prop, even when
// the wrist turns away from the forearm. Leave the back of the shield
// clear at z = 41 mm. Darken the creases where the fingers meet.
function practiceGlove(strip,right){
 const s=right?1:-1,hide=0x6b4128,edge=0x98643a
 const rows=[
  [-.084,-.014,-.017,0,0],
  [-.079,-.014,-.017,.024,.026],[-.064,-.011,-.014,.04,.038],
  [-.047,-.004,-.003,.044,.049],[-.034,.007,.001,.042,.055],
  [-.021,.014,.004,.034,.052],[-.01,.023,.004,.023,.049],
  [.002,.03,.004,.014,.044],[.012,.029,.002,.01,.04],[.015,.029,.002,0,0]
 ]
 strip(20,rows.length-1,hide,2,(a,v,i,j)=>{
  const [z,x,y,w,h]=rows[j]
  return [s*(x+w*sin(a)),y+h*cos(a),z,.87+.11*cos(4*a)+.08*cos(v*18)]
 })
 // Each finger turns around the haft then tucks underneath the thumb.
 for(let k=0;k<4;k++)strip(12,18,hide,2,(a,v)=>{
  const b=1.78-(3.51-.21*Math.abs(2-k))*v
  const t=(.0116+.0011*cos(6*Math.PI*v)-.0014*v)*(1-.92*Math.max(0,v*9-8))
  const r=(right?.031:.027)+.001*cos(b*4)+t*cos(a)
  return [s*r*sin(b),.022*(k-1.5)+t*sin(a)-.004*v+.0017*cos(2*b+k),
   r*cos(b),.74+.17*cos(a)+.09*cos(6*Math.PI*v)]
 })
 // Sweep elliptic sections normal to the curved thumb, keeping its
 // root inside the palm and its tip resting across the first finger.
 strip(14,16,hide,2,(a,v)=>{
  const b=Math.PI*v,dx=-.019*Math.PI*cos(b)-.005,dy=.018*Math.PI*cos(b),dz=.067
  const h=Math.hypot(dx,dz),l=Math.hypot(h,dy)
  const r=(.021-.008*v)*Math.sqrt(1-Math.max(0,5*v-4)**2)
  const u=r*cos(a)/h,w=r*sin(a)/l
  return [s*(-.016-.019*sin(b)-.005*v+dz*u-dx*dy*w/h),
   .019+.018*sin(b)+h*w,-.04+.067*v-dx*u-dz*dy*w/h,.87+.09*cos(3*a)]
 })
 // Raised palm seam and a row of waxed stitches on the glove back.
 for(let k=0;k<6;k++)strip(5,1,edge,2,(a,v)=>{
  const t=(k+.64*v)/6
  return [s*(.039+.01*sin(2.85*t)+.0016*cos(a)),.023-.046*t,-.03+.0016*sin(a)]
 })
}

// Open-backed defences, built along the distal limb. Keep the visible
// return on each side and roll the edges away from the mail.
function splint(strip,leg,armLength){
 const radius=t=>leg?.077+.005*sin(t*Math.PI*1.3)-.009*t:.079-.031*t
 const level=t=>leg?-.046-.186*t:armLength*t
 const start=leg?0:.246,end=leg?1:.937
 const angle=leg?1.49:1.92
 const point=(a,t,d=0)=>{
  const r=radius(t)+d
  return [r*sin(a),level(t),r*cos(a)+(leg?.009:.006)*Math.max(0,1-Math.abs(a)*2.3)]
 }
 const band=(lo,hi,d,tint,kind)=>strip(19,1,tint,kind,(u,v,i)=>{
  const a=angle*(i/9-1)
  return [...point(a,lo+v*(hi-lo),d),.94+.049*cos(a*12)]
 },i=>i===18)
 band(start,end,.005,0x979c9b,6)
 for(const s of [-1,1]){
  strip(6,1,0x787970,6,(a,v)=>point(s*angle+.032*cos(a),v?end:start,.003+.004*sin(a)))
 }
 for(const t of [start,end]){
  const dir=t===start?1:-1
  band(t,t+dir*.034,.009,0xb0b3ad,6)
  band(t+dir*.034,t+dir*.05,.006,0x565751,6)
  const b=t+dir*.112
  strip(22,1,0x42281a,2,(a,v)=>{
   const f=b+(v-.5)*(leg?.08:.062),r=radius(f)+.002
   return [r*sin(a),level(f),r*cos(a)]
  })
  for(const h of [-.85,0,.85]){
   const [x,y,z]=point(h*angle,b,.005)
   strip(8,4,0xbe9b52,3,(a,v)=>{
    const r=.006*sin(v*Math.PI)
    return [x+r*sin(a),y+.005*cos(v*Math.PI),z+r*cos(a)]
   })
  }
 }
}

// Both pieces use Y from shoulder to elbow or elbow to wrist. Shape
// the underlying mail around the deltoid, biceps and elbow, gathering
// it under leather ties. Let the two rounded ends overlap on flexion.
function wrappedMail(strip,rows){
 strip(28,rows.length-1,0x626568,5,(a,v,i,j)=>{
  const [y,w,d,offset,shade]=rows[j]
  const fold=sin(a*5+2*sin(y*14))+.49*sin(a*9-y*17)+.42*sin(a*3+y*63)
  const crease=.0023*fold
  return [(w+crease)*sin(a),y+.003*cos(4*a+y*33),offset+(d+crease)*cos(a),shade+.06*fold]
 })
}

export function upperSleeve(){
 const {strip,mesh}=builder()
 wrappedMail(strip,[
  [-.07,.008,.008,0,.48],[-.052,.06,.059,.004,.58],
  [-.023,.084,.081,.009,.64],[.009,.093,.094,.011,.72],
  [.056,.095,.091,.012,.88],[.105,.088,.082,.007,.83],
  [.117,.082,.078,.006,.57],[.137,.082,.077,.005,.54],
  [.152,.089,.084,.002,.86],[.196,.085,.08,.001,.95],
  [.23,.08,.074,-.003,.93],[.251,.075,.069,-.004,.79],
  [.266,.076,.069,0,.84],[.276,.073,.064,0,.62],
  [.298,.072,.069,0,.58],[.33,.063,.064,0,.73],
  [.356,.041,.045,0,.72],[.369,.004,.004,0,.65]
 ])
 // A turned leather band, edge piping and the brass keeper.
 const band=(a,y,r)=>[(.088+r)*sin(a),y+.004*sin(2*a),.006+(.084+r)*cos(a)]
 strip(36,1,0x513323,2,(a,v)=>band(a,.112+.028*v,0))
 for(const y of [.112,.136])strip(36,2,0x956540,2,(a,v)=>band(a,y+.004*v,.001*sin(v*Math.PI)))
 for(const side of [-1,1]){
  strip(7,1,0xb8964b,3,(a,v)=>band(side*.23+.029*sin(a),.109+.034*v,.002+.002*cos(a)))
  strip(7,5,0xb8964b,3,(a,v)=>band(.46*v-.23,.126+side*.016+.002*sin(a),.002+.002*cos(a)))
 }
 strip(14,4,0x462a19,2,(a,v)=>band(.06-.69*v,.126+.011*sin(a),.005+.002*cos(a)))
 for(const x of [-.52,-.13,.34])strip(8,4,0xc49a52,3,(a,v)=>
  band(x+.045*sin(a)*sin(v*Math.PI),.126+.004*cos(a)*sin(v*Math.PI),.006+.004*cos(v*Math.PI)))
 return mesh('UpperSleeve')
}

export function armGuard(right){
 const {strip,mesh}=builder()
 wrappedMail(strip,[
  [-.065,.01,.01,0,.62],[-.045,.055,.052,0,.71],[-.02,.069,.071,0,.82],
  [.012,.071,.071,0,.91],[.042,.064,.064,0,.88],[.062,.059,.059,0,.72]
 ])
 // Dished elbow defence and rolled margin, tied over the padded sleeve.
 strip(28,1,0x4a3022,2,(a,v)=>[.073*sin(a),-.023+.024*v,.074*cos(a)])
 strip(32,8,0x8f9496,6,(a,v)=>{
  const b=1.54*v,r=cos(b)
  return [.081*r*sin(a),-.008+.074*r*cos(a),.023+.066*sin(b)+.008*sin(2*b)*cos(2*a),.92+.08*cos(6*a)]
 })
 strip(32,4,0x626461,6,(a,v)=>{
  const r=.004*sin(v*Math.PI)
  return [(.081+r)*sin(a),-.008+(.074+r)*cos(a),.019+.011*v]
 })
 strip(32,3,0xafa178,3,(a,v)=>[.084*sin(a),-.008+.077*cos(a),.029+.004*v])
 for(const side of [-1,1])strip(10,4,0xbc974e,3,(a,v)=>[
  side*(.074+.005*cos(v*Math.PI)),.005*sin(a)*sin(v*Math.PI)-.012,
  .053+.005*cos(a)*sin(v*Math.PI)])
 // Leave room for the glove between the plate and the grip. The left
 // solve reports the handle itself, 65 mm beyond the wrist joint.
 const length=right?Math.hypot(.06,.098,.233):Math.hypot(.018,.316,.098)-.065
 const backing=(a,v,d=0)=>{
  const r=.077-.032*v+.0012*sin(14*v+a*2)+d
  return [r*sin(a),v*length,r*cos(a),.91+.08*sin(v*20+a*2)]
 }
 strip(28,13,0x573629,2,(a,v)=>backing(a,.161+.852*v))
 strip(28,3,0x46291c,2,(a,v)=>backing(a,.161+.022*v,.002*sin(v*Math.PI)-.01*(1-v)**3))
 // The open side is prominent through the helm. Lace the split in
 // the leather liner and add rolled edges to the two retaining straps.
 for(const s of [-1,1]){
  strip(6,12,0x3a231b,2,(a,v)=>backing(Math.PI+s*.19+.04*cos(a),.27+.669*v,.002+.002*sin(a)))
  for(let j=0;j<5;j++){
   strip(6,5,0xa88052,2,(a,v)=>backing(Math.PI+s*(v-.5)*.49,
    .422+.068*j+.059*v+.008*cos(a),.003+.002*sin(a)))
  }
 }
 for(const t of [.316,.79]){
  strip(28,3,0x3d251a,2,(a,v)=>backing(a,t+.076*v,.004+.002*sin(Math.PI*v)))
  strip(28,1,0xad8045,3,(a,v)=>backing(a,t+.023+.01*v,.0065))
 }
 strip(24,6,0x583520,2,(a,v)=>{
  const r=.046*cos(v*1.57)
  return [r*sin(a),length+.027*sin(v*1.57),r*cos(a)]
 })
 splint(strip,false,length)
 return mesh('ArmGuard')
}

export function kneeCop(){
 const {strip,mesh}=builder()
 for(const y of [-.042,.034])strip(24,1,0x472d1c,2,(a,v)=>[
  .078*sin(a),y+.016*v,.081*cos(a)])
 strip(24,9,0x949893,6,(a,v)=>{
  const f=Math.PI*.5*v
  return [.086*cos(f)*sin(a),.094*cos(f)*cos(a),.029+.078*sin(f)]
 })
 strip(24,3,0xb88a4e,3,(a,v)=>[.088*sin(a),.095*cos(a),.028+.008*v])
 splint(strip,true)
 // Leather turn-down and a criss-cross thong beneath the greave.
 // Batched with the plate so the closure always follows the shin.
 strip(28,5,0x65412c,2,(a,v)=>{
  const r=.062+.0035*Math.sin(3*v*Math.PI)
  return [r*sin(a),-.285+.083*v,(r+.001)*cos(a),.93+.08*sin(5*a)]
 })
 for(const sign of [-1,1]){
  strip(32,2,0xa77c4d,2,(a,v)=>{
   const r=.066+.001*sin(Math.PI*v)
   return [r*sin(a),-.263+.008*v+.016*sign*sin(a),r*cos(a)]
  })
  strip(8,7,0x8d603b,2,(a,v)=>[
   sign*(.022*v+.003*cos(a)),-.259-.036*v,.065+.004*sin(a)-.011*v*v])
 }
 return mesh('KneeCop')
}

export function trainingSword(){
 const {strip,mesh}=builder()
 // Blunted diamond section with a darker recessed fuller on both faces.
 const half=[[0,.0029,.49],[.22,.0033,.55],[.31,.005,1.18],[.39,.0049,.96],
  [.86,.002,.85],[.92,.0019,1.48],[1,.001,1.65]]
 const front=[...half.slice(1).reverse().map(([x,z,t])=>[-x,z,t]),...half]
 const profile=[...front,...front.slice().reverse().map(([x,z,t])=>[x,-z,t])]
 strip(profile.length,28,0xbfc7c7,6,(a,v,i)=>{
  const [x,z,tone]=profile[i],w=(.032-.014*v)*(1-.9*Math.max(0,15*v-14))
  const end=T.MathUtils.smoothstep(v,.6,.89)
  return [x*w,.075+.78*v,z,Math.abs(x)<.3?tone+end*.47:tone]
 })
 // A bronze socket covers the shoulder of the blade, with a pair of
 // peened heads on the cross. The working length stays unchanged.
 strip(18,5,0x96703d,3,(a,v)=>[.043*sin(a),.077+.025*v-.006*v*Math.abs(sin(a)),.016*cos(a)])
 for(const x of [-.058,.058])strip(10,6,0xddbb73,3,(a,v)=>[
  x+.006*cos(a)*sin(v*Math.PI),.082+.006*sin(a)*sin(v*Math.PI),.016*cos(v*Math.PI)])
 strip(10,18,0x483023,2,(a,v)=>[.02*sin(a),-.107+.183*v,.019*cos(a),.81+.14*cos(v*tau*9)])
 strip(10,12,0xa68a51,3,(a,v)=>[(v-.5)*.216,.077+.013*cos(a)+.019*(2*v-1)**2,.013*sin(a)])
 strip(18,9,0xb09054,3,(a,v)=>[.039*sin(a)*sin(v*Math.PI),-.129+.037*cos(v*Math.PI),.024*cos(a)*sin(v*Math.PI)])
 // Rolled guard terminals, ferrules, and wire wound around the grip.
 // Batch into the sword so the entire hilt follows the fist.
 for(const sign of [-1,1]){
  strip(12,5,0x926f39,3,(a,v)=>[
   sign*(.087+.021*v),.09+(.014+.006*v)*cos(a)+.006*v,(.014+.006*v)*sin(a)])
  strip(16,4,0xab8747,3,(a,v)=>[
   .022*sin(a),sign*.077-.015+.011*v,.021*cos(a)])
 }
 strip(6,108,0xa8804c,3,(a,v)=>{
  const turn=9*tau*v,r=.020+.0015*cos(a)
  return [r*sin(turn),-.084+.14*v+.0015*sin(a),.96*r*cos(turn)]
 })
 practiceGlove(strip,true)
 for(const sign of [-1,1])strip(14,5,0x604628,3,(a,v)=>[
  .018*cos(a)*v,-.129+.018*sin(a)*v,sign*(.026-.003*v)])
 // Flex across the flat. Pin the guard and rounded end, including
 // during the buckler reply. A static morph keeps the buffers reusable.
 const sword=mesh('PracticeBlade')
 const g=sword.geometry,p=g.getAttribute('position')
 const delta=new T.BufferAttribute(new Float32Array(3*p.count),3)
 for(let i=0;i<p.count;i++){
  const u=T.MathUtils.clamp((p.getY(i)-.115)/.74,0,1)
  delta.setZ(i,.016*sin(Math.PI*u)**2)
 }
 g.morphTargetsRelative=true
 g.morphAttributes.position=[delta]
 sword.updateMorphTargets()
 return sword
}

export function provisions(){
 const {strip,mesh}=builder()
 const rods=28
 const side=y=>.144+.062*(y/.31)**.72
 // Dark backing keeps pinholes between the individual willow courses local.
 strip(40,4,0x49280e,2,(a,v)=>{
  const y=.302*v,r=side(y)-.008
  return [r*sin(a),y,.91*r*cos(a)]
 })
 strip(36,1,0x5e381b,2,(a,v)=>[.14*sin(a)*v,0,.127*cos(a)*v])
 for(let i=0;i<rods;i++){
  const angle=tau*i/rods
  strip(6,7,0x9c6a3a,2,(a,v)=>{
   const y=.004+.3*v,r=side(y)
   return [r*sin(angle)+.005*sin(a),y,.91*r*cos(angle)+.005*cos(a),.8+.17*cos(a-angle)]
  })
 }
 for(let row=0;row<22;row++){
  const y=.011+row*.0136
  strip(rods*3,5,[0xa06b38,0x986235,0xb17b41,0x9b6330,0x956334][row%5],2,(a,v)=>{
   const over=cos(a*rods*.5+row*Math.PI)
   const r=side(y)+.006*over+.0055*cos(v*tau)
   return [sin(a)*r,y-.0074*sin(v*tau)+.001*sin(3*a+.4*row),.91*cos(a)*r,
           .83+.16*over+.14*cos(v*tau)+.08*sin(a*8+row)]
  })
 }
 // Two strands wind around a structural hoop at the actual grip height.
 for(let strand=0;strand<2;strand++){
  strip(168,6,strand?0xca9055:0x9e6939,2,(a,v)=>{
   const b=28*a+strand*Math.PI,r=.208+.006*sin(b)+.007*cos(v*tau)
   return [r*sin(a),.309+.005*cos(b)-.007*sin(v*tau),.91*r*cos(a),.93+.19*cos(v*tau)]
  })
 }
 const fruit=builder()
 // Small loaves and apples, varied by position rather than randomised per load.
 for(const [i,[x,y,z,r,tint]] of [
  [-.06,.301,-.077,.083,0xc79051],[.085,.298,-.062,.075,0xae6e38],
  [-.112,.303,.044,.047,0x8f3820],[-.025,.315,.077,.046,0xa34525],
  [.072,.312,.069,.047,0x929344],[.133,.303,.006,.041,0xc79a45],
  [.002,.358,-.005,.044,0x9d4624]
 ].entries()){
  const apple=i>1
  const shape=i===6?fruit.strip:strip
  shape(21,14,tint,7,(a,v,k,j)=>{
   const arc=sin(v*Math.PI),u=arc*r*(1+.04*cos(a*5+i))
   const vertical=-cos(v*Math.PI)
   const score=!apple&&v>.6&&Math.abs(sin(10*sin(a)*arc+2*cos(a)))<.26
   return [x+u*sin(a),y+r*(apple?vertical*.88-.13*(1-arc)**5:vertical*.78),
    z+u*cos(a)*.94,(score?1.44:.91)+.18*sin(a*3+i)*arc+.12*vertical]
  })
  if(apple)shape(5,1,0x583a1e,2,(a,v)=>[x+.002*sin(a)+.005*v,y+r*(.7+.34*v),z+.002*cos(a)])
 }
 const basket=mesh('Provisions')
 const apple=fruit.mesh('Apple')
 apple.geometry.translate(-.002,-.358,.005)
 apple.position.set(.002,.358,-.005)
 basket.add(apple)
 return basket
}

export function spearhead(){
 const {strip,mesh}=builder()
 strip(14,3,0x6a6b67,6,(a,v)=>{
  const r=.023-.007*v
  return [r*sin(a),-.125+.145*v,r*cos(a)]
 })
 for(const y of [-.112,-.099,-.032]){
  strip(14,2,0x9f8352,3,(a,v)=>[.024*sin(a),y+.006*v,.024*cos(a)])
 }
 const leaves=[[0,.014,.011],[.042,.041,.01],[.078,.037,.009],[.173,.013,.005],[.222,.0004,.0004]]
 strip(8,4,0xb7b8b2,6,(a,v,i,j)=>{
  const [y,w,d]=leaves[j]
  return [w*sin(a),y,d*cos(a)*(i%2?.59:1),i%2?.76:1.22]
 })
 return mesh('Spearhead')
}

// Keep the grip at the finger centre. The nocks, bindings and string
// follow the same bend in either hand.
export function bow(side=1){
 const {strip,mesh}=builder()
 const tip=stave(1,side)
 strip(12,42,0xa76c37,2,(a,v)=>{
  const t=2*v-1,r=.019-.012*Math.abs(t)**1.45
  const {x,y,z}=stave(t,side)
  return [x+r*sin(a),y,z+r*cos(a),.91+.26*cos(a+.6)]
 })
 strip(6,1,0xe2d3ad,1,(a,v)=>[tip.x+.0016*sin(a),tip.y*(2*v-1),tip.z+.0016*cos(a)])
 for(const s of [-1,1]){
  for(const [edges,rows,dye,kind,r,base,h] of [[9,4,0x493524,2,.009,.826,.025],[10,2,0xcfb279,1,.011,.794,.014]]){
   strip(edges,rows,dye,kind,(a,v)=>{
    const {x,y,z}=stave(s*(base+h*v)/tip.y,side)
    return [x+r*sin(a),y,z+r*cos(a)]
   })
  }
 }
 strip(12,15,0x49311d,2,(a,v,i,j)=>{
  const r=j%2?.022:.020
  return [r*sin(a),.18*v-.09,r*cos(a)]
 })
 return mesh('Bow')
}

export function arrows(){
 const {strip,mesh}=builder()
 const axis=(a,y,r)=>[.224+.022*y+r*sin(a),.61+y,-.188-.18*y+r*cos(a)]
 strip(18,6,0x603820,2,(a,v)=>axis(a,v*.47,.052+.028*v))
 for(const y of [.03,.368,.448])strip(18,2,0x362117,2,(a,v)=>axis(a,y+.021*v,.058+.059*y))
 strip(18,1,0x29150a,2,(a,v)=>axis(a,.469,.08*v))
 for(let i=0;i<9;i++){
  const theta=i*2.4,r=.017*Math.sqrt(i),h=.716+.042*sin(i*3.9)
  function shaft(a,y,w){
   const [x,b,z]=axis(theta,y,r*(1+y*.36))
   return [x+w*sin(a),b,z+w*cos(a)]
  }
  strip(6,1,0xb99350,2,(a,v)=>shaft(a,.45+(h-.45)*v,.004))
  strip(6,4,i%3?0xd6cbb9:0x82432a,1,(a,v,k)=>
   shaft(a+theta,h-.145+.12*v,k%2?.004:.005+.018*sin(v*2.8)))
 }
 return mesh('Arrows')
}

// A short sheathed sidearm hangs just behind the free arm. Position the
// cross and grip above the mouth of a leather-covered wooden scabbard.
export function sidearm(){
 const {strip,mesh}=builder()
 const section=(bottom,top,w,d,tint,kind,scale=1)=>{
  strip(12,2,tint,kind,(a,v)=>{
   const k=scale+(1-scale)*v
   return [w*k*sin(a),bottom+v*(top-bottom),d*k*cos(a)]
  })
 }
 section(-.666,0,.018,.036,0x4b291e,2,.32)
 section(-.685,-.622,.008,.016,0xa38754,3,.18)
 section(-.03,.009,.021,.038,0xa98953,3)
 for(const h of [-.106,-.067])section(h,h+.019,.022,.038,0x301b11,2)
 // Two short leather suspension straps run inboard to the belt.
 for(const s of [-1,1]){
  strip(8,4,0x51311b,2,(a,v)=>{
   const t=.066*v
   return [.011*sin(a)+.089*v,-.068+.155*v,.026*s+.032*v+t*s+.006*cos(a)]
  })
 }
 section(.006,.029,.016,.103,0x9c9a90,6)
 section(.024,.167,.016,.018,0x4c2d20,2)
 for(let j=0;j<9;j++)section(.031+.014*j,.035+.014*j,.017,.019,0x825137,2)
 strip(16,10,0xb9a270,3,(a,v)=>{
  const r=.035*sin(v*Math.PI)
  return [.61*r*sin(a),.181-.035*cos(v*Math.PI),r*cos(a)]
 })
 return mesh('Sidearm')
}
