// Publish a small HTML document at each existing viewer URL. Extract only
// the prepared offline bundles. Build Ogmore before staging changes to its source.
import { createHash } from 'node:crypto'
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { hostedNarration } from './narration/standalone.mjs'

const root=fileURLToPath(new URL('../', import.meta.url))
const output=resolve(root,'_build/pages')
for(const name of ['Ogmore','Coity','Newcastle']){
  const dir='castles/'+name.toLowerCase()+'/threejs'
  const built=process.env.BTR_STAGING || join(root,dir)
  const html=await readFile(join(built,name+'.html'),'utf8')
  const out=join(output,dir)
  await mkdir(join(out,'scene'),{recursive:true})
  const save=async (key,ext,data)=>{
    assert.match(key,/^[a-z0-9_-]+$/i)
    const hash=createHash('sha256').update(data).digest('hex').slice(0,16)
    const file='scene/'+key+'-'+hash+'.'+ext
    await writeFile(join(out,file),data)
    return file
  }
  const start=html.indexOf('<script>'),end=html.lastIndexOf('</script>')
  assert.ok(start>0 && end>start && html.indexOf('<script>',start+1)===-1, name+' bundle boundary')
  let bundle=html.slice(start+8,end)
  const hints=[]
  const stageResidents=async models=>{
    const entries=Object.entries(models)
    assert.ok(entries.length,'Empty resident manifest')
    for(const [id,uri] of entries){
      assert.ok(['watchman','walker','carrier','shepherd'].includes(id),'Unknown actor '+id)
      const match=/^data:model\/gltf-binary;base64,([A-Za-z0-9+/=]+)$/.exec(uri)
      assert.ok(match,'Missing model '+id)
      const glb=Buffer.from(match[1],'base64')
      assert.equal(glb.toString('ascii',0,4),'glTF')
      assert.equal(glb.readUInt32LE(8),glb.length)
      models[id]=await save(id,'glb',glb)
    }
    const notice=join(root,'castles/ogmore/threejs/WATCHMAN-LICENSE.txt')
    await writeFile(join(out,'WATCHMAN-LICENSE.txt'),await readFile(notice))
  }
  if(name==='Ogmore'){
    // The illustrated tour can be read independently of the viewer and audio.
    const book=await readFile(join(built,'Guide.html'),'utf8')
    await writeFile(join(out,'Guide.html'),book)
    await mkdir(join(out,'guide'),{recursive:true})
    for(const [,image] of book.matchAll(/src="(guide\/[a-z]+\.webp)"/g)){
      await copyFile(join(root,dir,image),join(out,image))
    }
    const prefix='window.GATE_LIGHT=', separator=';const ASSETS='
    const split=bundle.indexOf(separator),body=bundle.indexOf(';\n',split)
    assert.ok(bundle.startsWith(prefix)&&split>0&&body>split,'Unexpected Ogmore asset layout')
    const bake=JSON.parse(bundle.slice(prefix.length,split))
    const assets=JSON.parse(bundle.slice(split+separator.length,body))
    assert.ok(bake?.coords && bake.solar?.length===3 && assets.land,'Missing production lighting or terrain')
    const picture=async (key,uri)=>{
      const [,type,data]=/^data:image\/(jpeg|png);base64,(.+)$/.exec(uri)
      return save(key,type==='jpeg'?'jpg':'png',Buffer.from(data,'base64'))
    }
    bake.coords=await save('charts','json',JSON.stringify(bake.coords))
    hints.push('<link rel="preload" as="fetch" crossorigin href="'+bake.coords+'">')
    bake.image=await picture('energy',bake.image)
    bake.solar=await Promise.all(bake.solar.map((uri,i)=>picture('sun'+i,uri)))
    for(const [key,value] of Object.entries(assets)){
      if(key!=='land')assets[key]=await picture(key,value)
    }
    const code=bundle.slice(body)
    const manifest=/^;\nwindow\.RESIDENTS=(\{[^\n]+\});/.exec(code)
    assert.ok(manifest,'Missing household payload')
    const models=JSON.parse(manifest[1])
    assert.deepEqual(Object.keys(models).sort(),['carrier','shepherd','walker','watchman'])
    await stageResidents(models)
    bundle=prefix+JSON.stringify(bake)+separator+JSON.stringify(assets)+';\nwindow.RESIDENTS='+JSON.stringify(models)+';'+code.slice(manifest[0].length)
    const guide=/window\.GUIDE_RECORDINGS=(\{[^\n]+\});/.exec(bundle)
    if(guide){
      const tracks=JSON.parse(guide[1])
      for(const [id,track] of Object.entries(tracks)){
        assert.ok(track.url.startsWith('data:audio/mpeg;base64,'))
        track.url=await save('guide-'+id,'mp3',Buffer.from(track.url.split(',')[1],'base64'))
      }
      bundle=bundle.replace(guide[0],'window.GUIDE_RECORDINGS='+JSON.stringify(tracks)+';')
    }
  }else{
    bundle=hostedNarration(name.toLowerCase(),bundle)
    assert.ok(!bundle.includes('data:audio/mpeg;base64,'),name+' should stream the narration')
    // Preserve existing offline releases without a household, and only
    // extract the actors actually selected for this castle.
    const manifest=/window\.RESIDENTS=(\{[^}\n]+\});/.exec(bundle)
    if(manifest){
      const models=JSON.parse(manifest[1])
      await stageResidents(models)
      bundle=bundle.replace(manifest[0],'window.RESIDENTS='+JSON.stringify(models)+';')
    }
  }
  const src=await save('viewer','js',bundle)
  // Preserve the link out of the full-screen loading panel on download errors.
  const loader=name!=='Ogmore'
    ? `<script defer src="${src}" onerror="document.addEventListener('DOMContentLoaded',()=>window.journey.fail(event,'download'))"></script>`
    : `<script defer src="${src}" onerror="document.addEventListener('DOMContentLoaded', () => {
    const message = document.getElementById('phase')
    const home = document.querySelector('#loading .home')
    if (home) message.parentElement.replaceChildren(message, home, ...document.querySelectorAll('#loading .plainGuide'))
    const retry = document.createElement('button')
    retry.type = 'button'
    retry.textContent = 'Retry'
    retry.onclick = () => location.reload()
    message.replaceChildren('Could not download the viewer. ', retry)
  })"></script>`
  const shell=html.slice(0,start).replace('</head>',hints.join('')+loader+'</head>')+html.slice(end+9)
  assert.ok(Buffer.byteLength(shell)<50000)
  await writeFile(join(out,name+'.html'),shell)
  console.log(name,Buffer.byteLength(shell),'HTML bytes',src)
}
