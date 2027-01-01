// Exercise each selectable stop where the guide offers both eras. The first
// comparison can advance to a different viewpoint, so measure change only
// between the two settings of a settled stop.
export async function walk({family,stops}) {
  const ward=family==='ward',here=()=>location.hash.slice(1)
  const choices=ward?Array.from(document.querySelector('#stops').options,o=>o.value):[]
  const rows=[],issues=[]
  const frame=()=>new Promise(done=>requestAnimationFrame(done))
  const selected=()=>document.querySelector('#tour-era [aria-pressed=true]')?.dataset.era
  const button=era=>document.querySelector('#tour-era [data-era='+era+']')
  async function wait(ready,reason) {
    const end=performance.now()+8000
    await frame()
    while(!ready()){
      if(performance.now()>end)throw Error(reason+' at '+here())
      await frame()
    }
    await frame()
  }
  async function paint(era){
    if(selected()!==era)button(era).click()
    await wait(()=>selected()===era&&button(era).offsetWidth&&document.body.dataset.household!=='loading','unsettled '+era)
    return window.tourSample(true)
  }
  const plan=stops.slice(1)
  for(const key of plan){
    if(here()!==key){
      if(family==='ogmore')document.querySelector('#later').click()
      else if(ward&&key!=='restored'){
        const select=document.querySelector('#stops')
        select.value=key
        select.dispatchEvent(new Event('change'))
      }else location.hash=key
    }
    await wait(()=>here()===key&&button('castle').offsetWidth&&!document.body.classList.contains('travelling'),'missing '+key)
    const first=await paint('ruin')
    const second=await paint('castle')
    if([first,second].some(s=>s.key!==key))issues.push(key+' changed stop')
    if(first.width!==second.width||first.height!==second.height)issues.push(key+' changed buffer')
    const delta=first.pixels.reduce((sum,v,i)=>sum+Math.abs(v-second.pixels[i]),0)/first.pixels.length
    const pair={key,delta:+delta.toFixed(2),extra:!stops.includes(key)}
    for(const {active,problems,thumb,deviation,average,calls,triangles} of [first,second]){
      for(const problem of problems)issues.push(key+' '+active+' '+problem)
      pair[active]={thumb,deviation,average,calls,triangles}
    }
    if(delta<.5)issues.push(key+' similar eras')
    rows.push(pair)
    if(ward&&key==='restored'){
      const pass=document.querySelector('#walk')
      if(pass?.offsetWidth){
        pass.click()
        await wait(()=>document.querySelector('#arrival h1')?.textContent==='Inside the entrance','unfinished passage')
        const result=window.tourSample()
        for(const problem of result.problems)issues.push('inside '+problem)
        pair.inside=result.deviation
      }
    }
  }
  return {rows,issues,optional:choices.filter(key=>!stops.includes(key))}
}
