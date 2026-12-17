// The final merlon at the south gate abuts the new arrow slit.
// Lower its head after locating the original irradiance charts. Only
// diffuse bounce uses the full-height proxy. Direct shadows, reflection
// and silhouette use the reduced height, including in live-light mode.
export function gateHeight(zone,x,y,z){
 if(z<14.329||z>15.42||x< -2||x>1||y< -11||y> -8)return z
 if(zone!=='curtain'&&zone!=='facing'&&zone!=='arrises')return z
 const length=Math.hypot(-2.4,2.5),u=x-1.2,v=y+11.4
 const along=(-2.4*u+2.5*v)/length,across=(-2.5*u-2.4*v)/length
 if(along<2.04||along>3.325||across<-.12||across>.66)return z
 return 14.33+(z-14.33)*.429
}
export function fitGate(id,region,material,pts){
 for(let j=0;j<pts.length;j++){
  const p=pts[j],z=gateHeight(region,p.x,-p.z,p.y)
  if(p.y!==z)pts[j]=p.clone().setY(z)
 }
}
