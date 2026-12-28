// Included inline in the local review page and its offline album.
// The two stills always travel together, even when filtering by activity.
{
  const dialog=document.querySelector('dialog')
  const pair=document.querySelector('#pair'),slider=document.querySelector('#split')
  const sheets=document.querySelector('#sheets'),title=document.querySelector('#comparison-title')
  const visit=document.querySelector('#visit'),position=document.querySelector('#position')
  const back=document.querySelector('#backward'),forward=document.querySelector('#forward')
  let selection=[],index=0
  function split(){
    pair.style.setProperty('--split',slider.value+'%')
    slider.setAttribute('aria-valuetext',slider.value+' percent original')
    pair.querySelector('.left').hidden=Number(slider.value)<26
    pair.querySelector('.right').hidden=Number(slider.value)>66
  }
  function show(i){
    index=(i+selection.length)%selection.length
    const {photo,lead,links}=selection[index]
    const shot=links.find(link=>link.hash===photo.hash&&link.dataset.empty)
    const {still,empty}=shot?.dataset||lead
    const images=[empty,still].map(url=>{
      const img=new Image()
      img.alt=''
      img.src=url
      return img
    })
    sheets.replaceChildren(...images)
    title.textContent=photo.getAttribute('aria-label')
    const link=new URL(photo.href)
    link.searchParams.delete('life')
    visit.href=link.href
    position.textContent=(index+1)+' / '+selection.length
    back.disabled=forward.disabled=selection.length===1
    split()
  }
  for(const item of catalogue){
    const trigger=item.article.querySelector('.compare')
    if(!trigger)continue
    trigger.onclick=()=>{
      selection=catalogue.filter(c=>c.lead.empty&&!c.article.hidden)
      slider.value=slider.defaultValue
      show(selection.indexOf(item))
      dialog.showModal()
    }
  }
  back.onclick=()=>show(index-1)
  forward.onclick=()=>show(index+1)
  slider.oninput=split
  document.querySelector('#dismiss').onclick=()=>dialog.close()
  dialog.onclose=()=>{
    sheets.replaceChildren()
    selection=[]
  }
}
