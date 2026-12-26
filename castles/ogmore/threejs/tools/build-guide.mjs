import {readFile,writeFile,access} from 'node:fs/promises'
import {opening,stops,listing,monument} from '../src/stories.js'
import {chapters} from '../src/reading.js'

// This build needs neither WebGL nor any audio files. Keep directions and
// visitor controls out of the reading copy so the guide works offline too.
const root=new URL('../',import.meta.url)
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const sections=[opening,...stops]
const numbers=i=>String(i).padStart(2,'0')
const sources=stop=>{
 const references=new Map()
 const link=(href,label)=>{
  if(!href||references.has(href))return
  const page=href.split('#page=')[1]
  const names={
   [listing]:'Cadw · Castle architecture',
   [monument]:'Cadw · Castle archaeology',
   'https://cadw.gov.wales/visit/places-to-visit/ogmore-castle':'Cadw · Visiting Ogmore',
   'https://coflein.gov.uk/en/sites/93019':'Royal Commission · Ogmore Castle',
   'https://coflein.gov.uk/en/sites/414237':'Royal Commission · Ogmore mill'
  }
  if(href.includes('OgmoreCastlehistory1974'))label='Radford · Castle guide, p. '+page
  if(href.includes('id=2875&'))label='Cadw · The stepping stones'
  if(href.includes('museum.wales/collections'))label='Museum Wales · The Ogmore cross'
  if(href.includes('Drefach-Source'))label='Museum Wales · Fulling cloth'
  if(href.includes('heneb.org.uk'))label='Heneb · The village of Ogmore'
  references.set(href,names[href]||label)
 }
 link(stop.source)
 for(const part of stop.story.flat())if(part.href)link(part.href,part.text[0].toUpperCase()+part.text.slice(1))
 link(stop.guide)
 link(stop.plan,'Plan of the castle')
 for(const [label,url] of stop.reading??[])link(url,label)
 return [...references].map(([url,label])=>'<li><a href="'+escape(url)+'">'+escape(label)+'</a></li>').join('')
}
for(const {key} of sections)await access(new URL('guide/'+key+'.webp',root))
const toc=sections.map(({key,title},i)=>'<li><a href="#'+key+'"><span>'+(i?numbers(i):'–')+'</span>'+escape(title)+'</a></li>').join('')
const articles=sections.map(({key,title},i)=>{
 const {alt,caption,text}=chapters[key]
 const number=i?'Stop '+numbers(i)+' of '+numbers(stops.length)+' · c. 1280':'Introduction · Present day'
 return [
  '<article id="'+key+'" aria-labelledby="title-'+key+'">',
  '<div class="picture"><figure>',
  '<img width="920" height="588" src="guide/'+key+'.webp" alt="'+escape(alt)+'"'+(i?' loading="lazy"':'')+'>',
  '<figcaption>'+escape(caption)+'</figcaption></figure>',
  '<a class="scene" href="Ogmore.html#tour-'+key+'">Open this view in 3D <span aria-hidden="true">→</span></a></div>',
  '<div class="words"><div class="label">'+number+'</div>',
  '<h2 id="title-'+key+'">'+escape(title)+'</h2>',
  ...text.map(p=>'<p>'+escape(p)+'</p>'),
  '<details><summary>Sources for this stop</summary><ul>'+sources(sections[i])+'</ul></details>',
  '</div></article>'
 ].join('\n')
}).join('\n')
const minutes=Math.round(sections.reduce((n,{key})=>n+chapters[key].text.join(' ').split(/\s+/).length,0)/200)
const template=await readFile(new URL('src/guide.html',root),'utf8')
const html=template.replace('<!--CONTENTS-->',()=>toc).replace('<!--CHAPTERS-->',()=>articles).replace('{{minutes}}',minutes)
const target=new URL('Guide.html',root)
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
