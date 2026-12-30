// Close portraits and the small, integral head use the same identity.
// Shape the tiny eyelids and mouth in the skull's frame, using the actual
// sloping cheek rather than floating eyes or a second material.
import {features} from './face-detail.js'

const {abs,cos,sin,PI,min,max}=Math
const clamp=x=>min(1,max(0,x))
function rise(x){
  const u=clamp(x)
  return u*u*(3-2*u)
}
const bell=x=>rise(1-abs(x))
const iris=[0x374849,0x55361f,0x613e27,0x39473a,0x50392c]
// Stagger the nape vertex from the centre seam of the linen cap.
const angle=[0,.122,.249,.4,.565,.77,1.044,1.49,2.01,2.56,PI-.016]
const skull=2

// Local dimensions below are in millimetres. Keep most of the angular
// samples between the temples, allowing room for a nose wing and a
// recessed socket without increasing the cost of the back of the skull.
export function smallFace({strip},look,f=features(look)){
  const {skin,hair}=look
  const lip=840*f.lip,eye=840*f.eye,lower=lip-86
  const tip=116+lower*.57+f.tip*1.9
  const chin=50+lower*.96+f.chin*3.2
  const line=29+2.5*f.spacing
  const width=22+2.5*f.mouth
  // Height, half breadth, depth at centre, depth of back, nasal relief.
  const rows=[
    [18,43,57,-39],[chin-10,45,87,-44],[chin,48,103,-50],
    [chin+9,51,109,-54],[lip-9,57,107,-57],[lip,61,111,-60],
    [lip+10,65,109,-61,2],[tip-9,68,106,-63,8],[tip,71,105,-65,23],
    [tip+7,73,104,-69,21],[133,76,106,-73,13],[eye,78,104,-76,8],
    [eye+8,79,106,-78,5],[eye+16,79,109,-80,2],[184,77,105,-81],[213,69,97,-69]
  ]
  const beard=[0,.19,.49,.34][look.beard]||0
  const plane=[]
  strip(skull,skin,4,20,rows.length,(_,j,u,i)=>{
    const a=i<=10?angle[i]:-angle[20-i]
    const [h,w,z,back,nose=0]=rows[j]
    const c=cos(a),front=rise(c*1.5),jaw=rise((137-h)/89)
    const x=w*sin(a)*(1+.91*jaw*look.jaw),d=abs(x)
    const cheek=front*bell((d-46)/33)*bell((h-125)/44)
    const hollow=front*bell((d-line)/25)
    const orbit=hollow*bell((h-eye)/16)
    const bridge=front*bell(x/17)*bell((h-eye+15)/36)
    const wing=front*bell((d-9)/11)*bell((h-tip+5)/13)
    const jawline=front*bell((h-chin)/32)
    const under=rise((96-h)/50)
    const side=rise((d-11)/46)
    const y=h+under*side*17
    const depth=(z+back)*.5+(z-back)*.5*c+look.depth*jaw*840
      +nose*front*bell(x/(h<tip+4?22:17))*(1+.46*look.nose)
      +wing*5.2+bridge*2.7*f.bridge+cheek*(4+look.cheeks*8)
      -orbit*4.5+front*jaw*3.1*f.mouth-jawline*side*8
    // Light into the socket and along the return beneath each cheek.
    // Keep the beard on the jaw. A flush warms the nose, cheek and chin.
    const stubble=rise((lip-10+.61*d-h)/13)*rise(c*2.5)*rise((h-20)/21)
    const underNose=front*bell((h-tip+9)/12)*bell(x/21)
    const shade=.94-.38*rise((chin+11-h)/34)-.42*orbit-.35*underNose
      -.085*side*bell((h-93)/21)+.063*cheek-.16*rise((h-156)/33)
    const warmth=cheek*(.13+.046*f.flush)+wing*.13+underNose*.09
    const tone=[shade*(1+.53*warmth)*(1-beard*stubble),
      shade*(1-.53*warmth)*(1-.87*beard*stubble),shade*(1-.61*warmth)*(1-.79*beard*stubble)]
    if(i===0)plane.push([])
    if(i<=6)plane[j].push([x,y,depth])
    return [x*.001,y*.001,depth*.001,tone]
  })
  // The front halves of the rings form a regular grid. Sample its two
  // surrounding rows for the base of each eyelid, brow and lip.
  function depth(x,y){
    const d=abs(x)
    function section(row){
      let i=1
      while(i<row.length-1&&row[i][0]<d)i++
      const p=row[i-1],q=row[i],t=(d-p[0])/(q[0]-p[0])
      return [p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t]
    }
    let j=4
    while(j<rows.length-1&&rows[j][0]<y)j++
    const [h,z]=section(plane[j-1]),[top,next]=section(plane[j])
    return z+(next-z)*clamp((y-h)/(top-h))
  }

  // A compact expression only updates the following contiguous patch.
  // The larger face, costume and skinned accessories remain untouched.
  const eyes=[],brows=[],lips=[]
  let first
  const pigment=iris[Math.floor(f.iris*iris.length)]
  for(const side of [-1,1]){
    const start=strip(skull,0xbba389,4,9,5,(_,j,u,i)=>{
      const arc=sin(PI*u),x=side*(line+(u-.5)*27)
      const middle=eye+.46+(u-.5)*(1+2*f.slant)
      const open=[-4.3,-3.1,1,4.7,6.5][j]
      const y=middle+arc*open
      const dark=abs(i-4)<=1
      const value=j===4?.079:j===3?.29:j===0?.61:dark?null:1.12
      const tone=value??(i===4&&j===1?[.018,.019,.019]:
        [.12*((pigment>>16)/66),.17*((pigment>>8&255)/68),.24*((pigment&255)/69)])
      const z=depth(x,y)+1.55+arc*(j===2?1.6:.65)
      eyes.push([side,arc,open,(1-abs(i-4)/4),j])
      return [x*.001,y*.001,z*.001,tone]
    },true)
    if(side<0)first=start
  }
  for(const side of [-1,1]){
    strip(skull,hair,8,7,2,(_,j,u)=>{
      const arc=sin(PI*u)
      const x=side*(line-18+36*u)
      const y=max(154,eye+9.9+f.brow*1.75+arc*(4.5+1.4*f.browArc))+j*(1.3+3.1*(1-u)+1.5*arc)
      brows.push(1-.46*u)
      return [x*.001,y*.001,(depth(x,y)+2.1)*.001,.58+.23*j]
    },true)
  }
  strip(skull,skin,4,11,4,(_,j,u)=>{
    const d=2*u-1,x=d*width,k=abs(d),arc=1-k*k
    const seam=lip+1.7*k+1.31*f.smirk*k+.7*f.sides*d+.57*cos(PI*d*2)
    const y=seam+[-5,-.9,.87,4+1.55*bell((k-.31)/.31)][j]*arc
    const z=depth(x,y)+1.6+[1.6,1,1,1.2][j]*arc
    const shade=[1.02,.28,.22,.79][j]
    lips.push([j<2?arc:0,k*(1-.45*k)])
    return [x*.001,y*.001,z*.001,[shade,.73*shade,.76*shade]]
  },true)
  return {
    fit:[tip,lip,eye,beard],
    bind:(T,geometry)=>movement(T,geometry.attributes.position,first,eyes,brows,lips,f)
  }
}

// All motions are offsets from the fitted neutral positions. Returning
// to distance restores those positions once and stops buffer uploads.
function movement(T,position,first,eyes,brows,lips,f){
  const start=3*first
  const count=3*(eyes.length+brows.length+lips.length)
  const rest=position.array.slice(start,start+count)
  position.setUsage(T.DynamicDrawUsage)
  let active=false
  function upload(){
    position.clearUpdateRanges()
    position.addUpdateRange(start,count)
    position.needsUpdate=true
  }
  return (time,dip,turn,gaze)=>{
    const p=position.array
    if(time===undefined){
      if(active){
        p.set(rest,start)
        upload()
        active=false
      }
      return
    }
    active=true
    const beat=time%(3.3+1.2*f.response)
    const blink=clamp(gaze?.blink??bell((beat-2.13)/.115))
    const focus=clamp(gaze?.focus??.08)
    const down=clamp((gaze?.down??dip)*.5+.5)*2-1
    const gazeX=clamp((gaze?.yaw??-.32*turn)*.5+.5)*2-1
    const lift=clamp(gaze?.lift??.11)
    const smile=clamp(gaze?.smile??(.125+.084*sin(1.6*time)))
    const speech=clamp(gaze?.speak??0)
    let k=0
    for(const [side,arc,open,centre,j] of eyes){
      const dx=centre*3.1*gazeX
      const dy=arc*((-.82-open)*blink-(1-blink)*(.73*down+focus*.22*open))
      p[start+k]=rest[k]+.001*dx
      p[start+k+1]=rest[k+1]+.001*dy
      p[start+k+2]=rest[k+2]-.00046*side*dx-.00039*blink*arc*(j===2?1:0)
      k+=3
    }
    for(const w of brows){
      p[start+k+1]=rest[k+1]+.001*w*(4*lift-1.4*focus-.45*blink)
      k+=3
    }
    for(const [jaw,corner] of lips){
      p[start+k+1]=rest[k+1]+.001*(6*smile*corner-4.3*speech*jaw)
      p[start+k+2]=rest[k+2]-.00067*speech*jaw
      k+=3
    }
    upload()
  }
}
