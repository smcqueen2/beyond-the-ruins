import * as T from 'three'

// Where a solid pier runs into the underside of the deck, a timber tip
// may already be inside it. A downward ray from that tip misses the cap.
function seated(site,x,y,bed,joint){
  for(const [outline,bottom,top] of site.solids||[]){
    if(top<=bed||bottom>joint)continue
    let inside=false
    for(let i=0,j=outline.length-1;i<outline.length;j=i++){
      const [a,b]=outline[i],[c,d]=outline[j]
      if((b>y)!==(d>y)&&x<a+(y-b)*(c-a)/(d-b))inside=!inside
    }
    if(inside)return true
  }
  return false
}

// The fixed timber piles in dressCourt stop 4.2 m below the deck. Only
// continue exposed ends in deeper cuts, below the original span. The
// modern bridges, lifting leaves and their hinges are separate objects.
export function trestles(site,scene,fixed,height){
  if(!site.paths.some(row=>row[7]==='bridge'))return []
  const support=fixed.find(m=>m.material.surfaceId===4&&!m.userData.option)
  if(!support)return []
  // Test the actual river and moat outlines. No framing below water.
  const wet=scene.children.filter(m=>m.isMesh&&(m.material.userData.clock||
    site.pool&&m.geometry.type==='ShapeGeometry'&&m.position.y===site.pool[1]))
  for(const plane of wet)plane.updateWorldMatrix(true,false)
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
  const xyz=[],colour=[],indices=[]
  for(const [x,y,X,Y,w,z=0,Z=0,kind,leaf=0] of site.paths){
    if(kind!=='bridge')continue
    const length=Math.hypot(X-x,Y-y),remain=length-Math.abs(leaf)
    if(remain<=.02)continue
    const c=(X-x)/length,s=(Y-y)/length
    const count=Math.ceil(remain/1.72),edge=w/2-.156
    for(let j=1;j<=count;j+=3){
      // Mirror the fixed posts in props.js, counting from the leaf end.
      const f=(Math.abs(leaf)+remain*j/count)/length,t=leaf<0?1-f:f
      const a=x+t*(X-x),b=y+t*(Y-y),h=z+t*(Z-z),joint=h-4.2
      const at=(u,v)=>[a+c*u-s*v,b+s*u+c*v]
      const feet=[]
      for(const v of [-edge,edge]){
        const [e,n]=at(0,v)
        const bed=height(e,n)
        if(bed>joint-.025||seated(site,e,n,bed,joint))continue
        ray.ray.origin.set(e,joint+100,-n)
        if(ray.intersectObjects(wet,false).some(hit=>hit.point.y>=joint))continue
        let low=Infinity,high=-Infinity
        for(const u of [-.12,0,.12])for(const d of [-.13,0,.13]){
          const bed=height(...at(u,v+d))
          low=Math.min(low,bed)
          high=Math.max(high,bed)
        }
        feet.push({v,low,high})
      }
      if(!feet.length)continue
      // A squared timber lying in the cross section of the bridge. Use
      // the same disjoint quad fans as the oak measurement in timber.js.
      function beam(v,z,V,Z,width,depth,offset=0,base=-Infinity){
        const r=width/(2*Math.hypot(V-v,Z-z)),dv=(Z-z)*r,dz=(v-V)*r
        const ends=[[v+dv,z+dz],[V+dv,Z+dz],[V-dv,Z-dz],[v-dv,z-dz]]
        function face(...corners){
          const i=xyz.length/3
          for(const k of corners){
            const [across,level]=ends[k%4]
            const [e,n]=at(offset+(k<4?-.5:.5)*depth,across)
            xyz.push(e,level,-n)
            const damp=1-T.MathUtils.smoothstep(level-base,.02,.75)
            colour.push(.92-.56*damp,.89-.45*damp,.86-.51*damp)
          }
          indices.push(i,i+1,i+2,i,i+2,i+3)
        }
        face(3,2,1,0)
        face(4,5,6,7)
        for(let i=0;i<4;i++){
          const j=(i+1)%4
          face(i,j,j+4,i+4)
        }
      }
      // Seat every corner below its own patch of ground. Inset the
      // splice by 1 mm on each face so the upper timber cannot shimmer.
      for(const {v,low} of feet)beam(v,low-.09,v,joint+.046,.258,.238,0,low)
      if(feet.length!==2)continue
      const depth=joint-Math.max(...feet.map(p=>p.high))
      if(depth<.12)continue
      const tie=level=>{
        for(const side of [-1,1])beam(-edge-.1,level,edge+.1,level,.207,.133,side*.177)
      }
      tie(joint)
      if(depth<1.3)continue
      // Stagger the two diagonal braces on opposite faces. On high
      // trestles split the lower frame into short, tied stages.
      const stages=Math.ceil((depth-.32)/3.7)
      let above=h-.69
      for(let k=0;k<=stages;k++){
        const below=joint-k*(depth-.32)/stages
        if(k)tie(below)
        if(above-below>1.52)for(const side of [-1,1]){
          beam(-side*edge,below,side*edge,above,.168,.113,side*.158)
        }
        above=below
      }
    }
  }
  if(!xyz.length)return []
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colour,3))
  g.setAttribute('uv',new T.BufferAttribute(new Float32Array(xyz.length*2/3),2))
  g.setIndex(indices)
  g.computeVertexNormals()
  g.computeBoundingBox()
  const mesh=new T.Mesh(g,support.material)
  mesh.name='Bridge trestles'
  mesh.castShadow=mesh.receiveShadow=true
  scene.add(mesh)
  return [mesh]
}
