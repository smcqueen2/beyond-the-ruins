import * as T from 'three'
import {Frame,span,sides} from '@og/model.js'
import {profile,storeys,lightsFor} from './tower.mjs'
import {leadedGlass} from './glazing.js'

// Indices in each scene's halls array. The early windows take glass
// above the transom only. See docs/review/glazing/wards.md for the case
// for each room, including the sites where the evidence stops short.
const upper={
  'carreg-cennen':[1,2],chepstow:[0,1],cilgerran:[1,2],denbigh:[0,1],
  dinefwr:[1],dolforwyn:[0],harlech:[0],rhuddlan:[0,1]
}
const full={kidwelly:[0],laugharne:[0,1,3],raglan:[3,5,6,7,8,9,10]}
const angle=Math.PI/180

// Fit the transoms and nine-sided arches of architecture.opening. Use
// the same spacing as fabric.construct without touching its random stream.
function ranges({id,halls},panel){
  for(const [index,[x,y,w,d,h,a=0,z=0,kind='hall']] of halls.entries()){
    const chapel=kind==='chapel',whole=chapel||full[id]?.includes(index)
    if(!whole&&!upper[id]?.includes(index))continue
    const rows=Math.max(1,Math.floor(h/3.3))
    for(const [side,[face,l]] of sides(new Frame(x,y,a*angle),w,d).entries()){
      const n=Math.floor((l-.4)/(chapel?2.4:3.2))
      // Earlier ranges and the hall over storage at Kidwelly only
      // receive panes on the principal floor.
      for(let k=whole&&id!=='kidwelly'?0:rows-1;k<rows;k++){
        const sill=z+k*h/rows+.91,tall=chapel||kind==='hall'&&k===rows-1
        const height=Math.min(tall?2.45:1.22,h/rows-1.57),r=tall?.406:.321
        if(height<=.55)continue
        const spring=sill+height
        for(let j=0;j<n;j++){
          const u=l*((j+.5)/n-.5)
          if(!side&&!k&&Math.abs(u)<1.56)continue // door
          const base=whole?sill:spring-.08
          const arc=Array.from({length:10},(_,i)=>[r*Math.cos(i*Math.PI/9),spring+r*Math.sin(i*Math.PI/9)])
          panel(face.sub(u,.303),base,[[-r,base],[r,base],...arc])
        }
      }
    }
  }
}

// Use only framed upper lights in specific rooms. No lower loops, slits
// or doorways. The Great Tower's simplified north elevation at Chepstow
// has more bays than the three recorded windows. Pick three spaced bays.
function towerRooms(site,box){
  const rooms={
    'carreg-cennen':[2], // chapel projection
    chepstow:[12,17], // Great Tower and Marshal's lodging
    denbigh:[10], // White Chamber Tower
    kidwelly:[10] // chamber on the west side of the gatehouse
  }[site.id]
  if(!rooms||site.arrowTowers)return
  for(const index of rooms){
    const [shape,x,y,w,d,h,a=0,z=0]=site.towers[index]
    const top=h+z,{levels,ratio}=storeys(w,d,z,top)
    const centre=new Frame(x,y,a*angle)
    const p=profile(shape,w,d).map(([u,v])=>{
      const pt=centre.pt(u,v,0)
      return [pt.x,-pt.z]
    })
    for(let i=0;i<p.length;i++){
      const [face,l]=span(p[i],p[(i+1)%p.length])
      for(const light of lightsFor(i,l,w,top,levels)){
        if(!light.home)continue
        const {n,r,h,z}=light
        // The jambs fan out towards a smaller concentric shell. Follow
        // their change of centre as well as width at the transom depth.
        const dx=x-face.x,dy=y-face.y
        const depth=.104,scale=depth/(dy*face.c-dx*face.s)
        const wide=Math.min(r+.37,l*ratio*.455/n)
        const half=r+scale/(1-ratio)*(wide-r)
        for(let j=0;j<n;j++){
          if(site.id==='chepstow'&&index===12&&(i!==2||![1,4,8].includes(j)))continue
          const whole=site.id==='carreg-cennen'||site.id==='kidwelly'
          const u=l*((j+.5)/n-.5)*(1-scale)+scale*(dx*face.c+dy*face.s)
          box(face.sub(u,depth),half,whole?z-h/2:z+.24,z+h/2)
        }
      }
    }
  }
}

// The individually drawn elevations already have sills, transoms or
// recessed slate panels. Read their local axes and dimensions directly
// from the scene solids, which are also used in the static light bake.
function bespoke({id,solids},box){
  if(id==='flint'){
    // Eastern oratory. Leave the four other radial slots unfilled.
    box(new Frame(33,-36,110*angle).sub(0,-11.1),11.1*Math.tan(1.9*angle),5.48,7.4)
  }
  if(id==='candleston'){
    // The upper hall range, then the two mullioned lights of the solar.
    for(const y of [-5.65,-2.36,4.8,9.6,14])box(new Frame(11.15,y,-90*angle),.63,3.72,5.65)
    for(const y of [-3.95,6,13])box(new Frame(17.85,y,90*angle),.63,3.72,5.65)
    box(new Frame(15.96,-15.25),.655,3.64,5.51)
    box(new Frame(19.4,-12.28,90*angle),.585,3.69,5.5)
  }
  if(!['dolwyddelan','grosmont','harlech','montgomery','raglan'].includes(id))return
  const near=(x,y)=>Math.abs(x-y)<.0001
  for(const [p,lo,hi,kind] of solids){
    if(p.length!==4||!['wood','rock','tile'].includes(kind))continue
    const [f,w]=span(p[0],p[1]),[,d]=span(p[1],p[2]),h=hi-lo
    if(id==='dolwyddelan'&&kind==='wood'&&near(h,.07)&&near(d,.12)){
      const [left]=span(p[3],p[2])
      box(new Frame((f.x+left.x)/2,(f.y+left.y)/2,f.a),w/2,hi-.02,hi+.39)
    }
    if(id==='montgomery'&&kind==='tile'&&near(d,.12)&&near(h,1.91)){
      box(f.sub(0,d+.016),w/2,lo,hi)
    }
    if(id==='grosmont'&&kind==='wood'&&((near(d,.08)&&near(h,.09))||(near(d,.085)&&near(h,.08)))){
      // The upper hall has true openings. The northern range and
      // tower have a dark relief under their timberwork.
      const hall=near(h,.09),steps=hall?8:7,r=w/2
      const face=f.sub(0,hall?.058:.04)
      box(face,r,lo+.03,hi)
      for(let i=0;i<steps;i++){
        const half=r*Math.sqrt(1-((i+.5)/steps)**2)
        box(face,half,hi+i*r/steps,hi+(i+1)*r/steps,lo+.03)
      }
    }
    if(id==='harlech'&&kind==='wood'&&near(w,.13)&&near(d,1.88)&&
      (near(lo,9.10)||near(lo,16.03))){
      // Retain the closed lower shutters under each curved head.
      const [front]=span(p[3],p[0])
      for(let i=-6;i<=6;i++){
        const head=lo+.39+.34*(1-(i/6)**2)
        box(front.sub(i*.15,.085),.075,hi-.02,head,hi-.02,i*.15)
      }
    }
    if(id==='raglan'&&kind==='rock'&&near(d,.245)&&near(h,.113)&&hi>5&&!near(hi,6.8)){
      // Leave the kitchen level (6.8) open. The top storey has seated
      // windows. Follow the three steps of each head above the sill.
      const face=f.sub(0,.26),half=(w-.38)/2
      box(face,half,hi,hi+1.23)
      box(face,half*.74,hi+1.23,hi+1.35,hi)
      box(face,half*.41,hi+1.35,hi+1.47,hi)
    }
  }
}

// One two-sided fitting per site, after bindBounce. It transmits light
// and shares the section plane and the restoration cut with the woodwork.
export function wardWindows(site,scene,fixed){
  const sky=scene.getObjectByName('Sky')?.material.uniforms
  if(!sky)return []
  const xyz=[],uv=[],indices=[]
  function panel(f,sill,outline,offset=0){
    const base=xyz.length/3
    for(const [j,[x,y]] of outline.entries()){
      const p=f.pt(x,0,y)
      xyz.push(p.x,p.y,p.z)
      uv.push(x+offset,y-sill)
      if(j>=2)indices.push(base,base+j-1,base+j)
    }
  }
  function box(f,r,b,t,sill=b,offset=0){
    panel(f,sill,[[-r,b],[r,b],[r,t],[-r,t]],offset)
  }
  ranges(site,panel)
  towerRooms(site,box)
  bespoke(site,box)
  if(!indices.length)return []
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  geometry.computeBoundingBox()
  const material=leadedGlass(new T.MeshStandardMaterial({
    side:T.DoubleSide,color:0x53685c,roughness:.86,opacity:.73,
    clippingPlanes:fixed[0].material.clippingPlanes
  }),sky)
  const mesh=new T.Mesh(geometry,material)
  mesh.name='Reconstructed leaded windows'
  mesh.receiveShadow=true
  scene.add(mesh)
  return [mesh]
}
