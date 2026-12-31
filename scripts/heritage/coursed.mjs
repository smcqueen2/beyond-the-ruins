// A repeatable relief for coursed masonry. This is an illustrative arrangement
// of beds and joints, not a record of individual stones or their dimensions.
// The square repeats after six model metres. Both maps and the cut geometry
// use the same bed heights. Skip storage of the noise grids in the viewer.
export function courseLayout(makeGrid) {
  let state = 20937
  const random = () => (state = (Math.imul(1664525,state)+1013904223)>>>0)/4294967296
  const grids = [26,15,75,221,531].map(n=>{
    if (makeGrid) return makeGrid(n,random)
    for (let i=0;i<n*n;i++) random()
  })
  function divide(count,variation) {
    let total=0
    const marks=[0]
    while (marks.length<=count) {
      total+=1+variation*(2*random()-1)
      marks.push(total)
    }
    return marks.map(v=>v/total)
  }
  const beds=divide(27,.43)
  const rows=beds.slice(1).map(()=>{
    const joints=divide(11+Math.floor(random()*6),.55)
    const blocks=joints.slice(1).map(()=>({
      level:random()*.009, shade:random()*30-15, warmth:random()*12-6,
      slope:(random()-.5)*.021, round:.014+random()*.031
    }))
    return {joints,blocks,offset:random()}
  })
  return {beds,rows,grids,random}
}

export function courses(size = 1280) {
  const clamp = t => Math.max(0,Math.min(1,t))
  const cubic = t => t*t*(3-2*t)
  const mix = (a,b,t) => a+(b-a)*t
  const wrap = x => x-Math.floor(x)
  const byte = x => Math.max(0,Math.min(255,Math.round(x)))
  const diffuse = new Uint8Array(size*size*3), normal = new Uint8Array(diffuse.length)
  const relief = new Float32Array(size*size)
  // Periodic noise, evaluated at pixel centres. Use a different grid for
  // the warping, uneven beds, small edge losses and surface grain.
  function noise(n,random) {
    const a = Float32Array.from({length:n*n},()=>2*random()-1)
    return (u,v) => {
      const x=u*n,y=v*n,i=x|0,j=y|0,k=(i+1)%n,l=(j+1)%n
      const t=cubic(x-i)
      return mix(mix(a[j*n+i],a[j*n+k],t),mix(a[l*n+i],a[l*n+k],t),cubic(y-j))
    }
  }
  const {beds,rows,grids:[seam,roll,flake,pit,sand],random}=courseLayout(noise)
  for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
    const i=y*size+x,u=(x+.5)/size,v=(y+.5)/size
    const a=seam(u,v), b=roll(u,v), c=flake(u,v), f=pit(u,v), g=sand(u,v)
    const grain=random()-.5
    const yy=wrap(v+.0019*b+.00112*c+.00058*f)
    let row=0
    while(yy>=beds[row+1])row++
    const {joints,blocks,offset}=rows[row]
    const xx=wrap(u+offset+.0028*a+.0016*c+.00072*f)
    let col=0
    while(xx>=joints[col+1])col++
    const block=blocks[col]
    const dx=6*Math.min(xx-joints[col],joints[col+1]-xx)
    const dy=6*Math.min(yy-beds[row],beds[row+1]-yy)
    const r=block.round
    const corner=Math.hypot(Math.max(0,r-dx),Math.max(0,r-dy))
    const joint=(corner>0 ? r-corner : Math.min(dx,dy))-.005
      -.006*a-.005*f-.004*g-.034*Math.max(0,c-.29)
    const face=cubic(clamp(joint/.016))
    const lip=cubic(clamp((joint+.004)/.01))
    const broken=.007*c+.0033*f+.0014*g+.00076*grain
    const height=block.level+.014+block.slope*(yy-beds[row])*6+broken
    relief[i]=mix(.0016*f+.0009*grain,height,.25*lip+.75*face)
    const salt=27*grain+14*g+15*f+10*c+9*a
    const grey=mix(122+21*a,155+block.shade+8*b,lip)+salt
      -26*(1-face)*(1-lip*.6)+16*(lip-face)
    diffuse[3*i]=byte(grey+block.warmth*lip)
    diffuse[3*i+1]=byte(grey)
    diffuse[3*i+2]=byte(grey-block.warmth*lip)
  }
  // Central differences wrap on both axes. Increasing image row points
  // down, so the green channel has the opposite sign to the red channel.
  for (let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const i=y*size+x
    const dx=(relief[y*size+(x+size-1)%size]-relief[y*size+(x+1)%size])*size/12
    const dy=(relief[((y+1)%size)*size+x]-relief[((y+size-1)%size)*size+x])*size/12
    const q=127/Math.sqrt(1+dx*dx+dy*dy)
    normal[3*i]=byte(128+dx*q)
    normal[3*i+1]=byte(128+dy*q)
    normal[3*i+2]=byte(128+q)
  }
  return {diffuse,normal}
}
