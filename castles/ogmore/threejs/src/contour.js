// Walk the actual indexed terrain at the wet edge. Use edge IDs rather
// than rounded coordinates so the dense landing meshes join exactly.
export function contours(geometry){
 const p=geometry.attributes.position.array,index=geometry.index.array
 const level=4.407,points=new Map(),out=new Map(),incoming=new Set()
 function edge(i,j){
  const key=Math.min(i,j)*p.length+Math.max(i,j)
  if(!points.has(key)){
   const a=3*i,b=3*j,t=(level-p[a+1])/(p[b+1]-p[a+1])
   points.set(key,[p[a]+t*(p[b]-p[a]),-p[a+2]-t*(p[b+2]-p[a+2])])
  }
  return key
 }
 for(let k=0;k<index.length;k+=3){
  const a=index[k],b=index[k+1],c=index[k+2]
  const A=p[3*a+1]>level,B=p[3*b+1]>level,C=p[3*c+1]>level
  if(A===B&&B===C)continue
  let first,last
  if(A!==B){if(B)first=edge(a,b);else last=edge(a,b)}
  if(B!==C){if(C)first=edge(b,c);else last=edge(b,c)}
  if(C!==A){if(A)first=edge(c,a);else last=edge(c,a)}
  out.set(first,last);incoming.add(last)
 }
 const paths=[]
 function walk(start){
  const path=[]
  let key=start,d=0,prev
  for(;;){
   const [x,y]=points.get(key)
   if(prev)d+=Math.hypot(x-prev[0],y-prev[1])
   prev=[x,y,d];path.push(prev)
   if(!out.has(key))break
   const next=out.get(key);out.delete(key);key=next
  }
  if(d>4)paths.push(path)
 }
 for(const key of Array.from(out.keys()))if(!incoming.has(key))walk(key)
 while(out.size)walk(out.keys().next().value)
 return paths.sort((a,b)=>b.at(-1)[2]-a.at(-1)[2])
}
export function point(line,s){
 let i=0,j=line.length-1
 if(s<=0)return line[0]
 if(s>=line[j][2])return line[j]
 while(j-i>1){
  const k=(i+j)>>1
  if(line[k][2]<=s)i=k
  else j=k
 }
 const [x,y,d]=line[i],[u,v,e]=line[j],t=(s-d)/(e-d)
 return [x+t*(u-x),y+t*(v-y)]
}
