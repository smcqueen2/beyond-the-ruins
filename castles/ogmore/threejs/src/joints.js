// Intersect the two spheres of possible joint positions. Project the bend
// direction onto that circle to keep the elbow or knee on the intended side.
export function hinge(start,end,a,b,pole){
 const axis=end.clone().sub(start),d=axis.length()
 axis.divideScalar(d)
 const along=(d*d+a*a-b*b)/(2*d)
 pole.addScaledVector(axis,-pole.dot(axis)).setLength(Math.sqrt(Math.max(0,a*a-along*along)))
 return pole.addScaledVector(axis,along).add(start)
}
