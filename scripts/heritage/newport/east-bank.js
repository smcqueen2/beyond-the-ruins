// Newport today, east of the Usk. Use the same local river axes as the
// bridge, before rotation to grid north. These are illustrative masses and
// sightlines, not surveyed footprints. See sites/newport/README.md.
export function eastBank({box,beam,cylinder,quad,car,tree,lite}) {
  const stone = '#c8b699', brick = '#924e40', slate = '#4c5360', iron = '#364249'
  const concrete = '#aaa595', paving = '#aa9f8d', road = '#414447', paint = '#e1ded1'
  const glass = ['#39505f','#607381','#445662','#758592','#2b3b49']
  const cladding = ['#bb9280','#a06c56','#dbd2be','#938478','#ac715a']

  // Local frontage, running from left to right as seen from the street.
  // Positive v runs into the building. All openings are shallow reveals.
  function frame(x,y,angle=0) {
    const c = Math.cos(angle), s = Math.sin(angle)
    const at = (u,v,z) => [x+c*u-s*v,y+s*u+c*v,z]
    const block = (u,v,z,w,d,h,col) => box(...at(u,v,z),w,d,h,col,angle)
    const pane = (u,v,z,w,h,col) => quad(at(u-w/2,v,z),at(u+w/2,v,z),
      at(u+w/2,v,z+h),at(u-w/2,v,z+h),col)
    // Hipped roof with a short flat ridge. Give the river-facing slope a
    // different slate tone even when soft light flattens the skyline.
    function roof(w,d,z,h,inset) {
      const a = w/2+.18, b = d/2+.18, k = Math.min(inset,b-.08,a-.08)
      const eaves = [at(-a,-b,z),at(a,-b,z),at(a,b,z),at(-a,b,z)]
      const top = [at(-a+k,-b+k,z+h),at(a-k,-b+k,z+h),at(a-k,b-k,z+h),at(-a+k,b-k,z+h)]
      for (let i=0;i<4;i++) {
        const j=(i+1)%4
        quad(eaves[i],eaves[j],top[j],top[i],i%2 ? '#535963' : slate)
      }
      quad(...top,'#3f4651')
    }
    return {at,block,pane,roof}
  }

  // Clarence Place falls from the Town Bridge into the street. Keep
  // continuous carriageway, pavement and kerb edges through the slope.
  const heading = Math.atan2(-40,164)
  const street = frame(157,-93,heading)
  const grade = u => 2.1-2.02*Math.min(1,u/64)
  const surface = (u,v,dz=0) => street.at(u,v,grade(u)+dz)
  function strip(a,b,v,w,dz,colour) {
    quad(surface(a,v-w/2,dz),surface(b,v-w/2,dz),surface(b,v+w/2,dz),surface(a,v+w/2,dz),colour)
  }
  for (const [a,b] of [[0,64],[64,165]]) {
    strip(a,b,0,14,0,road)
    for (const sign of [-1,1]) {
      strip(a,b,.125*sign,.11,.018,paint)
      strip(a,b,6.76*sign,.105,.018,'#d1ad57')
      strip(a,b,8.4*sign,2.8,.13,paving)
      strip(a,b,7.09*sign,.18,.16,'#cecabf')
      const outer = sign*9.8, inner = sign*7
      const [from,to] = sign<0 ? [a,b] : [b,a]
      quad(street.at(from,outer,0),street.at(to,outer,0),surface(to,outer,.13),surface(from,outer,.13),concrete)
      quad(surface(to,inner),surface(from,inner),surface(from,inner,.13),surface(to,inner,.13),stone)
    }
  }
  for (const sign of [-1,1]) {
    for (let i=1;i<162;i+=6) strip(i,i+2.1,sign*3.5,.16,.02,paint)
    for (let i=8;i<165;i+=24) {
      const foot = surface(i,sign*8.1,.13)
      cylinder(...foot,.085,7.8,'#676e72',7,.051)
      beam(surface(i,sign*8.1,7.9),surface(i,sign*6.6,8.27),.13,.11,iron)
      street.block(i,sign*6.3,grade(i)+8.2,.39,1.04,.13,'#c9cbc9')
    }
  }
  for (const [u,v,colour] of [[66,1.75,'#373d46'],[87,5.2,'#a33631'],[114,-5.2,'#e2e3e3'],
    [130,-1.75,'#415365'],[143,1.75,'#707b85']]) car(...surface(u,v),heading+(v<0 ? Math.PI : 0),colour)

  // A falling side street (Rodney Road) turns past the Institute into
  // St Vincent Road. Drop to street grade before the waterfront flats.
  const sideStreet = (u,v) => street.at(u,v,.07+Math.max(0,v+45)*(grade(u)-.07)/35.2)
  quad(sideStreet(0,-45),sideStreet(8,-45),sideStreet(8,-9.8),sideStreet(0,-9.8),road)
  for (const [a,v,w] of [[0,-9.8,-45],[8,-45,-9.8]]) {
    quad(street.at(a,v,0),street.at(a,w,0),sideStreet(a,w),sideStreet(a,v),concrete)
  }
  street.block(4,-60,0,8,30,.07,road)
  street.block(53,-71,0,90,8,.07,road)
  car(...street.at(5.7,-54,.07),heading-Math.PI/2,'#647487')
  car(...street.at(37,-69.4,.07),heading,'#844d3e')

  // Clarence House, between the bridges. Model the tall strip windows
  // against the pale end panels, low glazed lobby and open parking decks.
  const office = '#e3e0d6', spandrel = '#403739'
  box(178,-56,0,62,44,5.1,'#837971')
  box(163,-55,5.1,18.6,40,32.4,office)
  for (const sign of [-1,1]) {
    const {block,pane} = frame(163+9.3*sign,-55,sign*Math.PI/2)
    for (let bay=-5;bay<=5;bay++) {
      const u = bay*3.39
      block(u,-.13,5.1,3.02,.26,32.4,spandrel)
      for (let j=0;j<10;j++) for (const side of lite ? [0] : [-1,1]) {
        const tint = glass[(j*7+bay*bay+side+1)%glass.length]
        pane(u+.714*side,-.29,5.4+j*3.22,lite ? 2.75 : 1.34,2.26,tint)
      }
    }
    const end = frame(163,-55+sign*20,sign<0 ? 0 : Math.PI)
    for (const side of [-1,1]) {
      end.block(7.72*side,-.1,5.1,1.05,.21,32.4,spandrel)
      for (let j=0;j<10;j++) end.pane(7.72*side,-.25,5.4+j*3.22,.92,2.25,glass[0])
    }
    if (!lite) for (let u=-6;u<=6;u+=2) end.block(u,-.04,5.12,.044,.08,32.34,'#b7b7b0')
  }
  box(163,-55,37.5,19.1,40.5,.48,office)
  box(163,-55,37.98,11,23,2.36,'#8e8983')
  box(163,-55,40.34,11.6,23.6,.22,concrete)
  for (const x of [159,165]) cylinder(x,-51,40.56,.09,3.8,iron,6)
  for (const [x,y,a,count] of [[147,-56,-Math.PI/2,13],[178,-78,0,19]]) {
    const front = frame(x,y,a)
    for(let n=0;n<count;n++) front.pane((n-(count-1)/2)*3.22,-.05,.75,2.98,3.18,glass[n%3])
    front.block(0,-.6,4.07,count*3.22,1.35,.6,'#c3bdb6')
  }
  box(196,-55,5.1,24,39,4.56,iron)
  for (let j=0;j<=2;j++) box(196,-55,5.1+2.26*j,24.8,39.8,.61,'#b3aa9d')
  for (const x of [184,208]) for (let i=-3;i<=3;i++) box(x,-55+i*6,5.1,.5,.63,5,concrete)

  // Newport Technical Institute. Cadw 18274 describes the copper dome,
  // octagonal drum and six and eight window ranges either side of the corner.
  const [ix,iy] = street.at(31,-40,0)
  const college = frame(ix,iy,heading)
  college.block(0,0,0,39,49,13.2,brick)
  college.block(0,0,0,39.42,49.42,1.1,'#847870')
  for (const h of [5.84,11.4,12.64]) college.block(0,0,h,39.52,49.52,.45,stone)
  college.roof(39,49,13.2,3.6,3.5)
  for (const [u,v,a,n] of [[0,24.5,Math.PI,6],[-19.5,0,-Math.PI/2,8],
    [0,-24.5,0,6],[19.5,0,Math.PI/2,8]]) {
    const [x,y] = college.at(u,v,0)
    const face = frame(x,y,heading+a)
    for (const side of [-1,1]) face.block(side*(n*2+2),-.13,.85,4.1,.53,12.48,stone)
    for (let j=0;j<n;j++) {
      const b = (j-(n-1)/2)*4
      face.block(b,-.12,1.17,2.95,.24,9.8,stone)
      for (const z of [1.44,6.6]) for (const s of [-1,1]) face.pane(b+s*.63,-.28,z,1.14,3.79,glass[(j+3+s)%4])
      face.block(b,-.29,9.37,2.85,.13,.1,stone)
      if (!lite && (u<0 || v>0)) {
        quad(face.at(b-1.76,.13,13.61),face.at(b+1.76,.13,13.61),
          face.at(b+1.76,2.86,16.42),face.at(b-1.76,2.86,16.42),glass[(j+1)%4])
      }
    }
    for (const side of [-1,1]) for (const z of [1.5,6.6])
      for (let j=-1;j<=1;j++) face.pane(side*(n*2+2)+1.13*j,-.44,z,.87,3.65,glass[0])
  }
  const [dx,dy] = college.at(-16,21.5,0)
  cylinder(dx,dy,0,5.55,15.6,brick,8)
  for (const h of [1.14,5.84,11.4,13.2,15.36]) cylinder(dx,dy,h,5.75,.35,stone,8)
  const copper = '#528e83'
  for (let j=0;j<9;j++) {
    const angle = j*Math.PI/18
    cylinder(dx,dy,15.71+5.55*Math.sin(angle),5.55*Math.cos(angle),
      5.55*(Math.sin(angle+Math.PI/18)-Math.sin(angle)),copper,20,Math.max(.07,5.55*Math.cos(angle+Math.PI/18)))
  }
  cylinder(dx,dy,21.26,.19,.87,iron,8,.08)
  for(let j=0;j<8;j++) {
    const angle = j*Math.PI/4 + Math.PI/8
    const face = frame(dx+5.18*Math.sin(angle),dy-5.18*Math.cos(angle),angle)
    for(const u of [-1.18,0,1.18]) {
      face.pane(u,0,13.65,.89,1.46,glass[0])
      face.pane(u,0,6.6,.89,3.79,glass[2])
      face.pane(u,0,1.17,.93,3.8,glass[4])
    }
  }
  const [px,py] = college.at(-19.5,24.5,0)
  cylinder(px,py,0,3.48,.71,stone)
  cylinder(px,py,5,3.48,.65,stone)
  for(let i=0;i<8;i++) {
    const a=heading+1.35+i*.29
    cylinder(px+2.88*Math.cos(a),py+2.88*Math.sin(a),.71,.22,4.29,stone,8)
  }

  // Shopfronts east of the institute. The attached range has three
  // storeys. Lower residential streets behind are schematic silhouettes.
  for (const side of [-1,1]) {
    const start=side<0 ? 50.5 : 66
    for(let j=0;j<10;j++) {
      const [x,y] = street.at(start+4.5+j*9,side*20,0)
      const facade = frame(x,y,heading+(side<0 ? Math.PI : 0))
      const h = 11.4+(j%4===3 ? .96 : 0)
      facade.block(0,0,0,9,16,h,cladding[(j+3)%5])
      facade.roof(8.64,16,h,2.5,3)
      facade.block(0,-8.13,h-.42,9,.44,.42,stone)
      facade.block(4.2,-8.1,1,.5,.34,h-.9,stone)
      facade.block(-3,1,h+1.2,.86,1.4,2.32,brick)
      facade.pane(0,-8.07,.4,7.68,2.9,glass[j%4])
      facade.block(0,-8.35,3.3,8.1,.73,.87,j%2 ? '#435c54' : '#68413a')
      for(let n=-1;n<=1;n++) for(const z of [4.72,8.16]) {
        facade.pane(2.54*n,-8.07,z,1.58,2.3,glass[(j+n+1)%4])
        if (!lite) facade.block(2.54*n,-8.18,z-.21,1.89,.45,.21,stone)
      }
    }
  }

  // River edge, with a wide walk up to the abutment. Residential blocks
  // step down towards the lower terraces further from the waterfront.
  box(137,0,0,5.8,595,.09,paving)
  box(134.45,0,.09,.57,596,.72,'#837c70')
  for (const [a,b] of [[-297,-169],[-79,-30],[28,298]])
    box(142,(a+b)/2,0,4.15,b-a,.065,'#7b904e')
  box(167,-27,0,42,9,.065,'#76874d')
  for(const [x,y] of [[142,-74],[142,-53],[142,-33],[148,-27],[160,-26],[170,-27],[182,-26]])
    tree(x,y,.06,6.5+Math.cos(y))
  for (let y=-290;y<300;y+=12) {
    box(134.45,y,.81,.75,.76,.24,'#b3a993')
    if (y<-169 || y>28) tree(142,y,.06,5.2+1.65*Math.cos(y*.3))
  }
  for (const [x,y,n,w,floors] of [[161,-192,7,29,5],[163,-231,8,35,5],[163,-271,7,33,4],
    [165,53,6,30,4],[165,93,7,32,4],[167,139,8,36,3]]) {
    const face = frame(x,y,-Math.PI/2), h = floors*3.18+.85
    face.block(0,0,0,w,19,h,y<0 ? '#d0c7b9' : '#9b6754')
    face.block(0,0,h,w+.54,19.54,.36,slate)
    face.block(0,2,h+.36,7,9,1.4,'#8c8b88')
    for (let b=0;b<n;b++) {
      const u=(b-(n-1)/2)*w/n
      if (b%3===1) face.block(u,-9.66,0,3.86,.56,h,brick)
      for (let j=0;j<floors;j++) {
        const z=.73+j*3.18, v=b%3===1 ? -10 : -9.56
        face.pane(u,v,z,2.62,2.08,glass[(j+b)%4])
        if(!lite && b%3===1 && j>0) {
          face.block(u,-10.52,z-.22,3.28,1.64,.18,stone)
          face.block(u,-11.24,z-.04,3.15,.12,.9,'#506474')
        }
        if (!lite) face.pane(-u,9.56,z,-1.9,1.73,glass[(b+3)%4])
      }
    }
  }
  // Keep the railway cutting open to the eastern edge of the study.
  // The terraces share a ridge but vary in chimney stacks and colour.
  for (const side of [-1,1]) {
    for (const x of [194,236,278]) {
      const start = side<0 ? 188 : 27
      box(x,side*(start+298)/2,0,8,298-start,.06,road)
      for(let y=start+12;y<293;y+=55) {
        tree(x-6,side*(y+5*Math.sin(x+y)),0,6+Math.sin(y))
        car(x+2.65,side*y,.06,Math.PI/2,glass[(x+y)%5])
        if (!lite) car(x-2.65,side*(y+23),.06,-Math.PI/2,cladding[(x+y)%5])
      }
    }
    for(const x of [208,250,292]) for(let y=side<0?215:54;y<=275;y+=55) {
      const row = frame(x,side*y,-Math.PI/2)
      row.block(0,0,0,48,12,6.42,cladding[(x+y)%5])
      row.roof(48,12,6.42,3.25,5.8)
      if (lite) {
        for (const z of [.84,3.84]) row.pane(0,-6.05,z,46,1.62,glass[0])
        continue
      }
      for (let j=0;j<8;j++) {
        const u=j*6-21
        row.pane(u-1.38,-6.05,.84,1.54,1.64,glass[j%4])
        row.pane(u+1.38,-6.05,.12,1.14,2.38,iron)
        for (const s of [-1,1]) row.pane(u+1.38*s,-6.05,3.84,1.54,1.57,glass[(j+1)%4])
        if (j%2) row.block(u-3,.63,8.7,1.43,.85,1.67,brick)
      }
    }
    for (let y=side<0 ? 187.5 : 29.5;y<298;y+=55) box(249,side*y,0,139,5,.045,road)
  }
  for(let i=0;i<16;i++) tree(151+(i%4)*8,177+i*7,0,6.8+Math.cos(i)*2.4)
}
