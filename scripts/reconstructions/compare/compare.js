'use strict'
const el=id=>document.getElementById(id)
const set=(id,value)=>el(id).textContent=value
const make=(type,value)=>Object.assign(document.createElement(type),{textContent:value})

function cite(list,sources) {
  list.replaceChildren()
  for(const ref of sources) {
    const li=document.createElement('li'), a=make('a',ref.label)
    const url=new URL(ref.url)
    if(url.protocol!=='https:')continue
    a.href=url.href
    a.target='_blank'
    a.rel='noopener noreferrer'
    li.append(a)
    list.append(li)
  }
}

function divide(val) {
  const ratio=Number(val)
  el('amount').value=ratio
  el('frame').style.setProperty('--pos',ratio+'%')
  el('bar').hidden=ratio===0 || ratio===100
  el('amount').setAttribute('aria-valuetext',ratio+'% reconstruction')
  for(const [key,on] of [['allNow',!ratio],['split',ratio>0&&ratio<100],['allPast',ratio===100]]) {
    el(key).setAttribute('aria-pressed',String(on))
  }
}

async function review() {
  const response=await fetch('compare.json')
  if(!response.ok)throw Error()
  const data=await response.json(), sites=data.sites
  const start=new URLSearchParams(location.hash.slice(1))
  for(const {id,name} of sites)el('castle').add(new Option(name,id))
  const index=id=>Math.max(0,sites.findIndex(c=>c.id===id))
  let i=index(start.get('site')||'conwy'), j=0, generation=0
  el('phone').checked=start.get('size')==='phone'
  const count=n=>String(n).padStart(2,'0')
  function choose(key) {
    const castle=sites[i]
    el('castle').value=castle.id
    el('stop').replaceChildren()
    castle.chapters.forEach((c,n)=>el('stop').add(new Option(count(n+1)+'   '+c.title,c.key)))
    j=Math.max(0,castle.chapters.findIndex(c=>c.key===key))
    set('status',sites.length+' Welsh studies · '+data.views+' stops · In progress')
    set('title',castle.name)
    set('description',castle.summary)
    set('allPast',castle.period)
    el('notes').replaceChildren()
    for(const note of castle.confidence) {
      const group=document.createElement('section')
      group.append(make('small',note.level.toUpperCase()),document.createElement('br'),
        make('strong',note.feature),make('p',note.basis))
      const list=document.createElement('ul')
      cite(list,note.sources)
      group.append(list)
      el('notes').append(group)
    }
    display()
  }

  function display() {
    const site=sites[i],chapter=site.chapters[j],phone=el('phone').checked
    const size=phone?'phone':'desktop'
    // A slower decode from a previous selection must not reveal a half-loaded pair.
    const uid=++generation
    history.replaceState(null,'','#'+new URLSearchParams({site:site.id,stop:chapter.key,size}))
    el('prev').disabled=i===0&&j===0
    el('next').disabled=i===sites.length-1&&j===site.chapters.length-1
    el('stop').value=chapter.key
    set('counter',site.area+' · Stop '+count(j+1)+' of '+site.chapters.length)
    set('chapter',chapter.title)
    el('text').replaceChildren(...chapter.text.split(/\n\n+/).map(t=>make('p',t)))
    cite(el('sources'),chapter.sources)
    set('sourceTitle','Chapter references ('+chapter.sources.length+')')
    const folder='../sites/'+site.id+'/'
    el('guide').href=folder+'Guide.html#'+chapter.key
    el('explore').href=folder+'Explore.html#'+chapter.key
    const name=site.id+'-'+size+'-'+chapter.key+'-'
    const a=name+'past.jpg',b=name+'present.jpg'
    el('oldImage').href=a
    el('newImage').href=b
    el('frame').classList.toggle('mobile',phone)
    el('frame').setAttribute('aria-busy','true')
    set('loading','Loading matched frames…')
    el('past').src=a
    el('now').src=b
    el('past').alt=site.name+' · '+chapter.title+' · '+site.period
    el('now').alt=site.name+' · '+chapter.title+' · Present day'
    Promise.all([el('past').decode(),el('now').decode()]).then(()=>{
      if(uid===generation)el('frame').setAttribute('aria-busy','false')
    }).catch(()=>{
      if(uid===generation)set('loading','Matched images unavailable. Open the 3D study below.')
    })
  }

  function move(direction) {
    if(direction<0 && !j) {
      if(!i)return
      i--
      choose(sites[i].chapters.at(-1).key)
    } else if(direction>0 && j===sites[i].chapters.length-1) {
      if(i===sites.length-1)return
      i++
      choose()
    } else {j+=direction;display()}
  }
  el('castle').onchange=()=>{i=index(el('castle').value);choose()}
  el('stop').onchange=()=>{j=el('stop').selectedIndex;display()}
  el('amount').oninput=()=>divide(el('amount').value)
  el('allPast').onclick=()=>divide(100)
  el('split').onclick=()=>divide(50)
  el('allNow').onclick=()=>divide(0)
  el('phone').onchange=display
  el('prev').onclick=()=>move(-1)
  el('next').onclick=()=>move(1)
  divide(50)
  choose(start.get('stop'))
}

review().catch(()=>set('loading','Open the local gallery to inspect individual frames.'))
