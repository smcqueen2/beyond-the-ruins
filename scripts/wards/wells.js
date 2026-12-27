import * as T from 'three'

// Additional joinery beneath the two slate faces in dressCourt. Keep the
// measured opening, winding gear and the original light-map charts intact.
export function wellFrames(site,scene,model){
  const extra=[]
  for(const [kind,x,y,bearing=0,z=0] of site.details||[]){
    if(kind!=='well')continue
    // The vertices are local east, north and height, in metres.
    const points=[],indices=[],uv=[],colors=[]
    function quad(a,b,c,d,shade){
      const i=points.length/3
      const dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])
      // Take a clean strip of a single oak board along the longer edge.
      const u=.05+.1*((i/4*7)%10),v=.704+.009*Math.sin(i)
      const across=dist(a,b)<dist(a,d)
      for(const [j,p] of [a,b,c,d].entries()){
        points.push(p[0],p[2],-p[1])
        const r=j===1||j===2?1:-1,s=j>=2?1:-1
        uv.push(u+(across?r:s)*.033,v+(across?s:r)*.084)
        colors.push(shade,shade,shade)
      }
      indices.push(i,i+1,i+2,i,i+2,i+3)
    }
    function add(name,slot,tint){
      const {map,normalMap,clippingPlanes}=model.find(o=>o.material.surfaceId===slot).material
      const m=new T.MeshStandardMaterial({vertexColors:true,color:tint,roughness:.92,clippingPlanes,clipShadows:true})
      m.map=map;m.normalMap=normalMap;m.normalScale.setScalar(.4)
      m.surfaceId=slot // Follow the existing timber or stone cut in both passes.
      const g=new T.BufferGeometry()
      for(const [key,data,size] of [['position',points,3],['uv',uv,2],['color',colors,3]]){
        g.setAttribute(key,new T.Float32BufferAttribute(data,size))
        data.length=0
      }
      g.setIndex(indices.slice());indices.length=0
      g.computeVertexNormals()
      const obj=new T.Mesh(g,m)
      obj.name=name;obj.position.set(x,z,-y);obj.rotation.y=bearing*Math.PI/180
      obj.castShadow=obj.receiveShadow=true
      scene.add(obj)
      extra.push(obj)
    }
    function beam(a,b,c,d,h,k,depth,tone=1){
      const span=[[a,c,h],[b,c,h],[b,d,k],[a,d,k]]
      const lower=span.map(([u,v,w])=>[u,v,w-depth])
      for(let i=0;i<4;i++){
        const n=(i+1)%4
        quad(lower[i],lower[n],span[n],span[i],tone)
      }
      quad(...span,tone)
      quad(...lower.reverse(),.79*tone)
    }
    const pitch=v=>3.17-.65*Math.abs(v)/.98
    beam(-1.398,1.398,-.087,.087,3.042,3.042,.222)
    for(const sign of [-1,1]){
      const post=sign*.97
      beam(post-.079,post+.079,-.75,.75,2.58,2.58,.128,.91)
      const slope=(a,b,c,d,drop,depth,tone)=>{
        const [u,v]=sign<0?[-d,-c]:[c,d]
        beam(a,b,u,v,pitch(u)-drop,pitch(v)-drop,depth,tone)
      }
      slope(-1.375,1.375,.802,.914,.136,.106,.87)
      for(const r of [-1.373,-.97,0,.97,1.373]){
        const w=Math.abs(r)>1?.039:.061
        slope(r-w,r+w,0,.956,.029,.119)
      }
      // Recessed timber lining under the slate, with narrow shadow lines.
      for(let i=0;i<5;i++)slope(-1.424,1.424,i*.194,i*.194+.19,.003,.03,.79+.11*Math.cos(i*7.4))
    }
    add('Well frame',4,0xd8c8b3)

    // Back the open bed and wedge joints of the 14-sided ring, just
    // behind the stone faces. Keep the centre clear down to the shaft.
    for(let j=0;j<56;j++){
      const p=(i,r,h)=>[r*Math.cos(i*Math.PI/28),r*Math.sin(i*Math.PI/28),h]
      const a=p(j,.991,.887),b=p(j+1,.991,.887)
      const c=p(j+1,.683,.887),d=p(j,.683,.887)
      quad(p(j,.991,.018),p(j+1,.991,.018),b,a,.86)
      quad(p(j+1,.683,.018),p(j,.683,.018),d,c,.58)
      quad(a,b,c,d,1)
    }
    add('Well joints',12,0x8c969e)
  }
  return extra
}
