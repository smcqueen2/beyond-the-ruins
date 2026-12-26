import {write,guideURL} from './reading.js'
import {atlas} from './atlas.js'
import {V} from '@og/model.js'

// One photograph and one confidence register per castle, shared with
// the public history page. Browser speech remains opt-in.
export function guide(site,camera,go,replay,stop){
  const $=s=>document.querySelector(s)
  const history=$('.back').href
  function dialog(){
    stop()
    $('details').open=false
    const el=document.createElement('dialog')
    el.className='feature'
    el.onclose=()=>el.remove()
    document.body.append(el)
    return el
  }
  function picture(){
    const el=dialog()
    el.id='photo'
    el.innerHTML='<img><div><small>Present day</small><h2></h2><p></p><p class="attribution"><a></a> · <a></a></p><p>The 3D view estimates the broken wall heights and the approach on the reconstructed plan. The photograph shows the surviving site from a different angle.</p><button>Return to the model</button> <a target="_blank" rel="noopener">Site record ↗</a></div>'
    const image=el.querySelector('img')
    image.alt=site.image.alt;image.src=window.WARD_ARCHIVE?.photo||'../../../'+site.image.path
    const [source,license]=el.querySelectorAll('a')
    source.href=site.image.source;source.textContent=site.image.author
    license.href=site.image.license.url;license.textContent=site.image.license.label
    el.querySelector('h2').textContent=site.name
    el.querySelector('p').textContent=site.entrance.text
    el.querySelector('div > a').href=site.entrance.source
    const action=el.querySelector('button')
    action.onclick=()=>el.close()
    el.showModal()
    action.focus({preventScroll:true})
  }
  function sources(){
    const [key,title]=site.views[$('#stops').selectedIndex]
    const note=site.notes?.[key]
    const el=dialog()
    const body=document.createElement('div')
    body.innerHTML='<small>Historical confidence</small><h2></h2>'
    body.querySelector('h2').textContent=site.name
    if(document.body.classList.contains('entrance')){
      const section=document.createElement('section')
      section.className='stop-sources'
      section.innerHTML='<h3>At the entrance</h3><p>The model uses the same viewpoint for both periods. The broken edges, ground levels, door fittings, people and their movements are illustrative.</p><a class="citation" target="_blank" rel="noopener">Site record ↗</a>'
      section.querySelector('a').href=site.entrance.source
      body.append(section)
    }else if(note){
      const stop=document.createElement('section')
      stop.className='stop-sources'
      const heading=document.createElement('h3')
      heading.textContent=title
      stop.append(heading)
      for(const text of note.paragraphs){
        const p=document.createElement('p')
        p.textContent=text
        stop.append(p)
      }
      for(const [label,url] of Object.entries(note.links)){
        const link=document.createElement('a')
        link.className='citation'
        link.target='_blank'
        link.rel='noopener'
        link.href=url
        link.textContent=label+' ↗'
        stop.append(link)
      }
      body.append(stop)
    }
    for(const {level,feature,basis,sources} of site.confidence){
      const item=document.createElement('section')
      item.innerHTML='<h3></h3><p></p>'
      item.firstChild.textContent=feature+' · '+level
      item.lastChild.textContent=basis
      for(const {url,label} of sources){
        const link=document.createElement('a')
        link.href=url;link.textContent=label;link.target='_blank';link.rel='noopener'
        link.className='citation'
        item.append(link)
      }
      body.append(item)
    }
    body.insertAdjacentHTML('beforeend','<button>Close</button> <a>Full sources ↗</a>')
    body.querySelector('button').onclick=()=>el.close()
    body.querySelector(':scope > a').href=history+'#historical-confidence'
    el.append(body);el.showModal()
  }
  function finish(){
    const el=dialog()
    el.innerHTML='<div><small>End of the tour</small><h2></h2><p>Explore on your own, or check which features survive and where the reconstruction fills a gap.</p><button>Replay</button> <button>Free flight</button> <button>Close</button><p><a>Read the evidence</a> · <a href="../../../index.html#explore">All ruins</a></p></div>'
    el.querySelector('h2').textContent=site.name
    const book=document.createElement('a')
    book.href=guideURL('ruins');book.textContent='Read the illustrated guide'
    el.querySelector('div').append(book)
    el.querySelector('a').href=history+'#historical-confidence'
    if(window.WARD_ARCHIVE)el.querySelectorAll('a')[1].href=window.WARD_ARCHIVE.home+'#explore'
    const [again,fly,back]=el.querySelectorAll('button')
    again.onclick=()=>{el.close();replay()}
    fly.onclick=()=>{el.close();$('#fly').click()}
    back.onclick=()=>el.close()
    el.showModal()
  }
  const markers=$('#points')
  const focus=site.views.slice(1,site.landmarks).map(([key,title,,look],i)=>{
    const b=document.createElement('button')
    b.setAttribute('aria-label',title)
    b.title=title;b.textContent=i+3
    b.onclick=()=>go(i+1)
    markers.append(b)
    return [b,V(...look)]
  })
  const project=(show)=>{
    markers.hidden=!show||!$('#pins').checked
    if(markers.hidden)return
    const used=[]
    const page=$('#sheet').getBoundingClientRect()
    const nav=$('nav').getBoundingClientRect()
    const clock=$('#timeline').getBoundingClientRect()
    camera.updateMatrixWorld()
    for(const [b,p] of focus){
      const pos=p.clone().project(camera)
      const x=(pos.x+1)*innerWidth*.5,y=(1-pos.y)*innerHeight*.5
      b.hidden=pos.z>1||pos.z<0||x<24||x>innerWidth-24||y<92||y>innerHeight-93||
        (y>clock.top-22&&y<clock.bottom+22&&x>clock.left-22&&x<clock.right+22)||
        (y>page.top-22&&x<page.right+22)||(y<nav.bottom+22&&x>nav.left-22&&x<nav.right+22)||used.some(([u,v])=>Math.hypot(x-u,y-v)<44)
      if(b.hidden)continue
      used.push([x,y])
      b.style.transform='translate('+Math.round(x-17)+'px,'+Math.round(y-17)+'px)'
    }
  }
  function historyPanel(){
    const [key,title,,,caption]=site.views[$('#stops').selectedIndex]
    const el=dialog()
    el.id='history'
    el.innerHTML='<div><small></small><h2></h2><p></p><p></p><button>Back to the view</button> <button>Evidence and sources</button></div>'
    el.querySelector('small').textContent=site.name+' · '+site.period
    el.querySelector('h2').textContent=title
    const [summary,detail]=el.querySelectorAll('p')
    write(summary,site.chapters.find(c=>c.key===key)?.paragraphs[0]||[caption])
    detail.textContent=site.history?.[key]||''
    const [back,evidence]=el.querySelectorAll('button')
    back.onclick=()=>el.close()
    evidence.onclick=()=>{el.close();sources()}
    el.showModal()
  }
  $('#more').onclick=historyPanel
  $('#map').onclick=()=>atlas(site,dialog,go)
  $('#compare').onclick=picture
  $('#photo-link').onclick=picture
  $('#replay').onclick=replay
  $('#sources').onclick=$('#confidence').onclick=sources
  return {finish,project}
}
