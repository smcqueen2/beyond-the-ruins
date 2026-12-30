// The parchment and the top of the coil run along X. Roll the left
// palm under them in the wrist frame. Preserve the sleeve joint and
// keep the hand origin on the lead, also when changing detail levels.
const {PI,sin,cos,max,min}=Math
export function turnedGrip(strip,role){
  return (bone,dye,kind,n,rows,sample)=>strip(bone,dye,kind,n,rows,(a,j)=>{
    const p=sample(a,j)
    const u=min(1,max(0,(p[2]+.088)/.056))
    const angle=.5*PI*u*u*(3-2*u)
    const x=p[0]*cos(angle)-p[1]*sin(angle)
    p[1]=p[0]*sin(angle)+p[1]*cos(angle)+(role==='groom'?.004*u:0)
    p[0]=x
    return p
  })
}

export function writingSet({strip,rod,close,medium},linen){
  // Roll the sheet around a hollow centre. Turn the exposed edges
  // inwards, keeping the two red ties clear of the index finger.
  const left=5,right=8
  const sheet=[[-.049,.011,.41],[-.053,.011,.62],[-.053,.015,.94],[-.052,.018,1.14],
    [-.048,.018,.95],[.046,.018,.95],[.054,.017,.6],[.071,.017,.75],
    [.079,.018,.89],[.218,.018,.98],[.226,.018,1.13],[.226,.014,.81],
    [.226,.011,.62],[.218,.011,.42],[-.049,.011,.41]]
  strip(left,linen,1,medium,sheet.length,(a,j)=>{
    const [x,r,light]=sheet[j]
    const edge=sin(3*a)+.42*cos(7*a)
    const radius=r+.00036*edge
    return [x+(x>.2?.0013*edge:0),radius*cos(a),radius*sin(a),light+.056*sin(4*a)]
  })
  for(const x of [.051,.065])rod(left,0x7e2c20,0,[x,0,0],[x+.008,0,0],.019,.019,medium)
  // Seat the barrel between the curled fingertips and the thumb pad.
  // One continuous curved shaft, with the two vanes rooted along it.
  const shaft=y=>-.0105+.00043*max(0,(y-.078)/.018)**2
  const z=.013
  const rows=[[-.109,.00045],[-.1,.0022],[-.045,.003],[.062,.0033],[.078,.0032],
    ...Array.from({length:9},(_,i)=>[.096+.018*i,.0029*(1-i/9)])]
  strip(right,0xa5976d,7,close?10:6,rows.length,(a,j)=>{
    const [y,r]=rows[j]
    return [shaft(y)+r*sin(a),y,z+r*cos(a),.84+.17*cos(a)]
  })
  for(const sign of [-1,1]){
    const count=close?49:13
    strip(right,0xeadaad,1,3,count,(a,j,u)=>{
      const f=j/(count-1),y=.078+.162*f
      const tip=sin(PI*f)
      const gap=close&&(j===13||j===31+sign||j===40)?.52:1
      const width=(sign<0?.022:.016)*tip*gap
      return [shaft(y)+sign*u*width,y+.022*tip*u,z+.004*tip*u*u,
        .79+.19*u+.065*sin(j*2.68+sign)]
    },true)
  }
}
