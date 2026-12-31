import {existsSync,mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {root,checkID,siteRecord,legacy} from './content.mjs'
import {build,setup,check,run,shell} from './build.mjs'
import {buildOutputs} from './retention.mjs'
import {verifyRecords,publish} from './publish.mjs'
import {exampleModel} from '../heritage/build.mjs'
import {serve} from './server.mjs'
import assert from 'node:assert/strict'

const [command,id,...extra]=process.argv.slice(2)
const previewPort=Number(process.env.PORT||8783)
const pretty=obj=>JSON.stringify(obj,null,2)+'\n'
process.chdir(root)
if (command.startsWith('site:')) {
  checkID(id)
  const folder=join(root,'sites',id)
  const example=join(root,'examples',id)
  const old=legacy.find(r=>r.id===id)
  assert(!extra.length,'One site-id per command')
  if(command==='site:new') {
    assert(!old&&!existsSync(example)&&!existsSync(folder),'ID exists. Choose a different id.')
    mkdirSync(join(root,'sites'),{recursive:true})
    mkdirSync(folder)
    const save=(name,value)=>writeFileSync(join(folder,name),value,{flag:'wx'})
    save('site.json',pretty({id,draft:true,name:id.replaceAll('-',' '),aliases:[],type:'Building',country:'Your country',area:'Your region',
      period:'Date uncertain',summary:'Describe what survives here.',significance:'Explain why this site matters.',condition:'Describe the remains.',
      purpose:'Original use unknown',contributors:[],status:'researching',location:null,image:null,
      confidence:[{feature:'Roof',level:'speculative',basis:'Sample geometry for local study. Replace with evidence for this site.',sources:[]}]}))
    save('guide.md','## overview | What survives today\n\nDescribe a feature that a visitor can identify and distinguish it from the reconstructed elements.\n\n- [Replace with your source](https://example.org/)\n')
    save('scene.json',pretty(exampleModel()))
    save('README.md','# Research notes\n\nRecord sources, dates, permissions, site coordinates where appropriate, uncertain features, modelling choices and any AI assistance here. See [authoring](../../docs/authoring.md).\n')
    console.log('Created draft at sites/'+id+'. Run npm run site:preview -- '+id)
  } else if(old) {
    if(command==='site:bake') {
      assert(old.preview?.endsWith('/Explore.html'),'Use the dedicated rebuild guide for this viewer')
      run('scripts/wards/bake.mjs',[id])
    } else if(command==='site:check') {
      run('scripts/check-catalogue.mjs')
      if(old.preview?.endsWith('/Explore.html')) run('scripts/wards/bake-test.mjs')
    } else {
      await build()
      await serve(join(root,'_build/pages'),previewPort)
      console.log('http://127.0.0.1:'+previewPort+'/ruin.html?site='+id)
    }
  } else {
    const dir=existsSync(folder)?folder:example
    assert(existsSync(dir),'Unknown site. Try npm run site:new -- '+id)
    const draft=command==='site:preview'||dir===example
    const item=siteRecord(dir,{draft})
    await verifyRecords([item])
    if(command==='site:check') console.log(id+' passed source, rights and geometry checks.')
    else {
      const name='preview-'+id
      const output=await buildOutputs(join(root,'_build'),[name],async stage=>{
        const dir=join(stage,name)
        shell(dir)
        await publish([item],dir,{isolated:true})
      })
      if(command==='site:preview') {
        await serve(output,previewPort)
        console.log('Single-site preview · http://127.0.0.1:'+previewPort+'/ruin.html?site='+id)
      } else console.log('Compiled static package at '+output+'/sites/'+id+'. General models use real-time lighting.')
    }
  }
} else if(command==='setup') setup()
else if(command==='check') await check()
else if(command==='build'||command==='dev') {
  await build()
  if(command==='dev') {
    await serve(join(root,'_build/pages'),previewPort)
    console.log('http://127.0.0.1:'+previewPort+'/')
  }
} else throw Error('Unknown command')
