// Local preflight and CI. Account settings and review of workflow changes are separate controls.
import assert from 'node:assert/strict'
import {readdirSync, readFileSync} from 'node:fs'
import {join,relative} from 'node:path'
import {fileURLToPath} from 'node:url'
import {root} from './content.mjs'

export const staticOnly = name => {
  const parts=name.replaceAll('\\','/').toLowerCase().split('/')
  return !parts.some(p=>/^(?:functions|workers?|_worker\.js|_routes\.json|wrangler(?:\..+)?|\.dev\.vars.*|\.env(?:\..*)?|\.npmrc|\.gitmodules|\.lfsconfig|\.wrangler)$/.test(p) || /\.(?:pem|key|pfx|exe|dll|zip|blend|log)$/.test(p))
}
export function inspect(folder=root,staged=false) {
  const files=[]
  function walk(dir) {
    for(const item of readdirSync(dir,{withFileTypes:true})) {
      if(!staged && (['node_modules','.git'].includes(item.name)||dir===folder&&item.name==='_build')) continue
      const path=join(dir,item.name),name=relative(folder,path).replaceAll('\\','/')
      assert(!item.isSymbolicLink(),'No symlinks: '+name)
      assert(staticOnly(name),'Unexpected deployment, private or binary file: '+name)
      if(item.isDirectory()) walk(path)
      else files.push(name)
    }
  }
  walk(folder)
  return files
}
export function workflow(name,text) {
  assert(['catalogue.yml','pages.yml'].includes(name),'Review new automation separately')
  assert(!/pull_request_target|workflow_run|self-hosted|secrets\[|secrets\.|actions\/cache|actions\/upload-artifact|persist-credentials:\s*true|(?:^|\s)write-all|(?:contents|packages|pull-requests):\s*write/im.test(text),'Unsafe workflow configuration')
  const jobs=[...text.matchAll(/^\s*runs-on:\s*(.+)$/gm)]
  assert(jobs.length && jobs.every(m=>m[1].trim()==='ubuntu-latest'),'Standard Ubuntu runners only')
  assert.equal(jobs.length,[...text.matchAll(/^\s*timeout-minutes:\s*(?:[1-9]|1\d|20)\s*$/gm)].length,'Bound workflow durations')
  const actions=[...text.matchAll(/uses:\s*(\S+)/g)]
  assert(actions.length && actions.every(m=>/^actions\/(checkout|setup-node|deploy-pages|upload-pages-artifact)@[a-f0-9]{40}$/.test(m[1])),'Pin reviewed actions to their full commits')
  if(name==='catalogue.yml') assert(!/:\s*write|environment:|deploy-pages|upload-pages-artifact/.test(text),'No publish access for PRs')
  else {
    const [generate,deploy]=text.split('\n  deploy:')
    assert(!/:\s*write/.test(generate) && deploy?.includes('needs: generate') && !deploy.includes('actions/checkout') && deploy.includes("refs/heads/main"),'Separate redirect creation and deployment')
  }
}
if (process.argv[1]===fileURLToPath(import.meta.url)) {
  const files=inspect()
  for(const file of files) {
    if(file.startsWith('.github/workflows/')) workflow(file.slice(18),readFileSync(join(root,file),'utf8'))
    if(file.endsWith('.gitattributes')) assert(!/filter\s*=\s*lfs/i.test(readFileSync(join(root,file),'utf8')),'No LFS')
    if(file.endsWith('package-lock.json')) for (const dep of Object.values(JSON.parse(readFileSync(join(root,file))).packages)) {
      if (dep.resolved) assert(dep.resolved.startsWith('https://registry.npmjs.org/') && /^sha512-/.test(dep.integrity),'Use locked registry dependencies')
    }
  }
  console.log('Static deployment and read-only PR policy passed')
}
