// Recover a periodic height field from the existing OpenGL stone scan.
// Solve screened Poisson on a hierarchy of grids. Screen out the drift of
// the scanned wall so grazing views don't shift the entire facade.
import sharp from 'sharp'
import fs from 'node:fs/promises'
const n=1024
const normal=await sharp('assets/old_stone_wall-nor_gl.jpg').resize(n,n).raw().toBuffer()
let h=new Float32Array(1)
for(let size=2;size<=n;size*=2){
 const stride=n/size,a=new Float32Array(size*size),dx=a.slice(),dy=a.slice(),div=a.slice()
 const mask=size-1
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const k=(y*n+x)*3,i=Math.floor(y/stride)*size+Math.floor(x/stride)
  const z=Math.max(38,normal[k+2]-127.5)*stride
  dx[i]-=(normal[k]-127.5)/z
  dy[i]+=(normal[k+1]-127.5)/z
 }
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=y*size+x
  a[i]=h[(y>>1)*(size>>1)+(x>>1)]
  div[i]=.5*(dx[y*size+((x+1)&mask)]-dx[y*size+((x-1)&mask)]+dy[((y+1)&mask)*size+x]-dy[((y-1)&mask)*size+x])
 }
 const weight=1/(4+(stride/19)**2)
 for(let iter=0;iter<26;iter++)for(let y=0;y<size;y++){
  const u=((y+1)&mask)*size,v=((y-1)&mask)*size,b=y*size
  for(let x=0;x<size;x++){
   const i=b+x
   a[i]=weight*(a[b+((x+1)&mask)]+a[b+((x-1)&mask)]+a[u+x]+a[v+x]-div[i])
  }
 }
 h=a
}
const rgb=Buffer.alloc(3*n*n)
const at=(x,y)=>h[(y&(n-1))*n+(x&(n-1))]
const saturate=a=>Math.max(0,Math.min(255,Math.round(a)))
for(let y=0;y<n;y++)for(let x=0;x<n;x++){
 const k=y*n+x
 let ao=0
 for(const [i,j] of [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]]){
  let slope=0
  for(const d of [2,5,10,19,32])slope=Math.max(slope,(at(x+i*d,y+j*d)-h[k])/(d*Math.hypot(i,j)))
  ao+=slope/Math.sqrt(1+slope*slope)
 }
 rgb[k*3]=saturate(128+15*h[k])
 rgb[k*3+1]=saturate(255-ao*39)
 rgb[k*3+2]=saturate(128+15*(h[k]-.25*(at(x+2,y)+at(x-2,y)+at(x,y+2)+at(x,y-2))))
}
await fs.mkdir('work',{recursive:true})
await sharp(rgb,{raw:{width:n,height:n,channels:3}}).png().toFile('work/relief.png')
