import {readFile,writeFile,access} from 'node:fs/promises'
import {opening,stops} from '../src/stories.js'
import {linkTitle,sourceNames} from '../src/citations.js'
import {chapters} from '../src/reading.js'

// This build needs neither WebGL nor any audio files. Keep directions and
// visitor controls out of the reading copy so the guide works offline too.
const root=new URL('../',import.meta.url)
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const sections=[opening,...stops]
const numbers=i=>String(i).padStart(2,'0')
const link=(href,text)=>'<a href="'+escape(href)+'" target="_blank" rel="noopener noreferrer" title="'+escape(linkTitle(href))+'">'+escape(text)+'</a>'
const inline=part=>typeof part==='string'?escape(part):link(part.href,part.text)
const sources=stop=>{
 const references=new Set([stop.source])
 for(const parts of [...chapters[stop.key].paragraphs,...stop.story,stop.notes]){
  for(const part of parts)if(part.href)references.add(part.href)
 }
 if(stop.guide)references.add(stop.guide)
 if(stop.plan)references.add(stop.plan)
 for(const [,url] of stop.reading??[])references.add(url)
 return [...references].map(url=>'<li>'+link(url,sourceNames.get(url))+'</li>').join('')
}
for(const {key} of sections)await access(new URL('guide/'+key+'.webp',root))
const toc=sections.map(({key,title},i)=>'<li><a href="#'+key+'"><span>'+(i?numbers(i):'–')+'</span>'+escape(title)+'</a></li>').join('')
const articles=sections.map(({key,title},i)=>{
 const {alt,caption,paragraphs}=chapters[key]
 const number=i?'Stop '+numbers(i)+' of '+numbers(stops.length)+' · c. 1280':'Introduction · Present day'
 return [
  '<article id="'+key+'" aria-labelledby="title-'+key+'">',
  '<div class="picture"><figure>',
  '<img width="920" height="588" src="guide/'+key+'.webp" alt="'+escape(alt)+'"'+(i?' loading="lazy"':'')+'>',
  '<figcaption>'+escape(caption)+'</figcaption></figure>',
  '<a class="scene" href="Ogmore.html#tour-'+key+'">Open this view in 3D <span aria-hidden="true">→</span></a></div>',
  '<div class="words"><div class="label">'+number+'</div>',
  '<h2 id="title-'+key+'">'+escape(title)+'</h2>',
  ...paragraphs.map(parts=>'<p>'+parts.map(inline).join('')+'</p>'),
  '<details><summary>Sources for this stop</summary><ul>'+sources(sections[i])+'</ul></details>',
  '</div></article>'
 ].join('\n')
}).join('\n')
const minutes=Math.round(sections.reduce((n,{key})=>n+chapters[key].text.join(' ').split(/\s+/).length,0)/200)
const template=await readFile(new URL('src/guide.html',root),'utf8')
const html=template.replace('<!--CONTENTS-->',()=>toc).replace('<!--CHAPTERS-->',()=>articles).replace('{{minutes}}',minutes)
const target=process.env.BTR_STAGING ? process.env.BTR_STAGING+'/Guide.html' : new URL('Guide.html',root)
const portable=process.argv.indexOf('--portable')
if(portable!==-1){
 // A single file for reading on a phone away from the rest of the site.
 // Retain the historical references but omit links to missing local pages.
 let standalone=html.replace(/<a class="scene".*?<\/a>/g,'').replace(/<a href="\.\.\/.*?<\/a>/g,'')
 for(const {key} of sections){
  const file='guide/'+key+'.webp'
  const bytes=await readFile(new URL(file,root))
  standalone=standalone.replace('src="'+file+'"','src="data:image/webp;base64,'+bytes.toString('base64')+'"')
 }
 const output=process.argv[portable+1]||'Ogmore-reading-guide.html'
 await writeFile(output,standalone)
 console.log('Built',output)
}else if(process.argv.includes('--check')){
 if((await readFile(target,'utf8')).replaceAll('\r\n','\n')!==html.replaceAll('\r\n','\n'))throw Error('Run node tools/build-guide.mjs to refresh Guide.html')
}else{
 await writeFile(target,html)
 console.log('Built Guide.html')
}
