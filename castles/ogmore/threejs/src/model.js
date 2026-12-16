import * as T from 'three'
import plan from './Layout.json'
export {plan}
export const scene=new T.Scene(), pi=Math.PI, V=(x,y,z)=>new T.Vector3(x,z,-y)
import rig from './rig.json'
let seed=rig.seeds.architecture
export function stream(id){seed=rig.seeds[id]}
export function rand(a=0,b=1){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a+(b-a)*seed/4294967296}
export const clamp=x=>Math.min(1,Math.max(0,x))
export const tex={}
export async function load(){
 const loader=new T.TextureLoader()
 await Promise.all(Object.entries(ASSETS).map(async ([key,src])=>{
  if(key=='land')return
  let t=tex[key]=await loader.loadAsync(src)
  if(!key.endsWith('nor_gl'))t.colorSpace=T.SRGBColorSpace
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4
 }))
}
const batches=new Map()
let panel=null
export function cloth(spec){panel=spec}
let region='', hook=null
export function zone(name){region=name}
export function collect(fn){hook=fn}
export function key(points){
 let h=2166136261,k=1013904223
 for(const p of points)for(let a of [p.x,p.y,p.z]){
  const i=Math.round(a*100000)
  h=Math.imul(h^i,16777619);k=Math.imul(k+i,1664525)^h
 }
 return (h>>>0).toString(36)+'-'+(k>>>0).toString(36)
}
export function surface(map,size,color=0xffffff,norm=0,roughness=.89){
 let m=new T.MeshStandardMaterial({vertexColors:true,color,roughness,side:T.DoubleSide})
 if(map)m.map=tex[map+'-Diffuse']
 if(norm){m.normalMap=tex[map+'-nor_gl'];m.normalScale.setScalar(norm)}
 m.scaleM=size;m.surfaceId=batches.size
 batches.set(m,{v:[],u:[],c:[],i:[],lm:[]})
 return m
}
const variants=new Map()
let layer=''
export function option(name=''){layer=name}
export function flush(){
 const entries=Array.from(batches,([m,b])=>[m,b,''])
 for(const [group,map] of variants)for(const [m,b] of map)entries.push([m,b,group])
 for(let [m,b,group] of entries){
  if(!b.v.length)continue
  let g=new T.BufferGeometry()
  for(let [n,a,k] of [['position',b.v,3],['uv',b.u,2],['color',b.c,3]])g.setAttribute(n,new T.Float32BufferAttribute(a,k))
  if(b.lm.length)g.setAttribute('bakeUV',new T.Float32BufferAttribute(b.lm,2))
  g.setIndex(b.i);g.computeVertexNormals()
  if(b.panels)g.userData.panels=b.panels
  let obj=new T.Mesh(g,m);obj.userData.option=group;obj.receiveShadow=true;obj.castShadow=true;scene.add(obj)
 }
 batches.clear();variants.clear()
}
export function face(m,pts,tone=1,uv=null){
 let map=batches
 if(layer){
  if(!variants.has(layer))variants.set(layer,new Map())
  map=variants.get(layer)
  if(!map.has(m))map.set(m,{v:[],u:[],c:[],i:[],lm:[]})
 }
 let b=map.get(m),i=b.v.length/3
 if(!uv){
  const d=pts[1].clone().sub(pts[0]).normalize()
  const n=pts.at(-1).clone().sub(pts[0]);n.addScaledVector(d,-d.dot(n)).normalize()
  uv=pts.map(p=>[d.dot(p),n.dot(p)])
 }
 const c=typeof tone=='number'?new T.Color(tone,tone,tone):tone
 if(panel&&m.fabric){
  b.panels??=[]
  const last=b.panels.at(-1)
  if(last?.spec===panel)last.end=i+pts.length
  else b.panels.push({spec:panel,start:i,end:i+pts.length})
 }
 if(region&&hook)hook(key(pts),region,m,pts,c,b)
 pts.forEach((p,j)=>{
  b.v.push(p.x,p.y,p.z);b.u.push(uv[j][0]/m.scaleM,uv[j][1]/m.scaleM);b.c.push(c.r,c.g,c.b)
  if(j>1)b.i.push(i,i+j-1,i+j)
 })
}
export function beam(a,b,width,m,depth=width,tone=1){
 const u=b.clone().sub(a).normalize()
 const v=new T.Vector3().crossVectors(u,Math.abs(u.y)>.99?V(1,0,0):V(0,0,1)).normalize()
 const n=new T.Vector3().crossVectors(v,u).normalize().multiplyScalar(depth/2)
 v.multiplyScalar(width/2)
 const r=[v.clone().add(n),n.clone().sub(v),v.clone().add(n).negate(),v.clone().sub(n)]
 const e=r.map(p=>p.clone().add(a)),f=r.map(p=>p.clone().add(b))
 for(let j=0;j<4;j++){let k=(j+1)%4;face(m,[e[j],f[j],f[k],e[k]],tone)}
 face(m,e.slice().reverse(),tone);face(m,f,tone)
}
// Local XY in metres, front towards -Y. Global XY corresponds to OS east and north.
export class Frame{
 constructor(x,y,a=0){Object.assign(this,{x,y,a,c:Math.cos(a),s:Math.sin(a)})}
 pt(x,y,z){return V(this.x+x*this.c-y*this.s,this.y+x*this.s+y*this.c,z)}
 sub(x,y,a=0){const p=this.pt(x,y,0);return new Frame(p.x,-p.z,this.a+a)}
 face(m,p,t=1,uv){face(m,p.map(q=>this.pt(...q)),t,uv)}
 beam(a,b,w,m,d,t){beam(this.pt(...a),this.pt(...b),w,m,d,t)}
 box(m,x,y,z,w,d,h,t=1){
  if(w<=0||d<=0||h<=0)return
  const a=x-w/2,b=x+w/2,c=y-d/2,e=y+d/2,l=z-h/2,r=z+h/2
  let bottom=[[a,c],[b,c],[b,e],[a,e]].map(([i,j])=>this.pt(i,j,l)),top=bottom.map(p=>p.clone().add(V(0,0,h)))
  for(let i=0;i<4;i++){let j=(i+1)%4;face(m,[bottom[i],bottom[j],top[j],top[i]],t)}
  face(m,bottom.reverse(),t);face(m,top,t)
 }
 // Convex XZ section extruded in Y, in counter-clockwise order as seen from front.
 prism(m,poly,y0,y1,t=1){
  let a=poly.map(([x,z])=>this.pt(x,y0,z)),b=poly.map(([x,z])=>this.pt(x,y1,z))
  face(m,a,t,poly);face(m,b.slice().reverse(),t,poly.slice().reverse())
  for(let i=0;i<a.length;i++){let j=(i+1)%a.length;face(m,[a[i],b[i],b[j],a[j]],t)}
 }
}
export function span([a,b],[c,d]){return [new Frame((a+c)/2,(b+d)/2,Math.atan2(d-b,c-a)),Math.hypot(c-a,d-b)]}
export function axis(p){let [f,w]=span(p[0],p[1]),d=span(p[1],p[2])[1];return [f.sub(0,d/2),w,d]}
export function sides(f,w,d){
 return [[f.sub(0,-d/2),w],[f.sub(w/2,0,pi/2),d],[f.sub(0,d/2,pi),w],[f.sub(-w/2,0,-pi/2),d]]
}

