import * as T from 'three'
// Seamless river-space tile. Red carries clusters of bubbles, green holds
// narrow foam threads, blue contains broad surface undulations.
export function driftMap(){
 const n=1024,c=document.createElement('canvas')
 c.width=n;c.height=n
 const ctx=c.getContext('2d')
 ctx.fillStyle='#000';ctx.fillRect(0,0,n,n)
 let seed=91631
 const r=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
 ctx.globalCompositeOperation='lighter'
 function dab(x,y,w,h,f){
  x=(x+n)%n;y=(y+n)%n
  for(let u=x-w<0?1:0;u>=(x+w>=n?-1:0);u--)
   for(let v=y-h<0?1:0;v>=(y+h>=n?-1:0);v--){
    ctx.beginPath();ctx.ellipse(x+u*n,y+v*n,w,h,0,0,2*Math.PI);ctx.fillStyle=f;ctx.fill()
   }
 }
 for(let i=0;i<430;i++){
  const x=r()*n,y=r()*n,scale=.38+1.35*r()**3
  const length=scale*(10+50*r()),w=scale*(.72+2.85*r())
  if(i%3===0)dab(x,y,length*.87,w*.58,'rgba(0,255,0,.35)')
  for(let j=0;j<15;j++){
   const a=(r()-.5)*length*1.85,b=(r()+r()-1)*w*2+.12*w*Math.sin(a)
   const size=(.34+1.22*r()**2)*Math.sqrt(scale)
   dab(x+a,y+b,size*(1+1.9*r()),size,'rgba(255,0,0,'+(.39+.61*r())+')')
  }
 }
 for(let i=0;i<520;i++){
  const x=n*r(),y=n*r(),w=7+r()*23,h=3+r()*8
  for(let j=1;j<=5;j++)dab(x,y,w*j/5,h*j/5,'rgba(0,0,255,.13)')
 }
 const tex=new T.CanvasTexture(c)
 tex.flipY=false;tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.anisotropy=4
 return tex
}
