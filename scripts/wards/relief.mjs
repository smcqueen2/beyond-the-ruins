// Absolute EPSG:27700 terrain. Grid rows run south, the site Y axis
// points up the reconstruction plan, with bearing clockwise from north.
export function relief(grid,bytes){
  const {size,step,bearing,datum,noData}=grid
  if(bytes.byteLength!==size*size*2)throw Error('Wrong height grid size')
  const a=bearing*Math.PI/180,c=Math.cos(a)/step,s=Math.sin(a)/step
  const samples=new DataView(bytes),mid=(size-1)/2
  const get=i=>samples.getInt16(2*i,true)
  return (x,y)=>{
    const u=mid+c*x+s*y,v=mid+s*x-c*y
    if(u<0||v<0||u>=size-1||v>=size-1)return null
    const column=Math.floor(u),row=Math.floor(v),i=row*size+column
    const a=get(i),b=get(i+1),d=get(i+size),e=get(i+size+1)
    if(a===noData||b===noData||d===noData||e===noData)return null
    const p=u-column,q=v-row
    return ((a+(b-a)*p)*(1-q)+(d+(e-d)*p)*q)*.1-datum
  }
}

// Use the same diagonal as landscape.js. Bilinear interpolation would
// place residents and roots above or below the rendered triangle.
export function groundAt(axis,xyz,wear,fallback){
  const n=axis.length
  function column(x){
    let a=0,b=n-1
    while(b-a>1){
      const mid=(a+b)>>1
      if(x<axis[mid])b=mid
      else a=mid
    }
    return a
  }
  return (x,y)=>{
    if(x<axis[0]||y<axis[0]||x>axis[n-1]||y>axis[n-1])return fallback(x,y)
    const i=column(x),j=column(y),id=j*n+i
    const u=(x-axis[i])/(axis[i+1]-axis[i]),v=(y-axis[j])/(axis[j+1]-axis[j])
    const b=id+(u>v?1:n),c=id+n+1
    const w0=1-Math.max(u,v),w1=Math.abs(u-v),w2=Math.min(u,v)
    const mix=(a,d,k)=>a[id*d+k]*w0+a[b*d+k]*w1+a[c*d+k]*w2
    return [mix(xyz,3,1),mix(wear,2,0),fallback(x,y)[2]]
  }
}
