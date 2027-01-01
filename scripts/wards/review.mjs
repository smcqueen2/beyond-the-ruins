import {createRequire} from 'node:module'
import {createServer} from 'node:http'
import {readFile,mkdir} from 'node:fs/promises'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {join,resolve,sep,extname} from 'node:path'
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
const root=fileURLToPath(new URL('../../',import.meta.url))
const require=createRequire(join(root,'castles/ogmore/threejs/package.json'))
const {chromium}=require('playwright-core')
const sharp=require('sharp')
const pages=join(root,'_build/pages'),out=join(root,'_build/inspection')
await mkdir(out,{recursive:true})
const server=createServer(async (req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname.slice(1)
  try{
    let file=resolve(pages,path)
    assert.ok(file.startsWith(pages+sep))
    if(path.startsWith('assets/photos/'))file=join(root,path)
    const data=await readFile(file)
    res.setHeader('Content-Type',({'.html':'text/html;charset=utf-8','.js':'text/javascript','.jpg':'image/jpeg','.json':'application/json','.webp':'image/webp','.mp3':'audio/mpeg'})[extname(file)]||'application/octet-stream')
    res.end(data)
  }catch{res.writeHead(404);res.end()}
})
await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
const base=process.env.SITE_URL||'http://127.0.0.1:'+server.address().port+'/'
const browser=await chromium.launch({channel:process.env.CHANNEL||'msedge',headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-timer-throttling','--mute-audio']})
const failures=[]
async function checkNarration(p,id,mobile){
  const sound=p.locator('#narration'),listen=p.locator('#listen')
  const playing=key=>p.waitForFunction(({id,key})=>{
    const audio=document.querySelector('#narration')
    const src=window.WARD_ARCHIVE?.recordings[key]||'../../../assets/narration/'+id+'/'+key+'.mp3'
    return audio.getAttribute('src')===src&&!audio.paused&&audio.currentTime>.05
  },{id,key},{timeout:15000})
  await p.emulateMedia({reducedMotion:'reduce'})
  assert.equal(await sound.getAttribute('src'),null,id+' loaded audio before opt-in')
  if(mobile)await listen.tap()
  else await listen.press('Enter')
  await playing('ruins')
  await p.click('#step')
  await playing('restored')
  await p.click('#walk')
  await playing('inside')
  await p.click('#step')
  const [first,second]=await p.locator('#stops option').evaluateAll(list=>list.map(o=>o.value))
  await playing(first)
  await p.click('#tour')
  await playing(first)
  // Simulate completion after real playback starts instead of waiting a
  // minute at every site. The next stop must start its own recording.
  await sound.dispatchEvent('ended')
  await playing(second)
  await listen.click()
  assert.equal(await sound.getAttribute('src'),null)
  assert.equal(await listen.getAttribute('aria-pressed'),'false')
  await p.click('#tour')
  console.log(id,'narration, entrance, autoplay and mute')
}
async function checkEras(p,id,motion){
  const choice=era=>p.locator('#tour-era [data-era='+era+']')
  const change=async era=>{
    await choice(era).click()
    await p.waitForSelector('body[data-era='+era+']',{state:'attached'})
    assert.equal(await choice(era).getAttribute('aria-pressed'),'true')
  }
  assert.equal(await choice('ruin').getAttribute('aria-pressed'),'true')
  await change('castle')
  assert.equal(await p.getAttribute('body','data-view'),'restored')
  await change('ruin')
  await p.click('#step')
  assert.equal(await p.getAttribute('body','data-era'),'castle')
  if(motion){
    await choice('ruin').click()
    await p.waitForSelector('body[data-era=building]',{state:'attached'})
    await p.waitForFunction(()=>+document.querySelector('#year').textContent>1600)
    await change('castle')
    await change('ruin')
    await change('castle')
  }
  // Exercise every stop, including the moving household views. Allow one
  // full WebGL paint in each era and check the controls are really exposed.
  await p.emulateMedia({reducedMotion:'reduce'})
  const count=await p.evaluate(async()=>{
    const $=sel=>document.querySelector(sel)
    const frame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    const select=$('#stops')
    for(const option of select.options){
      select.value=option.value
      select.dispatchEvent(new Event('change'))
      const key=location.hash,title=$('#caption h1').textContent
      if(key!=='#'+option.value||document.body.dataset.era!=='castle')throw Error('Unexpected stop '+key)
      for(const era of ['ruin','castle']){
        const button=$('#tour-era [data-era='+era+']')
        const r=button.getBoundingClientRect()
        if(!r.height||!button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
          throw Error(key+' unreachable '+era)
        button.click()
        await frame()
        if(document.body.dataset.era!==era||button.getAttribute('aria-pressed')!=='true'||
            location.hash!==key||$('#caption h1').textContent!==title)throw Error(key+' lost stop on '+era)
      }
    }
    return select.options.length
  })
  await change('ruin')
  await p.click('#fly')
  assert.ok(await p.locator('#tour-era').isHidden())
  assert.equal(await p.getAttribute('body','data-era'),'castle')
  await p.click('#guide')
  assert.ok(await choice('castle').isVisible())
  await p.click('#tour')
  await change('ruin')
  await p.click('#tour')
  // Pausing autoplay keeps a visitor at the era and stop they selected.
  assert.equal(await p.getAttribute('#tour','aria-pressed'),'false')
  assert.ok(await p.locator('#tour-era').isVisible())
  assert.equal(await p.getAttribute('body','data-era'),'ruin')
  if(motion)await p.emulateMedia({reducedMotion:'no-preference'})
  console.log(id,count+1,'tour stops compared')
}
try{
  const terrain=process.argv.includes('--terrain')
  const mobile=process.argv.includes('--mobile'),full=process.argv.includes('--all')
  const viewport=mobile?{width:390,height:844}:{width:960,height:600}
  const motion=process.argv.includes('--motion')
  const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,reducedMotion:motion?'no-preference':'reduce'})
  const offline=process.argv.includes('--offline')
  if(offline)await p.context().setOffline(true)
  p.on('pageerror',e=>{console.error(e);failures.push(e.message)})
  p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404')){console.error(m.text().slice(-1500));failures.push(m.text().slice(0,110))}})
  p.on('requestfailed',r=>console.warn('Request failed',r.url().slice(-65)))
  p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('gate.png'))failures.push([r.status(),r.url()])})
  const eras=process.argv.includes('--eras'),routes=process.argv.includes('--routes'),listen=process.argv.includes('--listen')
  const ids=process.argv.slice(2).filter(s=>!s.startsWith('--'))
  if((eras||routes||listen)&&!ids.length){
    const {ruins}=runInNewContext(await readFile(join(root,'assets/ruins.js'),'utf8')+'\n;catalogue')
    ids.push(...ruins.filter(r=>r.preview?.endsWith('/Explore.html')).map(r=>r.id))
  }
  for(const id of ids){
    const guided=eras||routes||listen||process.argv.includes('--guided')
    const url=offline?pathToFileURL(join(root,'_build/offline',id+'.html')).href:base+'castles/'+id+'/threejs/Explore.html'
    if(routes)await p.emulateMedia({reducedMotion:'reduce'})
    await p.goto(url+(guided?'?tour=1':terrain?'':'?explore=1')+(process.argv.includes('--lite')?'&lite=1':''),{waitUntil:'domcontentloaded'})
    await p.waitForFunction(()=>document.body.dataset.ready||document.querySelector('#loading p')?.textContent.includes('could not'),null,{timeout:75000})
    assert.equal(await p.getAttribute('body','data-ready'),'yes',id)
    assert.equal(await p.getAttribute('body','data-context'),'lidar',id)
    if(listen){await checkNarration(p,id,mobile);continue}
    if(routes){
      // Exercise all historical chapters with real controls. Jumping by
      // menu and reduced motion should never start an animated journey.
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.click('#step')
      assert.equal(await p.getAttribute('body','data-view'),'restored')
      await p.click('#step')
      assert.ok(await p.locator('#journey').isHidden())
      await p.click('#prev')
      assert.equal(await p.getAttribute('body','data-view'),'restored')
      await p.emulateMedia({reducedMotion:'no-preference'})
      const count=await p.evaluate(async()=>{
        const $=s=>document.querySelector(s)
        const frame=()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)))
        const keys=['restored']
        for(const opt of $('#stops').options){keys.push(opt.value);if(opt.value==='plan')break}
        for(const step of [1,-1]){
          let i=step===1?0:keys.length-1
          while(i+step>=0&&i+step<keys.length){
            const target=keys[i+step]
            $(i===0?'#step':step===1?'#next':'#prev').click()
            if($('#journey').hidden||!$('#tour-era').hidden||!$('#destination').textContent)throw Error('Missing transition to '+target)
            if(i===0){
              $('#pause').click()
              $('[data-speed="4"]').click()
              await frame()
              if($('#journey progress').value!==0)throw Error('Camera moved during pause')
              $('#pause').click()
              await frame()
              if(!($('#journey progress').value>0))throw Error('Camera still paused')
            }
            $('#skip').click()
            await frame()
            if(document.body.dataset.view!==target||!$('#journey').hidden||$('#tour-era').hidden||
              $('#tour').getAttribute('aria-pressed')!=='false'||!$('#book').href.endsWith('Guide.html#'+target))throw Error('Lost chapter '+target)
            const link=$(target==='restored'?'#arrival a':'#caption a')
            if(!link||!link.href.startsWith('https://')||link.target!=='_blank')throw Error('Missing reference '+target)
            if(!$('#caption h1').textContent||$('#text').scrollTop>1)throw Error('Reading scroll '+target)
            i+=step
          }
        }
        return keys.length-1
      })
      console.log(id,count,'reversible shots, references, pause, speed, skip, manual reading and reduced motion')
      continue
    }
    if(eras){await checkEras(p,id,motion);continue}
    if(!guided&&!terrain)assert.ok(await p.locator('#tour-era').isHidden(),id+' free exploration')
    if(guided||terrain){
      assert.equal(await p.getAttribute('body','data-era'),'ruin',id)
      assert.equal(await p.textContent('#year'),'Present day')
      assert.equal(await p.textContent('#step span'),'Step beyond the ruins')
      assert.ok((await p.textContent('#arrival p')).length>90)
      assert.equal(await p.locator('dialog[open]').count(),0)
      assert.ok(await p.locator('#step').evaluate(el=>{
        const r=el.getBoundingClientRect()
        return r.top>=0&&r.bottom<=innerHeight&&el.contains(document.elementFromPoint(r.x+10,r.y+r.height/2))
      }),id+' entrance button')
      await p.screenshot({path:join(out,id+'-start'+(mobile?'-mobile':'')+'.jpg')})
      if(motion){
        await p.evaluate(()=>{
          window.clockSamples=[]
          const record=()=>window.clockSamples.push([document.body.dataset.era,document.querySelector('#year').textContent,performance.now()])
          new MutationObserver(record).observe(document.querySelector('#year'),{childList:true})
        })
      }
      await p.click('#step')
      await p.waitForSelector('body[data-era="castle"][data-view="restored"]',{state:'attached'})
      assert.match(await p.textContent('#year'),/^c\. \d{4}$/)
      if(motion){
        const samples=await p.evaluate(()=>window.clockSamples)
        const during=samples.filter(([era])=>era==='building')
        assert.ok(during.length>=2&&during.every(([,y],i)=>!i||+y<=+during[i-1][1]),id+' reversing clock')
        assert.ok(samples.at(-1)[2]-during[0][2]>=4100,id+' duration')
        assert.equal(await p.locator('#timeline').evaluate(el=>el.style.getPropertyValue('--turn')),'-4turn')
        console.log(id,during.length,'rebuild frames',Math.round(samples.at(-1)[2]-during[0][2]),'ms')
      }
      await p.screenshot({path:join(out,id+'-restored'+(mobile?'-mobile':'')+'.jpg')})
      if(process.argv.includes('--walk')){
        if(id!=='candleston')await p.waitForSelector('body[data-guard="full"]',{state:'attached'})
        await p.click('#expand')
        assert.equal(await p.getAttribute('#expand','aria-expanded'),'true')
        await p.click('#expand')
        const exterior=await p.innerText('#arrival p')
        await p.click('#walk')
        if(motion){
          await p.click('#pause')
          assert.equal(await p.textContent('#pause'),'Resume')
          await p.click('#pace')
          await p.click('#pause')
          await p.waitForFunction(()=>document.querySelector('#journey progress').value>.14)
          await p.click('#skip')
        }
        await p.waitForFunction(()=>document.querySelector('#journey').hidden)
        assert.equal(await p.textContent('#walk'),'Replay entry')
        assert.notEqual(await p.innerText('#arrival p'),exterior)
        assert.equal(await p.getAttribute('body','data-gates'),'open')
        await p.screenshot({path:join(out,id+'-passage'+(mobile?'-mobile':'')+'.jpg')})
        await p.click('#step')
        if(motion)await p.click('#skip')
        assert.equal(await p.getAttribute('#tour','aria-pressed'),'false')
        await p.screenshot({path:join(out,id+'-ward'+(mobile?'-mobile':'')+'.jpg')})
        await p.click('#prev')
        if(motion)await p.click('#skip')
        assert.equal(await p.getAttribute('body','data-view'),'restored')
      }
      if(terrain){
        assert.equal(await p.getAttribute('body','data-bake'),'cycles',id+' baked')
        console.log(id,'entrance and restoration')
        continue
      }
      await p.click('#today')
      assert.equal(await p.getAttribute('body','data-era'),'ruin')
      await p.click('#photo-link')
      await p.waitForFunction(()=>document.querySelector('#photo img')?.naturalWidth>0)
      await p.click('#photo button')
      await p.click('#step')
      await p.click('#step')
      if(motion)await p.click('#skip')
      await p.click('#tour')
      assert.equal(await p.getAttribute('#tour','aria-pressed'),'true')
      await p.click('#tour')
      await p.click('summary')
      await p.click('#confidence')
      const dialog=p.locator('dialog[open]')
      assert.ok(await dialog.locator('section').count()>=1)
      assert.ok(await dialog.locator('.citation').count()>=1)
      if(process.argv.includes('--sources')){
        await p.waitForSelector('.stop-sources')
        assert.match(await dialog.locator('div > a').first().getAttribute('href'),/#historical-confidence$/)
        const links=await p.locator('.stop-sources .citation').evaluateAll(items=>items.map(a=>a.href))
        assert.ok(links.length&&links.every(url=>url.startsWith('https://')),id+' references')
      }
      await dialog.locator('button').click()
      await p.click('#map')
      assert.equal(await p.locator('#atlas .chapters section button').count(),await p.locator('#stops option').count())
      assert.ok(await p.evaluate(()=>document.querySelector('#atlas').scrollWidth<=document.querySelector('#atlas').clientWidth+1))
      await p.screenshot({path:join(out,id+'-atlas'+(mobile?'-mobile':'')+'.jpg')})
      await p.locator('#atlas .chart button').first().click()
      assert.equal(await p.locator('#stops').evaluate(e=>e.selectedIndex),1)
      await p.selectOption('#stops',{index:0})
      if(await p.locator('#points button:visible').count()){
        await p.locator('#points button:visible').first().click()
        assert.notEqual(await p.locator('#stops').evaluate(e=>e.selectedIndex),0)
        await p.selectOption('#stops',{index:0})
      }
    }
    const stops=await p.locator('#stops option').evaluateAll(items=>items.map(o=>o.value))
    if(process.argv.includes('--baked'))assert.equal(await p.getAttribute('body','data-bake'),'cycles',id+' baked')
    if(process.argv.includes('--pair')){
      await p.click('#more')
      assert.ok((await p.locator('#history p').last().textContent()).length>180)
      await p.locator('#history button').first().click()
      await p.selectOption('#stops',{index:1})
      const capture=async (on)=>{
        await p.evaluate(async flag=>{
          const box=document.querySelector('#baked')
          if(box.checked!==flag)box.click()
          await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(true))))
        },on)
        return p.screenshot({style:'body:after,body *{visibility:hidden!important}body canvas{visibility:visible!important}'})
      }
      const off=await capture(false),on=await capture(true)
      const pixels=await Promise.all([off,on].map(data=>sharp(data).removeAlpha().raw().toBuffer()))
      let delta=0,changed=0
      for(let n=0;n<pixels[0].length;n++){
        const diff=Math.abs(pixels[0][n]-pixels[1][n])
        delta+=diff
        if(diff>2)changed++
      }
      delta/=pixels[0].length;changed/=pixels[0].length
      console.log('Difference',id,delta.toFixed(3),changed.toFixed(3))
      assert.ok(delta>.02&&changed>.001,id+' bake made no visible change')
      await sharp({create:{width:viewport.width*2,height:viewport.height,channels:3,background:'#000000'}})
        .composite([{input:off,left:0,top:0},{input:on,left:viewport.width,top:0}]).webp({quality:86})
        .toFile(join(out,id+'-daylight.webp'))
      await p.selectOption('#stops',{index:0})
    }
    const shots=[]
    for(const [i,key] of stops.entries()){
      if(!full&&i>0&&!['practice-yard','provisions','watch'].includes(key))continue
      if(i)await p.selectOption('#stops',key)
      if(['practice-yard','provisions','watch'].includes(key)){
        const who=key==='practice-yard'?'partner':key==='watch'?'lookout':'carrier'
        await p.waitForFunction(who=>document.body.dataset[who],who,{timeout:30000})
        assert.equal(await p.getAttribute('body','data-'+who),'full')
      }
      await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(true)))))
      const image=await p.screenshot({type:'jpeg',quality:90,path:join(out,id+'-'+key+(mobile?'-mobile':'')+'.jpg')})
      const stats=await sharp(image).stats()
      assert.ok(stats.channels[0].stdev>12,id+' '+key)
      if(full)shots.push({input:await sharp(image).resize(384,240).toBuffer(),left:shots.length%3*384,top:Math.floor(shots.length/3)*240})
      console.log(id,key)
    }
    if(full)await sharp({create:{width:1152,height:Math.ceil(shots.length/3)*240,channels:3,background:'#14221f'}}).composite(shots).jpeg().toFile(join(out,id+'.jpg'))
    await p.click('#section')
    // With motion enabled the section moves for up to 4.26 seconds.
    // Check the completed cut and the completed return, including the
    // section flag, instead of sampling the state on the click frame.
    if(motion)await p.waitForSelector('body[data-section][data-era=section]',{state:'attached'})
    assert.equal(await p.getAttribute('body','data-era'),'section')
    await p.click('#section')
    if(motion)await p.waitForSelector('body[data-era=castle]:not([data-section])',{state:'attached'})
    assert.equal(await p.getAttribute('body','data-era'),'castle')
    await p.click('#fly')
    assert.equal(await p.getAttribute('#fly','aria-pressed'),'true')
    await p.keyboard.press('Escape')
    await p.click('#motion')
    await p.click('#motion')
    await p.click('summary')
    if(await p.isVisible('#gate')){
      const bridge=(await p.textContent('#gate')).includes('bridges')
      if(bridge){
        const key=['pit','gatehouse','town','crossing','bridge','approach','gate'].find(k=>stops.includes(k))
        if(key)await p.selectOption('#stops',key)
      }
      await p.click('#gate')
      await p.waitForSelector('body[data-gates="closed"]',{state:'attached'})
      if(bridge)await p.screenshot({type:'jpeg',path:join(out,id+'-raised.jpg')})
      await p.click('summary')
      await p.click('#gate')
      await p.waitForSelector('body[data-gates="open"]',{state:'attached'})
      await p.click('summary')
    }
    await p.selectOption('#light','2')
    await p.click('summary')
    await p.click('#tour')
    assert.equal(await p.getAttribute('#tour','aria-pressed'),'true')
    await p.click('#tour')
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await p.click('summary')
    await p.click('#replay')
    assert.equal(await p.getAttribute('body','data-era'),'ruin')
    assert.ok(await p.isVisible('#step'))
    console.log('Verified',id,stops.length,'stops',viewport)
  }
}finally{await browser.close();server.close()}
assert.deepEqual(failures,[])
