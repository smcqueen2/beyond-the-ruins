import * as T from 'three'
import {scene,V,tex} from '@og/model.js'

// Moving fittings, separate from the masonry lightmap. Only fit leaves
// where they can fold against the reveal clear of the falling grille.
export function doors(route){
  const {width,d,h,z,s,c,gate:[x,y]}=route
  const r=width/2,pivot=-d*.29+.32,span=r-.158
  if(d/2-pivot<span+.2)return ()=>{}
  const spring=Math.min(2.9,h-r-.7)
  const root=new T.Group(),leaves=[]
  root.name='Gate doors'
  root.position.copy(V(x,y,z))
  root.rotation.y=Math.atan2(s,c)
  scene.add(root)
  const oak=new T.MeshStandardMaterial({map:tex['medieval_wood-Diffuse'],normalMap:tex['medieval_wood-nor_gl'],roughness:.89})
  const wrought=new T.MeshStandardMaterial({color:0x484139,roughness:.59,metalness:.36})
  const plank=new T.BoxGeometry(),stud=new T.BoxGeometry()
  const ring=new T.TorusGeometry(.093,.015,6,20)
  for(const side of [-1,1]){
    const leaf=new T.Group(),wood=[],iron=[]
    leaf.position.set(side*(span+.006),0,-pivot)
    leaf.scale.x=-side
    root.add(leaf)
    leaves.push(leaf)
    const part=(list,x,y,z,w,h,d,color=0xffffff,tilt=0)=>{
      const m=new T.Matrix4().makeRotationZ(tilt)
      m.scale(new T.Vector3(w,h,d)).setPosition(x,y,z)
      list.push([m,new T.Color(color)])
    }
    const n=Math.ceil(span/.208),pitch=span/n
    for(let i=0;i<n;i++){
      const x=(i+.5)*pitch,height=spring+Math.sqrt(Math.max(0,(r-.105)**2-(span-x)**2))-.14
      part(wood,x,.062+height*.5,0,pitch-.006,height,.122,[0xceb796,0xbaa181,0xb7a085,0xd1b99e][(i+(side+1))%4])
    }
    for(const height of [.36,spring*.56,spring-.18]){
      part(wood,span*.5,height+.025,-.095,span,.166,.07,0x927960)
      part(iron,span*.427,height,.075,span*.88,.079,.029)
      part(iron,.019,height,.047,.088,.24,.095)
      part(iron,span*.86,height,.075,.114,.114,.031,0xffffff,Math.PI/4)
      for(let i=0;i<n-1;i++)part(iron,(i+.52)*pitch,height,.097,.033,.033,.023,0xd9c49a,Math.PI/4)
    }
    part(iron,span-.185,1.25,.082,.132,.17,.04)
    part(iron,span-.185,1.25,.121,.045,.048,.107)
    for(const [parts,geo,mat] of [[wood,plank,oak],[iron,stud,wrought],[[],ring,wrought]]){
      const o=parts.length?new T.InstancedMesh(geo,mat,parts.length):new T.Mesh(geo,mat)
      if(parts.length)parts.forEach(([m,color],i)=>{o.setMatrixAt(i,m);o.setColorAt(i,color)})
      else o.position.set(span-.185,1.162,.137)
      o.castShadow=o.receiveShadow=true
      leaf.add(o)
    }
  }
  return (visible,open)=>{
    root.visible=visible
    // Close behind the grille. Hold the interior open until it is down.
    const angle=T.MathUtils.smoothstep(open,0,.62)*Math.PI/2
    leaves[0].rotation.y=angle
    leaves[1].rotation.y=-angle
  }
}
