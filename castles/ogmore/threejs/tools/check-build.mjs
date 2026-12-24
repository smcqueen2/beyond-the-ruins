// Test outdated lighting in an isolated build, leaving the production viewer intact.
import fs from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const read=f=>fs.readFile(f)
const hash=b=>createHash('sha256').update(b).digest('hex')
await fs.mkdir('work',{recursive:true})
const dir=await fs.mkdtemp('work/check-')
try{
 for(const item of ['src','assets','bake','tools','build.mjs','WATCHMAN-LICENSE.txt'])await fs.cp(item,dir+'/'+item,{recursive:true})
 await fs.appendFile(dir+'/src/rig.json','\n')
 execFileSync(process.execPath,['build.mjs'],{cwd:dir})
 const fallback=await read(dir+'/Ogmore.html')
 assert.ok(fallback.includes('window.GATE_LIGHT=null;'))
 // Only the document depth differs for the explicit no-bake build.
 const nested=fallback.toString().replaceAll('href="../../../','href="../../../../')
 assert.equal(hash(nested),hash(await read('work/missing.html')))
 const src=await read('Ogmore.html')
 assert.ok(src.includes('window.GATE_LIGHT={"w":3072'))
 const report={staleSourceFallback:true,viewer:hash(src),bytes:src.length,withoutBake:fallback.length}
 console.log(report)
 await fs.writeFile('reports/build.json',JSON.stringify(report,null,2))
}finally{
 const work=await fs.realpath('work')
 const target=await fs.realpath(dir)
 const path=await import('node:path')
 assert.equal(path.dirname(target),work)
 assert.match(path.basename(target),/^check-[a-zA-Z0-9]{6}$/)
 await fs.rm(target,{recursive:true})
}
