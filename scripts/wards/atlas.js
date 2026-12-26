import {write} from './reading.js'
import {profile} from './tower.mjs'

// Project the same coordinates used by the masonry. No trace image,
// survey grid or supposed modern ruin outline is overlaid on this plan.
export function atlas(site,dialog,go){
  const el=dialog()
  el.id='atlas'
  el.innerHTML='<div><div class="title"><small>All stops</small><button>Close</button></div><h2></h2><div class="spread"><div><div class="chart"></div><p class="attribution"></p></div><div class="chapters"></div></div></div>'
  el.querySelector('button').onclick=()=>el.close()
  el.querySelector('h2').textContent=site.name
  el.querySelector('.attribution').textContent=site.period+' · Approximate plan of the reconstruction. Numbers point to features seen from each stop.'
  const map=el.querySelector('.chart')
  const chapters=el.querySelector('.chapters')
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('viewBox','0 0 400 400')
  svg.setAttribute('aria-hidden','true')
  map.append(svg)
  const shape=(type,attrs)=>{
    const item=document.createElementNS(svg.namespaceURI,type)
    for(const [k,v] of Object.entries(attrs))item.setAttribute(k,v)
    svg.append(item)
    return item
  }
  const corners=[]
  const rect=(w,d)=>[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]]
  function footprint(verts,x,y,a=0){
    const c=Math.cos(a*Math.PI/180),s=Math.sin(a*Math.PI/180)
    return verts.map(([u,v])=>[x+c*u-s*v,y+s*u+c*v])
  }
  for(const [u,v,x,y,,w] of site.walls){
    corners.push([footprint(rect(Math.hypot(x-u,y-v),w),(u+x)/2,(v+y)/2,Math.atan2(y-v,x-u)*180/Math.PI),'#52675b'])
  }
  for(const [x,y,w,d,,a] of site.halls)corners.push([footprint(rect(w,d),x,y,a),'#b69a67'])
  for(const [kind,x,y,w,d,,a] of site.towers)corners.push([footprint(profile(kind,w,d),x,y,a),'#496456'])
  for(const [x,y,w,d,,a] of site.gates)corners.push([footprint(rect(w,d),x,y,a),'#85583f'])
  for(const [p,,,mat] of site.solids||[])corners.push([p,mat==='wood'?'#b08859':'#758274'])
  const targets=site.views.slice(1,site.landmarks).filter(v=>v[0]!=='plan').map(v=>v[3])
  const points=corners.flatMap(([p])=>p).concat(targets)
  const limits=i=>{
    const values=points.map(p=>p[i])
    const lo=Math.min(...values),hi=Math.max(...values)
    return [(hi+lo)/2,hi-lo]
  }
  const [X,w]=limits(0),[Y,h]=limits(1),k=329/Math.max(w,h)
  const xy=([x,y])=>[200+(x-X)*k,200-(y-Y)*k]
  const line=([x1,y1],[x2,y2],stroke,width)=>shape('line',{x1,y1,x2,y2,stroke,'stroke-width':width})
  for(const [a,b,c,d,width] of site.paths)line(xy([a,b]),xy([c,d]),'#cbb583',Math.max(1,width*k))
  for(const [poly,fill] of corners)shape('polygon',{points:poly.map(p=>xy(p).join(',')).join(' '),fill,stroke:'#334638','stroke-width':.36})
  const m=k<1.75?25:k<4?10:5
  line([16,380],[16+m*k,380],'#24382d',3)
  const text=(x,y,t)=>{shape('text',{x,y,fill:'#24382d',stroke:'none','font-size':14}).textContent=t}
  text(16,371,m+' m')
  const used=[]
  const current=document.querySelector('#stops').selectedIndex
  for(const [i,chapter] of site.chapters.slice(0,2).entries()){
    const jump=document.createElement('button')
    jump.textContent=i?'1 · '+chapter.title:'Introduction'
    jump.onclick=()=>{el.close();go(i-2)}
    chapters.append(jump)
  }
  for(const [i,[key,title,,look,note]] of site.views.entries()){
    const jump=()=>{el.close();go(i)}
    const row=document.createElement('section')
    const heading=document.createElement('button')
    heading.textContent=(i<site.landmarks?(i+2)+' · ':'Life · ')+title
    heading.onclick=jump
    const desc=document.createElement('p')
    write(desc,site.chapters[i+2]?.paragraphs.flatMap((parts,j)=>j?[' ',...parts]:parts)??[note])
    row.append(heading,desc)
    chapters.append(row)
    if(i===current)heading.setAttribute('aria-current','step')
    if(!i||i>=site.landmarks||key==='plan')continue
    const [u,v]=xy(look)
    let x=u,y=v
    for(let t=0;t<250;t++){
      const r=10*Math.sqrt(t)
      x=u+Math.cos(t*2.4)*r;y=v+Math.sin(t*2.4)*r
      if(x<26||y<26||x>374||y>374||y>344&&x<85)continue
      if(used.every(([a,b])=>Math.hypot(a-x,b-y)>47))break
    }
    used.push([x,y])
    line([u,v],[x,y],'#20392f',1.8)
    const marker=document.createElement('button')
    marker.setAttribute('aria-label',title)
    marker.textContent=i+2;marker.title=title
    marker.style.left=x/4+'%';marker.style.top=y/4+'%'
    marker.onclick=jump
    if(i===current)marker.setAttribute('aria-current','step')
    map.append(marker)
  }
  const evidence=document.createElement('button')
  evidence.textContent='Evidence and sources'
  evidence.onclick=()=>{el.close();document.querySelector('#confidence').click()}
  chapters.append(evidence)
  el.showModal()
  el.querySelector('button').focus({preventScroll:true})
}
