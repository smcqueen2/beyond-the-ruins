import {sculpt} from './stud-mesh.js'
import {face} from './stud-face.js'
import {stallFeeding} from './stud-feed.js'
import {resting} from './stud-rest.js'
import {circuit,stance,strideLength} from './gait.mjs'
import {equipment} from './stud-tack.js'
import {benchFor,benchHeight,levelAxles} from './wagon-seat.mjs'

const {PI,sin,cos,abs,exp,hypot,atan2,sqrt,max,min}=Math
const tau=PI*2
const clamp=x=>min(1,max(0,x))
const soft=t=>clamp(t)**2*(3-2*clamp(t))
const sq=x=>x*x
const ivory=0xe2d6bf,hoof=0x483f39

// Hair, mane, points, muzzle. Placement of the blaze and socks varies
// independently, so two working bays in one yard needn't look identical.
const coats={
  bay:[0x5c3627,0x1f1c1b,0x29221f,0x302a27],
  seal:[0x4b2e23,0x241d1a,0x31231f,0x322b28],
  chestnut:[0x74432f,0x402a21,0x402a24,0x3b2d27],
  flaxen:[0x885338,0x9c805a,0x533724,0x423730],
  grey:[0xaaa69c,0x6d6867,0x4b4545,0x49433e],
  black:[0x34302e,0x191718,0x221f20,0x282425],
  dun:[0x98794e,0x332a23,0x412e23,0x493931],
  roan:[0x876854,0x352722,0x4b3229,0x382c2b]
}
// Keep the regional coat palette while varying the depth and warmth
// of the hair independently from the location of white markings.
function colours(T,coat,seed){
  const warm=(((seed>>>14)&255)-127)/127
  const tone=.88+.24*((seed>>>24)&255)/255
  const palette=coats[coat]||coats.bay
  const ink=new T.Color()
  return palette.map((colour,i)=>{
    const w=i?.04:.09
    ink.setHex(colour).multiplyScalar(i?.55+.45*tone:tone)
    ink.r*=1+w*warm
    ink.b*=1-w*warm
    return ink.getHex()
  })
}
function bodywork(T,m,bones,coat,palette,seed,random,grazing){
  const {grid,vertex,cord,lite}=m
  const {body,neck,poll,tail,tip}=bones
  const [hair,mane]=palette
  const ink=new T.Color(),pale=coat==='grey'||coat==='roan'
  const angle=random()*tau
  // Broader, lower-contrast mottling over the neck keeps the pattern
  // from turning into bands when it stretches towards the manger.
  const pattern=(seed>>>19&63)/63
  const condition=((seed>>>11&127)-63)/64
  function coatLight(x,y,z){
    const d=sin(29*y+2*sin(26*z)+angle)*cos(31*z+29*x+1.4*sin(23*y))*sin(27*x+7*z)
    const dapples=pale?.37+.16*pattern:.128+.078*pattern
    const spots=d*dapples*(1-.62*soft((z-.22)/.54))
    return 1+spots+.056*sin(12*z+8*x+7*y)+.028*sin(27*y+18*x)
  }
  // Rings run along the spine, from the dock through the croup, flank,
  // ribcage and shoulder. The chest is narrower below the breast strap.
  const barrel=[
    [-.913,1.094,1.094,0],[-.894,1.193,.988,.102],[-.864,1.274,.924,.162],
    [-.815,1.342,.862,.214],[-.735,1.399,.819,.267],[-.63,1.431,.798,.296],
    [-.524,1.437,.783,.308],[-.421,1.423,.767,.297],[-.336,1.400,.746,.284],
    [-.26,1.385,.715,.295],[-.137,1.375,.686,.318],[-.018,1.379,.672,.329],
    [.084,1.397,.669,.328],[.17,1.42,.671,.318],[.25,1.444,.676,.303],
  ]
  // Crest and throat continue through the shoulders without a seam. In
  // the grazing pose the underside folds back towards the near foreleg.
  const reach=grazing?[
    [.32,1.46,.362,.685,.294,0],[.398,1.461,.46,.719,.292,.05],
    [.492,1.446,.548,.752,.281,.12],[.598,1.408,.637,.799,.268,.19],
    [.71,1.364,.71,.874,.25,.32],[.816,1.309,.76,.943,.227,.45],
    [.914,1.243,.802,.945,.207,.61],[1.003,1.165,.855,.897,.19,.77],
    [1.093,1.073,.886,.815,.171,.88],[1.17,.966,.941,.753,.153,.97],
    [1.227,.854,1.003,.693,.134,1],[1.251,.747,1.046,.65,.124,1],
    [1.24,.687,1.094,.61,.096,1],[1.204,.639,1.139,.594,.022,1]
  ]:[
    [.32,1.46,.362,.685,.294,0],[.398,1.481,.46,.719,.292,.05],
    [.462,1.517,.548,.752,.281,.12],[.522,1.568,.637,.799,.268,.19],
    [.575,1.631,.71,.874,.25,.32],[.631,1.694,.756,.965,.227,.45],
    [.694,1.764,.797,1.068,.207,.61],[.756,1.818,.837,1.189,.19,.77],
    [.824,1.861,.884,1.314,.171,.88],[.891,1.891,.926,1.431,.154,.97],
    [.961,1.899,.971,1.522,.134,1],[1.019,1.884,1.032,1.583,.124,1],
    [1.064,1.858,1.105,1.64,.096,1],[1.092,1.801,1.132,1.675,.022,1]
  ]
  function bind(y,z,k){
    if(!grazing||!k)return [y,z]
    const a=1-k+k*cos(1.66),b=k*sin(1.66),det=a*a+b*b
    const dy=y-1.28+.173*k,dz=z-.514-.24*k
    return [1.28+(a*dy+b*dz)/det,.514+(a*dz-b*dy)/det]
  }
  const form=barrel.map(([z,top,base,w])=>[z,top,z,base,w,0]).concat(reach)
  // Capture the actual rib sections for the girth at this detail
  // level. They take the same breath as the leather fitted over them.
  const ribs=m.ribs
  if(m.chest)m.chest.neck=neck
  grid(form.length-1,lite?16:36,(i,t,u,s,c)=>{
    const [topZ,top,baseZ,base,w,k]=form[i]
    const z=baseZ+(topZ-baseZ)*(.5+.5*c),y=base+(top-base)*(.5+.5*c)
    const flank=exp(-sq((z+.28-.11*c)/.088)-sq((c-.17)/.44))
    const shoulder=exp(-sq((z-.379+.11*c)/.099))
    const rump=exp(-sq((z+.57+.19*c)/.14))
    const tendon=exp(-sq((c+.394-.27*k)/.144))*k
    const withers=exp(-sq((c-.833)/.261))*k
    const haunch=exp(-sq((z+.688+.091*c)/.15))*exp(-sq((c+.12)/.68))
    // Shape the muscle, not the skeleton or its tack anchors. Keep
    // the ridge of the neck and the saddle seat at their usual height.
    const muscle=(.019*rump+.014*shoulder+.029*k*(1-k))*condition*(1-c*c)
    const x=w*s*(1+muscle-(.065+.12*k)*c-.078*flank+.055*shoulder+.048*rump
      -.058*max(0,c)**4-.072*tendon-.028*haunch)
    const shade=(.73+.32*c-(.214-.052*condition)*flank+.125*shoulder+.146*rump
      -.174*tendon-.236*withers-.127*haunch)*coatLight(x,y,z)
    if(ribs&&z>=-.02&&z<=.25){
      if(!u)ribs.push([])
      ribs[ribs.length-1].push([x,y,z])
    }
    if(m.chest&&i>=barrel.length&&i<barrel.length+9){
      if(!u)m.chest.push([])
      m.chest[i-barrel.length].push([x,y,z,k])
    }
    const [py,pz]=bind(y,z,k)
    // Short brushed hair catches a softer light up the spine. Around
    // the ribs it turns towards the flank, then back over the stifle.
    // Both offsets vanish at the crest and the belly of each ring.
    const crest=max(0,c)**2
    const rough=.593+.069*crest+.056*flank+.036*haunch+.038*withers
      -.038*shoulder-.021*condition+.018*sin(17*z+angle+4*c)
    const across=u*7+s*(.123*shoulder-.127*flank-.103*haunch+.058*withers)
    const along=t*8+s*s*(.076*haunch-.063*shoulder+.046*flank)
    vertex(x,py,pz,hair,shade,3+rough,across,along,body,neck,k,1)
  },true)

  m.endTorso()

  face(T,m,bones,palette,seed,coatLight)
  // A continuous fall of hair covers the crest. Sweep the parting
  // towards the withers and follow the neck weights all the way down.
  const count=lite?22:69
  const trim=(seed>>>6&31)/31
  const fall=(seed>>>15&15)/15
  const shine=.83+.17*fall,neckColour=new T.Color(hair)
  // A few lighter guard hairs among the dark locks. Keep the warmth
  // of the horse's own coat, without bleaching the grey forelocks.
  function fibre(value,glint){
    return ink.setHex(mane).lerp(neckColour,(pale?.018:.047)*glint).multiplyScalar(value)
  }
  // Neighbouring locks share a bend. The underlayer ends first, leaving
  // the lighter and darker tufts to break the outline against the neck.
  const wave=t=>sin(48*t+angle+1.38*sin(15*t+angle))
  function lock(t,f,lift){
    const edge=abs(f),u=clamp(t-edge*(.067+.025*sin(12*t+angle)+.022*fall))
    const at=.14+12.59*u,i=Math.floor(at),q=at-i
    const [pz,py,bz,by,w,k]=reach[i].map((v,l)=>v*(1-q)+reach[i+1][l]*q)
    const side=f<0?.46+.22*fall+.105*sin(13*t+angle):1.24-.19*trim+.105*sin(18*t+angle)
    const a=side*f+.085*sin(14*u+angle)+.023*cos(39*t)
    const c=cos(a),v=.5-.5*c
    const taper=soft(t*14)*soft((1-t)*12)
    const comb=.0065*wave(t)+.003*sin(73*t+angle+f)
    const depth=(.028-.016*edge+.004*sin(35*t+4*f)+comb*(1-edge)+lift)*taper-.012*(1-taper)
    const x=(w*(1-(.065+.12*k)*c-.037*max(0,c)**4)+depth)*sin(a)
    const [y,z]=bind(py+v*(by-py)+depth*c,pz+v*(bz-pz)-.48*depth,k)
    return [x,y,z,k]
  }
  const parting=[]
  grid(lite?21:51,lite?8:12,(_,t,u)=>{
    const f=2*u-1
    // Thin the continuous inner growth gradually. The last ring must
    // still lie outside its neighbour when the crest dips between tufts.
    const outer=soft((abs(f)-.54)/.46)
    const [x,y,z,k]=lock(t,f*(1-abs(f)*(.116-.062*wave(t))),-.004*outer)
    if(u===.5)parting.push([x,y,z,k])
    const shade=shine*(.88+.128*wave(t)+.079*cos(64*t+4*f+angle)+.081*sin(31*t+2*f)-.13*abs(f))
    const base=ink.setHex(mane).lerp(neckColour,outer*(.61+.103*sin(73*t+angle)))
    vertex(x,y,z,base,shade,.49+.092*wave(t),t*2.68,u*.67,body,neck,k)
  },true,false)
  // Retain three random samples per root so forelocks, tail, breathing
  // and later fittings keep their original phase for every site.
  for(let j=0;j<count;j++){
    const t=.026+.942*(j+random())/count,part=random(),length=random()
    const sign=lite?(j%5===1||j%5===4?-1:1):part<.26+.18*fall?-1:1
    const tuft=wave(t)
    const sweep=.817+.337*length+.113*tuft+.061*sin(29*t+angle)
    // Both strands grow out of the rendered edge, including its neck
    // weight. The analytic curve alone can float above coarse sections.
    const at=t*(parting.length-1),i=Math.floor(at)
    const [x,y,z,k]=parting[i].map((a,j)=>a+(parting[i+1][j]-a)*(at-i))
    const root=[x,y,z,.21,body,neck,k]
    const p=(u,r,fly=0)=>{
      const ripple=.016*sin(7*u+part*22)*u+.009*sin(18*u+angle)*u*length
      const curve=t-u*(.081*part+.037*fly)+ripple+.036*tuft*u*u
      const arch=sin(PI*u)*(.002+.008*length+.008*fly)
      const [x,y,z,k]=lock(curve,sign*(u*sweep+.033*fly),
        .002+.005*part+.006*fly+arch-(.008-.004*length)*u*u)
      return [x,y,z,r,body,neck,k]
    }
    const lockPath=[root,p(.146,1.07),p(.416,.94),p(.663,.68),p(.839,.33),p(1,.011)]
    if(lite){
      // The same four facets as a round strand, opened into a fan of
      // hairs lying along the neck. A dark part separates two highlights
      // so the sparse compact locks still read as a fall of hair.
      lockPath.splice(4,1)
      const a=parting[i],b=parting[i+1]
      const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
      const width=(.019+.008*part)/max(.001,hypot(dx,dy,dz))
      const anchor=min(.16*width,at-i,1-(at-i))
      const tones=[.74,1.16,.59,1.26,.87]
      grid(4,4,(row,v,u)=>{
        const [x,y,z,r,,,k]=lockPath[row]
        const d=(2*u-1)*(row?width*r:anchor)
        const tint=fibre(tones[4*u]+.27*length+.09*tuft,part).lerp(neckColour,pale?.113:.021)
        vertex(x+dx*d,y+dy*d,z+dz*d,tint,.89+.15*v,.54,u,v,body,neck,row?k:k+d*(b[3]-a[3]))
      },sign<0,false)
      continue
    }
    const tint=fibre(.79+.54*length+.18*tuft,part*part)
    const width=.0064*(.65+.56*part)
    cord(body,tint,lockPath,width,.64*width,.49+.147*length,4,[0,.67,.74])
    if(j%2)cord(body,fibre(.95+.38*part,1),[root,p(.38,.92,1),
      p(.79,.59,1),p(1.026+.129*part,.01,1)],.0026,.0019,.54,4,[0,.67,.74])
  }
  // Space the roots between the ears. Tuck the swept locks behind the
  // browband, then let their ends follow the convex bridge of the nose.
  const fringe=lite?4:9
  // The skull rings slope forwards and upwards. On the centre line
  // row 11 reaches y=1.781, z=1.217 after the tilt in stud-face.js.
  function brow(x,y,r,h){
    const z=1.2173-(y-1.7814)*(y>1.7814?.57:.287)
    return [x,y,z-6.3*x*x+h,r]
  }
  for(let i=0;i<fringe;i++){
    const curl=random(),cut=random()
    const x=((i+.2+.6*curl)/fringe-.5)*.093
    const lean=.044*fall-.015+.012*sin(i*4.7+angle)
    const end=1.741+.035*cut+.012*trim+.31*abs(x)
    const crest=.009*sin(2.71*i+angle)-.19*abs(x)
    const dye=fibre(.78+.39*curl+.14*cos(2.71*i+angle),cut)
    // Press the root underneath the leather and release the hair just
    // at its lower edge. Both points follow the curve across the brow.
    cord(poll,dye,[[x,1.872,.995],[x,1.933+crest,1.038,.89],
      [x*.81+.003,1.911+.7*crest,1.111,1.04],[x*.74,1.868,1.155-3.6*x*x,.76],
      brow(x*.83+lean*.24,1.849-1.7*x*x,.81,.006),
      brow(x+lean*.67,end+.032,.53,.009),
      brow(x+lean+.007*sin(i*3.6+angle),end,.015,.005)],
      (lite?.012:.0087)*(.84+.32*curl),.006,.56,4)
  }
  // Build a thick dock with finer, uneven ends. Offsetting the fall
  // and tip weight of each lock breaks up the silhouette mid-swish.
  // Each lock still consumes one random value, preserving gait timing.
  const strands=lite?6:19
  for(let i=0;i<strands;i++){
    const a=i*2.4+angle,r=sqrt((i+.2)/strands),x=sin(a)*r,z=cos(a)*r
    const w=random(),y=.112+.147*w+.072*trim+.042*r*r
    const curl=.033*sin(angle+3*x)+.013*cos(4*a)
    const sweep=.031*cos(2*a+angle)
    const bend=.027*sin(3*a-2*angle)
    const tint=fibre(.62+.55*w+.24*r,r*r*w)
    const path=[
      [.037*x,1.304,-.787],
      [.041*x,1.28,-.866+.009*z],
      [.047*x,1.226,-.931+.026*z,1.09],
      [.057*x,1.117,-.989+.039*z,1.23],
      [.069*x+curl*.23,.963,-1.044+.05*z,1.26,tail,tip,.123+.051*z],
      [.087*x+curl*.47,.794,-1.084+.067*z,1.14,tail,tip,.324+.091*x],
      [.104*x+curl*.72,.584,-1.113+.079*z,.94,tail,tip,.616+.142*x],
      [.106*x+curl,y+.141,-1.112+.086*z+sweep,.69,tail,tip,.823+.137*z],
      [.118*x+curl+bend,y+.052,-1.097+.097*z+sweep,.302,tip],
      [.143*x+.86*curl+1.26*bend,y,-1.078+.111*z+sweep,.013,tip]
    ]
    const width=(lite?.053:.031)*(1.09-.18*r+.09*w)
    cord(tail,tint,path,width,width*.94,.81,lite?4:5)
    if(!lite&&i%2){
      const fringe=path.slice(4).map(([px,py,pz,,b,c,k],j)=>[
        px+.029*x-.18*j*bend,py-.009*j,pz+.036*z+.005*sin(j+a),1-j*.196,b,c,k])
      cord(tail,fibre(.9+.34*w,.87),fringe,.006,.005,.86,3)
    }
  }
}

// A continuous profile through each cannon, joint, tendon, pastern and
// hoof. The visible knees of the front and back limbs flex in opposition.
function legs(T,m,body,palette,seed,turn,patrol,stall){
  const {grid,vertex,lite,bone}=m
  const [hair,,point]=palette
  const colour=new T.Color(),tip=new T.Color(point)
  const drives=[],shoulders=[]
  for(const fore of [true,false])for(const sign of [-1,1]){
    const name=(fore?'Fore':'Hind')+(sign>0?' R':' L')
    const x=sign*(fore?.154:.169)
    const ez=fore?.407:-.374,ey=fore?.767:.849
    const kz=fore?.49:-.675,ky=fore?.455:.478
    const fz=fore?.479:-.661,fy=.161
    const upperLink=bone(name+' shoulder',x,ey,ez)
    const a=bone(name+' upper',x,ey,ez),b=bone(name+' cannon',x,ky,kz),foot=bone(name+' hoof',x,fy,fz)
    const marking=(seed>>>((fore?0:10)+(sign>0?5:0)))&31
    const length=marking<13?.146+.021*marking:0
    const horn=length&&marking%3===0?0x766251:hoof
    const rows=[
      [0,fz+.07,.061,.078],[.015,fz+.07,.063,.078],[.069,fz+.058,.056,.059],
      [.083,fz+.055,.053,.052],[.098,fz+.043,.041,.045],[.131,fz+.017,.034,.044],
      [.151,fz,.044,.052],[.172,fz,.043,.047],[.21,fz,.032,.037]
    ]
    const upper=fore?[
      [.287,.484,.026,.034],[.38,.49,.03,.039],[.421,.487,.043,.054],
      [.455,.49,.047,.056],[.49,.484,.042,.051],[.551,.475,.043,.056],
      [.633,.46,.057,.079],[.714,.45,.078,.098],[.767,.431,.086,.123],
      [.805,.43,.096,.141],[.894,.47,.117,.163],[.992,.481,.135,.172],
      [1.079,.471,.133,.168],[1.159,.451,.122,.153],[1.258,.413,.088,.118],[1.31,.403,0,0]
    ]:[
      [.276,-.667,.029,.035],[.361,-.665,.033,.039],[.409,-.672,.038,.048],
      [.45,-.679,.043,.068],[.478,-.675,.053,.078],[.515,-.65,.049,.079],
      [.551,-.618,.044,.081],[.624,-.566,.059,.098],[.713,-.537,.082,.134],
      [.793,-.524,.108,.19],[.849,-.54,.128,.209],[.905,-.554,.144,.234],
      [.98,-.572,.149,.244],[1.076,-.603,.151,.251],[1.183,-.602,.132,.224],
      [1.27,-.578,.096,.179],[1.326,-.574,.061,.11],[1.38,-.575,0,0]
    ]
    rows.push(...upper)
    grid(rows.length-1,lite?8:16,(i,t,u,s,c)=>{
      const [y,z,w,d]=rows[i]
      const toe=i<=3,stocking=y+.025*sin(4*c+sin(6*s)+seed)<length
      const xx=x+s*w,zz=z+c*d
      let base,second,k
      if(y<.26){base=foot;second=b;k=soft((y-.129)/.095)}
      else if(y<.62){base=b;second=a;k=soft((y-ky+.075)/.15)}
      else if(y<ey){base=a;second=upperLink;k=soft((y-.62)/(ey-.62))}
      else{base=upperLink;second=body;k=soft((y-ey+.041)/.229)}
      colour.setHex(hair).lerp(tip,1-soft((y-.45)/.36))
      const shade=.72+.08*c+.09*s*sign-.16*(i===3)+.099*sin(8*c+3*t)
      vertex(xx,y,zz,toe?horn:stocking?ivory:colour,shade,toe?-.26:.78,u*2,t*6,base,second,k,
        toe?0:.23+.77*soft((y-.45)/.41))
      m.soften(.976*soft((y-(fore?.669:.715))/.224))
    })
    const l1=hypot(ky-ey,kz-ez),l2=hypot(fy-ky,fz-kz)
    const first=new T.Vector3(0,ky-ey,kz-ez).normalize()
    const second=new T.Vector3(0,fy-ky,fz-kz).normalize()
    const link=new T.Vector3()
    const offset=(fore?.25:0)+(sign>0?.5:0)
    // All the cribs are on the horse's left, even when the groom
    // changes sides. Set that foot slightly forward and wider, with
    // the opposite one further under the chest. Fit once per animal.
    const brace=stall&&fore
    const reach=((seed>>>11)%41)/40
    const spread=brace?(sign<0?.079+.037*reach:-.049-.022*reach):sign*(fore?.047:-.081)
    const width=sign<0?-.027-.015*reach:-.006
    const toe=sign<0?-.059-.047*reach:.028
    const footfall=patrol?.foot(offset,spread)
    // A walking cycle uses alternating lateral pairs with a quarter
    // stride between footfalls. The stance interval cancels root travel.
    drives.push((stride,travel,liftGround,clock,load)=>{
      let step,liftArc,kick
      if(footfall){
        const pose=footfall(clock)
        step=pose.step
        liftArc=pose.lift
        kick=pose.kick
      }else{
        const p=(stride+offset)%1
        const r=clamp((p-stance)/(1-stance))
        step=(.5*stance-p+soft(r))*strideLength*travel+spread*(1-travel)
        liftArc=travel*sin(PI*r)**2
        kick=liftArc*(.5-r)*1.62
      }
      const rise=liftArc*(fore?.155:.13)
      // For a turn, rotate the entire planted hoof about the centre
      // of the circle. The outside pair covers a slightly longer arc.
      const rest=brace?1-travel:0
      const angle=brace?rest*toe:step*turn,ca=cos(angle),sa=sin(angle)
      // Project the moving sole, including the forward roll off the toe.
      // Its centre remains planted even when the ankle pitches on a slope.
      const ahead=.07*cos(kick)-fy*sin(kick)
      const soleX=(turn?x*ca+fz*sa+(1-ca)/turn:x+width*rest)+ahead*sa
      const soleZ=(turn?fz*ca-x*sa+sa/turn:fz+step)+ahead*ca
      const lift=rise+fy*(1-cos(kick))-.07*sin(kick)
      const y=liftGround(soleX,soleZ,lift,ca,sa,foot,angle,kick)
      foot.position.set(soleX,y+lift,soleZ).sub(link.set(0,-fy,.07).applyQuaternion(foot.quaternion))
      solve(rise,brace?load:0)
    })
    // Move the shoulders towards the loaded foot and let the opposite
    // knee soften. Solve back from the planted ankle, without tilting
    // the barrel or disturbing the cheek, rope or muzzle attachments.
    if(brace)shoulders.push(load=>solve(0,load))
    function solve(rise,load){
      const {x:ankleX,y:ankleY,z:ankleZ}=foot.position
      const elbowX=x+.32*(ankleX-x)-.019*load
      const elbowZ=ez+(ankleZ-fz)*(fore?.512:.565)+rise*(fore?.226:.348)+.009*load
      const dz=ankleZ-elbowZ,dx=ankleX-elbowX
      // Allow the shoulder or thigh to lower at full reach. The lower
      // limb retains its two modelled link lengths all the way through.
      const elbowY=min(ey+rise*.28-(sign<0?.001:.005)*load,
        ankleY+sqrt(max(.001,sq(l1+l2-.001)-dz*dz-dx*dx)))
      const dy=ankleY-elbowY,d=hypot(dx,dy,dz)
      const proj=(d*d+l1*l1-l2*l2)/(2*d),perp=sqrt(max(0,l1*l1-proj*proj))*(fore?1:-1)
      const bend=perp/hypot(dy,dz)
      a.position.set(elbowX,elbowY,elbowZ)
      upperLink.position.copy(a.position)
      b.position.set(elbowX+proj*dx/d,elbowY+proj*dy/d+bend*dz,elbowZ+proj*dz/d-bend*dy)
      a.quaternion.setFromUnitVectors(first,link.subVectors(b.position,a.position).normalize())
      b.quaternion.setFromUnitVectors(second,link.subVectors(foot.position,b.position).normalize())
    }
  }
  return {drives,shoulders}
}

// Each contact samples the ground underneath its centre and around
// its edges. The soft falloff and tighter contact core share one draw.
function shadows(T,root,wheels,frame,ground,lite){
  const height=ground||(()=>0)
  const g=new T.BufferGeometry(),indices=[]
  let count=0
  function patch(nx,nz){
    const start=count
    for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
      const k=count++
      if(i&&j)indices.push(k-nx-2,k-1,k,k-nx-2,k,k-nx-1)
    }
    return {start,nx,nz}
  }
  const body=patch(2,lite?2:4)
  const feet=Array.from({length:4},()=>patch(2,2))
  const bridge=wheels.length&&patch(2,2)
  const bed=wheels.length&&patch(lite?2:4,lite?4:6)
  for(const pair of wheels)pair.marks=[patch(2,2),patch(2,2)]
  const xyz=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
  const mask=new T.BufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage)
  g.setAttribute('position',xyz);g.setAttribute('stamp',mask);g.setIndex(indices)
  const shade=new T.Mesh(g,new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
    vertexShader:`attribute vec4 stamp; varying vec4 spot;
      void main(){spot=stamp;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec4 spot; void main(){
      float r=dot(spot.xy,spot.xy);
      float penumbra=spot.z*exp(-2.6*r)*(1.-smoothstep(.55,1.,r));
      float tight=max(0.,1.-3.*r);
      float core=spot.w*tight*tight*tight*tight;
      gl_FragColor=vec4(.005,.003,.002,penumbra+core);
      #include <colorspace_fragment>
    }`
  }))
  shade.name='Hoof and wheel contact'
  shade.frustumCulled=false;root.add(shade)
  function mark({start,nx,nz},x,z,w,d,softness,core=0,c=1,s=0){
    let i=start
    for(let j=0;j<=nz;j++)for(let k=0;k<=nx;k++){
      const a=2*k/nx-1,b=2*j/nz-1
      const u=x+w*a*c+d*b*s,v=z-w*a*s+d*b*c
      xyz.setXYZ(i,u,height(u,v)+.008,v)
      mask.setXYZW(i++,a,b,softness,core)
    }
  }

  const point=new T.Vector3()
  const tilt={}
  function vehicle(){
    const covered=wheels.length===2
    mark(bridge,0,-1.29,.91,1.16,.108)
    mark(bed,0,covered?-2.93:-2.67,1.54,covered?2.32:2.04,.41)
    // Keep the shafts pivoting at the harness. The axle seats can take
    // up a few centimetres of uneven ground beneath a rigid wagon bed.
    const {pitch,roll}=levelAxles(height,wheels,tilt)
    frame.rotation.set(pitch,0,roll)
    for(const {x,z,seat,mean,slope,marks} of wheels){
      seat.rotation.z=max(-.046,min(.046,atan2(slope*cos(pitch),1)-roll))
      seat.position.y=max(-.037,min(.037,(mean+z*Math.tan(pitch))*cos(roll)))
      for(let j=0;j<2;j++){
        point.set(j?x:-x,0,z).applyQuaternion(seat.quaternion).add(seat.position).applyQuaternion(frame.quaternion)
        const gap=point.y-height(point.x,point.z)
        mark(marks[j],point.x,point.z,.314,.492,.4,.54*(1-soft(gap/.054)))
      }
    }
  }

  let footIndex=0
  return {
    start(){
      footIndex=0
      mark(body,0,-.028,1.01,1.62,.342)
      if(wheels.length)vehicle()
    },
    hoof(x,z,lift,c,s,foot,angle,kick){
      const pad=feet[footIndex++],middle=pad.start+4
      const w=.237+.51*lift,d=.292+.49*lift
      // The small, dark stamp vanishes as the toe lifts. The broader
      // occlusion follows the swinging hoof but grows softer with height.
      mark(pad,x,z,w,d,.43/(1+16*lift),.52*(1-soft(lift/.071)),c,s)
      const across=(xyz.getY(middle+1)-xyz.getY(middle-1))/(2*w)
      const along=(xyz.getY(middle+3)-xyz.getY(middle-3))/(2*d)
      foot.rotation.set(kick-atan2(along,1),angle,atan2(across,hypot(1,along)),'YXZ')
      return xyz.getY(middle)-.008
    },
    finish(){xyz.needsUpdate=mask.needsUpdate=true}
  }
}

// +Z is the forward direction. Ground is sampled in the parent's
// metre scale along these local axes relative to the origin at the feet.
export function makeHorse(T,{coat='bay',seed=1,mode='idle',site,cloth=0x762e26,lite=false,ground,leadSide=0,turn=0}={}){
  const root=new T.Group(),m=sculpt(T,lite,coat,seed),{bone}=m
  const body=bone('Barrel',0,1.062,0)
  const neck=bone('Neck',0,.218,.514,body)
  const poll=bone('Poll',0,.491,.484,neck)
  const ears=[-1,1].map(s=>bone('Ear '+s,s*.06,.083,-.012,poll))
  const eyes=[-1,1].map(s=>bone('Eye '+s,s*.111,-.017,.141,poll))
  const nostrils=[-1,1].map(s=>bone('Nostril '+s,s*.067,-.319,.327,poll))
  const jaw=bone('Jaw',0,-.124,.077,poll)
  const tail=bone('Dock',0,.242,-.799,body),tip=bone('Tail',0,-.482,-.24,tail)
  const frame=bone('Frame')
  const side=Math.sign(leadSide)
  const grip=side?bone('Lead knot',side*(mode==='idle'?1.45:.738),1.022,1.08):null
  const bones={body,neck,poll,ears,tail,tip,eyes,frame,grip,nostrils,jaw}
  let state=seed|0
  const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
  const palette=colours(T,coat,seed)
  if(mode!=='idle'&&mode!=='graze')m.ribs=[]
  if(mode==='mount'&&site&&!turn)m.chest=[]
  bodywork(T,m,bones,coat,palette,seed,random,mode==='graze')
  const patrol=mode==='mount'&&turn?circuit(turn,seed):null
  const stall=mode==='idle'&&!!site&&!!grip
  const {drives,shoulders}=legs(T,m,body,palette,seed,turn,patrol,stall&&!turn)
  // Slight changes in overall stature are restricted to unmounted
  // ponies. Keep the rider, seat and wheel diameter in their own frame.
  if(mode==='idle'||mode==='graze'||mode==='pack'){
    const height=.912+.082*((seed>>>7)%257)/256
    root.scale.set(.965+.045*((seed>>>14)%251)/250,height,.45+.55*height)
  }
  if(stall)bones.feed=stallFeeding(T,m,bones,root.scale,side,seed)
  const wheels=equipment(m,bones,mode,cloth,random,site,turn)
  const horse=m.finish()
  root.name=coat+' • '+mode
  horse.name='Horse and tack'
  horse.boundingSphere=new T.Sphere(new T.Vector3(0,1,wheels.length?-1.48:0),wheels.length?3.83:2.18)
  root.add(horse)
  const saddle=new T.Group()
  saddle.name='Rider seat';saddle.position.y=1.49-1.062;body.add(saddle)
  const seat=mode==='carriage'&&benchFor(site)
  let bench
  if(seat){
    bench=new T.Group()
    bench.name='Passenger bench'
    bench.position.set(0,benchHeight,seat.z)
    bench.rotation.y=seat.dir===1?0:PI
    frame.add(bench)
  }
  const level=ground?(x,z)=>ground(x*root.scale.x,z*root.scale.z)/root.scale.y:undefined
  const marks=shadows(T,root,wheels,frame,level,lite)
  const inverse=grip?new T.Matrix4():null
  function hold(point){
    if(!grip)return
    root.updateMatrix()
    grip.position.copy(point).applyMatrix4(inverse.copy(root.matrix).invert())
    bones.pay?.()
  }
  // Work in the attendant's yard frame before Three has traversed the
  // scene. The parent of this group may already have its own world pose.
  const contact=mode==='pack'&&side<0?new T.Matrix4():null
  function cheek(out,up,normal){
    if(!contact)return null
    root.updateMatrix()
    body.updateMatrix()
    neck.updateMatrix()
    poll.updateMatrix()
    contact.copy(root.matrix).multiply(body.matrix).multiply(neck.matrix).multiply(poll.matrix)
    if(up)up.set(0,.92,-.39).transformDirection(contact)
    if(normal)normal.set(-1,0,0).transformDirection(contact)
    return out.set(-.138,-.236,.193).applyMatrix4(contact)
  }
  let dip=0
  function feeding(){return dip}
  // Yard-local origin of the actual held stems. Posing the rig precedes
  // the renderer's world-matrix update, including on the first still.
  function muzzle(out){
    if(!bones.mouth)return null
    out.copy(bones.mouth.position)
    for(let joint=jaw;joint;joint=joint.parent){
      out.multiply(joint.scale).applyQuaternion(joint.quaternion).add(joint.position)
      if(joint===root)break
    }
    return out
  }
  function keeper(out){
    root.updateMatrix()
    return out.copy(bones.keeper.position).applyQuaternion(frame.quaternion)
      .add(frame.position).applyMatrix4(root.matrix)
  }
  // Keep breathing, head movement and blinks in phase at both detail
  // levels, regardless of the number of random hair and tack samples.
  const phase=(Math.imul(seed^(seed>>>16),0x9e3779b1)>>>0)/4294967296*tau
  const settle=resting(bones,mode,seed,side)
  const build=wheels.length?1.046:1
  const swish=wheels.length?.49:.752
  let planted=false,lastDistance,lastLoad
  function update(time,speed=0,distance=time*speed){
    const stride=(distance/strideLength%1+1)%1,walk=soft(abs(speed)/.46)
    const beat=4*PI*stride,sway=sin(stride*tau)
    const t=time+phase+seed%13
    const breath=sin(1.62*t+.28*sin(.6*t))
    body.scale.x=build+.007*breath
    body.position.y=1.062+.0038*breath+.021*walk*sin(beat-.37)
    body.position.x=.014*sin(.56*t)*sin(.236*t)*(1-walk)
    body.rotation.z=.013*sin(.74*t)+.029*walk*sway-.122*turn*walk
    body.rotation.x=.009*walk*cos(beat)
    const graze=mode==='graze'?1:0
    neck.position.y=.218-.173*graze
    neck.position.z=.514+.24*graze
    const glance=soft((cos(.456*t)-.514)/.486)*(1-walk)*(1-graze)
    const look=sin(.68*t)*soft((sin(.363*t)+.62)/.94)
    if(bones.feed)neck.rotation.z=0
    neck.rotation.y=.158*look+.027*walk*sway+.262*turn*walk
    neck.rotation.x=(1.66+.012*cos(1.24*t))*graze+(1-graze)*(.028*breath+.053*sin(.512*t)-.063*walk*sin(beat+.68))+.146*glance
    poll.rotation.x=-1.266*graze+.041*sin(1.63*t+.71)-.034*walk*sin(beat)
    poll.rotation.y=.095*look
    const blink=soft((cos(1.38*t+.51*sin(.68*t))-.988)/.012)
    for(let i=0;i<ears.length;i++){
      eyes[i].scale.y=1-.974*blink
      const q=t*(i?2.21:1.82)+i
      ears[i].rotation.x=-.53*soft((sin(q)-.72)/.27)+.111*sin(q*.741)
      ears[i].rotation.y=.22*sin(q)+.44*soft((cos(q*.79)-.55)/.45)
    }
    const flick=sin(4*t)*soft((cos(t*.877)-.33)/.67)
    tail.rotation.z=swish*(.29*flick+.085*sin(1.2*t)+.06*sway*walk)
    tip.rotation.z=swish*(.29*sin(4*t-.83)*soft((cos(t*.877-.14)-.33)/.67)+.081*sin(1.22*t))
    tail.rotation.x=.096*walk+.08*abs(flick)
    settle(time,1-walk)
    bones.reins?.update(walk)
    if(bones.feed)dip=bones.feed(time,1-walk)
    if(bones.follow){
      bones.follow()
      bones.pay()
    }
    // A resting animal keeps its feet and wheel contacts on their
    // original terrain samples as it shifts weight, blinks and breathes.
    const load=dip*(2-dip)
    if(!planted||speed!==0||distance!==lastDistance){
      marks.start()
      const clock=patrol?.sample(distance)
      for(const drive of drives)drive(stride,walk,marks.hoof,clock,load)
      marks.finish()
      for(const {axle,r} of wheels)axle.rotation.x=distance/r
      planted=speed===0;lastDistance=distance
    }else if(load!==lastLoad){
      for(const shift of shoulders)shift(load)
    }
    lastLoad=load
    // The loose rein uses the axle tilt applied by marks.start().
    bones.draught?.(time,1-walk)
  }
  update(0)
  return {root,saddle,bench,update,hold,cheek,feeding,muzzle,get tug(){return bones.tug},
    grip:bones.reins?.grip,
    keeper:bones.keeper&&site==='skenfrith'?keeper:undefined}
}
