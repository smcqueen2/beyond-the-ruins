import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

// Use the maintained source register so the tour and its evidence stay in sync.
// Only link named references with an explicit HTTPS target. All prose remains text.
export async function evidence(id,views){
  const url=new URL('../../castles/'+id+'/evidence/README.md',import.meta.url)
  const md=(await readFile(url,'utf8')).replaceAll('\r\n','\n')
  const refs=new Map([...md.matchAll(/^\[([^\]]+)\]:\s+(https:\/\/\S+)/gm)].map(([,label,href])=>[label.toLowerCase(),href]))
  const table=md.split(/^## /m).find(part=>/^.*(?:stop|evidence key|tour evidence)/i.test(part)&&/^\| *Stop *\|/im.test(part))
  assert.ok(table,id+' needs a table of evidence for the tour')
  const rows=table.split('\n').filter(line=>line.startsWith('|')).slice(2).map(row=>row.split('|').slice(1,-1).map(s=>s.trim()))
  assert.equal(rows.length,views.length,id+' evidence row count')
  const notes={}
  for(const [key,title] of views){
    const row=rows.find(([label])=>label.includes('`'+key+'`')||label.includes(title))
    assert.ok(row,id+' missing evidence for '+key+' '+title)
    rows.splice(rows.indexOf(row),1)
    const links={}
    const paragraphs=row.slice(1).map(note=>note.replaceAll('](terrain/grid.json)','](https://github.com/smcqueen2/beyond-the-ruins/blob/main/castles/'+id+'/evidence/terrain/grid.json)').replace(/\[([^\]]+)\](?:\((https:\/\/[^)]+)\))?/g,(_,label,target)=>{
      const href=target||refs.get(label.toLowerCase())
      assert.ok(href,id+' '+key+' unresolved reference '+label)
      links[label]=href
      return label
    }).replace(/[*`]/g,''))
    assert.ok(paragraphs.every(Boolean),id+' '+key+' evidence')
    notes[key]={paragraphs,links}
  }
  return notes
}
