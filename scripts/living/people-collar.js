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
    return [...p,.88+.081*sin(5*a+j*.24)]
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
  strip(chest,linen,1,close?9:5,9,(a,j,u)=>[...point(u*2-1,8+j*.5,.004),.72+.15*cos(8*u)],true)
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
function wrap({strip,wide,close,oval},{coat,trim,felt,cut,broad},hood){
  const phase=cut*2*PI
  const n=close?wide:20
  const bias=hood?0:cut<.3?-1:cut>.67?1:0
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
    return [(w*(1+(broad-1)*t)+r+.011*t*s*s)*s+.016*back*t,
      h+extra*.46+hem*gathers,
      (d+r+roll+rise+.028*t*s*s)*c-.031*t*back,.82+.146*fold]
  }
  strip(chest,trim,0,n,mantle.length,(a,j)=>panel(a,j))
  strip(chest,hood?felt:coat,0,n,2,(a,j)=>panel(a,j,.0018))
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
    const [x,y,z]=panel(bias*2*PI*Math.round(n/16)/n,3)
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
