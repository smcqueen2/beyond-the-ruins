import * as T from 'three'
import {profile} from './tower.mjs'

// A keep's silhouette rectangle can also cover the end of a much lower
// curtain. Match only the axial boxes in that curtain, including the trim.
// Do not cut into the adjoining tower or into a gate's splayed openings.
function course([x,y,u,v,h,d,z=0]){
  const width=Math.hypot(u-x,v-y),a=(u-x)/width,b=(v-y)/width
  return (p,start,last)=>{
    if(last-start!==3)return false
    for(let j=start;j<=last;j++){
      const dx=p.getX(j)-x,dy=-p.getZ(j)-y
      const along=dx*a+dy*b,across=dy*a-dx*b
      if(along<-.1||along>width+.1||Math.abs(across)>d*.5+.45||p.getY(j)>z+h+1.7)return false
      const k=j===start?last:j-1
      const sx=p.getX(j)-p.getX(k),sy=p.getZ(k)-p.getZ(j)
      if(Math.min(Math.abs(sx*a+sy*b),Math.abs(sy*a-sx*b))>.0001)return false
    }
    return true
  }
}

// Match all faces of a single detached stone slab, including its ends.
function slab([loop,base,top]){
  const pts=loop.map(([x,y])=>[Math.fround(x),Math.fround(y)])
  const low=Math.fround(base),high=Math.fround(top)
  return (p,start,last)=>{
    for(let j=start;j<=last;j++){
      if(p.getY(j)!==low&&p.getY(j)!==high)return false
      if(!pts.some(([x,y])=>x===p.getX(j)&&y===-p.getZ(j)))return false
    }
    return true
  }
}

// The two solid() courses above a tower shaft have vertical rims plus
// horizontal decks. Look for the exact profile and level of each tier.
function ring([kind,x,y,w,d,height,angle=0,z=0],drip){
  const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a),h=z+height
  const k=drip?1+.25/w:1
  const pts=profile(kind,w,d).map(([u,v])=>[Math.fround(x+k*u*c-k*v*s),Math.fround(y+k*u*s+k*v*c)])
  const bottom=Math.fround(h-(drip ? .31 : .154)),top=Math.fround(h-(drip ? .154 : 0))
  return (p,start,last)=>{
    // Low parapet boxes sit directly on the upper slab.
    if(!drip&&last-start===3){
      let above=true
      for(let j=start;j<=last;j++){
        const dx=p.getX(j)-x,dy=-p.getZ(j)-y
        if(Math.abs(dx*c+dy*s)>w/2+.24||Math.abs(dy*c-dx*s)>d/2+.24||
           (p.getY(j)!==top&&p.getY(j)!==Math.fround(h+.62)))above=false
      }
      if(above)return true
    }
    for(let j=start;j<=last;j++){
      if(p.getY(j)!==bottom&&p.getY(j)!==top)return false
      if(!pts.some(([u,v])=>u===p.getX(j)&&v===-p.getZ(j)))return false
    }
    return true
  }
}

// The outer Kidwelly corbel belongs to the gate bay. Its projection
// extends beyond the gate face into the neighbouring tower's higher cut.
function corbel([x,y,w,d,h]){
  return (p,start,last)=>{
    for(let j=start;j<=last;j++){
      const dx=p.getX(j)-x
      if(dx<w*.4||dx>w*.5+.12||-p.getZ(j)>y-d*.5+.2||p.getY(j)<h-3.4)return false
    }
    return true
  }
}

// Each arch prism has two internal vertical faces coincident with its
// neighbour. The lost outer gate at Cilgerran exposes those partitions.
// Preserve both portal elevations, the lining, and the jambs.
function gatePartitions(site){
  const [x,y,,d,h,angle=0,z=0,width=3]=site.gates[0]
  const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
  return (p,start,last)=>{
    if(last-start!==3)return false
    const u=(p.getX(start)-x)*c-(p.getZ(start)+y)*s
    if(Math.abs(u)>=width/2-.001)return false
    for(let j=start;j<=last;j++){
      const dx=p.getX(j)-x,dy=-p.getZ(j)-y
      const end=j===start||j===last?-d/2:d/2
      if(Math.abs(dx*c+dy*s-u)>.001||Math.abs(dy*c-dx*s-end)>.001)return false
    }
    return Math.max(p.getY(start),p.getY(last))===Math.fround(z+h)
  }
}

// The timber ranges at Rhuddlan lose their walls and roofs. Limit the
// surviving slab to the stone footings. The opening trim extends from
// the sill up to the lintel, with a plaster lining 1.52 m inside. Stay
// clear of the nearby tower and curtain at the corners of each range.
function timberRange([x,y,w,d,h,angle=0,z=0],flue=false){
  const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
  const top=z+h+Math.min(w*.74,d*.51)
  return (p,start,last)=>{
    for(let j=start;j<=last;j++){
      const dx=p.getX(j)-x,dy=-p.getZ(j)-y
      const along=dx*c+dy*s,across=Math.abs(dy*c-dx*s)
      const u=w/2-Math.abs(along),v=d/2-across
      if(flue){
        // Square chimney shaft and two projecting caps in fabric.js.
        const r=Math.abs(along-.32*w),level=p.getY(j)-top
        if(Math.abs(r-across-.04)>.001||
          Math.min(Math.abs(r-.44),Math.abs(r-.50))>.001||level<-.666||level>1.312)return false
        continue
      }
      if(Math.min(u,v)<-.32||Math.min(u,v)>1.56||Math.max(u,v)<.85||
        p.getY(j)<z-.19||p.getY(j)>z+h-.26)return false
    }
    return true
  }
}

// The same one-byte instruction drives both the colour and depth pass.
// Unmarked geometry sharing either material uses the original sample.
const LOW=1,BAY=2,REBUILD=3
function patch(m,limit,bay){
  const prior=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.defaultAttributeValues={...m.defaultAttributeValues,edgeCode:[0]}
  m.customProgramCacheKey=()=>key+'-supported-edges'
  m.onBeforeCompile=function(shader,renderer){
    prior.call(this,shader,renderer)
    shader.uniforms.wallLimit={value:limit}
    shader.uniforms.bayOffset={value:bay}
    shader.vertexShader='attribute float edgeCode; varying float vEdge;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvEdge=edgeCode;')
    shader.fragmentShader=`
      uniform float wallLimit,bayOffset;
      varying float vEdge;
    `+shader.fragmentShader
      .replace('crest=texture2D(skyline,',`
        if(vEdge>1.5&&vEdge<2.5)p.x-=bayOffset;
        crest=texture2D(skyline,`)
      .replace('crest+=floor','if(vEdge<2.5||vEdge>3.5)crest+=floor')
      .replace('vec2 course=',`
        if(vEdge>.5&&vEdge<1.5)crest=min(crest,wallLimit);
        if(vEdge>3.5)crest=min(crest,(vEdge-4.)/6.);
        else if(vEdge>2.5)crest=lowerLimit;
        vec2 course=`)
  }
}

export function supportedEdges(site,model){
  const {id,entrance}=site
  const rules=new Map()
  function mark(surface,code,test){
    if(!rules.has(surface))rules.set(surface,[])
    rules.get(surface).push({code,test})
  }
  const walls=new Map(),open=[]
  let bay=0,crest=0
  function guard(wall,height){
    // Secondary curtain heights share the byte at the skyline's 1/6 m precision.
    const level=Math.round(height*6)
    if(!walls.size)crest=level/6
    const code=level/6===crest?LOW:4+level
    walls.set(wall,{code,crest:level/6})
    for(const m of [0,12,13])mark(m,code,course(wall))
  }
  // When a lost solid deck intersects the cut, its horizontal faces would
  // leave suspended patches across the chamber. Reveal both tiers with
  // the roof and let the annular wall carry the exposed rubble below.
  function drum(tower){
    open.push(tower)
    mark(0,REBUILD,ring(tower,false))
    mark(20,REBUILD,ring(tower,true))
  }
  if(id==='dinefwr'){
    guard(site.walls[6],entrance.areas[4][5])
  }else if(id==='harlech'){
    // Only the outer curtain's returns cross into the four high corner drum cuts.
    for(const i of [9,12,19,26,31,32,35,36])guard(site.walls[i],entrance.rim)
  }else if(id==='laugharne'){
    // The high sill loses its frame. Do not leave isolated lime chips in the sky.
    const sill=site.solids.find(([,z,h,m])=>m==='lime'&&z===8.73&&Math.abs(h-8.93)<.001)
    if(sill)mark(1,REBUILD,slab(sill))
  }else if(id==='chepstow'){
    for(const i of [0,3])guard(site.walls[i],entrance.areas[0][5])
    for(const i of [0,1])drum(site.towers[i])
    // The high Great Tower cut overlaps the two approach curtains.
    guard(site.walls[20],entrance.areas[12][5])
    guard(site.walls[29],entrance.areas[13][5])
    // The narrow gallery deck returns with its roof and supports.
    const deck=site.solids.find(([,base,top])=>base===13&&top===13.57)
    if(deck)mark(0,REBUILD,slab(deck))
  }else if(id==='kidwelly'){
    drum(site.towers[11])
    bay=site.gates[0][2]/2
    mark(0,BAY,corbel(site.gates[0]))
  }else if(id==='criccieth'){
    // One projecting corbel enters the high mask. The footing at the
    // opposite end runs up to the higher surviving section of wall.
    drum(site.towers[0])
    const wall=site.walls[8],within=course(wall)
    crest=Math.round(entrance.rim*6)/6
    mark(13,LOW,(p,i,j)=>p.getY(i)>wall[4]-.6&&within(p,i,j))
  }else if(id==='cilgerran'){
    guard(site.walls[8],entrance.areas.at(-1)[5])
    mark(0,LOW,gatePartitions(site))
  }else if(id==='rhuddlan'){
    for(const hall of site.halls){
      if(hall[7]!=='timber')continue
      const match=timberRange(hall),flue=timberRange(hall,true)
      for(const m of [12,13,19])mark(m,REBUILD,match)
      for(const m of [0,12])mark(m,REBUILD,flue)
    }
    // The reconstructed bucket uses the rock finish for its two 42 mm
    // hoops. Reveal their 14 segments with the wooden staves.
    for(const [type,x,y] of site.details||[])if(type==='well')mark(20,REBUILD,(p,i,j)=>{
      for(;i<=j;i++){
        const h=p.getY(i)
        if(h<.949||h>1.233||Math.hypot(p.getX(i)-x,p.getZ(i)+y)>.25)return false
      }
      return true
    })
  }else return
  const changed=new Set()
  for(const mesh of model){
    const rulesFor=rules.get(mesh.material.surfaceId)
    if(!rulesFor||mesh.userData.option)continue
    const g=mesh.geometry,p=g.attributes.position,index=g.index.array
    let codes
    for(let i=0;i<index.length;){
      const start=index[i]
      do{i+=3}while(i<index.length&&index[i]===start)
      const last=index[i-1]
      for(const {code,test} of rulesFor)if(test(p,start,last)){
        codes??=new Uint8Array(p.count)
        codes.fill(code,start,last+1)
        break
      }
    }
    if(!codes)continue
    g.setAttribute('edgeCode',new T.BufferAttribute(codes,1))
    changed.add(mesh.material)
    if(mesh.customDepthMaterial)changed.add(mesh.customDepthMaterial)
  }
  changed.forEach(m=>patch(m,crest,bay))
  return {walls,crest,open}
}
