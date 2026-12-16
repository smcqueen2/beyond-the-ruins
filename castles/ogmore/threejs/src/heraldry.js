import * as T from 'three'

// A textile interpretation of Chaworth's arms, Camden Roll D149.
// Number and distribution of charges vary across surviving armorials.
export function chaworth(){
 const c=document.createElement('canvas'),n=c.width=c.height=1024
 const p=c.getContext('2d')
 p.fillStyle='#ede8d6';p.fillRect(0,0,n,n)
 p.fillStyle='#af1d20'
 for(let i=1;i<14;i+=2)p.fillRect(0,Math.round(i*n/14),n,Math.ceil(n/14))
 // Eight footless martlets facing the hoist. Forked tail, folded wing and
 // a small eye cut out of the charge. UVs stay fixed as the textile bends.
 const bird=new Path2D('M -54 -17 L -42 -22 C -38 -39 -19 -39 -13 -27 C -5 -16 10 -21 18 -16 Q 30 -17 45 -33 Q 41 -20 31 -12 L 62 -12 L 30 0 Q 19 18 -5 19 L -2 29 L -11 24 L -15 31 L -17 19 Q -36 17 -35 -9 Q -34 -20 -42 -17 Z')
 const wing=new Path2D('M -18 -10 Q 1 -13 23 -8 Q 10 -1 -5 0 Q 5 1 15 0 Q -11 12 -18 -10')
 for(const [x,y] of [[.16,.14],[.5,.14],[.84,.14],[.16,.5],[.84,.5],[.16,.86],[.5,.86],[.84,.86]]){
  p.save();p.translate(n*x,n*y);p.scale(1.46,1.61)
  p.fillStyle='#181614';p.fill(bird)
  p.fillStyle='#c1af90';p.beginPath();p.arc(-31,-26,1.9,0,2*Math.PI);p.fill()
  p.strokeStyle='#6b6155';p.lineWidth=1.3;p.stroke(wing)
  p.restore()
 }
 for(let j=0;j<n;j+=3){
  p.fillStyle='rgba(54,34,25,.064)';p.fillRect(0,j,n,1)
  p.fillStyle='rgba(255,242,210,.044)';p.fillRect(j,0,1,n)
 }
 p.lineWidth=4;p.strokeStyle='rgba(64,35,20,.24)';p.strokeRect(6,6,n-12,n-12)
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 return map
}
