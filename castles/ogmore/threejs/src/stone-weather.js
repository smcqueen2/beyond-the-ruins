// Rain beneath a projecting course and a pair of shorter trails from
// each sill. Distances use the same developed metres as the fitted blocks.
export function runoff(panel,x,h){
 const drop=(panel.limit?panel.limit(x):panel.top)-h
 let wet=.81*Math.max(0,1-drop/2.06)**2
 for(const cut of panel.cuts){
  const depth=cut[2]-h
  if(depth<0||depth>1.88||cut[4]==='door')continue
  const narrow=cut[4]==='slot'
  const end=narrow?.27:cut[1]+.21
  const d=Math.abs(x-cut[0])
  const plume=Math.max(0,1-Math.abs(d-end)/(.36+.09*depth))
  const stain=(d<end?.36:0)+.78*plume
  wet=Math.max(wet,stain*(1-depth/1.88)*(narrow?.79:1))
 }
 return Math.min(1,wet)
}
