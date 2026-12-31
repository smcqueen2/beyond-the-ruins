// Pack a self-contained HTML viewer from the same build used for Pages.
// Keep the shared hosted files small. Only offline copies carry the media.
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {basename,join} from 'node:path'

export async function offline({root,pages,media,site,heights,template,code}){
  const inline=async (path,mime)=>'data:'+mime+';base64,'+(await readFile(path)).toString('base64')
  const dir=join(root,'_build/offline')
  const home='https://beyond-the-ruins.pages.dev/'
  await mkdir(dir,{recursive:true})
  const resources={},notices={}
  const og=join(pages,'castles/ogmore/threejs/scene')
  for(const [key,url] of Object.entries(media)){
    resources[key]=await inline(join(og,basename(url)),url.endsWith('.jpg')?'image/jpeg':'model/gltf-binary')
  }
  for(const file of ['THREE-LICENSE.txt','WATCHMAN-LICENSE.txt','assets/credits.json']){
    notices[basename(file)]=await readFile(join(root,'castles/ogmore/threejs',file),'utf8')
  }
  const photo=await inline(join(root,site.image.path),'image/webp')
  const terrain='data:application/octet-stream;base64,'+heights.toString('base64')
  const bounce={}
  for(const name of Object.keys(site.bounce?.resources||{})){
    bounce[name]=await inline(join(root,'castles',site.id,'threejs/bake',name),name.endsWith('.png')?'image/png':'application/octet-stream')
  }
  const stills={}
  for(const era of ['ruin','castle'])stills[era]=await inline(join(root,'assets/entrances',site.id+'-'+era+'.webp'),'image/webp')
  const recordings={}
  for(const key of site.recordings){
    recordings[key]=await inline(join(root,'assets/narration',site.id,key+'.mp3'),'audio/mpeg')
  }
  const json=JSON.stringify({site,bounce,home,media:resources,notices,photo,terrain,stills,recordings}).replaceAll('<','\\u003c')
  const icon=await inline(join(root,'assets/gate.png'),'image/png')
  const source=Buffer.from(code).toString('utf8').replace(/<\/script/gi,'<\\/script')
  const html=template.replace('../../../assets/gate.png',icon)
    .replace('../../../ruin.html',home+'ruin.html')
    .replace('../../../index.html',home+'index.html')
    .replace(/<script defer src="[^"]+"><\/script>/,'')
    .replace('</body>',()=>'<script>window.WARD_ARCHIVE='+json+';\n'+source+'\n</script></body>')
  if(!html.includes('window.WARD_ARCHIVE='))throw Error('Offline template missing body')
  await writeFile(join(dir,site.id+'.html'),html)
  console.log('Offline',site.id,Buffer.byteLength(html),'bytes')
}
