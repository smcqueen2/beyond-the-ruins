// Original simplified emblazonments. The site entries cite the evidence for
// each design. Coordinates are in a 120 × 144 shield, left as seen by visitors.
const red='#ba2430', blue='#16458b', gold='#ffd267', silver='#fff6e2', black='#191b24', green='#16704e'
const outline='M3 3H117V59Q117 113 60 141Q3 113 3 59Z'
const rect=(colour,x=0,y=0,w=120,h=144)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${colour}"/>`
const path=(d,fill,stroke='none',width=1)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`
const at=(x,y,s,art,h=s)=>`<g transform="translate(${x} ${y}) scale(${s} ${h})">${art}</g>`
const repeat=(art,positions)=>positions.map(([x,y,s=1])=>at(x,y,s,art)).join('')
const twoOne=[[33,34],[87,34],[60,92]]
const threeTwoOne=[[24,21],[60,21],[96,21],[37,87],[83,87],[60,113]]
const split=(left,right)=>rect(left)+rect(right,60,0,60)
const quarters=(a,b)=>rect(a)+rect(b,60,0,60,66)+rect(b,0,66,60,78)
const cross=colour=>path('M-2-11H2V-8H6V-4H2V-2H4V-6H8V-2H11V2H8V6H4V2H2V4H6V8H2V11H-2V8H-6V4H-2V2H-4V6H-8V2H-11V-2H-8V-6H-4V-2H-2V-4H-6V-8H-2Z',colour)
const lily=path('M-2 4C-3-4-10-4-6 2C-16-2-7-12-2-4Q-5-8 0-15Q5-8 2-4C7-12 16-2 6 2C10-4 3-4 2 4L6 2V5L2 6L5 10L1 9L0 13L-1 9L-5 10L-2 6L-6 5V2Z',gold)
const shell=colour=>path('M-9 12L-6 8L-17-3Q-19-10-13-10Q-12-15-6-13Q0-19 6-13Q12-15 13-10Q19-10 17-3L6 8L9 12Z',colour)
  +path('M0 9V-13M-3 8L-7-11M3 8L7-11M-4 7L-14-7M4 7L14-7','none','#845123',1.4)
const martlet=colour=>path('M-14-4L-10-6Q-6-12-2-6Q3-2 11-9L8-3L14-4L7 1Q5 5 0 5L1 9L-2 7L-5 9L-5 5Q-10 4-10-3Z',colour,'#fff6e28c',.65)
  +path('M-6-2Q-2 6 6-2M-8-6H-6','none',silver,1)
const birds=[[21,20],[60,20],[99,20],[21,53],[99,53],[30,85],[90,85],[60,114]]
const bars=(colour,count)=>rect(silver)+Array.from({length:count},(_,i)=>rect(colour,0,(2*i+1)*72/count,120,72/count)).join('')
const chevron=(colour,y)=>path(`M0 ${y+34}L60 ${y}L120 ${y+34}V${y+52}L60 ${y+18}L0 ${y+52}Z`,colour)
const fret=(x,y,w,h)=>at(x,y,w/100,path('M0 0L100 100M100 0L0 100M50 9L91 50L50 91L9 50Z','none',gold,10),h/100)
const pear=path('M1-12Q0-18 9-19L4-14L3-11C5 0 12 0 12 7C12 20-12 20-12 7C-12 1-6-1-4-10Q-3-13 1-12',gold)
const boar=path('M-23 0L-11-4L-6-10L1-10L5-18L7-11L19-16L16-10L23-10L18-6L22 11L6 10L-1 6L-10 9L-18 7L-20 4L-23 4Z',silver)
  +path('M1-7L5-4L-2-4ZM-17 3L-9 3L-7 0L-6 6Z',black)
const raven=path('M-20-10L-14-13Q-9-18-4-13L4-9L16 11L6 6L10 13L-1 6L-4 13H0V15H-10L-5 5Q-12 1-11-9Z',black)
const stag=path('M-4 2L-12-1L-8 5L-4 6L-3 14L0 16L3 14L4 6L8 5L12-1L4 2L3-1L9-5L12-14L8-10L5-15L6-7L2-4H-2L-6-7L-5-15L-8-10L-12-14L-9-5L-3-1Z',gold)
const cinquefoil=Array.from({length:5},(_,i)=>`<ellipse rx="4" ry="5.8" cy="-5" fill="${black}" transform="rotate(${72*i})"/>`).join('')+`<circle r="2.5" fill="${gold}"/>`

// A lion walking (passant), looking either towards the viewer or in profile.
function lion(colour,guardant=true) {
  const ink=colour===red?'#6e1218':'#603113'
  const face=guardant
    ? 'M19 3L25 6Q31 3 35 6L42 3L40 10L44 16L39 15L38 21L30 26L21 21L21 16L16 17L20 10Z'
    : 'M17 8L23 7L25 3L32 5L39 2L37 9L43 12L40 18L31 24L23 19L17 19L16 16L25 14L17 13Z'
  return path('M76 16Q91 13 91 8C91-2 66 16 58 4Q54 0 48 4Q49 0 53 1Q50-2 46-2Q57-3 60 1C67 11 97-8 96 7Q96 18 79 21Z',colour,ink,.8)
    +path('M28 13Q42 6 55 13C65 16 74 6 83 13L88 20L97 24L94 30H81Q81 26 86 27L90 26L77 22L71 28L57 30Q55 26 62 26L67 23L69 18Q55 23 44 19L40 25L45 29L25 31Q21 26 33 26L32 19L25 21L18 24L9 19L2 22L4 18L0 15L6 14L5 10L11 12L17 18Z',colour,ink,.9)
    +path(face,colour,ink,1)
    +path(guardant?'M22 9L28 11L24 12ZM38 9L32 11L36 12ZM27 14H33L30 17Z':'M22 8L26 8L24 10Z',ink)
    +path(guardant?'M30 17Q35 22 29 25L30 21L27 19Z':'M25 13Q14 18 12 12Q10 21 25 16Z',blue)
}
function lions(colour,guardant=true,offset=0) {
  const beast=lion(colour,guardant)
  return at(10,10+offset,1,beast)+at(13,50+offset*.5,.94,beast)+at(26,89,.69,beast,.86)
}
function rampant(colour) {
  const ink=colour===black?'#7a6859':'#512b24'
  return path('M52 58Q72 57 74 44C74 25 55 35 58 15Q59 5 72 2L68 9L80 6L73 16L65 17C62 30 85 23 81 47Q79 62 54 67Z',colour,ink,1)
    +path('M42 26L31 30L16 17L13 8L10 12L4 8L5 15L0 16L11 22L26 40L33 40L24 48L13 45L5 38L5 44L0 45L6 50L2 54L14 52L30 60L38 49L45 61Q33 63 29 75L15 75L8 80L21 81L36 85L45 73L53 76L60 88L53 96L42 97L36 104H58L61 98L73 88L64 82L59 75Q68 62 51 49L47 36Z',colour,ink,1.1)
    +path('M22 11L29 10L30 6L40 5L46 1L46 8L53 11L49 14L56 22L52 22L55 32L49 29L47 41L40 34L32 38L34 26L24 26L24 22L34 20L31 17L22 17Z',colour,ink,1)
    +path('M28 12L35 11L33 14ZM39 18L45 15L41 23Z',ink)
    +path('M32 18Q20 24 15 17Q16 26 33 21Z',colour===red?blue:red)
}
const label=colour=>path('M3 9H117V14H3ZM20 13H30L34 36H16ZM55 13H65L69 36H51ZM90 13H100L104 36H86Z',colour)
const france=repeat(lily,[[12,13,.65],[30,13,.65],[48,13,.65],[21,33,.65],[39,33,.65],[12,53,.65],[30,53,.65],[48,53,.65]])
const royal=quarters(blue,red)+at(60,0,.48,lions(gold))+at(17,67,.39,lion(gold),.44)+at(24,83,.32,lion(gold),.4)+at(35,99,.22,lion(gold),.37)
const threeLilies=repeat(lily,[[17,21,.86],[43,21,.86],[30,46,.9]])
const franceAndEngland=royal+threeLilies+at(58,65,.82,threeLilies)
// Humphrey's 1442 seal. The Northampton bend has three stars. Its lower
// row of lions follows the curved edge of the shield.
const star=path('M0-5L1-1.5L5-1.5L2 1L3 5L0 2.5L-3 5L-2 1L-5-1.5L-1-1.5Z',red)
const lioncel=at(-5,-6,.12,rampant(gold))
const bends='M56 0L120 66M8 64L68 128'
const bohun=path(bends,'none',gold,18)
  +path(bends,'none',blue,14)
  +path(bends,'none',silver,11)
  +repeat(lioncel,[[91,14],[107,14],[107,31],[69,36],[69,56],[87,56],
    [35,75,.9],[51,75],[51,90,.85],[16,92,.68],[25,105,.73],[38,118,.72]])
  +repeat(star,[[21,78],[36,94],[51,110]])
const arms = {
  england:['Three gold lions walking on red, facing outwards.',rect(red)+lions(gold)],
  'black-prince':['Gold lilies on blue quartered with the English lions, under a white three-pointed label.',
    royal+france+at(60,66,.8,france)+at(0,0,1,label(silver),.61)],
  'france-modern-england':['Three gold lilies on blue quartered with the English lions.',
    franceAndEngland],
  gwynedd:['Four lions on alternating quarters of gold and red.',
    quarters(gold,red)+at(6,15,.51,lion(red),1.08)+at(64,15,.51,lion(gold),1.08)
    +at(19,72,.39,lion(gold),.86)+at(63,72,.39,lion(red),.86)],
  lancaster:['Three gold lions on red, with a blue label bearing gold lilies.',
    rect(red)+lions(gold,true,19)+label(blue)+[25,60,95].map(x=>repeat(lily,[[x,17,.25],[x,25,.25],[x,33,.25]])).join('')],
  giffard:['Three silver lions walking on red.',rect(red)+lions(silver,false)],
  camville:['Three silver lions walking on blue.',rect(blue)+lions(silver,false)],
  mowbray:['A silver lion rearing on red.',rect(red)+at(14,12,1.07,rampant(silver))],
  'powys-fadog':['A black lion rearing on silver.',rect(silver)+at(14,12,1.07,rampant(black))],
  marshal:['A red lion on a shield divided into gold and green.',split(gold,green)+at(14,12,1.07,rampant(red))],
  deheubarth:['A gold lion on red within a scalloped gold border.',
    rect(gold)+at(12,14,.8,path(outline,red)+`<path d="${outline}" stroke="${gold}" fill="none" stroke-width="12" stroke-dasharray=".1 13" stroke-linecap="round"/>`)+at(24,24,.86,rampant(gold))],
  braose:['A gold lion with a red crown on blue scattered with little gold crosses.',
    rect(blue)+repeat(cross(gold),[[16,17],[101,17],[60,46],[18,63],[95,73],[40,99],[75,106]].map(([x,y])=>[x,y,.7]))
    +at(17,19,1,rampant(gold))+path('M44 24L39 11L49 16L51 6L57 15L65 9L62 22Z',red,gold,1)],
  herbert:['Three silver lions on a shield divided into blue and red.',
    split(blue,red)+repeat(at(-19,-25,.46,rampant(silver)),[[33,38],[88,38],[60,94]])],
  valence:['Red martlets around silver and blue stripes.',bars(blue,5)+repeat(martlet(red),birds)],
  chaworth:['Eight black martlets, little birds shown without feet, around silver and red stripes.',bars(red,7)+repeat(martlet(black),birds)],
  clare:['Three red chevrons on gold.',rect(gold)+[10,43,76].map(y=>chevron(red,y)).join('')],
  avene:['Three silver chevrons on red.',rect(red)+[10,43,76].map(y=>chevron(silver,y)).join('')],
  stafford:['Royal arms in a silver border at top left and the red Stafford chevron on gold at bottom right. The two blue quarters have gold lions and silver bands, one with three red stars.',
    rect(blue)+bohun+rect(silver,0,0,60,66)+at(8,8,.4,franceAndEngland,.37)
    +rect(gold,60,66,60,78)+at(60,66,.46,chevron(red,29),.46)],
  gamage:['Five red diamonds running diagonally across silver, with three gold scallop shells on blue above.',
    rect(silver)+[0,1,2,3,4].map(i=>at(14+16*i,43+17*i,1,path('M-8-8.5L6-6L8 8.5L-6 6Z',red))).join('')
    +rect(blue,0,0,120,34)+repeat(shell(gold),[[22,20,.82],[60,20,.82],[98,20,.82]])],
  hastings:['A red sleeve with a long hanging cuff on gold.',
    rect(gold)+path('M11 22Q24 10 39 17Q61 24 82 15L106 35Q92 59 101 80L78 73L60 38L41 42Q80 76 55 126Q36 103 21 93Q38 77 25 55L12 66Q25 33 11 22Z',red)],
  mortimer:['Gold bars and wedges on blue, with a small silver shield at the centre.',
    rect(blue)+[40,70,100].map(y=>rect(gold,0,y,120,15)).join('')
    +path('M0 0L31 40H0ZM32 0H48V40H32ZM72 0H88V40H72ZM120 0L89 40H120Z',gold)+at(36,36,.4,path(outline,silver,black,2))],
  beauchamp:['A gold band between six gold crosses on red, with a black crescent.',
    rect(red)+rect(gold,0,38,120,31)+repeat(cross(gold),threeTwoOne)+path('M49 44Q60 63 71 44A12 12 0 1 1 49 44Z',black)],
  despenser:['Silver and red quarters with gold knots, a black diagonal stripe and a blue label.',
    quarters(silver,red)+fret(60,0,60,66)+fret(0,66,60,69)+path('M0-19L122 115L103 141L0 25Z',black)+label(blue)],
  audley:['A gold lattice on red.',rect(red)+fret(3,6,114,111)],
  picard:['A gold band between three silver scallop shells on red.',rect(red)+rect(gold,0,46,120,26)+repeat(shell(silver),[[32,25],[88,25],[60,99]])],
  'rhys-ap-thomas':['A black chevron and three black ravens on silver.',rect(silver)+chevron(black,40)+repeat(raven,twoOne)],
  stanley:['Three gold stags’ faces on a diagonal blue band across silver.',
    rect(silver)+path('M0-24L120 96L92 125L0 33Z',blue)+repeat(stag,[[21,23],[51,53],[81,83]])],
  'st-davids':['A gold cross on black with five black flowers with open centres.',
    rect(black)+rect(gold,45,0,30)+rect(gold,0,42,120,30)+repeat(cinquefoil,[[60,21],[60,57],[60,91],[23,57],[97,57]])],
  cradock:['Three silver boars’ heads and nine small crosses on blue.',
    rect(blue)+repeat(at(0,0,.86,boar),twoOne)+repeat(at(0,0,.62,cross(silver)),[[22,13],[60,13],[98,13],[60,41],[20,60],[60,64],[100,60],[33,80],[87,80]])],
  perrot:['Three gold pears on red below a black half-lion on silver.',
    rect(red)+rect(silver,0,0,120,39)+`<svg width="120" height="39">${at(35,7,.57,rampant(black))}</svg>`+repeat(pear,[[33,62],[87,62],[60,101]])],
}

export function emblazon(id) {
  const [blazon,art] = arms[id]
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 144" width="120" height="144">
    <defs>
      <clipPath id="edge">${path(outline,'white')}</clipPath>
      <linearGradient id="metal" x2="1" y2=".25">
        <stop stop-color="#260c04" stop-opacity=".27"/><stop offset=".4" stop-color="#fff4ce" stop-opacity=".11"/>
        <stop offset="1" stop-color="#281404" stop-opacity=".26"/>
      </linearGradient>
    </defs>
    <g clip-path="url(#edge)">${art}${path(outline,'url(#metal)')}</g>
    ${path(outline,'none','#503023',6)}${path(outline,'none','#f8d492',3)}
  </svg>`
  return {blazon, shield:'data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')}
}
