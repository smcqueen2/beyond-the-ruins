import {readFile,writeFile} from 'node:fs/promises'
import {opening,stops,paragraphs} from '../src/stories.js'

const output=new URL('../Voice-script.md',import.meta.url)
const chapters=[opening,...stops].map((stop,index)=>{
 const lines=paragraphs(stop)
 const name=index?'Stop '+String(index).padStart(2,'0'):'Introduction'
 return [
  '## '+name+' · '+stop.title,
  '**`audio/'+stop.key+'.mp3`** · '+lines.length+' paragraphs',
  ...lines,
  '*Paragraph ends in seconds*  '+lines.map((_,i)=>(i+1)+' ______').join(' · ')
 ].join('\n\n')
})
const script=[
 '# Ogmore Castle · Recording script',
 '> Record each section in your own voice, one file at a time. Read the story paragraphs only. Give visitors a moment to look around when you point out a detail or ask a question.',
 '> Keep your original takes. Export a copy under each filename shown below. For synchronised highlighting, note the elapsed seconds at the end of each paragraph in the finished file. Restart the clock at zero for each file.',
 '> Edit the wording in [src/stories.js](src/stories.js). From this folder, run `node tools/recording-script.mjs` to refresh this script.',
 chapters.join('\n\n<div style="break-before: page"></div>\n\n')
].join('\n\n')+'\n'

if(process.argv.includes('--check')){
 const saved=await readFile(output,'utf8')
 if(saved.replaceAll('\r\n','\n')!==script)throw Error('Refresh Voice-script.md with node tools/recording-script.mjs')
}else await writeFile(output,script)
