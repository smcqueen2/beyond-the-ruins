const rows = d => Math.max(1,Math.min(6,Math.round(d/.38)))
const columns = (w,fraction) => Math.max(1,Math.min(10,Math.round(w/(.32+fraction*.27))))

// Bound the triangle and memory costs before assembling any mesh. The
// shortest possible cell pitch gives the most stones in a row.
export function stoneLimit([w,d]) {
  return rows(d)*columns(w,0)
}

// An author marks a separate broken course, never the structural wall
// below. Keep the rubble within that envelope, seated in a continuous bed.
// Dimensions and bevels are illustrative, including the number of stones.
export function fractures({at,size:[w,d,h]}) {
  let seed = 17
  for (const n of at) seed = Math.imul(seed,31) + Math.round(n*1000)
  const rand = () => ((seed=Math.imul(seed,1664525)+1013904223) >>> 0)/4294967296
  const depth = Math.min(.29,.49*h)
  const bed = h-depth
  const result = []
  // Stagger the divisions between adjacent rows. No stone projects
  // beyond its cell. All units have a solid base just below the bed.
  function cuts(length,n) {
    return Array.from({length:n+1},(_,i)=>
      length*((i+(i===0||i===n ? 0 : .58*(rand()-.5)))/n-.5))
  }
  const across = cuts(d,rows(d))
  for (let j=1;j<across.length;j++) {
    const along = cuts(w,columns(w,rand()))
    for (let i=1;i<along.length;i++) {
      const x=(along[i-1]+along[i])*.5, a=(along[i]-along[i-1])*.497
      const z=(across[j-1]+across[j])*.5, b=(across[j]-across[j-1])*.497
      const end=()=>.26+rand()*.65
      const rim=[[-1,-end()],[-1,end()],[-end(),1],[end(),1],
        [1,end()],[1,-end()],[end(),-1],[-end(),-1]]
      const height=depth*(.33+.67*rand())
      const fallX=(rand()-.5)*.20, fallZ=(rand()-.5)*.22
      function ring(scale,level) {
        return rim.map(([u,v]) => [x+a*u*scale,level(u,v),z+b*v*scale])
      }
      const base=ring(1,()=>bed-depth*.19)
      const waist=ring(.93+rand()*.06,()=>bed+height*(.30+.18*rand()))
      const head=ring(.66+rand()*.23,(u,v)=>bed+height*(.79+u*fallX+v*fallZ-.07*rand()))
      const top=[x,bed+height*(.78+.17*rand()),z]
      for (let k=0;k<rim.length;k++) {
        const next=(k+1)%rim.length
        for (const [low,high] of [[base,waist],[waist,head]]) {
          result.push(...low[k],...low[next],...high[k], ...high[k],...low[next],...high[next])
        }
        result.push(...top,...head[k],...head[next], x,base[k][1],z,...base[next],...base[k])
      }
    }
  }
  return {bed,positions:new Float32Array(result)}
}
