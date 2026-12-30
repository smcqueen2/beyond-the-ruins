// These are invented cuts for the working clothes. Keep the choice
// independent of the order of the head, expression and movement draws.
const {sin,cos,max,min,PI}=Math
const chest=1,linen=0xdcc7a8,brass=0xaf7841
export function neckline({role,hat,lady,seed,seat,road}){
  if(road)return road.neck
  if(seat)return seat.cut
  const pattern=Math.imul(seed,0x85ebca6b)>>>0
  const roll=(pattern>>>5)%4
  if(role==='mason'||role==='carpenter'||role==='cooper'){
    return ['lace','facing','strap'][(pattern>>>8)%3]
  }
  if(role==='cook')return lady?['facing','lace','kerchief','kerchief'][roll]:roll<2?'lace':'facing'
  // A loose hood would trap the seller's sleeve when presenting a
  // bowl or reaching across the fish tray. Leave both shoulders free.
  if((role==='merchant'||role==='fishmonger')&&(hat==='hood'||roll===3)){
    return lady?'kerchief':['lace','facing','strap'][(pattern>>>8)%3]
  }
  if(hat==='hood')return 'hood'
  if(role==='pilgrim')return 'mantle'
  if(lady)return ['lace','facing','kerchief','kerchief'][roll]
  if(role==='archer'||role==='falconer'||role==='groom')return ['lace','facing','strap','mantle'][roll]
  if(role==='porter'||role==='villager')return ['strap','lace','facing','lace'][roll]
  return ['facing','lace','facing','mantle'][roll]
}

// Sample a point on the two actual triangles sewn between adjacent
// tunic rings, including the different compact angular spacing. A band
// cut from an ideal ellipse would vanish in creases and float on folds.
function cloth(seam,n){
  const turn=2*PI/n
  return (angle,row,lift=0)=>{
    const j=Math.floor(row),t=row-j,i=Math.floor(angle/turn),u=angle/turn-i
    const a=i*turn,b=a+turn
    const p=seam(a,j),q=u>t?seam(b,j):seam(a,j+1),r=seam(b,j+1)
    const pos=k=>p[k]*(1-max(u,t))+q[k]*Math.abs(u-t)+r[k]*min(u,t)
    const high=max(0,min(1,(row-10)*.38))
    return [pos(0)+lift*(1-high)*sin(angle),pos(1)+lift*high,pos(2)+lift*(1-high)*cos(angle)]
  }
}

// Sew a contrasting facing to the tunic opening. The last row tucks
// into the shirt. A kerchief dips towards the clasp in front.
function facing({strip,wide,oval,close},{trim,coat},at,shape){
  const lace=shape==='lace',kerchief=shape==='kerchief'
  const dye=kerchief?linen:trim
  function panel(a,j,extra=0){
    const c=max(0,cos(a)),v=sin(a)
    const drop=kerchief?1.87*c**4:lace?.36*c**5:.19*c**4
    if(j===6)return [.071*v,.481,.064*cos(a),.71]
    const row=[11.86,12,12.07,12.24,12.43,12.59][j]-drop*(1-j/5)
    const p=at(a,row,.003+.002*j+extra)
    const edge=close?1:[.63,1.06,1.12,.95,.81,.68][j]
    return [...p,edge*(.88+.081*sin(5*a+j*.24))]
  }
  strip(chest,dye,kerchief?1:0,wide,7,(a,j)=>panel(a,j))
  if(close&&kerchief)strip(chest,trim,0,wide,2,(a,j)=>panel(a,j,.0016))
  if(kerchief){
    const [x,y,z]=panel(0,1)
    oval(chest,brass,3,x,y+.009,z+.003,.014,.014,.006)
  }
}

function lacing({strip,rod,close},{trim},at){
  // A narrow opening exposing the undershirt between two bound edges.
  const width=j=>.024+.04*(j-8)
  const point=(s,j,lift)=>at(width(j)*s,j,lift)
  strip(chest,linen,1,close?9:5,9,(a,j,u)=>{
    const turn=close?1:.98-.39*(2*u-1)**2-.25*(j%2)*Math.abs(2*u-1)
    return [...point(u*2-1,8+j*.5,.004),(.72+.15*cos(8*u))*turn]
  },true)
  for(const s of [-1,1]){
    strip(chest,trim,0,3,9,(a,j,u)=>{
      const row=8+j*.5
      return [...at(s*(width(row)-.013+.066*u),row,.005),.81+.23*sin(PI*u)]
    },true)
    if(close)for(let j=0;j<4;j++){
      const a=8.56+.73*j
      const lift=s>0?.008:.006
      const start=point(s,a,lift),end=point(-s,a+.68,lift)
      const mid=point(0,a+.34,lift+.002)
      rod(chest,0x6e4428,2,start,mid,.0022,.0024,5)
      rod(chest,0x6e4428,2,mid,end,.0024,.0022,5)
    }
  }
}

function strap({strip,rod,oval,close},{cut},at){
  // Continuous leather over the right shoulder and back to the belt.
  const leather=cut>.46?0x6e3e25:0x483126
  const front=[-.74,-.68,-.58,-.54,-.47,-.39,-.19,.056,.241,.355,.477,.63,.745,.824,.932,1.116,1.34,PI/2]
  const sample=(u,j,extra=0)=>{
    const back=j>17
    const i=back?34-j:j
    const a=(back?PI-front[i]:front[i])+(1-2*u)*min(1,(17-i)/2)*.081*(back?-1:1)
    const row=i<=11?i:11+(i-11)*.18
    const p=at(a,row,.005+extra)
    if(i>13)p[0]+=(1-2*u)*.012*(i-13)/4
    return p
  }
  strip(chest,leather,2,close?7:4,35,(a,j,u)=>{
    const d=Math.abs(2*u-1)
    const p=sample(u,j,.002*(1-d*d))
    return [...p,.78+.22*(1-d)+.18*Math.exp(-80*(d-.7)**2)]
  },true)
  if(!close)return
  for(const i of [6,8]){
    const p=sample(.5,i,.003)
    oval(chest,brass,3,...p,.004,.004,.003,7)
  }
  const point=(u,t)=>{
    const a=sample(u,7,.004),b=sample(u,8,.004)
    return a.map((x,i)=>x+t*(b[i]-x))
  }
  const frame=[point(-.13,.25),point(1.13,.25),point(1.13,.57),point(-.13,.57)]
  for(let i=0;i<4;i++)rod(chest,brass,3,frame[i],frame[(i+1)%4],.0024)
  rod(chest,brass,3,point(.5,.25),point(.5,.61),.002)
}

// A short mantle or a hood lying down the back. Side heights follow
// the shoulder slope independently of the front and back lengths.
// Rows give front height, half width, depth and height at the sleeve.
const mantle=[
  [.293,.276,.165,.367],[.308,.273,.163,.39],[.354,.258,.152,.42],
  [.392,.234,.14,.442],[.428,.202,.127,.451],[.449,.155,.111,.46],
  [.462,.123,.103,.466],[.471,.102,.093,.472],[.478,.076,.068,.478]
]
function wrap({strip,wide,close,oval,rod},{coat,trim,felt,cut,broad,role},hood){
  const phase=cut*2*PI
  const n=close?wide:20
  const bias=hood?0:cut<.3?-1:cut>.67?1:0
  const keeper=role==='falconer'&&!hood
  const pin=bias*2*PI*Math.round(n/16)/n
  // One edge crosses the breast on the side-fastened mantle. On the
  // centre fastening the two panels hang almost straight below the pin.
  const opening=j=>pin*(1-.047*(j-3)**2)+.018*(j-3)
  const crease=x=>Math.exp(-x*x)
  function panel(a,j,extra=0){
    const [y,w,d,side]=mantle[j],s=sin(a),c=cos(a),t=1-j/8
    const back=max(0,-c)**3,front=max(0,c)
    const fold=sin((close?5:3)*a+phase+.18*j)+.42*cos((close?8:4)*a-.13*j)
    const fall=hood?.196:.057
    const r=.006*t*fold+extra
    const armhole=.026*t*t*sin(2*a)**2*front
    const h=y+(side-y)*s*s+.0026*fold*t-fall*t*back+.006*t*s*s+armhole
    const roll=hood?.037*back*sin(PI*t):0
    const gathers=front**4*t
    // The hood lies in a shallow cowl in front. Some short cloaks
    // fasten off centre with an asymmetric fall beneath the pin.
    const hem=hood?.026+.029*cut-.046*front**10:.083*s*bias-.02*cut
    const rise=hood?.012*sin(PI*t)*front**4:0
    const p=[(w*(1+(broad-1)*t)+r+.011*t*s*s)*s+.016*back*t,
      h+extra*.46+hem*gathers,
      (d+r+roll+rise+.028*t*s*s)*c-.031*t*back,.82+.146*fold]
    if(keeper&&front>.55&&j<8){
      // Fan the folds down from the fastening. Fade the relief out
      // over the sleeve caps and keep the shirt's buried edge fixed.
      const gather=min(1,(front-.55)*2.65)*min(1,2*t)
      const a0=Math.atan2(s,c)-opening(j)
      const spread=.76+.47*t
      const u=a0/spread
      const pressed=crease(u/.106)
      const pleat=.93*crease((u-.19)/.139)-.65*crease((u-.375)/.11)
        +.62*crease((u-.56)/.137)+.64*crease((u+.215)/.14)
        -.59*crease((u+.442)/.126)-.79*pressed
      const down=crease((a0-.24*bias)/.44)
      const tuck=.27*pressed*crease((j-3)/.99)
      p[1]+=gather*t*(.009*pleat-.023*down-.014*pressed)
      p[2]+=gather*((.009+.008*t)*pleat+.005*t)
      p[3]+=gather*(.211*pleat-tuck)-.21*crease((j-7)/1.15)
    }
    if(!close){
      // Pick out the return beneath the hood or mantle. Keep the arm
      // opening fixed, shaping only the loose wool below the fastening.
      const pleat=-cos(6*(a-opening(j))+.25*t)
      const fall=front**4*max(0,1-j/3)
      if(!keeper){
        p[1]+=.009*fall*pleat
        p[2]+=.006*fall*pleat
      }
      const pinShade=hood?0:.27*crease((j-3)*.96)*max(0,cos(a-pin))**18
      p[3]*=.98+.14*pleat*t-.19*(1-t)**3-pinShade-(j===1?.13:0)
    }
    return p
  }
  strip(chest,trim,0,n,mantle.length,(a,j)=>panel(a,j))
  strip(chest,hood?felt:coat,0,n,2,(a,j)=>panel(a,j,.0018))
  if(keeper){
    // Bind the overlapping edge to the true facets. Leave a narrow
    // darker return below the fold and catch the hem with a lighter yarn.
    const at=cloth(panel,n)
    strip(chest,trim,0,close?3:2,7,(a,j,u)=>{
      const angle=opening(j)+.039*(u-.43)
      return [...at(angle,j,.002+.002*u),.37+.68*u]
    },true)
    if(close)strip(chest,bias?0xd1aa76:0xc48a54,0,n,2,(a,j)=>{
      const p=panel(a,0,.0037),q=panel(a,1,.0037)
      const f=.55+.176*j
      return [p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f,p[2]+(q[2]-p[2])*f,
        .75+.14*sin(19*a+phase)]
    })
    // A small cast ring with a crossing pin replaces the plain stud.
    // Both pieces stay in the same draw and move with the breast.
    const rim=close?[[.009,.001,.42],[.01,.005,.76],[.013,.007,1.06],
      [.016,.006,.91],[.019,.004,.74],[.02,.0008,.39]]:
      [[.008,.001,.43],[.015,.006,1],[.021,.001,.56]]
    strip(chest,brass,3,close?12:6,rim.length,(a,j)=>{
      const [radius,h,tone]=rim[j]
      const r=radius*(bias?1:.92+.08*cos(4*a))
      return [...at(pin+r*sin(a)/.222,3+r*cos(a)/.035,h),tone+.075*cos(a)]
    })
    const stud=(x,y)=>at(pin+.085*x,3+.21*y,.008)
    const tilt=bias||-.7
    if(close)rod(chest,brass,3,stud(-1,-tilt),stud(1,tilt),.0029,.0018,6)
    else strip(chest,brass,3,2,3,(a,j,u)=>stud(j-1,(j-1)*tilt+.57*(u-.5)),true)
    return
  }
  if(hood){
    // The rolled opening rises around the nape, stopping well short
    // of the chin. Both edges disappear into the back panel.
    strip(chest,trim,0,wide,6,(a,j,u)=>{
      const b=1.52+u*(2*PI-3.04),p=panel(b,j<3?4:5)
      const angle=PI*j/5,back=sin(PI*u)**2
      const r=(.043*sin(angle)-.009)*back
      return [p[0]+r*sin(b),p[1]-.023*back*cos(angle),p[2]+r*cos(b),.74+.27*sin(angle)]
    },true)
  }else{
    const [x,y,z]=panel(pin,3)
    oval(chest,brass,3,x,y,z+.001,.015,.015,.007)
    if(close)oval(chest,coat,0,x,y,z+.007,.007,.007,.003)
  }
}

export function shoulders(kit,look,seam){
  const shape=neckline(look)
  if(shape==='hood'||shape==='mantle'){
    wrap(kit,look,shape==='hood')
    return shape==='hood'?0:3
  }
  const at=cloth(seam,kit.wide)
  facing(kit,look,at,shape)
  if(shape==='strap')strap(kit,look,at)
  if(shape==='lace')lacing(kit,look,at)
  return shape==='lace'?3:shape==='strap'?0:shape==='kerchief'?5:6
}
