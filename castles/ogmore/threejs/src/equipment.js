import * as T from 'three'

const tau=2*Math.PI
const {sin,cos}=Math
// Build only when the associated close model loads. Index all parts of a
// prop together so woven rows, fruit and wood share the existing dress shader.
function builder(){
 const xyz=[],rgb=[],surface=[],index=[],colour=new T.Color()
 function strip(edges,rows,shade,kind,point){
  colour.setHex(shade)
  for(let j=0;j<=rows;j++){
   for(let i=0;i<edges;i++){
    const [x,y,z,tone=1]=point(i*tau/edges,j/rows,i,j)
    const n=xyz.length/3,m=i+1===edges?n+1-edges:n+1
    xyz.push(x,y,z)
    rgb.push(colour.r*tone,colour.g*tone,colour.b*tone)
    surface.push(kind)
    if(j)index.push(n-edges,m-edges,m,n-edges,m,n)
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
 // Small loaves and apples, varied by position rather than randomised per load.
 for(const [i,[x,y,z,r,tint]] of [
  [-.06,.301,-.077,.083,0xc79051],[.085,.298,-.062,.075,0xae6e38],
  [-.112,.303,.044,.047,0x8f3820],[-.025,.315,.077,.046,0xa34525],
  [.072,.312,.069,.047,0x929344],[.133,.303,.006,.041,0xc79a45],
  [.002,.358,-.005,.044,0x9d4624]
 ].entries()){
  const apple=i>1
  strip(21,14,tint,7,(a,v,k,j)=>{
   const arc=sin(v*Math.PI),u=arc*r*(1+.04*cos(a*5+i))
   const vertical=-cos(v*Math.PI)
   const score=!apple&&v>.6&&Math.abs(sin(10*sin(a)*arc+2*cos(a)))<.26
   return [x+u*sin(a),y+r*(apple?vertical*.88-.13*(1-arc)**5:vertical*.78),
    z+u*cos(a)*.94,(score?1.44:.91)+.18*sin(a*3+i)*arc+.12*vertical]
  })
  if(apple)strip(5,1,0x583a1e,2,(a,v)=>[x+.002*sin(a)+.005*v,y+r*(.7+.34*v),z+.002*cos(a)])
 }
 return mesh('Provisions')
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
