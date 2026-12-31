// Rehearse mixed publication stages without changing the public collection.
import {join} from 'node:path'
import {cpSync,rmSync,writeFileSync,readFileSync} from 'node:fs'
import {root,records} from './content.mjs'
import {publish} from './publish.mjs'
import {shell} from './build.mjs'
import {buildOutputs} from './retention.mjs'
const output=await buildOutputs(join(root,'_build'),['samples','sample-sources'],async stage=>{
  const base=join(stage,'sample-sources'),out=join(stage,'samples')
  sampleSources(base)
  shell(out)
  await publish([...records(join(root,'examples'),{draft:true}),...records(base)],out)
})
console.log('Test-only mixed catalogue at',output)

function sampleSources(base) {
  for (const [id,status] of [['sample-planned','planned'],['sample-guide','researching'],['sample-preview','in-progress']]) {
    const dir=join(base,id)
    cpSync(join(root,'examples/terrace-house'),dir,{recursive:true})
    const file=join(dir,'site.json')
    const site=JSON.parse(readFileSync(file))
    Object.assign(site,{id,name:id,location:id==='sample-planned'?null:site.location,status})
    delete site.draft
    site.confidence[0].sources.push({label:'Fixture',url:'https://github.com/smcqueen2/beyond-the-ruins/tree/main/examples'})
    writeFileSync(file,JSON.stringify(site))
    if(status!=='in-progress') rmSync(join(dir,'scene.json'))
    if(status!=='researching') rmSync(join(dir,'guide.md'))
  }
}
