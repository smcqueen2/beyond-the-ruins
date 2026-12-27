import * as T from 'three'

// Cilgerran's far bank crosses the sparse outer terrain grid diagonally.
// Add a gravel and turf slope between its samples, on the far shore alone.
// The ground elevations, measured heights and river mesh are unchanged.
export function teifiBank(site,scene,land){
  if(site.id!=='cilgerran'||!site.bounce?.ground||!site.water)return
  const [cx,cy,bearing,level,width]=site.water
  const a=bearing*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
  const p=land.land.geometry.attributes.position,guard=site.bounce.ground.bound+11
  const {min,max,abs,sin,floor,ceil}=Math,{smoothstep}=T.MathUtils
  const start=40,end=156,grade=.35
  // Some long triangles carry a nearly vertical submerged normal back
  // over the turf. Ease those extreme display normals towards the bank
  // grade. The inner collar excludes triangles on the lighting footprint.
  const n=land.land.geometry.attributes.normal
  const up=new T.Vector3(),bank=new T.Vector3()
  const position=[],color=[],wear=[],uv=[],index=[]
  // Match the original .35 bank pitch and turn beneath its 2.1 m lip.
  const profile=[[-.08,-.028],[1.25,.437],[4.9,1.714],[6.2,2.03],[8.7,2.065],[12.5,-.25]]
  for(const sign of [-1,1]){
    const bound=[]
    for(let i=start;i<=end;i++){
      const u=sign*i
      bound[i]=sign>0?(guard-cy-u*s)/-c:(guard-cx-u*c)/s
    }
    // A shelf rising no faster than grade must stay below the existing
    // dry vertices. Keep wet vertices clear of its submerged toe as well.
    const size=Math.sqrt(p.count)
    for(let row=0;row<size;row++){
      // Positive chainage reaches the north edge, negative the east.
      const extent=sign>0?-p.getZ(row*size):p.getX(row)
      if(extent<guard-.5)continue
      for(let col=0;col<size;col++){
        const k=sign>0?row*size+col:col*size+row
        const h=p.getY(k)-level
        if(h>3.2||h< -14)continue
        const x=p.getX(k)-cx,y=-p.getZ(k)-cy
        const along=sign*(x*c+y*s),across=x*s-y*c
        if(along<start||along>end||across<8||across>width+32)continue
        if(max(x+cx,y+cy)>guard+6&&n.getY(k)<.97){
          const u=sign*along
          const bend=smoothstep(along,56,245)*(17*sin(u*.015)+9*sin(u*.022))
          const shore=1-smoothstep(abs(across-width-bend),8,16)
          const reach=smoothstep(along,start,55)*(1-smoothstep(along,139,end))
          const steep=1-smoothstep(n.getY(k),.76,.97)
          const weight=shore*reach*steep*(1-smoothstep(h,2.35,3.2))
          if(weight>0){
            const pitch=grade-(grade-.07)*smoothstep(h,1.5,2.1)
            bank.set(-pitch*s,1,-pitch*c).normalize()
            up.fromBufferAttribute(n,k).lerp(bank,weight).normalize()
            n.setXYZ(k,up.x,up.y,up.z)
          }
        }
        if(h>2.065)continue
        // Reserve the submerged toe plus five centimetres of margin.
        const limit=across+.13-max(h,0)/grade
        for(let i=floor(along);i<=ceil(along);i++)bound[i]=max(bound[i],limit)
      }
    }
    const count=profile.length
    for(let i=start;i<=end;i++){
      const u=i*sign
      const bend=smoothstep(i,56,245)*(17*sin(u*.015)+9*sin(u*.022))
      let edge=width+bend-.25
      for(let j=max(start,i-14);j<=min(end,i+14);j++)edge=max(edge,bound[j]-.21*abs(i-j))
      const fade=smoothstep(i,start,55)*(1-smoothstep(i,139,end))
      const first=position.length/3
      for(const [distance,rise] of profile){
        const v=edge+distance,x=cx+c*u+s*v,y=cy+s*u-c*v
        position.push(x,level+rise-2.24*(1-fade),-y)
        // treeShade enables vertex colours on the shared material.
        // Damp gravel fades into unshaded turf above the waterline.
        const light=.84+.16*smoothstep(rise,0,1.65)
        color.push(light,light,light)
        wear.push(0,1-smoothstep(rise,.39,1.65))
        uv.push(x/4,y/4)
      }
      if(i===start)continue
      for(let k=first-count;k<first-1;k++){
        const l=k+count
        if(sign>0)index.push(k,k+1,l,k+1,l+1,l)
        else index.push(k,l,k+1,k+1,l,l+1)
      }
    }
  }
  n.needsUpdate=true
  const geometry=new T.BufferGeometry()
  for(const [name,data,size] of [['position',position,3],['color',color,3],['wear',wear,2],['uv',uv,2]]){
    geometry.setAttribute(name,new T.Float32BufferAttribute(data,size))
  }
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  const mesh=new T.Mesh(geometry,land.land.material)
  mesh.receiveShadow=true
  mesh.name='Far bank of the Teifi'
  scene.add(mesh)
  return mesh
}
