import {fileURLToPath,pathToFileURL} from 'node:url'
import {join} from 'node:path'
import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import {validate} from './validate.mjs'
const root=fileURLToPath(new URL('../../',import.meta.url))
const file=join(root,'assets/ruins.js')
let code=await readFile(file,'utf8')
const {ruins}=runInNewContext(code+'\n;catalogue',{})
for(const id of process.argv.slice(2)){
  const entry=ruins.find(r=>r.id===id)
  assert.ok(entry&&['in-progress','researching','ready'].includes(entry.status))
  const dir=join(root,'castles',id)
  const site=(await import(pathToFileURL(join(dir,'scene.mjs')))).default
  validate(id,site)
  const out=join(dir,'threejs')
  await mkdir(out,{recursive:true})
  await copyFile(join(root,'castles/ogmore/threejs/THREE-LICENSE.txt'),join(out,'THREE-LICENSE.txt'))
  const url='castles/'+id+'/threejs/Explore.html'
  await writeFile(join(out,'Explore.html'),`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="../../../assets/gate.png" type="image/png">
<title>${entry.name} · ${site.period} · Beyond the Ruins</title>
<script defer src="../../../assets/ward-runtime/launch.js"></script>
</head>
<body style="background:#14221f;color:#fffaf0">
<p>Loading the reconstruction of ${entry.name}…</p>
<a style="color:inherit" href="../../../ruin.html?castle=${id}">Return to the castle guide</a>
</body>
</html>
`)
  if(!entry.preview){
    const old='destination: "ruin.html?castle='+id+'",'
    const start=code.indexOf('id: "'+id+'"'),end=code.indexOf(old,start)
    assert.ok(start>0&&end>start&&end-start<1800)
    code=code.slice(0,start)+code.slice(start,end).replace('status: "researching"','status: "in-progress"')+old+'\n      preview: "'+url+'",'+code.slice(end+old.length)
  }
  console.log(id,site.views.length,'views',entry.image?.path)
}
await writeFile(file,code)
