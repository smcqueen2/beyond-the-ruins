const {sin,cos,PI}=Math

// One transparent draw for all contact patches on an animal or flock.
export function contacts(T,root,pads,label='Flock contacts'){
  const g=new T.BufferGeometry(),indices=[]
  const size=pads*13
  const xyz=new T.BufferAttribute(new Float32Array(size*3),3).setUsage(T.DynamicDrawUsage)
  const rgba=new T.BufferAttribute(new Float32Array(size*4),4).setUsage(T.DynamicDrawUsage)
  for(let j=0;j<size;j+=13)for(let i=1;i<=12;i++)indices.push(j,j+1+i%12,j+i)
  g.setAttribute('position',xyz);g.setAttribute('color',rgba);g.setIndex(indices)
  const material=new T.MeshBasicMaterial({transparent:true,depthWrite:false,vertexColors:true,color:0x090604})
  const mesh=new T.Mesh(g,material)
  mesh.name=label
  mesh.boundingSphere=new T.Sphere(new T.Vector3(),1.55)
  root.add(mesh)
  let j=0
  return {
    begin(){j=0},
    add(x,y,z,w,d,c,s,a,b,opacity){
      for(let i=0;i<=12;i++){
        const u=i?w*cos(i*PI/6):0,v=i?d*sin(i*PI/6):0
        const dx=u*c+v*s,dz=v*c-u*s
        xyz.setXYZ(j,x+dx,y+a*dx+b*dz+.003,z+dz)
        rgba.setXYZW(j++,1,1,1,i?0:opacity)
      }
    },
    end(){xyz.needsUpdate=rgba.needsUpdate=true}
  }
}
